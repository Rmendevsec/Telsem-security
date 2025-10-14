#!/usr/bin/env python3
# leases_tool.py
from __future__ import annotations

import re
import csv
import json
import hashlib
import argparse
import logging
import tempfile
from pathlib import Path
from datetime import datetime, timezone
from typing import Dict, Any, Optional, Tuple

# Optional import for SSH fetching
try:
    import paramiko  # type: ignore
except Exception:
    paramiko = None


LOG = logging.getLogger("leases_tool")


# --------------------
# Utilities
# --------------------
ISO_NOW = lambda: datetime.now(timezone.utc).isoformat()

_LEASE_BLOCK_RE = re.compile(r'\blease\s+([0-9a-fA-F:.]+)\s*\{', re.I)
_HARDWARE_RE = re.compile(r'hardware\s+ethernet\s+([0-9a-f:]+)\s*;', re.I)
_CLIENT_HOSTNAME_RE = re.compile(r'client-hostname\s+"([^"]+)"\s*;', re.I)
_STARTS_RE = re.compile(r'starts\s+\d*\s*([^;]+)\s*;', re.I)
_ENDS_RE = re.compile(r'ends\s+\d*\s*([^;]+)\s*;', re.I)
_BINDING_RE = re.compile(r'binding\s+state\s+(\w+)\s*;', re.I)


def read_text_safe(path: Path) -> str:
    """Read text file with fallbacks for encoding/IO errors."""
    try:
        return path.read_text(encoding="utf-8", errors="ignore")
    except Exception as e:
        LOG.debug("read_text_safe: failed to read %s: %s", path, e)
        with path.open("rb") as fh:
            raw = fh.read()
            # fallback to latin-1 to avoid decode errors
            return raw.decode("latin-1", errors="ignore")


