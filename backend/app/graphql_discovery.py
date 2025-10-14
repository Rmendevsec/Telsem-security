# graphql_discovery.py
"""
Improved GraphQL introspection & discovery utilities.

Features:
- Try multiple common endpoints (configurable).
- POST and GET introspection support.
- Detect GraphiQL / Playground UI endpoints.
- Robust error handling and retries.
- Extract queries/mutations with argument names & types.
- Generate simple example queries/mutations (best-effort).
- Type hints and small helper functions.
"""

from typing import Optional, Tuple, Dict, Any, List
from urllib.parse import urljoin
import requests
import time
import logging

LOG = logging.getLogger("graphql_discovery")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

INTROSPECTION_QUERY = """
query IntrospectionQuery {
  __schema {
    queryType { name }
    mutationType { name }
    types {
      name
      kind
      fields {
        name
        args {
          name
          type {
            kind
            name
            ofType {
              kind
              name
              ofType {
                kind
                name
              }
            }
          }
        }
        type {
          kind
          name
        }
      }
    }
  }
}
"""

DEFAULT_ENDPOINTS = ["/graphql", "/v1/graphql", "/api/graphql", "/graphql/"]

def _post_with_retries(session: requests.Session, url: str, json_data: dict, headers: dict,
                       timeout: float, retries: int = 2, backoff: float = 0.5) -> Optional[requests.Response]:
    """POST with simple retry/backoff (returns Response or None)."""
    for attempt in range(retries + 1):
        try:
            resp = session.post(url, json=json_data, headers=headers, timeout=timeout)
            return resp
        except requests.RequestException as e:
            LOG.debug("POST attempt %d to %s failed: %s", attempt + 1, url, e)
            if attempt < retries:
                time.sleep(backoff * (2 ** attempt))
            else:
                return None
    return None

def _get_with_retries(session: requests.Session, url: str, headers: dict, timeout: float,
                      retries: int = 1, backoff: float = 0.3) -> Optional[requests.Response]:
    """GET with retries."""
    for attempt in range(retries + 1):
        try:
            resp = session.get(url, headers=headers, timeout=timeout)
            return resp
        except requests.RequestException as e:
            LOG.debug("GET attempt %d to %s failed: %s", attempt + 1, url, e)
            if attempt < retries:
                time.sleep(backoff * (2 ** attempt))
            else:
                return None
    return None

def introspect_graphql(
    base_url: str,
    session: Optional[requests.Session] = None,
    endpoints: Optional[List[str]] = None,
    headers: Optional[Dict[str, str]] = None,
    timeout: float = 6.0,
    allow_get_fallback: bool = True,
) -> Tuple[Optional[str], Optional[Dict[str, Any]]]:
    """
    Attempt GraphQL introspection on a list of endpoints derived from base_url.
    Returns (endpoint_url, schema_dict) or (None, None).
    """
    session = session or requests.Session()
    headers = headers or {"User-Agent": "graphql-discovery/1.0", "Accept": "application/json"}
    endpoints = endpoints or DEFAULT_ENDPOINTS

    for ep in endpoints:
        url = urljoin(base_url, ep)
        LOG.debug("Trying introspection POST at %s", url)
        resp = _post_with_retries(session, url, {"query": INTROSPECTION_QUERY}, headers, timeout)
        if resp is None:
            LOG.debug("No response for POST to %s", url)
            continue

        # If status 200 and JSON with __schema -> success
        try:
            if resp.status_code == 200:
                data = resp.json()
                if isinstance(data, dict) and "data" in data and data["data"] and "__schema" in data["data"]:
                    LOG.info("Introspection successful (POST) at %s", url)
                    return url, data["data"]["__schema"]
        except ValueError:
            LOG.debug("Non-JSON response from %s", url)

        # Some GraphQL servers require GET for introspection (rare), try GET fallback
        if allow_get_fallback:
            try:
                # Some servers accept ?query=... for GET introspection
                get_url = url + ("?query=" + requests.utils.quote(INTROSPECTION_QUERY))
                gro = _get_with_retries(session, get_url, headers, timeout)
                if gro and gro.status_code == 200:
                    try:
                        gdata = gro.json()
                        if isinstance(gdata, dict) and "data" in gdata and "__schema" in gdata["data"]:
                            LOG.info("Introspection successful (GET) at %s", get_url)
                            return url, gdata["data"]["__schema"]
                    except ValueError:
                        pass
            except Exception:
                pass
    # If not found via common endpoints, try root path detection for GraphiQL/Playground
    for ep in endpoints:
        url = urljoin(base_url, ep)
        LOG.debug("Probing UI at %s", url)
        resp = _get_with_retries(session, url, headers, timeout)
        if resp and resp.status_code == 200:
            text = resp.text.lower()
            if "graphiql" in text or "playground" in text or "graphql playground" in text:
                LOG.info("GraphiQL/Playground detected at %s (UI present) - endpoint might be interactive", url)
                # still return endpoint but no schema
                return url, None
    return None, None

