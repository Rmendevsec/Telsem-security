import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from models import db, Scan
from service import run_full_scan
import json

import os
import re
import uuid
import json
import jwt
import hashlib
import sqlite3
import subprocess
import threading

import nmap
import requests
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta
from functools import wraps
from concurrent.futures import ThreadPoolExecutor

import dns.resolver
from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from werkzeug.security import generate_password_hash, check_password_hash

# --- App Initialization & Configuration ---
app = Flask(__name__)

# It's highly recommended to use environment variables for secrets in production
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'a-very-secret-key-in-dev')
app.config['JWT_SECRET_KEY'] = os.environ.get('JWT_SECRET_KEY', 'a-jwt-super-secret-key-in-dev')
app.config['DB_PATH'] = 'securityhub.db'

# --- Extensions Initialization ---

# Configure CORS to allow requests from your frontend development server
CORS(app, resources={
    r"/api/*": {
        "origins": ["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:5173"],
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"],
        "supports_credentials": True
    }
})

# Configure rate limiting to prevent abuse
limiter = Limiter(
    app=app,
    key_func=get_remote_address,
    default_limits=["200 per day", "50 per hour"]
)


# --- Database Management ---
class DatabaseManager:
    """Centralized database operations to reduce code duplication."""
    @staticmethod
    def get_connection():
        return sqlite3.connect(app.config['DB_PATH'], check_same_thread=False)

    @staticmethod
    def execute_query(query, params=(), fetch_one=False, fetch_all=False, commit=False):
        """Generic database query executor."""
        with DatabaseManager.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(query, params)
            if commit:
                conn.commit()
                return cursor.lastrowid
            if fetch_one:
                return cursor.fetchone()
            if fetch_all:
                return cursor.fetchall()
            return None


def init_db():
    """Initialize the database with all required tables and a default admin user."""
    tables = {
        'users': '''
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                role TEXT DEFAULT 'user',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''',
        'scans': '''
            CREATE TABLE IF NOT EXISTS scans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                target_url TEXT NOT NULL,
                scan_type TEXT NOT NULL,
                status TEXT DEFAULT 'pending',
                results TEXT,
                vulnerabilities_found INTEGER DEFAULT 0,
                start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                end_time TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
        '''
        # Removed unused tables: projects, reports, scanner_configs for clarity
    }

    for table_name, create_query in tables.items():
        DatabaseManager.execute_query(create_query, commit=True)

    # Insert default admin user if not exists
    if not DatabaseManager.execute_query('SELECT * FROM users WHERE username = ?', ('admin',), fetch_one=True):
        # Use a secure password hashing function
        hashed_password = generate_password_hash('admin123')
        DatabaseManager.execute_query(
            'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
            ('admin', 'admin@securityhub.com', hashed_password, 'admin'),
            commit=True
        )
        print("🔑 Default admin user 'admin' with password 'admin123' created.")

# --- Authentication Decorator & Helpers ---
def token_required(f):
    """Decorator to protect routes with JWT authentication."""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        auth_header = request.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]

        if not token:
            return jsonify({'error': 'Token is missing'}), 401

        try:
            data = jwt.decode(token, app.config['JWT_SECRET_KEY'], algorithms=['HS256'])
            current_user_id = data['user_id']
        except jwt.ExpiredSignatureError:
            return jsonify({'error': 'Token has expired'}), 401
        except jwt.InvalidTokenError:
            return jsonify({'error': 'Invalid token'}), 401

        return f(current_user_id, *args, **kwargs)
    return decorated


def is_valid_domain(domain):
    """Simple regex to validate a domain/hostname to prevent command injection."""
    if not domain:
        return False
    # This regex is a basic check and may not cover all edge cases
    pattern = re.compile(
        r'^(?:[a-zA-Z0-9]'  # First character
        r'(?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)'  # Subdomains
        r'+[a-zA-Z]{2,6}$'  # Top-level domain
    )
    return re.match(pattern, domain) is not None

# --- Security Scanner Classes ---

# NOTE: The use of global variables for subdomain scans is not ideal for production
# environments with multiple workers. For a single-worker setup, it's functional.
# In a larger application, consider using a database or a shared cache like Redis.
active_subdomain_scans = {}
subdomain_scan_results = {}
subdomain_scan_history = []

