

from __future__ import print_function  # makes print() work in both Python 2 and 3
import re
import csv
import json
import hashlib
import argparse
from pathlib import Path
from datetime import datetime

# Optional libraries
try:
    import paramiko
except ImportError:
    paramiko = None

# -------------------- Flexible Lease Parser --------------------
def parse_dhcpd_leases_text_flexible(text):
    leases = {}
    blocks = []
    lines = text.splitlines()
    buffer = []
    brace_count = 0
    ip = None
    for line in lines:
        line_strip = line.strip()
        if line_strip.startswith("lease"):
            parts = line_strip.split()
            if len(parts) >= 2:
                ip = parts[1]
        if "{" in line:
            brace_count += line.count("{")
        if "}" in line:
            brace_count -= line.count("}")
        buffer.append(line)
        if brace_count == 0 and buffer:
            if ip:
                blocks.append((ip, "\n".join(buffer)))
            buffer = []
            ip = None

    for ip, body in blocks:
        lease = {"ip": ip, "mac": None, "hostname": None, "starts": None, "ends": None, "binding_state": None}
        try:
            m = re.search(r'hardware\s+ethernet\s+([0-9a-f:]+);', body, re.I)
            if m:
                lease["mac"] = m.group(1).lower()
            m = re.search(r'client-hostname\s+"([^"]+)";', body, re.I)
            if m:
                lease["hostname"] = m.group(1)
            m = re.search(r'starts\s+\d*\s*([^\;]+);', body, re.I)
            if m:
                lease["starts"] = m.group(1).strip()
            m = re.search(r'ends\s+\d*\s*([^\;]+);', body, re.I)
            if m:
                lease["ends"] = m.group(1).strip()
            m = re.search(r'binding\s+state\s+(\w+);', body, re.I)
            if m:
                lease["binding_state"] = m.group(1).lower()
        except Exception as e:
            print("[parser] warning: failed to parse lease %s: %s" % (ip, e))
        leases[ip] = lease
    return leases

# -------------------- CSV Parser --------------------
def parse_dhcp_csv(path):
    path = Path(path)
    leases = {}
    with path.open(newline='', encoding='utf-8', errors='ignore') as fh:
        reader = csv.DictReader(fh)
        headers = {h.lower(): h for h in reader.fieldnames if h}
        for row in reader:
            ip = None
            for candidate in ("ip", "address", "ipv4", "ip_address"):
                if candidate in headers:
                    ip = (row[headers[candidate]] or "").strip()
                    break
            if not ip:
                for h in reader.fieldnames:
                    val = (row.get(h) or "").strip()
                    if val and re.match(r'^[0-9]+(?:\.[0-9]+){3}$', val):
                        ip = val
                        break
            if not ip:
                continue
            mac = None
            for candidate in ("mac", "mac_address", "hardware_ethernet"):
                if candidate in headers:
                    mac = (row[headers[candidate]] or "").strip().lower() or None
                    break
            hostname = None
            for candidate in ("hostname", "client_hostname", "client-hostname", "name"):
                if candidate in headers:
                    hostname = (row[headers[candidate]] or "").strip() or None
                    break
            starts = ends = None
            for candidate in ("starts", "lease_start", "start"):
                if candidate in headers:
                    starts = (row[headers[candidate]] or "").strip() or None
                    break
            for candidate in ("ends", "lease_end", "end"):
                if candidate in headers:
                    ends = (row[headers[candidate]] or "").strip() or None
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

# -------------------- SSH Fetch --------------------
def fetch_leases_over_ssh(servers_json):
    if paramiko is None:
        print("[ssh] paramiko not installed; skipping SSH fetch.")
        return None
    try:
        servers = json.loads(Path(servers_json).read_text(encoding='utf-8'))
    except Exception as e:
        print("[ssh] failed to read/parse servers JSON: %s" % e)
        return None
    for s in servers:
        host = s.get("host")
        user = s.get("user", "root")
        key = s.get("key")
        password = s.get("password")
        lease_path = s.get("lease_path", "/var/lib/dhcp/dhcpd.leases")
        print("[ssh] trying %s@%s:%s" % (user, host, lease_path))
        try:
            ssh = paramiko.SSHClient()
            ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
            if key and Path(key).exists():
                pkey = paramiko.RSAKey.from_private_key_file(key)
                ssh.connect(hostname=host, username=user, pkey=pkey, timeout=10)
            else:
                ssh.connect(hostname=host, username=user, password=password, timeout=10)
            sftp = ssh.open_sftp()
            with sftp.open(lease_path, "r") as fh:
                data = fh.read().decode('utf-8', errors='ignore')
            sftp.close()
            ssh.close()
            print("[ssh] fetched leases from %s" % host)
            return data
        except Exception as e:
            print("[ssh] failed to fetch from %s: %s" % (host, e))
    return None

