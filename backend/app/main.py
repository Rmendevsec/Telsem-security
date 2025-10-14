# main_orchestrator.py
import sys
import json
import time
import logging
import threading
import signal
from typing import List, Tuple, Optional, Any, Iterable
from urllib.parse import urljoin
from concurrent.futures import ThreadPoolExecutor, as_completed

import requests

# project modules (assume these exist in your project)
from crawler import Crawler
from fuzzer import Fuzzer
from parser import Parser
from auth import AuthTester
from report import ReportGenerator

# optional helpers
try:
    from swagger_discovery import fetch_swagger_json, extract_examples_from_schema  # type: ignore
    SWAGGER_AVAILABLE = True
except Exception:
    SWAGGER_AVAILABLE = False

try:
    from graphql_discovery import introspect_graphql, extract_graphql_operations  # type: ignore
    GRAPHQL_AVAILABLE = True
except Exception:
    GRAPHQL_AVAILABLE = False

try:
    from executor import parallel_map  # type: ignore
    PARALLEL_AVAILABLE = True
except Exception:
    PARALLEL_AVAILABLE = False


LOG = logging.getLogger("MainOrchestrator")
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")


# ---------------------------
# Simple global token bucket for rate limiting shared across threads
# ---------------------------
class TokenBucket:
    def __init__(self, rate_per_sec: float, capacity: Optional[float] = None):
        self.rate = float(rate_per_sec) if rate_per_sec > 0 else 0.0
        self.capacity = capacity or self.rate
        self._tokens = self.capacity
        self._last = time.time()
        self._lock = threading.Lock()

    def consume(self, tokens: float = 1.0) -> bool:
        """Block until tokens available and consume them. Returns True."""
        if self.rate <= 0:
            return True
        while True:
            with self._lock:
                now = time.time()
                elapsed = now - self._last
                self._last = now
                self._tokens = min(self.capacity, self._tokens + elapsed * self.rate)
                if self._tokens >= tokens:
                    self._tokens -= tokens
                    return True
            # small sleep to avoid busy wait
            time.sleep(min(0.05, 1.0 / self.rate))