class AdvancedSubdomainFinder:
    """Finds subdomains using DNS enumeration and Certificate Transparency logs."""
    def __init__(self, domain, threads=25, timeout=5):
        self.domain = domain
        self.threads = threads
        self.timeout = timeout
        self.found_subdomains = set()
        self.lock = threading.Lock()
        self.is_running = True

        self.common_subdomains = [
            'www', 'mail', 'ftp', 'webmail', 'smtp', 'pop', 'ns1', 'ns2',
            'cpanel', 'whm', 'autodiscover', 'test', 'staging', 'dev', 'api',
            'admin', 'blog', 'shop', 'support', 'docs', 'cdn', 'assets', 'app'
        ]

    def _dns_lookup(self, subdomain):
        if not self.is_running: return
        full_domain = f"{subdomain}.{self.domain}"
        try:
            dns.resolver.resolve(full_domain, 'A')
            with self.lock:
                self.found_subdomains.add(full_domain)
        except (dns.resolver.NoAnswer, dns.resolver.NXDOMAIN, dns.exception.Timeout):
            pass # Subdomain does not exist or timed out

    def _check_cert_transparency(self):
        if not self.is_running: return
        try:
            url = f"https://crt.sh/?q=%.{self.domain}&output=json"
            response = requests.get(url, timeout=self.timeout)
            if response.status_code == 200:
                for cert in response.json():
                    name_value = cert.get('name_value', '')
                    if name_value:
                        subdomains = name_value.split('\n')
                        for sub in subdomains:
                            if self.domain in sub:
                                with self.lock:
                                    self.found_subdomains.add(sub.strip())
        except requests.RequestException:
            print(f"❌ Certificate Transparency check failed for {self.domain}")

    def run_scan(self, scan_id):
        start_time = datetime.now()
        active_subdomain_scans[scan_id] = {
            'status': 'running', 'progress': 0, 'found': 0
        }

        # Phase 1: Certificate Transparency
        self._check_cert_transparency()
        active_subdomain_scans[scan_id].update({'progress': 20, 'found': len(self.found_subdomains)})

        # Phase 2: DNS Brute-force
        with ThreadPoolExecutor(max_workers=self.threads) as executor:
            list(executor.map(self._dns_lookup, self.common_subdomains))
        
        active_subdomain_scans[scan_id].update({'progress': 100, 'found': len(self.found_subdomains)})

        # Finalize scan
        end_time = datetime.now()
        duration = (end_time - start_time).total_seconds()
        final_results = {
            'domain': self.domain,
            'subdomains': sorted(list(self.found_subdomains)),
            'totalFound': len(self.found_subdomains),
            'scanDuration': f"{duration:.2f}s"
        }
        subdomain_scan_results[scan_id] = final_results
        active_subdomain_scans[scan_id]['status'] = 'completed'
        
        # Add to history (limited to last 10 scans)
        history_entry = {
            'scanId': scan_id, 'domain': self.domain,
            'timestamp': end_time.isoformat(),
            'subdomainsFound': len(self.found_subdomains)
        }
        subdomain_scan_history.insert(0, history_entry)
        if len(subdomain_scan_history) > 10:
            subdomain_scan_history.pop()


class SecurityScanner:
    """Wraps external security scanning tools like Nmap and Nikto."""

    @staticmethod
    def _create_vulnerability(vuln_id, name, severity, description, remediation, location):
        return {
            'id': vuln_id, 'name': name, 'severity': severity,
            'description': description, 'remediation': remediation, 'location': location
        }

    @staticmethod
    def nmap_scan(target):
        vulnerabilities = []
        try:
            nm = nmap.PortScanner()
            nm.scan(hosts=target, arguments='-sS -sV -T4') # SYN scan with service version detection
            for host in nm.all_hosts():
                for proto in nm[host].all_protocols():
                    for port, port_info in nm[host][proto].items():
                        if port_info['state'] == 'open':
                            desc = (f"Open {port}/{proto} discovered. "
                                    f"Service: {port_info.get('name', 'unknown')}, "
                                    f"Version: {port_info.get('version', 'unknown')}.")
                            remedy = f"Ensure port {port} needs to be exposed. If not, close it via firewall rules."
                            vulnerabilities.append(SecurityScanner._create_vulnerability(
                                f"nmap-open-port-{port}", f"Open Port: {port}/{proto}", 'low',
                                desc, remedy, f"{host}:{port}"
                            ))
            return vulnerabilities
        except Exception as e:
            print(f"❌ Nmap scan failed for {target}: {e}")
            return []

    @staticmethod
    def nikto_scan(target_url):
        # Using a simulated scan as real Nikto scans can be slow and require installation.
        # Replace with the commented-out subprocess call for a real scan.
        print(f"ℹ️ Simulating Nikto scan for {target_url}")
        return [
            SecurityScanner._create_vulnerability(
                'nikto-sim-001', 'Outdated Server Version (Simulated)', 'medium',
                'The server appears to be running an outdated version which may have known vulnerabilities.',
                'Update the web server software to the latest stable version.', target_url
            ),
            SecurityScanner._create_vulnerability(
                'nikto-sim-002', 'Missing X-Frame-Options Header', 'low',
                'Site can be framed, potentially leading to clickjacking attacks.',
                'Configure the web server to send an X-Frame-Options header.', target_url
            )
        ]