# -------------------- Domain Asset Discovery --------------------
def discover_assets_by_domain(domain):
    import socket
    print("[discover] discovering assets for domain: %s" % domain)
    subdomains = ["www", "mail", "ftp", "api", "vpn", "dev", "test", "ns1", "ns2", "portal", "intranet", "crm"]
    assets = {}
    for sub in subdomains:
        full_domain = "%s.%s" % (sub, domain)
        try:
            ip = socket.gethostbyname(full_domain)
            assets[ip] = {
                "ip": ip,
                "mac": None,
                "hostname": full_domain,
                "starts": None,
                "ends": None,
                "binding_state": "domain_asset",
                "source": "DNS"
            }
            print("[discover] found %s -> %s" % (full_domain, ip))
        except Exception:
            pass
    try:
        ip = socket.gethostbyname(domain)
        assets[ip] = {
            "ip": ip,
            "mac": None,
            "hostname": domain,
            "starts": None,
            "ends": None,
            "binding_state": "domain_root",
            "source": "DNS"
        }
        print("[discover] found main domain %s -> %s" % (domain, ip))
    except Exception:
        pass
    print("[discover] total assets found: %d" % len(assets))
    return assets

# -------------------- Merge + write --------------------
def normalize_leases(dhcp_leases, csv_leases):
    merged = {ip: dict(rec) for ip, rec in dhcp_leases.items()}
    for ip, rec in csv_leases.items():
        if ip not in merged:
            merged[ip] = dict(rec)
        else:
            for k, v in rec.items():
                if v:
                    merged[ip][k] = v
    ts = datetime.utcnow().isoformat() + "Z"
    for ip, rec in merged.items():
        rec.setdefault("first_seen", ts)
        rec["last_seen"] = ts
    return merged

def write_json_and_hash(data, out_path, pretty=True):
    out_path = Path(out_path)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    s = json.dumps(list(data.values()), indent=2 if pretty else None, ensure_ascii=False)
    out_path.write_text(s, encoding='utf-8')
    digest = hashlib.sha256(s.encode('utf-8')).hexdigest()
    (out_path.parent / (out_path.name + '.sha256')).write_text(digest, encoding='utf-8')
    return out_path, digest

# -------------------- Orchestration --------------------
def collect_leases(leases_path=None, csv_path=None, ssh_servers=None, discover_domain=None):
    dhcp_leases = {}
    csv_leases = {}

    if leases_path:
        try:
            text = Path(leases_path).read_text(encoding='utf-8', errors='ignore')
            dhcp_leases = parse_dhcpd_leases_text_flexible(text)
            print("[collect] parsed %d leases from file %s" % (len(dhcp_leases), leases_path))
        except Exception as e:
            print("[collect] failed to read leases file %s: %s" % (leases_path, e))

    if csv_path:
        try:
            csv_leases = parse_dhcp_csv(csv_path)
            print("[collect] parsed %d leases from CSV %s" % (len(csv_leases), csv_path))
        except Exception as e:
            print("[collect] failed to parse CSV %s: %s" % (csv_path, e))

    if dhcp_leases or csv_leases:
        return normalize_leases(dhcp_leases, csv_leases)

    if ssh_servers:
        data = fetch_leases_over_ssh(ssh_servers)
        if data:
            try:
                dhcp_leases = parse_dhcpd_leases_text_flexible(data)
                print("[collect] parsed %d leases fetched via SSH" % len(dhcp_leases))
                return normalize_leases(dhcp_leases, {})
            except Exception as e:
                print("[collect] failed to parse leases fetched via SSH: %s" % e)

    if discover_domain:
        discovered = discover_assets_by_domain(discover_domain)
        if discovered:
            return normalize_leases(discovered, {})

    print("[collect] no leases or assets found via any method.")
    return {}

def main(args):
    leases = collect_leases(
        leases_path=args.leases,
        csv_path=args.csv,
        ssh_servers=args.ssh_servers,
        discover_domain=args.discover_domain
    )
    if not leases:
        print("[main] no leases collected; exiting")
        return 2
    out, digest = write_json_and_hash(leases, args.out, pretty=(not args.compact))
    print("[main] wrote %s (sha256: %s)" % (out, digest))
    return 0

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Network asset discovery + DHCP scanner")
    parser.add_argument('--leases', help='Path to dhcpd.leases file')
    parser.add_argument('--csv', help='Path to DHCP CSV file')
    parser.add_argument('--ssh-servers', help='Path to JSON describing SSH servers')
    parser.add_argument('--discover-domain', help='Discover assets by domain')
    parser.add_argument('--out', help='Output JSON path', default='leases.json')
    parser.add_argument('--compact', action='store_true', help='Write compact JSON')
    args = parser.parse_args()
    exit(main(args))