# ---------------------------
# Orchestrator
# ---------------------------
class MainOrchestrator:
    def __init__(self, base_url: str, workers: int = 15, rate_per_sec: float = 30.0, timeout: float = 10.0):
        self.base_url = base_url.rstrip('/')
        self.workers = max(1, int(workers))
        self.rate_per_sec = float(rate_per_sec)
        self.timeout = float(timeout)

        self.session = requests.Session()
        self.session.headers.update({
            "User-Agent": "Telsem-Advanced-Scanner/1.0",
            "Accept": "application/json, */*"
        })

        # core modules
        self.crawler = Crawler(self.session)
        self.fuzzer = Fuzzer(self.session)
        self.parser = Parser()
        self.auth_tester = AuthTester(self.session)
        self.reporter = ReportGenerator()

        # state
        self.discovered_endpoints = set()  # raw strings or tuples; normalized later
        self.vulnerabilities: List[dict] = []
        self.sensitive_data: List[dict] = []

        # rate limiter (shared across worker threads)
        self.token_bucket = TokenBucket(rate_per_sec=self.rate_per_sec)

        # graceful stop flag
        self._stop_event = threading.Event()
        signal.signal(signal.SIGINT, self._signal_handler)
        signal.signal(signal.SIGTERM, self._signal_handler)

    def _signal_handler(self, signum, frame):
        LOG.warning("Received signal %s, stopping soon...", signum)
        self._stop_event.set()

    def safe_url(self, url: str) -> str:
        if url.startswith("http://") or url.startswith("https://"):
            return url
        return urljoin(self.base_url + "/", url.lstrip("/"))

    # --------------------
    # Discovery
    # --------------------
    def discover_with_crawler(self):
        LOG.info("Running crawler endpoint discovery...")
        try:
            found = self.crawler.find_endpoints(self.base_url) or []
            for e in found:
                self.discovered_endpoints.add(e)
            LOG.info("Crawler discovered %d endpoints.", len(found))
        except Exception as e:
            LOG.warning("Crawler discovery failed: %s", e)

    def discover_with_swagger(self) -> List[Tuple[str, str, Optional[Any]]]:
        if not SWAGGER_AVAILABLE:
            LOG.debug("Swagger discovery not available.")
            return []
        LOG.info("Running Swagger/OpenAPI discovery...")
        try:
            endpoints, spec = fetch_swagger_json(self.base_url, self.session)
            items = []
            if endpoints:
                for method, path in endpoints:
                    full = self.safe_url(path)
                    self.discovered_endpoints.add((method.upper(), full))
            # examples from schema
            examples = extract_examples_from_schema(spec) if spec else []
            for method, path, example_body in examples:
                full = self.safe_url(path)
                items.append((method.upper(), full, example_body))
            LOG.info("Swagger discovery returned %d example items.", len(items))
            return items
        except Exception as e:
            LOG.warning("Swagger discovery failed: %s", e)
            return []

    def discover_with_graphql(self) -> List[Tuple[str, str, Optional[Any]]]:
        if not GRAPHQL_AVAILABLE:
            LOG.debug("GraphQL discovery not available.")
            return []
        LOG.info("Running GraphQL discovery...")
        try:
            gql_url, schema = introspect_graphql(self.base_url, self.session)
            if not gql_url:
                return []
            ops = extract_graphql_operations(schema) if schema else {"queries": [], "mutations": []}
            items = []
            # ops may be dict mapping to list of dicts (our graphql_discovery returns dicts)
            for q in ops.get("queries", []) or []:
                # accept both (name,args) tuples or dicts with 'name'
                name = q[0] if isinstance(q, (list, tuple)) else q.get("name")
                if name:
                    qstr = f"query {{ {name} }}"
                    items.append(("POST", gql_url, {"query": qstr}))
            for m in ops.get("mutations", []) or []:
                name = m[0] if isinstance(m, (list, tuple)) else m.get("name")
                if name:
                    mstr = f"mutation {{ {name} }}"
                    items.append(("POST", gql_url, {"query": mstr}))
            LOG.info("GraphQL discovery returned %d operations.", len(items))
            return items
        except Exception as e:
            LOG.warning("GraphQL discovery failed: %s", e)
            return []

    # --------------------
    # Build test items
    # --------------------
    def _normalize_discovered(self) -> List[Tuple[str, str, Optional[Any]]]:
        """
        Convert self.discovered_endpoints into normalized list of (METHOD, URL, DATA).
        Accepts entries that are:
          - "https://..." (-> GET)
          - (method, url)
          - (method, url, data)
        """
        items: List[Tuple[str, str, Optional[Any]]] = []
        for ep in list(self.discovered_endpoints):
            if isinstance(ep, tuple):
                if len(ep) == 3:
                    method, url, data = ep
                    items.append((method.upper(), self.safe_url(url), data))
                elif len(ep) >= 2:
                    method, url = ep[0], ep[1]
                    items.append((method.upper(), self.safe_url(url), None))
                else:
                    # fallback
                    items.append(("GET", self.safe_url(str(ep)), None))
            else:
                # string
                items.append(("GET", self.safe_url(str(ep)), None))
        # always include base
        items.append(("GET", self.base_url, None))
        # dedupe preserving first seen
        normalized: List[Tuple[str, str, Optional[Any]]] = []
        seen = set()
        for m, u, d in items:
            key = (m.upper(), u, json.dumps(d, sort_keys=True) if d is not None else "")
            if key not in seen:
                seen.add(key)
                normalized.append((m.upper(), u, d))
        return normalized

    def build_test_items(self) -> List[Tuple[str, str, Optional[Any]]]:
        items = self._normalize_discovered()
        # add some guesses for create endpoints
        extra = []
        for m, u, d in list(items):
            low = u.lower()
            if any(k in low for k in ("/create", "/register", "/signup")) or any(u.endswith(s) for s in ("/users", "/orders", "/products")):
                sample = {"test": "payload", "id": 1, "name": "test"}
                extra.append(("POST", u, sample))
                extra.append(("PUT", u, sample))
        items.extend(extra)
        # final uniq
        final = []
        seen = set()
        for m, u, d in items:
            key = (m, u, json.dumps(d, sort_keys=True) if d is not None else "")
            if key not in seen:
                seen.add(key)
                final.append((m, u, d))
        LOG.info("Built %d test items.", len(final))
        return final

    # --------------------
    # Testing / workers
    # --------------------
    def _throttled_request(self, method: str, url: str, data: Optional[Any]) -> Optional[requests.Response]:
        """Perform a request while obeying token bucket rate limiting."""
        # block until tokens available
        self.token_bucket.consume(1.0)
        try:
            if method == "GET":
                return self.session.get(url, timeout=self.timeout)
            else:
                # use request for arbitrary methods; prefer JSON if dict-like
                if isinstance(data, dict):
                    return self.session.request(method, url, json=data, timeout=self.timeout)
                else:
                    return self.session.request(method, url, data=data, timeout=self.timeout)
        except requests.RequestException as e:
            LOG.debug("Request failed %s %s : %s", method, url, e)
            return None

    def test_endpoint(self, item: Tuple[str, str, Optional[Any]]) -> Optional[requests.Response]:
        """
        Thread-safe testing of one item. Updates parser/fuzzer/reporter state.
        Returns Response or None.
        """
        if self._stop_event.is_set():
            return None

        method, url, data = item
        try:
            resp = self._throttled_request(method.upper(), url, data)
            if resp is None:
                return None

            # Parser: extract tokens & sensitive data (defensive)
            try:
                self.parser.extract_jwt_tokens(resp)
                found = self.parser.extract_sensitive_data(resp, url)
                if found:
                    self.sensitive_data.extend(found)
            except Exception as e:
                LOG.debug("Parser error for %s: %s", url, e)

            # Fuzzer heuristics: check response for signs
            try:
                payload = data or {}
                vulns = self.fuzzer.check_vulnerabilities(resp, url, method.upper(), payload)
                if vulns:
                    self.vulnerabilities.extend(vulns)
                    for v in vulns:
                        # print immediate findings in report style
                        try:
                            self.reporter.print_status(f"Found {v.get('type')} at {v.get('url')} severity={v.get('severity')}", "vuln")
                        except Exception:
                            LOG.info("Found %s at %s", v.get("type"), v.get("url"))
            except Exception as e:
                LOG.debug("Fuzzer check error for %s: %s", url, e)

            return resp

        except Exception as e:
            LOG.debug("test_endpoint exception for %s: %s", url, e)
            return None

    def run_parallel(self, items: Iterable[Tuple[str, str, Optional[Any]]]) -> List[Optional[requests.Response]]:
        """
        Run test_endpoint in parallel. Prefer project-provided parallel_map if available.
        """
        items_list = list(items)
        if PARALLEL_AVAILABLE:
            LOG.info("Using provided parallel_map for parallel execution.")
            try:
                return parallel_map(self.test_endpoint, items_list, workers=self.workers)
            except Exception as e:
                LOG.warning("parallel_map failed, falling back to ThreadPoolExecutor: %s", e)

        LOG.info("Running ThreadPoolExecutor with %d workers", self.workers)
        results: List[Optional[requests.Response]] = []
        with ThreadPoolExecutor(max_workers=self.workers) as ex:
            futures = {ex.submit(self.test_endpoint, it): it for it in items_list}
            for fut in as_completed(futures):
                try:
                    results.append(fut.result())
                except Exception as e:
                    LOG.debug("Worker exception: %s", e)
                    results.append(None)
        return results

    # --------------------
    # Post-scan & reporting
    # --------------------
    def orchestrate(self):
        LOG.info("Starting advanced scan on: %s", self.base_url)
        try:
            # 1. Crawler
            self.discover_with_crawler()

            # 2. Swagger & GraphQL discovery -> extra items
            extra_items = []
            if SWAGGER_AVAILABLE:
                extra_items.extend(self.discover_with_swagger())
            if GRAPHQL_AVAILABLE:
                extra_items.extend(self.discover_with_graphql())

            # 3. Build test items
            items = self.build_test_items()
            # add extras (they are already normalized tuples)
            for it in extra_items:
                # accept (method,url) or (method,url,data)
                if isinstance(it, tuple):
                    if len(it) == 2:
                        items.append((it[0].upper(), self.safe_url(it[1]), None))
                    elif len(it) >= 3:
                        items.append((it[0].upper(), self.safe_url(it[1]), it[2]))
                else:
                    LOG.debug("Unexpected extra item format: %s", it)

            # final dedupe
            final_items = []
            seen = set()
            for m, u, d in items:
                key = (m.upper(), u, json.dumps(d, sort_keys=True) if d is not None else "")
                if key not in seen:
                    seen.add(key)
                    final_items.append((m.upper(), u, d))

            LOG.info("Prepared %d unique test items.", len(final_items))

            # 4. Run in parallel with rate limiting
            start = time.time()
            results = self.run_parallel(final_items)
            duration = time.time() - start
            LOG.info("Active test tasks completed in %.2f seconds", duration)

            # 5. Auth/CORS/JWT tests (best-effort)
            try:
                auth_vulns = self.auth_tester.test_auth(self.base_url)
                self.vulnerabilities.extend(auth_vulns or [])
            except Exception as e:
                LOG.debug("Auth tests failed: %s", e)

            try:
                cors_targets = [it[1] for it in final_items if it]
                cors_vulns = self.auth_tester.test_cors(self.base_url, cors_targets)
                self.vulnerabilities.extend(cors_vulns or [])
            except Exception as e:
                LOG.debug("CORS tests failed: %s", e)

            try:
                jwt_tokens = self.parser.get_jwt_tokens()
                jwt_vulns = self.auth_tester.test_jwt_vulnerabilities(jwt_tokens)
                self.vulnerabilities.extend(jwt_vulns or [])
            except Exception as e:
                LOG.debug("JWT tests failed: %s", e)

            # 6. Deduplicate vulnerabilities quickly
            unique_vulns = []
            seen_v = set()
            for v in self.vulnerabilities:
                key = (v.get("type"), v.get("url"), v.get("evidence"))
                if key not in seen_v:
                    seen_v.add(key)
                    unique_vulns.append(v)
            self.vulnerabilities = unique_vulns

            # 7. Final report
            try:
                self.reporter.generate_report(self.vulnerabilities, self.parser.get_sensitive_data())
            except Exception as e:
                LOG.error("Report generation failed: %s", e)

        except Exception as e:
            LOG.exception("Top-level orchestrate failure: %s", e)

    # convenience runner
    @classmethod
    def run_from_cli(cls, argv: Optional[List[str]] = None):
        if argv is None:
            argv = sys.argv[1:]
        if not argv:
            print("Usage: python main_orchestrator.py https://target.example.com")
            sys.exit(1)
        target = argv[0]
        if not target.startswith(("http://", "https://")):
            target = "http://" + target
        orch = cls(target, workers=20, rate_per_sec=40.0)
        orch.orchestrate()


if __name__ == "__main__":
    MainOrchestrator.run_from_cli()