# --- Configuration ---
BASE_DIR = os.path.abspath(os.path.dirname(__file__))
app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{os.path.join(BASE_DIR, "instance", "scans.db")}'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# --- Initialize Extensions ---
CORS(app)
db.init_app(app)

# --- Database Initialization ---
with app.app_context():
    if not os.path.exists(os.path.join(BASE_DIR, "instance")):
        os.makedirs(os.path.join(BASE_DIR, "instance"))
    db.create_all()

# --- API Endpoints ---
@app.route('/api/scan', methods=['POST'])
def scan_domain():
    data = request.get_json()
    domain = data.get('domain')

    if not domain:
        return jsonify({"error": "Domain is required"}), 400

    try:
        # Run the full scan
        results = run_full_scan(domain)
        
        # Calculate stats for DB
        subdomains_count = len(results.get("subdomains", []))
        vulns_count = sum(len(sub.get("shodan_info", {}).get("vulns", [])) for sub in results["subdomains"] if sub.get("shodan_info"))

        # Save scan to database
        scan_record = Scan(
            domain=domain,
            subdomains_count=subdomains_count,
            vulnerabilities_count=vulns_count,
            json_result=json.dumps(results)
        )
        db.session.add(scan_record)
        db.session.commit()

        return jsonify(results), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/upload', methods=['POST'])
def upload_scan():
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400
    if file and file.filename.endswith('.json'):
        try:
            data = json.load(file)
            # You could add validation here to ensure the structure is correct
            return jsonify(data), 200
        except json.JSONDecodeError:
            return jsonify({"error": "Invalid JSON file"}), 400
    return jsonify({"error": "Invalid file type, only JSON is allowed"}), 400


@app.route('/api/history', methods=['GET'])
def get_history():
    try:
        scans = Scan.query.order_by(Scan.timestamp.desc()).limit(20).all()
        return jsonify([scan.to_dict() for scan in scans]), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
# --- Background Scan Orchestrator ---
def perform_security_scan(scan_id, user_id, target_url, scan_type):
    """Orchestrates the execution of different security scans in a background thread."""
    if not is_valid_domain(target_url):
        DatabaseManager.execute_query(
            "UPDATE scans SET status='failed', results=? WHERE id=?",
            (json.dumps({'error': 'Invalid domain name provided.'}), scan_id), commit=True)
        return

    print(f"🚀 Starting '{scan_type}' scan for {target_url} (Scan ID: {scan_id})")
    all_vulnerabilities = []

    if scan_type in ['Comprehensive', 'Network Scan']:
        all_vulnerabilities.extend(SecurityScanner.nmap_scan(target_url))
    
    if scan_type in ['Comprehensive', 'Web Scan']:
        all_vulnerabilities.extend(SecurityScanner.nikto_scan(target_url))

    summary = {
        'total': len(all_vulnerabilities),
        'severities': {
            'high': sum(1 for v in all_vulnerabilities if v['severity'] == 'high'),
            'medium': sum(1 for v in all_vulnerabilities if v['severity'] == 'medium'),
            'low': sum(1 for v in all_vulnerabilities if v['severity'] == 'low')
        }
    }
    
    scan_results = {
        'scan_id': scan_id, 'target': target_url, 'scan_type': scan_type,
        'timestamp': datetime.now().isoformat(), 'summary': summary,
        'vulnerabilities': all_vulnerabilities
    }

    DatabaseManager.execute_query(
        "UPDATE scans SET status='completed', results=?, vulnerabilities_found=?, end_time=CURRENT_TIMESTAMP WHERE id=?",
        (json.dumps(scan_results), summary['total'], scan_id), commit=True
    )
    print(f"✅ Scan {scan_id} for {target_url} completed.")