def atomic_write(path: Path, data: str, mode: str = "w", encoding: str = "utf-8") -> None:
    """Atomically write data to `path` using a temporary file + rename."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode=mode, encoding=encoding, delete=False, dir=str(path.parent)) as tf:
        tf.write(data)
        tmp = Path(tf.name)
    tmp.replace(path)


# --------------------
# DHCPD leases parser (flexible)
# --------------------
def parse_dhcpd_leases_text_flexible(text: str) -> Dict[str, Dict[str, Optional[str]]]:
    """
    Parse ISC dhcpd.leases-like text into a mapping keyed by IP.

    Returns dict[ip] = {"ip", "mac", "hostname", "starts", "ends", "binding_state"}
    """
    leases: Dict[str, Dict[str, Optional[str]]] = {}
    lines = text.splitlines()
    buffer: list[str] = []
    brace_count = 0
    current_ip: Optional[str] = None
    blocks: list[tuple[str, str]] = []

    for line in lines:
        s = line.strip()

        # detect start of a lease block
        m = _LEASE_BLOCK_RE.match(s)
        if m:
            current_ip = m.group(1)
        # track braces to find block boundaries
        brace_count += s.count("{") - s.count("}")
        buffer.append(line)

        if brace_count == 0 and buffer:
            if current_ip:
                blocks.append((current_ip, "\n".join(buffer)))
            buffer = []
            current_ip = None

    # extract fields per block
    for ip, body in blocks:
        lease = {
            "ip": ip,
            "mac": None,
            "hostname": None,
            "starts": None,
            "ends": None,
            "binding_state": None,
        }
        try:
            m = _HARDWARE_RE.search(body)
            if m:
                lease["mac"] = m.group(1).lower()

            m = _CLIENT_HOSTNAME_RE.search(body)
            if m:
                lease["hostname"] = m.group(1)

            m = _STARTS_RE.search(body)
            if m:
                lease["starts"] = m.group(1).strip()

            m = _ENDS_RE.search(body)
            if m:
                lease["ends"] = m.group(1).strip()

            m = _BINDING_RE.search(body)
            if m:
                lease["binding_state"] = m.group(1).lower()

        except Exception as e:
            LOG.warning("failed to parse lease %s: %s", ip, e)

        leases[ip] = lease

    return leases


# --------------------
# CSV parser (flexible)
# --------------------
def parse_dhcp_csv(path: str | Path) -> Dict[str, Dict[str, Optional[str]]]:
    """
    Parse a DHCP CSV file into the standard lease dict structure.

    The parser is tolerant of different header names and encodings.
    """
    p = Path(path)
    text = read_text_safe(p)

    # Use csv module on a StringIO wrapper to be robust across formats
    import io
    fh = io.StringIO(text)

    leases: Dict[str, Dict[str, Optional[str]]] = {}
    reader = csv.DictReader(fh)

    if not reader.fieldnames:
        LOG.debug("CSV parser: no headers found in %s", path)
        return leases

    headers = {h.lower(): h for h in reader.fieldnames if h}

    for row in reader:
        row = {k: (v.strip() if isinstance(v, str) else v) for k, v in row.items() if k is not None}
        ip = None
        for candidate in ("ip", "address", "ipv4", "ip_address"):
            if candidate in headers:
                ip = row.get(headers[candidate]) or ""
                ip = ip.strip()
                break
        if not ip:
            # Try to find a column that looks like an IPv4 address
            for h in reader.fieldnames:
                v = (row.get(h) or "").strip()
                if re.match(r'^[0-9]+(?:\.[0-9]+){3}$', v):
                    ip = v
                    break
        if not ip:
            continue

        mac = None
        for candidate in ("mac", "mac_address", "hardware_ethernet"):
            if candidate in headers:
                mac = (row.get(headers[candidate]) or "").strip().lower() or None
                break

        hostname = None
        for candidate in ("hostname", "client_hostname", "client-hostname", "name"):
            if candidate in headers:
                hostname = (row.get(headers[candidate]) or "").strip() or None
                break

        starts = None
        for candidate in ("starts", "lease_start", "start"):
            if candidate in headers:
                starts = (row.get(headers[candidate]) or "").strip() or None
                break

        ends = None
        for candidate in ("ends", "lease_end", "end"):
            if candidate in headers:
                ends = (row.get(headers[candidate]) or "").strip() or None
                break

        leases[ip] = {
            "ip": ip,
            "mac": mac,
            "hostname": hostname,
            "starts": starts,
            "ends": ends,
            "binding_state": None
        }

    return leases


# --------------------
# SSH Fetch
# --------------------
def fetch_leases_over_ssh(servers_json: str) -> Optional[str]:
    """
    Read JSON file describing SSH servers and attempt to fetch the lease file via SFTP.
    JSON format: [{"host":"1.2.3.4", "user":"root", "key":"/path/to/key", "password":"pw", "lease_path":"/var/lib/dhcp/dhcpd.leases"}, ...]
    """
    if paramiko is None:
        LOG.warning("paramiko not installed; skipping SSH fetch.")
        return None

    sfile = Path(servers_json)
    try:
        servers = json.loads(read_text_safe(sfile))
    except Exception as e:
        LOG.error("failed to read/parse servers JSON: %s", e)
        return None

    for s in servers:
        host = s.get("host")
        if not host:
            continue
        user = s.get("user", "root")
        key = s.get("key")
        password = s.get("password")
        lease_path = s.get("lease_path", "/var/lib/dhcp/dhcpd.leases")

        LOG.info("trying SSH %s@%s:%s", user, host, lease_path)
        try:
            ssh = paramiko.SSHClient()
            ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
            if key and Path(key).exists():
                pkey = paramiko.RSAKey.from_private_key_file(key)
                ssh.connect(hostname=host, username=user, pkey=pkey, timeout=10)
            else:
                ssh.connect(hostname=host, username=user, password=password, timeout=10)
            sftp = ssh.open_sftp()
            with sftp.open(lease_path, "rb") as fh:
                data = fh.read()
                try:
                    text = data.decode("utf-8", errors="ignore")
                except Exception:
                    text = data.decode("latin-1", errors="ignore")
            sftp.close()
            ssh.close()
            LOG.info("fetched leases from %s", host)
            return text
        except Exception as e:
            LOG.warning("failed to fetch from %s: %s", host, e)
            continue

    return None


# --------------------
# Domain asset discovery (simple)
# --------------------
def discover_assets_by_domain(domain: str) -> Dict[str, Dict[str, Any]]:
    """
    Very lightweight domain asset discovery using basic DNS A record lookups for common subdomains.
    Returns a mapping keyed by IP (so duplicates are grouped).
    """
    import socket
    LOG.info("discovering assets for domain: %s", domain)
    subdomains = ["www", "mail", "ftp", "api", "vpn", "dev", "test", "ns1", "ns2", "portal", "intranet", "crm"]
    assets: Dict[str, Dict[str, Any]] = {}

    for sub in subdomains:
        full = f"{sub}.{domain}"
        try:
            ip = socket.gethostbyname(full)
            assets[ip] = {
                "ip": ip,
                "mac": None,
                "hostname": full,
                "starts": None,
                "ends": None,
                "binding_state": "domain_asset",
                "source": "DNS"
            }
            LOG.info("found %s -> %s", full, ip)
        except Exception:
            continue

    # root domain
    try:
        root_ip = socket.gethostbyname(domain)
        assets[root_ip] = {
            "ip": root_ip,
            "mac": None,
            "hostname": domain,
            "starts": None,
            "ends": None,
            "binding_state": "domain_root",
            "source": "DNS"
        }
        LOG.info("found main domain %s -> %s", domain, root_ip)
    except Exception:
        pass

    LOG.info("total assets found: %d", len(assets))
    return assets


# --------------------
# Merge + write
# --------------------
def normalize_leases(dhcp_leases: Dict[str, Dict[str, Any]], csv_leases: Dict[str, Dict[str, Any]]) -> Dict[str, Dict[str, Any]]:
    """
    Merge two lease dictionaries. Values present in csv_leases override empty values from dhcp_leases.
    Adds first_seen/last_seen timestamps (UTC ISO8601).
    """
    merged: Dict[str, Dict[str, Any]] = {ip: dict(rec) for ip, rec in dhcp_leases.items()}
    for ip, rec in csv_leases.items():
        if ip not in merged:
            merged[ip] = dict(rec)
        else:
            for k, v in rec.items():
                if v:
                    merged[ip][k] = v

    ts = ISO_NOW()
    for ip, rec in merged.items():
        rec.setdefault("first_seen", ts)
        rec["last_seen"] = ts
    return merged


def write_json_and_hash(data: Dict[str, Dict[str, Any]], out_path: str | Path, pretty: bool = True) -> Tuple[Path, str]:
    """
    Write leases to JSON file (list of records) and write SHA256 digest to sibling file.
    Returns (out_path, digest).
    """
    out_path = Path(out_path)
    arr = list(data.values())
    s = json.dumps(arr, indent=2 if pretty else None, ensure_ascii=False)
    atomic_write(out_path, s, mode="w", encoding="utf-8")
    digest = hashlib.sha256(s.encode("utf-8")).hexdigest()
    (out_path.parent / (out_path.name + ".sha256")).write_text(digest, encoding="utf-8")
    return out_path, digest


# --------------------
# Orchestration
# --------------------
def collect_leases(leases_path: Optional[str] = None, csv_path: Optional[str] = None, ssh_servers: Optional[str] = None, discover_domain: Optional[str] = None) -> Dict[str, Dict[str, Any]]:
    dhcp_leases: Dict[str, Dict[str, Any]] = {}
    csv_leases: Dict[str, Dict[str, Any]] = {}

    if leases_path:
        try:
            text = read_text_safe(Path(leases_path))
            dhcp_leases = parse_dhcpd_leases_text_flexible(text)
            LOG.info("parsed %d leases from file %s", len(dhcp_leases), leases_path)
        except Exception as e:
            LOG.error("failed to read leases file %s: %s", leases_path, e)

    if csv_path:
        try:
            csv_leases = parse_dhcp_csv(csv_path)
            LOG.info("parsed %d leases from CSV %s", len(csv_leases), csv_path)
        except Exception as e:
            LOG.error("failed to parse CSV %s: %s", csv_path, e)

    # If we have data from either source, merge & return
    if dhcp_leases or csv_leases:
        return normalize_leases(dhcp_leases, csv_leases)

    # Try SSH fetch if configured
    if ssh_servers:
        data = fetch_leases_over_ssh(ssh_servers)
        if data:
            try:
                dhcp_leases = parse_dhcpd_leases_text_flexible(data)
                LOG.info("parsed %d leases fetched via SSH", len(dhcp_leases))
                return normalize_leases(dhcp_leases, {})
            except Exception as e:
                LOG.error("failed to parse leases fetched via SSH: %s", e)

    # Try domain discovery as fallback
    if discover_domain:
        discovered = discover_assets_by_domain(discover_domain)
        if discovered:
            return normalize_leases(discovered, {})

    LOG.warning("no leases or assets found via any method")
    return {}


# --------------------
# CLI
# --------------------
def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="Network asset discovery + DHCP scanner")
    p.add_argument("--leases", help="Path to dhcpd.leases file")
    p.add_argument("--csv", help="Path to DHCP CSV file")
    p.add_argument("--ssh-servers", help="Path to JSON describing SSH servers")
    p.add_argument("--discover-domain", help="Discover assets by domain")
    p.add_argument("--out", help="Output JSON path", default="leases.json")
    p.add_argument("--compact", action="store_true", help="Write compact JSON")
    p.add_argument("--verbose", "-v", action="store_true", help="Verbose logging")
    return p


def main(argv: Optional[list[str]] = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    # configure logging
    handler = logging.StreamHandler()
    fmt = "%(asctime)s %(levelname)s %(message)s"
    handler.setFormatter(logging.Formatter(fmt, datefmt="%Y-%m-%dT%H:%M:%S"))
    LOG.addHandler(handler)
    LOG.setLevel(logging.DEBUG if args.verbose else logging.INFO)

    leases = collect_leases(
        leases_path=args.leases,
        csv_path=args.csv,
        ssh_servers=args.ssh_servers,
        discover_domain=args.discover_domain,
    )

    if not leases:
        LOG.error("no leases collected; exiting")
        return 2

    try:
        outpath, digest = write_json_and_hash(leases, args.out, pretty=(not args.compact))
        LOG.info("wrote %s (sha256: %s)", outpath, digest)
        return 0
    except Exception as e:
        LOG.exception("failed to write output: %s", e)
        return 3


if __name__ == "__main__":
    raise SystemExit(main())
