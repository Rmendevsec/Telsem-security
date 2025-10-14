# swagger_discovery.py

import requests
from urllib.parse import urljoin
from typing import List, Tuple, Optional, Dict, Any


def fetch_swagger_json(base_url: str, session: requests.Session, paths: Optional[List[str]] = None) -> Tuple[List[Tuple[str, str]], Optional[Dict[str, Any]]]:
    """
    Try common locations for OpenAPI/Swagger files and return parsed JSON.

    Args:
        base_url: The base URL of the target website or API.
        session: An existing requests.Session object for connection reuse.
        paths: Optional list of additional candidate Swagger/OpenAPI paths.

    Returns:
        A tuple containing:
            - A list of (HTTP_METHOD, FULL_URL) tuples representing endpoints.
            - The raw OpenAPI/Swagger spec as a dictionary if found, otherwise None.
    """
    default_candidates = [
        "/swagger.json",
        "/openapi.json",
        "/v2/api-docs",
        "/swagger/v1/swagger.json",
        "/api-docs"
    ]
    candidates = paths or default_candidates

    endpoints = []

    for candidate in candidates:
        url = urljoin(base_url, candidate)
        try:
            resp = session.get(url, timeout=6)
            if resp.status_code != 200:
                continue

            try:
                spec = resp.json()
            except ValueError:
                continue

            paths_data = spec.get("paths", {})
            for path, methods in paths_data.items():
                for method in methods.keys():
                    full_path = urljoin(base_url, path.lstrip("/"))
                    endpoints.append((method.upper(), full_path))

            return endpoints, spec  # Return immediately on first valid spec found

        except requests.RequestException:
            continue

    return endpoints, None


def extract_examples_from_schema(spec: Optional[Dict[str, Any]]) -> List[Tuple[str, str, Optional[Dict[str, Any]]]]:
    """
    Extract example request payloads from an OpenAPI/Swagger specification.

    Args:
        spec: The parsed OpenAPI/Swagger specification.

    Returns:
        A list of tuples (HTTP_METHOD, PATH, EXAMPLE_BODY).
    """
    if not spec:
        return []

    examples = []

    for path, methods in spec.get("paths", {}).items():
        for method, meta in methods.items():
            example_body = None

            request_body = meta.get("requestBody", {})
            content = request_body.get("content", {})
            app_json = content.get("application/json", {})

            if "example" in app_json:
                example_body = app_json["example"]
            elif "examples" in app_json:
                examples_dict = app_json["examples"]
                first_example = next(iter(examples_dict.values()), {})
                example_body = first_example.get("value") or first_example.get("example")

            examples.append((method.upper(), path, example_body))

    return examples