# --- Graph Generation Helpers ---
def generate_initial_graph(domain):
    """Generates a sample graph structure for a domain to show immediate feedback."""
    nodes = [{"id": "root", "label": domain, "type": "domain"}]
    edges = []

    # Add common subdomains for visualization
    common_subs = ["www", "api", "mail", "dev"]
    for i, sub in enumerate(common_subs):
        sub_id = f"sub_{i}"
        nodes.append({"id": sub_id, "label": f"{sub}.{domain}", "type": "subdomain"})
        edges.append({"source": "root", "target": sub_id, "label": "potential subdomain"})

    return {
        "nodes": nodes, "edges": edges, "domain": domain,
        "message": "Initial structure. Full scan in progress."
    }

def convert_scan_to_graph(scan_data):
    """Converts completed scan results into a graph format for visualization."""
    nodes, edges = [], []
    node_ids = {}

    target = scan_data.get('target', 'unknown_domain')
    
    # Add root domain node
    node_ids[target] = "root"
    nodes.append({"id": "root", "label": target, "type": "domain"})

    for vuln in scan_data.get('vulnerabilities', []):
        location = vuln.get('location', target)
        if location not in node_ids:
            node_type = "ip" if re.match(r'\d+\.\d+\.\d+\.\d+', location.split(':')[0]) else "asset"
            node_ids[location] = f"node_{len(node_ids)}"
            nodes.append({"id": node_ids[location], "label": location, "type": node_type})
            
            # Link asset/IP back to the root domain
            parent_node = "root" # Simple model, could be improved
            edges.append({"source": parent_node, "target": node_ids[location], "label": "hosts"})
        
        # Add vulnerability node
        vuln_id = f"vuln_{len(nodes)}"
        nodes.append({"id": vuln_id, "label": vuln['name'], "type": "vulnerability", "severity": vuln['severity']})
        edges.append({"source": node_ids[location], "target": vuln_id, "label": "has"})
        
    return {
        "nodes": nodes, "edges": edges, "scan_timestamp": scan_data.get('timestamp'),
        "domain": target
    }

# --- API Routes ---

## Health & Authentication
@app.route('/api/health', methods=['GET'])
@limiter.exempt
def health_check():
    return jsonify({'status': 'healthy', 'timestamp': datetime.now().isoformat()})

@app.route('/api/register', methods=['POST'])
@limiter.limit("5 per hour")
def register():
    data = request.get_json()
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')

    if not all([username, email, password]):
        return jsonify({'error': 'Username, email, and password are required'}), 400

    if DatabaseManager.execute_query('SELECT id FROM users WHERE username = ? OR email = ?', (username, email), fetch_one=True):
        return jsonify({'error': 'Username or email already exists'}), 409
    
    hashed_password = generate_password_hash(password)
    DatabaseManager.execute_query(
        'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
        (username, email, hashed_password), commit=True
    )
    return jsonify({'message': 'User created successfully'}), 201

@app.route('/api/login', methods=['POST'])
@limiter.limit("20 per hour")
def login():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')

    if not username or not password:
        return jsonify({'error': 'Username and password are required'}), 400

    user_row = DatabaseManager.execute_query('SELECT id, username, email, password, role FROM users WHERE username = ?', (username,), fetch_one=True)

    if user_row and check_password_hash(user_row[3], password):
        token = jwt.encode({
            'user_id': user_row[0],
            'exp': datetime.utcnow() + timedelta(hours=24)
        }, app.config['JWT_SECRET_KEY'], algorithm='HS256')
        
        return jsonify({
            'message': 'Login successful',
            'access_token': token,
            'user': {'id': user_row[0], 'username': user_row[1], 'email': user_row[2], 'role': user_row[4]}
        })
    
    return jsonify({'error': 'Invalid credentials'}), 401

@app.route('/api/check-auth', methods=['GET'])
@token_required
def check_auth(current_user_id):
    return jsonify({'authenticated': True, 'user_id': current_user_id})

## Security Scanning
@app.route('/api/scan', methods=['POST'])
@token_required
@limiter.limit("10 per hour")
def start_scan(current_user_id):
    data = request.get_json()
    domain = data.get('domain')
    scan_type = data.get('scan_type', 'Comprehensive') # e.g., 'Comprehensive', 'Web Scan', 'Network Scan'
    
    if not domain:
        return jsonify({'error': 'Domain is required'}), 400

    scan_id = DatabaseManager.execute_query(
        'INSERT INTO scans (user_id, target_url, scan_type, status) VALUES (?, ?, ?, ?)',
        (current_user_id, domain, scan_type, 'in-progress'), commit=True
    )

    # Start the scan in a background thread
    scan_thread = threading.Thread(target=perform_security_scan, args=(scan_id, current_user_id, domain, scan_type))
    scan_thread.daemon = True
    scan_thread.start()

    return jsonify({
        'message': 'Scan started successfully',
        'scan_id': scan_id,
        'status': 'in-progress',
        'initial_graph': generate_initial_graph(domain) # Provide immediate visual feedback
    }), 202

