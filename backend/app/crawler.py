# crawler.py

import requests
import re
import json
import base64
import random
import string
import hashlib
from urllib.parse import urljoin
from difflib import SequenceMatcher
from typing import Dict, Any, Tuple, List, Optional


# ==============================
#   COLORS CLASS
# ==============================

class Colors:
    BLUE = '\033[94m'
    GREEN = '\033[92m'
    YELLOW = '\033[93m'
    RED = '\033[91m'
    PURPLE = '\033[95m'
    CYAN = '\033[96m'
    BOLD = '\033[1m'
    END = '\033[0m'


# ==============================
#   UTILITY FUNCTIONS
# ==============================

def random_path() -> str:
    """Generate a random fake path for baseline 404 comparison."""
    return "/.notfound-" + "".join(random.choices(string.ascii_letters + string.digits, k=16))


def text_similarity(a: str, b: str) -> float:
    """Compute normalized similarity between two texts."""
    if not a or not b:
        return 0.0
    return SequenceMatcher(None, a, b).ratio()


# ==============================
#   MAIN CRAWLER CLASS
# ==============================

class Crawler:
    def __init__(self, session: requests.Session):
        self.session = session
        self.discovered_endpoints = set()

    def print_status(self, message: str, status: str = "info") -> None:
        """Print colored status messages."""
        color_map = {
            "info": Colors.BLUE,
            "success": Colors.GREEN,
            "warning": Colors.YELLOW,
            "error": Colors.RED,
            "vuln": f"{Colors.RED}{Colors.BOLD}",
            "advanced": Colors.PURPLE,
            "data": Colors.CYAN
        }
        prefix_map = {
            "info": "[+]",
            "success": "[+]",
            "warning": "[!]",
            "error": "[!]",
            "vuln": "[VULN]",
            "advanced": "[*]",
            "data": "[$]"
        }

        color = color_map.get(status, Colors.BLUE)
        prefix = prefix_map.get(status, "[+]")
        print(f"{color}{prefix} {message}{Colors.END}")

    def find_endpoints(self, base_url: str) -> List[str]:
        """Try to discover potential API endpoints using multiple heuristics."""
        self.print_status(f"Discovering endpoints for {base_url}", "info")
        discovered = []

        # Common static paths
        common_endpoints = [
            "/api/users", "/api/products", "/api/auth", "/api/login",
            "/api/admin", "/api/config", "/api/health", "/api/v1/users",
            "/user", "/admin", "/login", "/register", "/api", "/swagger",
            "/redoc", "/openapi", "/graphql", "/users", "/posts", "/comments",
            "/v1/users", "/v2/users", "/v1/auth", "/v2/auth", "/v1/admin", "/v2/admin",
            "/api/v1/login", "/api/v2/login", "/api/v1/register", "/api/v2/register",
            "/oauth/token", "/oauth/authorize", "/.well-known/openid-configuration",
            "/actuator", "/actuator/health", "/metrics", "/debug", "/console",
            "/phpmyadmin", "/adminer", "/wp-admin", "/wp-json", "/_api", "/_admin",
            "/_console", "/_debug", "/_phpinfo", "/info.php", "/test.php",
            "/backup", "/backups", "/db", "/database", "/config", "/configuration",
            "/env", "/environment", "/logs", "/api-docs", "/swagger-ui", "/swagger.json",
            "/graphiql", "/voyager", "/altair", "/playground"
        ]

        # Extensions to probe
        extensions = [
            ".json", ".xml", ".yaml", ".yml", ".php", ".asp", ".aspx", ".jsp",
            ".txt", ".bak", ".old", ".backup"
        ]

        # Dynamic ID-based patterns
        api_patterns = [
            "/api/{id}", "/users/{id}", "/products/{id}",
            "/v1/{resource}", "/v2/{resource}",
            "/{version}/users", "/{version}/products"
        ]
        test_ids = ["1", "123", "test", "admin", "user", "guest"]

        # --- Check static endpoints ---
        for endpoint in common_endpoints:
            test_url = urljoin(base_url, endpoint)
            if self._check_endpoint(test_url, discovered):
                continue

        # --- Check extension-based endpoints ---
        for ext in extensions:
            test_url = urljoin(base_url, f"/api{ext}")
            self._check_endpoint(test_url, discovered)

        # --- Check pattern-based endpoints ---
        for pattern in api_patterns:
            for test_id in test_ids:
                test_url = urljoin(
                    base_url,
                    pattern.replace("{id}", test_id)
                           .replace("{resource}", "test")
                           .replace("{version}", "v1")
                )
                self._check_endpoint(test_url, discovered)

        return discovered

    def _check_endpoint(self, url: str, discovered: List[str]) -> bool:
        """Helper to test a single endpoint."""
        try:
            response = self.session.get(url, timeout=5)
            if response.status_code < 400:
                discovered.append(url)
                self.discovered_endpoints.add(url)
                self.print_status(f"Found endpoint: {url}", "success")
                return True
        except requests.RequestException:
            pass
        return False

    def get_discovered_endpoints(self) -> List[str]:
        """Return all discovered endpoints."""
        return list(self.discovered_endpoints)