def extract_graphql_operations(schema: Optional[Dict[str, Any]]) -> Dict[str, List[Dict[str, Any]]]:
    """
    Return structured lists of queries and mutations:
    {
      "queries": [ {"name": str, "args": [{"name":str, "type":str}], "return_type": str}, ... ],
      "mutations": [ ... ]
    }
    """
    ops = {"queries": [], "mutations": []}
    if not schema:
        return ops

    types = schema.get("types", []) or []
    # Build a mapping of type names to their definitions for deeper analysis if needed
    type_map = {t.get("name"): t for t in types if t.get("name")}

    for t in types:
        tname = t.get("name")
        if not tname:
            continue
        if tname not in ("Query", "Mutation"):
            continue
        for field in (t.get("fields") or []) :
            fname = field.get("name")
            ftype = _format_type(field.get("type") or {})
            args = []
            for a in (field.get("args") or []):
                aname = a.get("name")
                atype = _format_type(a.get("type") or {})
                args.append({"name": aname, "type": atype})
            entry = {"name": fname, "args": args, "return_type": ftype}
            if tname == "Query":
                ops["queries"].append(entry)
            else:
                ops["mutations"].append(entry)
    return ops

def _format_type(type_obj: Dict[str, Any]) -> str:
    """
    Convert nested GraphQL type object into a human readable string,
    e.g. NON_NULL -> LIST -> NAME => "[Name]!"
    """
    if not type_obj:
        return "UNKNOWN"
    kind = type_obj.get("kind")
    name = type_obj.get("name")
    of = type_obj.get("ofType")
    # recurse for nested types
    if kind == "NON_NULL":
        return _format_type(of) + "!"
    if kind == "LIST":
        inner = _format_type(of)
        return f"[{inner}]"
    return name or kind or "UNKNOWN"

def generate_example_queries(ops: Dict[str, List[Dict[str, Any]]], max_args_sample: int = 3) -> Dict[str, List[str]]:
    """
    Generate simple example GraphQL queries & mutations from discovered operations.
    Returns dict with "queries" and "mutations" lists of example strings.
    This is best-effort and uses simple dummy values based on type hints.
    """
    examples = {"queries": [], "mutations": []}

    def sample_value(arg_type: str):
        # basic heuristics for sample value generation
        if arg_type.endswith("!"):
            arg_type = arg_type[:-1]
        if arg_type.startswith("["):
            return "[]"
        if arg_type.lower().startswith("int") or "int" in arg_type.lower():
            return "1"
        if arg_type.lower().startswith("float") or "double" in arg_type.lower():
            return "1.23"
        if arg_type.lower().startswith("boolean") or arg_type.lower() == "bool":
            return "true"
        return '"example"'

    for q in ops.get("queries", [])[:100]:
        name = q["name"]
        args = q["args"][:max_args_sample]
        if args:
            arg_list = ", ".join(f'{a["name"]}: {sample_value(a["type"])}' for a in args)
            examples["queries"].append(f"{{ {name}({arg_list}) {{ __typename }} }}")
        else:
            examples["queries"].append(f"{{ {name} {{ __typename }} }}")

    for m in ops.get("mutations", [])[:100]:
        name = m["name"]
        args = m["args"][:max_args_sample]
        if args:
            arg_list = ", ".join(f'{a["name"]}: {sample_value(a["type"])}' for a in args)
            examples["mutations"].append(f"mutation {{ {name}({arg_list}) {{ __typename }} }}")
        else:
            examples["mutations"].append(f"mutation {{ {name} {{ __typename }} }}")

    return examples

# ----------------------------
# Convenience wrapper
# ----------------------------
def discover_graphql(base_url: str,
                     session: Optional[requests.Session] = None,
                     endpoints: Optional[List[str]] = None,
                     headers: Optional[Dict[str, str]] = None,
                     timeout: float = 6.0) -> Dict[str, Any]:
    """
    High-level helper that attempts introspection, extracts operations and generates examples.
    Returns a dictionary with discovery results.
    """
    session = session or requests.Session()
    ep, schema = introspect_graphql(base_url, session=session, endpoints=endpoints, headers=headers, timeout=timeout)
    discovery = {"endpoint": ep, "schema": schema, "operations": None, "examples": None}

    if schema:
        ops = extract_graphql_operations(schema)
        discovery["operations"] = ops
        discovery["examples"] = generate_example_queries(ops)
    else:
        discovery["operations"] = {"queries": [], "mutations": []}
        discovery["examples"] = {"queries": [], "mutations": []}

    return discovery

# If used as a script for quick testing:
if __name__ == "__main__":
    import argparse
    p = argparse.ArgumentParser(description="GraphQL introspection / discovery helper")
    p.add_argument("base_url", help="Base URL (e.g. https://example.com/)")
    p.add_argument("--timeout", type=float, default=6.0)
    p.add_argument("--verbose", "-v", action="store_true")
    args = p.parse_args()

    if args.verbose:
        LOG.setLevel(logging.DEBUG)

    res = discover_graphql(args.base_url, timeout=args.timeout)
    print("Endpoint:", res["endpoint"])
    print("Schema present:", bool(res["schema"]))
    print("Discovered queries:", [q["name"] for q in (res["operations"] or {}).get("queries", [])][:20])
    print("Discovered mutations:", [m["name"] for m in (res["operations"] or {}).get("mutations", [])][:20])
    print("\nExample queries:")
    for ex in (res["examples"] or {}).get("queries", [])[:5]:
        print(ex)
    print("\nExample mutations:")
    for ex in (res["examples"] or {}).get("mutations", [])[:5]:
        print(ex)