@app.route('/api/scans', methods=['GET'])
@token_required
def get_scans(current_user_id):
    scans_data = DatabaseManager.execute_query(
        'SELECT id, target_url, scan_type, status, vulnerabilities_found, start_time, end_time FROM scans WHERE user_id = ? ORDER BY start_time DESC',
        (current_user_id,), fetch_all=True
    )
    scans = [{
        'id': row[0], 'target': row[1], 'scan_type': row[2], 'status': row[3],
        'issues': row[4] or 0, 'start_time': row[5], 'end_time': row[6]
    } for row in scans_data]
    return jsonify({'scans': scans})

@app.route('/api/scan/<int:scan_id>', methods=['GET'])
@token_required
def get_scan_details(current_user_id, scan_id):
    scan_data = DatabaseManager.execute_query(
        'SELECT status, results FROM scans WHERE id = ? AND user_id = ?',
        (scan_id, current_user_id), fetch_one=True
    )
    if not scan_data:
        return jsonify({'error': 'Scan not found'}), 404
    
    status, results_json = scan_data
    response = {'status': status}
    
    if status == 'completed' and results_json:
        results = json.loads(results_json)
        response['results'] = results
        response['graph'] = convert_scan_to_graph(results) # Generate graph from final results

    return jsonify(response)

## Subdomain Scanning
@app.route('/api/subdomain/start-scan', methods=['POST'])
@token_required
@limiter.limit("10 per hour")
def start_subdomain_scan(current_user_id):
    domain = request.json.get('domain')
    if not domain or not is_valid_domain(domain):
        return jsonify({'error': 'A valid domain is required'}), 400

    scan_id = str(uuid.uuid4())
    scanner = AdvancedSubdomainFinder(domain)
    thread = threading.Thread(target=scanner.run_scan, args=(scan_id,))
    thread.daemon = True
    thread.start()
    
    return jsonify({'scanId': scan_id, 'status': 'started'}), 202

@app.route('/api/subdomain/scan-status/<scan_id>', methods=['GET'])
@token_required
def get_subdomain_scan_status(current_user_id, scan_id):
    if scan_id not in active_subdomain_scans:
        return jsonify({'error': 'Scan not found'}), 404

    status_info = active_subdomain_scans[scan_id]
    if status_info['status'] == 'completed':
        return jsonify({'status': 'completed', 'results': subdomain_scan_results.get(scan_id)})
    
    return jsonify(status_info) # Returns {'status': 'running', 'progress': ..., 'found': ...}

@app.route('/api/subdomain/scan-history', methods=['GET'])
@token_required
def get_subdomain_scan_history(current_user_id):
    return jsonify(subdomain_scan_history)

## Dashboard
@app.route('/api/dashboard/stats', methods=['GET'])
@token_required
def get_dashboard_stats(current_user_id):
    total_scans = DatabaseManager.execute_query(
        'SELECT COUNT(*) FROM scans WHERE user_id = ?', (current_user_id,), fetch_one=True
    )[0] or 0
    total_vulns = DatabaseManager.execute_query(
        'SELECT SUM(vulnerabilities_found) FROM scans WHERE user_id = ?', (current_user_id,), fetch_one=True
    )[0] or 0
    
    recent_scans_data = DatabaseManager.execute_query(
        'SELECT id, target_url, status, vulnerabilities_found, start_time FROM scans WHERE user_id = ? ORDER BY start_time DESC LIMIT 5',
        (current_user_id,), fetch_all=True
    )
    recent_scans = [{
        'id': row[0], 'target': row[1], 'status': row[2], 'issues': row[3] or 0, 'timestamp': row[4]
    } for row in recent_scans_data]
    
    stats = {
        'totalScans': total_scans,
        'totalVulnerabilities': total_vulns,
        'recentScans': recent_scans
    }
    return jsonify(stats)

# --- Main Execution ---
if __name__ == '__main__':
    init_db()
    print("🚀 Starting SecurityHub Backend...")
    print("✅ Database initialized.")
    print(f"🌐 CORS enabled for frontend clients.")
    print(f"⏰ Rate limiting is active.")
    print(f"🔥 API running on http://127.0.0.1:5000")
    app.run(debug=True, host='0.0.0.0', port=5000)