# ==============================
#   ENDPOINT VALIDATION
# ==============================

def is_endpoint_alive(session: requests.Session, url: str, timeout: int = 8, similarity_threshold: float = 0.90) -> Tuple[bool, Dict[str, Any]]:
    """
    Determine if an endpoint likely exists using heuristic checks.
    Returns (exists: bool, info: dict)
    """
    info = {
        "url": url,
        "status": None,
        "final_url": None,
        "content_type": None,
        "content_length": None,
        "reason": [],
        "similarity": None
    }

    try:
        # 1️⃣ HEAD request first
        try:
            head = session.head(url, allow_redirects=True, timeout=timeout)
            info.update({
                "status": head.status_code,
                "final_url": head.url,
                "content_type": head.headers.get("Content-Type", ""),
                "content_length": int(head.headers.get("Content-Length", 0) or 0)
            })
        except requests.RequestException:
            head = None

        # 2️⃣ Fall back to GET if needed
        if not head or head.status_code >= 400:
            resp = session.get(url, allow_redirects=True, timeout=timeout)
        else:
            resp = session.get(url, allow_redirects=True, timeout=timeout)

        info.update({
            "status": resp.status_code,
            "final_url": resp.url,
            "content_type": resp.headers.get("Content-Type", "")
        })
        body = resp.text or ""

        code = info["status"]
        if code is None:
            return False, {**info, "reason": ["No response"]}

        # Status code logic
        if 200 <= code < 300:
            info["reason"].append(f"Status {code} (OK)")
            likely_present = True
        elif 300 <= code < 400:
            info["reason"].append(f"Redirected ({code})")
            likely_present = True
        elif code in (401, 403, 429):
            info["reason"].append(f"Protected or rate-limited ({code})")
            likely_present = True
        elif code in (404, 410):
            info["reason"].append(f"Not found ({code})")
            return False, info
        else:
            info["reason"].append(f"Server error or unusual code ({code})")
            likely_present = True

        # 3️⃣ Baseline catch-all detection
        if body:
            try:
                rand_url = urljoin(url, random_path())
                bresp = session.get(rand_url, allow_redirects=True, timeout=timeout)
                sim = text_similarity(body, bresp.text or "")
                info["similarity"] = sim
                if sim >= similarity_threshold:
                    info["reason"].append(f"Similar to baseline (sim={sim:.3f}) → likely catch-all")
                    return False, info
            except requests.RequestException:
                pass

        # 4️⃣ Content-type + keyword heuristics
        ct = info["content_type"] or ""
        if "application/json" in ct or ct.endswith("+json"):
            info["reason"].append("Content-Type indicates JSON API")
            likely_present = True

        lower_body = body.lower()
        if any(k in lower_body for k in ("openapi", "swagger", "\"paths\"", "\"components\"")):
            info["reason"].append("Swagger/OpenAPI detected")
            likely_present = True

        return bool(likely_present), info

    except Exception as e:
        info["reason"].append(f"Exception: {e}")
        return False, info
