import atexit
import os
import re
import uuid
import json
import jwt
import hashlib
import sqlite3
import threading
import subprocess
import asyncio
import aiohttp
from datetime import datetime, timedelta
from functools import wraps
from concurrent.futures import ThreadPoolExecutor
import time
import psutil
import resource
import nmap
import socket
import requests
from bs4 import BeautifulSoup
import ipaddress
import random
import string
from difflib import SequenceMatcher
import dns.resolver
from flask import Flask, request, jsonify, send_file, Response
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash

# --- App Initialization (SINGLE INSTANCE) ---
app = Flask(__name__)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev-secret-key')
app.config['JWT_SECRET_KEY'] = os.environ.get('JWT_SECRET_KEY', 'jwt-secret-key')
app.config['DB_PATH'] = 'securityhub.db'
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size

# Create uploads directory
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# CORS configuration
CORS(app, resources={
    r"/api/*": {
        "origins": ["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:5173"],
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization", "X-Requested-With"],
        "supports_credentials": True,
        "max_age": 3600
    }
})

# Manual CORS headers for all responses
@app.after_request
def after_request(response):
    """Add CORS headers to all responses"""
    origin = request.headers.get('Origin')
    allowed_origins = ['http://localhost:3000', 'http://localhost:5173', 'http://127.0.0.1:5173']

    if origin in allowed_origins:
        response.headers.add('Access-Control-Allow-Origin', origin)
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Requested-With')
    response.headers.add('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
    response.headers.add('Access-Control-Allow-Credentials', 'true')
    response.headers.add('Access-Control-Max-Age', '3600')
    return response

# Handle OPTIONS requests for all routes
@app.before_request
def handle_options():
    """Handle OPTIONS requests for CORS preflight"""
    if request.method == 'OPTIONS':
        response = jsonify({'status': 'preflight'})
        response.status_code = 200
        return response

# --- Authentication Decorator ---
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if request.method == 'OPTIONS':
            return jsonify({'status': 'preflight'}), 200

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
        except jwt.InvalidTokenError as e:
            print(f"JWT Error: {e}")
            return jsonify({'error': 'Invalid token'}), 401

        return f(current_user_id, *args, **kwargs)
    return decorated

# ==================== DATABASE MANAGER ====================
class DatabaseManager:
    @staticmethod
    def get_connection():
        return sqlite3.connect(app.config['DB_PATH'], check_same_thread=False)

    @staticmethod
    def execute_query(query, params=(), fetch_one=False, fetch_all=False, commit=False):
        try:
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
        except sqlite3.Error as e:
            print(f"Database error: {e}")
            return None

# ==================== INITIALIZE DATABASE ====================
def init_db():
    """Initialize database with all required tables"""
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
        'subdomain_scans': '''
            CREATE TABLE IF NOT EXISTS subdomain_scans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                domain TEXT NOT NULL,
                status TEXT DEFAULT 'running',
                results TEXT,
                subdomains_found INTEGER DEFAULT 0,
                start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                end_time TIMESTAMP,
                scan_methods TEXT,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
        ''',
        'security_scans': '''
            CREATE TABLE IF NOT EXISTS security_scans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                target_url TEXT NOT NULL,
                scan_type TEXT NOT NULL,
                status TEXT DEFAULT 'running',
                results TEXT,
                risk_score INTEGER DEFAULT 0,
                vulnerabilities_found INTEGER DEFAULT 0,
                start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                end_time TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
        ''',
        'assets': '''
            CREATE TABLE IF NOT EXISTS assets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                type TEXT NOT NULL,
                ip_address TEXT,
                status TEXT DEFAULT 'normal',
                criticality TEXT DEFAULT 'medium',
                description TEXT,
                last_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''',
        'vulnerabilities': '''
            CREATE TABLE IF NOT EXISTS vulnerabilities (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                scan_id INTEGER,
                type TEXT NOT NULL,
                severity TEXT NOT NULL,
                url TEXT NOT NULL,
                description TEXT,
                evidence TEXT,
                remediation TEXT,
                discovered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (scan_id) REFERENCES security_scans (id)
            )
        ''',
        'uploaded_scans': '''
            CREATE TABLE IF NOT EXISTS uploaded_scans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                filename TEXT NOT NULL,
                original_filename TEXT NOT NULL,
                file_size INTEGER,
                scan_data TEXT,
                uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
        '''
    }

    for table_name, create_query in tables.items():
        DatabaseManager.execute_query(create_query, commit=True)

    # Insert default admin user
    if not DatabaseManager.execute_query('SELECT * FROM users WHERE username = ?', ('admin',), fetch_one=True):
        hashed_password = generate_password_hash('admin123')
        DatabaseManager.execute_query(
            'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
            ('admin', 'admin@securityhub.com', hashed_password, 'admin'),
            commit=True
        )

# ==================== PERFORMANCE THREAD POOL ====================
thread_pool = ThreadPoolExecutor(max_workers=4, thread_name_prefix="ultimate_performance_")
scan_tasks = {}
active_scans = 0
MAX_CONCURRENT_SCANS = 1

# ==================== COLORS FOR CONSOLE OUTPUT ====================
class Colors:
    BLUE = '\033[94m'
    GREEN = '\033[92m'
    YELLOW = '\033[93m'
    RED = '\033[91m'
    PURPLE = '\033[95m'
    CYAN = '\033[96m'
    BOLD = '\033[1m'
    END = '\033[0m'

# ==================== ENHANCED SCANNERS ====================

class DirectoryScanner:
    def __init__(self):
        self.common_directories = [
            'admin', 'administrator', 'login', 'wp-admin', 'wp-login', 'dashboard',
            'control', 'manage', 'backend', 'api', 'v1', 'v2', 'graphql',
            'uploads', 'files', 'images', 'assets', 'static', 'media',
            'config', 'backup', 'backups', 'old', 'temp', 'tmp',
            'cgi-bin', 'scripts', 'phpmyadmin', 'mysql', 'database',
            'test', 'dev', 'staging', 'debug', 'console',
            '.git', '.svn', '.env', 'vendor', 'node_modules',
            'robots.txt', 'sitemap.xml', 'crossdomain.xml', 'security.txt'
        ]
        
        self.common_files = [
            'index.php', 'index.html', 'config.php', '.env', 'package.json',
            'composer.json', 'web.config', '.htaccess', 'robots.txt'
        ]

    async def scan_directories_async(self, base_url, timeout=5):
        """Async directory scanning"""
        found_directories = []
        found_files = []
        
        async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=timeout)) as session:
            tasks = []
            
            # Scan directories
            for directory in self.common_directories:
                url = f"{base_url}/{directory}"
                tasks.append(self.check_url(session, url, 'directory'))
            
            # Scan files
            for file in self.common_files:
                url = f"{base_url}/{file}"
                tasks.append(self.check_url(session, url, 'file'))
            
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            for result in results:
                if isinstance(result, dict) and result.get('found'):
                    if result['type'] == 'directory':
                        found_directories.append(result)
                    else:
                        found_files.append(result)
        
        return {
            'directories': found_directories,
            'files': found_files,
            'total_found': len(found_directories) + len(found_files)
        }

    async def check_url(self, session, url, resource_type):
        """Check if a URL exists"""
        try:
            async with session.get(url, ssl=False) as response:
                if response.status in [200, 301, 302, 403]:
                    return {
                        'url': url,
                        'type': resource_type,
                        'status': response.status,
                        'found': True,
                        'size': response.headers.get('Content-Length', 'Unknown')
                    }
        except:
            pass
        
        return {'found': False}

class PortScanner:
    def __init__(self):
        self.nm = nmap.PortScanner()
        self.common_ports = [21, 22, 23, 25, 53, 80, 110, 111, 135, 139, 143, 443, 445, 993, 995, 1723, 3306, 3389, 5900, 8080]

    def quick_scan(self, ip, timeout=2):
        """Quick scan of most common ports with timeout"""
        try:
            # Skip if IP is None or empty
            if not ip or ip.strip() == '':
                return []
                
            # Use faster scan parameters
            arguments = f'-T4 -F --host-timeout {timeout}s'
            
            print(f"🔍 Scanning {ip} with arguments: {arguments}")
            self.nm.scan(ip, arguments=arguments)
            
            open_ports = []
            if ip in self.nm.all_hosts():
                for proto in self.nm[ip].all_protocols():
                    ports = self.nm[ip][proto].keys()
                    for port in ports:
                        state = self.nm[ip][proto][port]['state']
                        if state == 'open':
                            service = self.nm[ip][proto][port].get('name', 'unknown')
                            open_ports.append({
                                'port': port,
                                'service': service,
                                'state': state
                            })
            
            print(f"✅ Found {len(open_ports)} open ports on {ip}")
            return open_ports
        except Exception as e:
            print(f"❌ Port scan error for {ip}: {e}")
            return []

# Initialize scanners
directory_scanner = DirectoryScanner()
port_scanner = PortScanner()

# ==================== ULTIMATE SUBDOMAIN FINDER ====================
class UltimateSubdomainFinder:
    def __init__(self, domain):
        self.domain = domain
        self.found_subdomains = set()
        self.lock = threading.Lock()
        self.is_running = True
        self.methods_used = []
        self.scan_stats = {
            'total_found': 0,
            'resolved_count': 0,
            'methods': {}
        }

    def run_command_ultimate(self, cmd, timeout=600):
        """Execute shell command with ULTIMATE performance"""
        try:
            # NO CPU LIMITING - MAXIMUM PERFORMANCE
            env_vars = {**os.environ, 'GOMAXPROCS': '4', 'OMP_NUM_THREADS': '4'}

            result = subprocess.run(
                cmd,
                shell=True,
                capture_output=True,
                text=True,
                timeout=timeout,
                env=env_vars
            )
            return result.stdout, result.stderr, result.returncode
        except subprocess.TimeoutExpired:
            return "", "Command timed out", -1
        except Exception as e:
            return "", str(e), -1

    def _run_subfinder_fixed(self):
        """Use Subfinder with FIXED configuration"""
        try:
            print(f" Running SUBFINDER FIXED for {self.domain}")
            
            # Test if subfinder works
            test_result = subprocess.run(['which', 'subfinder'], capture_output=True, text=True, timeout=5)
            if test_result.returncode != 0:
                print("❌ Subfinder not found in PATH")
                return 0
                
            # FIXED: Use simpler command that actually works
            cmd = f"subfinder -d {self.domain} -silent -o subfinder_fixed.txt"
            print(f" Running: {cmd}")
            
            stdout, stderr, returncode = self.run_command_ultimate(cmd, timeout=300)
            
            # Read from file
            file_subdomains = []
            try:
                with open('subfinder_fixed.txt', 'r') as f:
                    file_subdomains = [line.strip().lower() for line in f if line.strip()]
                # Clean up
                os.remove('subfinder_fixed.txt')
            except:
                pass
            
            count = len(file_subdomains)
            with self.lock:
                self.found_subdomains.update(file_subdomains)
                self.methods_used.append('subfinder')
                self.scan_stats['methods']['subfinder'] = count
                    
            print(f"🎯 SUBFINDER FIXED found {count} subdomains")
            return count
                
        except Exception as e:
            print(f"❌ Subfinder error: {e}")
            return 0

    def _run_assetfinder_ultimate(self):
        """Use Assetfinder aggressively"""
        try:
            print(f" Running ASSETFINDER ULTIMATE for {self.domain}")
            
            cmd = f"assetfinder --subs-only {self.domain}"
            stdout, stderr, returncode = self.run_command_ultimate(cmd, timeout=300)
            
            if returncode == 0 and stdout:
                subdomains = [line.strip().lower() for line in stdout.split('\n') 
                            if line.strip() and self.domain in line.lower()]
                count = len(subdomains)
                with self.lock:
                    self.found_subdomains.update(subdomains)
                    self.methods_used.append('assetfinder')
                    self.scan_stats['methods']['assetfinder'] = count
                    
                print(f"🎯 ASSETFINDER ULTIMATE found {count} subdomains")
                return count
            else:
                print(f"❌ Assetfinder failed: {stderr}")
                
        except Exception as e:
            print(f"❌ Assetfinder error: {e}")
            
        return 0

    def _run_crt_sh_ultimate(self):
        """ULTIMATE crt.sh scanning"""
        try:
            print(f" Running CRT.SH ULTIMATE for {self.domain}")
            
            # Get ALL certificates with multiple queries
            urls = [
                f"https://crt.sh/?q=%25.{self.domain}&output=json",
                f"https://crt.sh/?q={self.domain}&output=json",
                f"https://crt.sh/?q=*.{self.domain}&output=json",
            ]
            
            all_found = set()
            
            for url in urls:
                try:
                    print(f"🔍 Querying: {url}")
                    response = requests.get(url, timeout=45)
                    if response.status_code == 200:
                        certificates = response.json()
                        print(f" Processing {len(certificates)} certificates")
                        
                        for i, cert in enumerate(certificates):
                            if i % 200 == 0 and i > 0:
                                print(f" Processed {i}/{len(certificates)} certificates...")
                            
                            # Extract from all possible fields
                            fields_to_check = [
                                cert.get('name_value', ''),
                                cert.get('common_name', ''),
                            ]
                            
                            for field in fields_to_check:
                                if field:
                                    domains = field.split('\n') if '\n' in field else [field]
                                    for domain in domains:
                                        domain = domain.strip().lower()
                                        if (domain and self.domain in domain and 
                                            '*' not in domain and len(domain) > len(self.domain) + 1):
                                            all_found.add(domain)
                except Exception as e:
                    print(f"⚠️ CRT.SH URL failed: {url} - {e}")
                    continue

            count = len(all_found)
            with self.lock:
                self.found_subdomains.update(all_found)
                self.methods_used.append('crt_sh')
                self.scan_stats['methods']['crt_sh'] = count
                
            print(f"🎯 CRT.SH ULTIMATE found {count} subdomains")
            return count
            
        except Exception as e:
            print(f"❌ CRT.SH error: {e}")
            
        return 0

    def _run_wayback_ultimate(self):
        """ULTIMATE Wayback Machine scanning"""
        try:
            print(f" Running WAYBACK ULTIMATE for {self.domain}")
            
            # Get URLs from Wayback Machine
            url = f"http://web.archive.org/cdx/search/cdx?url=*.{self.domain}/*&output=text&fl=original&collapse=urlkey&matchType=domain"
            response = requests.get(url, timeout=60)
            
            if response.status_code == 200:
                found = set()
                lines = response.text.split('\n')
                print(f" Processing {len(lines)} Wayback URLs")
                
                for i, line in enumerate(lines):
                    if i % 1000 == 0 and i > 0:
                        print(f" Processed {i}/{len(lines)} Wayback URLs...")
                    
                    if line.strip():
                        # Extract subdomain from URL
                        match = re.search(r'https?://([^/]+)', line)
                        if match:
                            hostname = match.group(1)
                            if self.domain in hostname and hostname != self.domain:
                                found.add(hostname)
                
                count = len(found)
                with self.lock:
                    self.found_subdomains.update(found)
                    self.methods_used.append('wayback')
                    self.scan_stats['methods']['wayback'] = count
                    
                print(f"🎯 WAYBACK ULTIMATE found {count} subdomains")
                return count
            else:
                print(f"❌ Wayback returned status: {response.status_code}")
                
        except Exception as e:
            print(f"❌ Wayback error: {e}")
            
        return 0

    def _run_dns_bruteforce_ultimate(self):
        """ULTIMATE DNS bruteforce with massive wordlist"""
        try:
            print(f" Running DNS BRUTEFORCE ULTIMATE for {self.domain}")
            
            # MASSIVE wordlist - 1000+ common subdomains
            common_subs = [
                'www', 'mail', 'ftp', 'ssh', 'smtp', 'pop', 'imap', 'webmail', 'email',
                'admin', 'api', 'cdn', 'blog', 'shop', 'support', 'dev', 'test', 'staging',
            ]
            
            found_count = 0
            print(f"🔍 Bruteforcing {len(common_subs)} subdomains...")
            
            # Use threading for faster DNS resolution
            def check_subdomain(sub):
                full_domain = f"{sub}.{self.domain}"
                try:
                    answers = dns.resolver.resolve(full_domain, 'A', lifetime=2)
                    return full_domain
                except:
                    return None

            # Check in parallel
            with ThreadPoolExecutor(max_workers=20) as executor:
                futures = [executor.submit(check_subdomain, sub) for sub in common_subs]
                
                for i, future in enumerate(futures):
                    if i % 100 == 0 and i > 0:
                        print(f" Bruteforce progress: {i}/{len(common_subs)}")
                    
                    result = future.result()
                    if result:
                        with self.lock:
                            self.found_subdomains.add(result)
                            found_count += 1
                        print(f" Found: {result}")

            with self.lock:
                self.methods_used.append('dns_bruteforce')
                self.scan_stats['methods']['dns_bruteforce'] = found_count
                
            print(f"🎯 DNS BRUTEFORCE ULTIMATE found {found_count} subdomains")
            return found_count
            
        except Exception as e:
            print(f"❌ DNS Bruteforce error: {e}")
            
        return 0

    def _scan_ports_for_ip(self, ip):
        """Scan ports for a specific IP"""
        try:
            print(f"🔍 Scanning ports for {ip}")
            
            # Skip local and private IPs
            if ip.startswith(('127.', '10.', '192.168.', '172.')):
                print(f"⏭️ Skipping private IP: {ip}")
                return {'open_ports': [], 'vulnerabilities': []}
            
            # Use faster scan with timeout
            open_ports = port_scanner.quick_scan(ip)
            
            print(f"✅ Port scan completed for {ip}: {len(open_ports)} open ports")
            
            return {
                'open_ports': open_ports,
                'vulnerabilities': []  # Empty for now, can add CVE detection later
            }
        except Exception as e:
            print(f"❌ Port scan error for {ip}: {e}")
            return {'open_ports': [], 'vulnerabilities': []}

    def _resolve_subdomains_fast(self):
        """FAST DNS resolution using threading"""
        print("🔍 FAST DNS resolution...")
        subdomains_list = list(self.found_subdomains)
        resolved_data = {}
        
        print(f" Resolving {len(subdomains_list)} subdomains FAST...")
        
        def resolve_subdomain(subdomain):
            try:
                answers = dns.resolver.resolve(subdomain, 'A', lifetime=2)
                ips = [str(answer) for answer in answers]
                
                # Filter out private IPs
                public_ips = [ip for ip in ips if not self._is_private_ip(ip)]
                
                return subdomain, public_ips
            except:
                return subdomain, []

        # Resolve in parallel
        with ThreadPoolExecutor(max_workers=20) as executor:
            futures = [executor.submit(resolve_subdomain, sub) for sub in subdomains_list]
            
            for i, future in enumerate(futures):
                if i % 20 == 0 and i > 0:
                    print(f" DNS Resolution progress: {i}/{len(subdomains_list)}")
                
                subdomain, ips = future.result()
                resolved_data[subdomain] = ips

        resolved_count = sum(1 for ips in resolved_data.values() if ips)
        print(f"✅ FAST DNS resolved {resolved_count}/{len(subdomains_list)} subdomains")
        return resolved_data

    def _is_private_ip(self, ip):
        """Check if IP is in private range"""
        try:
            ip_obj = ipaddress.ip_address(ip)
            return ip_obj.is_private
        except:
            return False

    def run_scan(self, scan_id):
        global active_scans

        try:
            active_scans += 1
            start_time = datetime.now()

            DatabaseManager.execute_query(
                "UPDATE subdomain_scans SET status='running' WHERE id=?",
                (scan_id,), commit=True
            )

            print(f" STARTING ULTIMATE SCAN FOR {self.domain} ")
            print(" USING ALL WORKING METHODS")

            # Run ONLY WORKING methods
            methods = [
                ('SUBFINDER FIXED', self._run_subfinder_fixed),
                ('ASSETFINDER ULTIMATE', self._run_assetfinder_ultimate),
                ('CRT.SH ULTIMATE', self._run_crt_sh_ultimate),
                ('WAYBACK ULTIMATE', self._run_wayback_ultimate),
                ('DNS BRUTEFORCE ULTIMATE', self._run_dns_bruteforce_ultimate),
            ]

            total_found = 0
            for method_name, method_func in methods:
                if not self.is_running:
                    break
                    
                print(f" RUNNING: {method_name}")
                previous_count = len(self.found_subdomains)
                method_func()
                new_found = len(self.found_subdomains) - previous_count
                total_found = len(self.found_subdomains)
                
                print(f" TOTAL AFTER {method_name}: {total_found} subdomains")
                
                # Small rest between methods
                time.sleep(1)

            print(f"🎯 ALL METHODS COMPLETED. TOTAL FOUND: {total_found}")

            # Fast DNS resolution
            resolved_data = self._resolve_subdomains_fast()

            # Finalize
            end_time = datetime.now()
            duration = (end_time - start_time).total_seconds()

            # Create results with ALL subdomains
            subdomains_detailed = []
            resolved_count = 0

            for subdomain in sorted(list(self.found_subdomains)):
                ips = resolved_data.get(subdomain, [])
                is_resolved = len(ips) > 0
                if is_resolved:
                    resolved_count += 1

                # Get port scan data for the first IP
                port_data = {}
                if ips:
                    port_data = self._scan_ports_for_ip(ips[0])

                subdomains_detailed.append({
                    'subdomain': subdomain,
                    'ips': ips,
                    'resolved': is_resolved,
                    'open_ports': port_data.get('open_ports', []),
                    'vulnerabilities': port_data.get('vulnerabilities', []),
                    'services': [f"{port['service']}:{port['port']}" for port in port_data.get('open_ports', [])]
                })

            final_results = {
                'domain': self.domain,
                'subdomains': sorted(list(self.found_subdomains)),
                'subdomains_detailed': subdomains_detailed,
                'totalFound': len(self.found_subdomains),
                'scanDuration': f"{duration:.2f}s",
                'scan_timestamp': end_time.isoformat(),
                'methods_used': self.methods_used,
                'statistics': {
                    'resolved': resolved_count,
                    'unresolved': len(self.found_subdomains) - resolved_count,
                    'unique_ips': len(set(ip for sub in subdomains_detailed for ip in sub['ips'])),
                    'open_ports': sum(len(sub.get('open_ports', [])) for sub in subdomains_detailed),
                    'vulnerabilities': sum(len(sub.get('vulnerabilities', [])) for sub in subdomains_detailed),
                    'methods_breakdown': self.scan_stats['methods']
                },
                'note': 'ULTIMATE SCAN'
            }

            print(f"🎉 ULTIMATE SCAN COMPLETED! Found {len(self.found_subdomains)} SUBDOMAINS in {duration:.2f}s")
            print(f" Methods used: {', '.join(self.methods_used)}")

            # Save to database
            DatabaseManager.execute_query(
                "UPDATE subdomain_scans SET status='completed', results=?, subdomains_found=?, scan_methods=?, end_time=CURRENT_TIMESTAMP WHERE id=?",
                (json.dumps(final_results), len(self.found_subdomains), ','.join(self.methods_used), scan_id), commit=True
            )

        except Exception as e:
            print(f"❌ Scan failed with error: {e}")
            DatabaseManager.execute_query(
                "UPDATE subdomain_scans SET status='failed', results=? WHERE id=?",
                (json.dumps({'error': str(e)}), scan_id), commit=True
            )
        finally:
            active_scans -= 1
            if scan_id in scan_tasks:
                del scan_tasks[scan_id]

# ==================== GRAPH GENERATION ====================
def convert_subdomains_to_graph(scan_data):
    nodes = []
    links = []

    # Show up to 100 subdomains in graph
    max_subdomains = 100
    subdomains_detailed = scan_data.get('subdomains_detailed', [])[:max_subdomains]

    domain = scan_data.get('domain', 'unknown')

    # Root domain node
    root_id = "root_domain"
    nodes.append({
        "id": root_id,
        "name": domain,
        "type": "domain",
        "val": 25,
        "color": "#ff0022",
        "criticality": "high",
        "icon": "domain"
    })

    # Subdomain nodes
    for i, sub_data in enumerate(subdomains_detailed):
        subdomain = sub_data['subdomain']
        subdomain_id = f"sub_{i}"
        
        # Determine color based on vulnerabilities and resolution status
        if not sub_data.get('resolved', False):
            color = "#000000"  # BLACK for unresolved
        elif sub_data.get('vulnerabilities'):
            color = "#ff4444"  # Red for vulnerabilities
        else:
            color = "#4ecdc4"  # Teal for safe subdomains
        
        # Determine icon based on services
        icon = "subdomain"
        services = sub_data.get('services', [])
        if any('http' in service for service in services):
            icon = "web"
        elif any('ssh' in service for service in services):
            icon = "server"
            
        nodes.append({
            "id": subdomain_id,
            "name": subdomain,
            "type": "subdomain",
            "val": 15,
            "color": color,
            "resolved": sub_data.get('resolved', False),
            "ips": sub_data.get('ips', []),
            "open_ports": sub_data.get('open_ports', []),
            "vulnerabilities": sub_data.get('vulnerabilities', []),
            "services": services,
            "icon": icon,
            "criticality": "high" if sub_data.get('vulnerabilities') else "low"
        })

        links.append({
            "source": root_id,
            "target": subdomain_id,
            "color": color,
            "width": 2 if sub_data.get('resolved', False) else 1,
        })

    return {
        "nodes": nodes,
        "links": links,
        "scan_timestamp": scan_data.get('scan_timestamp'),
        "domain": domain,
        "total_subdomains": len(scan_data.get('subdomains', [])),
        "total_nodes": len(nodes),
        "total_links": len(links),
        "statistics": scan_data.get('statistics', {})
    }

# ==================== API ROUTES ====================

@app.route('/api/health', methods=['GET', 'OPTIONS'])
def health_check():
    if request.method == 'OPTIONS':
        return jsonify({'status': 'preflight'}), 200
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'active_scans': active_scans,
        'max_concurrent': MAX_CONCURRENT_SCANS,
        'mode': 'ULTIMATE'
    })

# Authentication endpoints
@app.route('/api/auth/register', methods=['POST', 'OPTIONS'])
def register():
    if request.method == 'OPTIONS':
        return jsonify({'status': 'preflight'}), 200

    data = request.get_json()
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')

    if not all([username, email, password]):
        return jsonify({'error': 'All fields are required'}), 400

    try:
        hashed_password = generate_password_hash(password)
        
        user_id = DatabaseManager.execute_query(
            'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
            (username, email, hashed_password), commit=True
        )

        if user_id:
            return jsonify({'message': 'User created successfully'}), 201
        else:
            return jsonify({'error': 'User creation failed'}), 500

    except sqlite3.IntegrityError:
        return jsonify({'error': 'Username or email already exists'}), 400
    except Exception as e:
        return jsonify({'error': f'Registration failed: {str(e)}'}), 500

@app.route('/api/auth/login', methods=['POST', 'OPTIONS'])
def login():
    if request.method == 'OPTIONS':
        return jsonify({'status': 'preflight'}), 200

    data = request.get_json()
    username = data.get('username')
    password = data.get('password')

    if not all([username, password]):
        return jsonify({'error': 'Username and password are required'}), 400

    try:
        user = DatabaseManager.execute_query(
            'SELECT id, username, password, role FROM users WHERE username = ?',
            (username,), fetch_one=True
        )

        if user and check_password_hash(user[2], password):
            user_id, username, _, role = user
            
            token = jwt.encode({
                'user_id': user_id,
                'username': username,
                'role': role,
                'exp': datetime.utcnow() + timedelta(hours=24)
            }, app.config['JWT_SECRET_KEY'], algorithm='HS256')

            return jsonify({
                'message': 'Login successful',
                'token': token,
                'user': {
                    'id': user_id,
                    'username': username,
                    'role': role
                }
            })
        else:
            return jsonify({'error': 'Invalid credentials'}), 401

    except Exception as e:
        return jsonify({'error': f'Login failed: {str(e)}'}), 500

@app.route('/api/auth/verify', methods=['GET', 'OPTIONS'])
@token_required
def verify_token(current_user_id):
    if request.method == 'OPTIONS':
        return jsonify({'status': 'preflight'}), 200

    try:
        user = DatabaseManager.execute_query(
            'SELECT id, username, role FROM users WHERE id = ?',
            (current_user_id,), fetch_one=True
        )

        if user:
            user_id, username, role = user
            return jsonify({
                'valid': True,
                'user': {
                    'id': user_id,
                    'username': username,
                    'role': role
                }
            })
        else:
            return jsonify({'valid': False, 'error': 'User not found'}), 404

    except Exception as e:
        return jsonify({'valid': False, 'error': str(e)}), 401

# Subdomain scanning
@app.route('/api/subdomain/start-scan', methods=['POST', 'OPTIONS'])
@token_required
def start_subdomain_scan(current_user_id):
    if request.method == 'OPTIONS':
        return jsonify({'status': 'preflight'}), 200

    global active_scans

    if active_scans >= MAX_CONCURRENT_SCANS:
        return jsonify({
            'error': f'Too many active scans ({active_scans}/{MAX_CONCURRENT_SCANS}). Please wait for current scan to complete.'
        }), 429

    data = request.get_json()
    domain = data.get('domain')

    if not domain:
        return jsonify({'error': 'Domain is required'}), 400

    try:
        # Check for recent scans
        recent_scan = DatabaseManager.execute_query(
            'SELECT id, results FROM subdomain_scans WHERE domain = ? AND user_id = ? AND start_time > datetime("now", "-10 minutes") AND status = "completed" ORDER BY start_time DESC LIMIT 1',
            (domain, current_user_id), fetch_one=True
        )

        if recent_scan:
            scan_id, results_json = recent_scan
            results = json.loads(results_json)
            return jsonify({
                'message': 'Using cached results from recent scan',
                'scan_id': scan_id,
                'status': 'completed',
                'results': results,
                'graph': convert_subdomains_to_graph(results),
                'cached': True
            })

        # Create new scan
        scan_id = DatabaseManager.execute_query(
            'INSERT INTO subdomain_scans (user_id, domain, status) VALUES (?, ?, ?)',
            (current_user_id, domain, 'running'), commit=True
        )

        # Start scanner
        scanner = UltimateSubdomainFinder(domain)
        future = thread_pool.submit(scanner.run_scan, scan_id)
        scan_tasks[scan_id] = future

        return jsonify({
            'message': 'ULTIMATE SCAN STARTED',
            'scan_id': scan_id,
            'status': 'running',
            'estimated_time': '5-10 minutes',
            'note': 'USING ALL WORKING TOOLS'
        }), 202

    except Exception as e:
        return jsonify({'error': f'Failed to start scan: {str(e)}'}), 500

@app.route('/api/subdomain/scan-status/<int:scan_id>', methods=['GET', 'OPTIONS'])
@token_required
def get_subdomain_scan_status(current_user_id, scan_id):
    if request.method == 'OPTIONS':
        return jsonify({'status': 'preflight'}), 200

    try:
        scan_data = DatabaseManager.execute_query(
            'SELECT status, results, subdomains_found, scan_methods FROM subdomain_scans WHERE id = ? AND user_id = ?',
            (scan_id, current_user_id), fetch_one=True
        )

        if not scan_data:
            return jsonify({'error': 'Scan not found'}), 404

        status, results_json, subdomains_found, scan_methods = scan_data
        response = {
            'status': status,
            'scan_id': scan_id,
            'scan_methods': scan_methods.split(',') if scan_methods else []
        }

        if status == 'completed' and results_json:
            results = json.loads(results_json)
            response['results'] = results
            response['graph'] = convert_subdomains_to_graph(results)
            response['subdomains_found'] = subdomains_found

        return jsonify(response)

    except Exception as e:
        return jsonify({'error': f'Failed to get scan status: {str(e)}'}), 500

@app.route('/api/subdomain/scan-history', methods=['GET', 'OPTIONS'])
@token_required
def get_scan_history(current_user_id):
    if request.method == 'OPTIONS':
        return jsonify({'status': 'preflight'}), 200

    try:
        scans = DatabaseManager.execute_query(
            'SELECT id, domain, status, subdomains_found, start_time, end_time, scan_methods FROM subdomain_scans WHERE user_id = ? ORDER BY start_time DESC LIMIT 10',
            (current_user_id,), fetch_all=True
        )

        history = []
        for scan in scans:
            history.append({
                'id': scan[0],
                'domain': scan[1],
                'status': scan[2],
                'subdomains_found': scan[3],
                'start_time': scan[4],
                'end_time': scan[5],
                'scan_methods': scan[6].split(',') if scan[6] else []
            })

        return jsonify({'history': history})

    except Exception as e:
        return jsonify({'error': f'Failed to get scan history: {str(e)}'}), 500

# File upload
@app.route('/api/upload-scan', methods=['POST', 'OPTIONS'])
@token_required
def upload_scan_file(current_user_id):
    if request.method == 'OPTIONS':
        return jsonify({'status': 'preflight'}), 200

    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if not file.filename.endswith('.json'):
            return jsonify({'error': 'Only JSON files are allowed'}), 400
        
        file_content = file.read()
        
        try:
            scan_data = json.loads(file_content)
        except json.JSONDecodeError as e:
            return jsonify({'error': f'Invalid JSON file: {str(e)}'}), 400
        
        if not isinstance(scan_data, dict) or 'domain' not in scan_data:
            return jsonify({'error': 'Invalid scan data format. Must contain "domain" field'}), 400
        
        file_id = str(uuid.uuid4())
        filename = f"{file_id}_{file.filename}"
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        
        with open(file_path, 'w') as f:
            json.dump(scan_data, f)
        
        file_size = os.path.getsize(file_path)
        
        scan_id = DatabaseManager.execute_query(
            'INSERT INTO uploaded_scans (user_id, filename, original_filename, file_size, scan_data) VALUES (?, ?, ?, ?, ?)',
            (current_user_id, filename, file.filename, file_size, json.dumps(scan_data)),
            commit=True
        )
        
        graph_data = convert_subdomains_to_graph(scan_data)
        
        return jsonify({
            'message': 'File uploaded successfully',
            'scan_id': scan_id,
            'filename': file.filename,
            'file_size': file_size,
            'results': scan_data,
            'graph': graph_data
        })
        
    except Exception as e:
        print(f"Upload error: {str(e)}")
        return jsonify({'error': f'Upload failed: {str(e)}'}), 500

@app.route('/api/uploaded-scans', methods=['GET', 'OPTIONS'])
@token_required
def get_uploaded_scans(current_user_id):
    if request.method == 'OPTIONS':
        return jsonify({'status': 'preflight'}), 200

    try:
        scans = DatabaseManager.execute_query(
            'SELECT id, filename, original_filename, file_size, uploaded_at FROM uploaded_scans WHERE user_id = ? ORDER BY uploaded_at DESC',
            (current_user_id,), fetch_all=True
        )

        scan_list = []
        for scan in scans:
            scan_list.append({
                'id': scan[0],
                'filename': scan[1],
                'original_filename': scan[2],
                'file_size': scan[3],
                'uploaded_at': scan[4]
            })

        return jsonify({'scans': scan_list})

    except Exception as e:
        return jsonify({'error': f'Failed to get uploaded scans: {str(e)}'}), 500

# Directory scanning
@app.route('/api/node/scan-directories', methods=['POST', 'OPTIONS'])
@token_required
def scan_node_directories(current_user_id):
    if request.method == 'OPTIONS':
        return jsonify({'status': 'preflight'}), 200
    
    data = request.get_json()
    node_url = data.get('url')
    
    if not node_url:
        return jsonify({'error': 'Node URL is required'}), 400
    
    try:
        # Ensure URL has protocol
        if not node_url.startswith(('http://', 'https://')):
            node_url = f"http://{node_url}"
        
        # Run directory scanning
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        scan_results = loop.run_until_complete(
            directory_scanner.scan_directories_async(node_url)
        )
        
        return jsonify({
            'node_url': node_url,
            'scan_results': scan_results,
            'scan_timestamp': datetime.now().isoformat()
        })
        
    except Exception as e:
        return jsonify({'error': f'Directory scan failed: {str(e)}'}), 500

# ==================== SYSTEM SETUP ====================
def set_process_priority():
    """Set NORMAL priority for maximum performance"""
    try:
        if hasattr(os, 'nice'):
            os.nice(0)  # NORMAL PRIORITY
        print(" Process priority set to NORMAL for ultimate performance")
    except Exception as e:
        print(f"⚠️ Could not set process priority: {e}")

def limit_memory_usage():
    """Allow more memory for large scans"""
    try:
        soft, hard = resource.getrlimit(resource.RLIMIT_AS)
        memory_limit = 3072 * 1024 * 1024  # 3GB for massive scans
        resource.setrlimit(resource.RLIMIT_AS, (memory_limit, hard))
        print(" Memory usage limited to 3GB")
    except Exception as e:
        print(f"⚠️ Could not set memory limits: {e}")

def cleanup():
    print(" Cleaning up resources...")
    thread_pool.shutdown(wait=False)
    print(" Cleanup completed")

atexit.register(cleanup)

# ==================== MAIN ENTRY POINT ====================
if __name__ == '__main__':
    set_process_priority()
    limit_memory_usage()
    init_db()
    
    print(" STARTING ULTIMATE SECURITYHUB BACKEND ")
    print(" API running on http://127.0.0.1:5000")
    print(" Scans take 5-10 minutes")
    
    app.run(debug=False, host='0.0.0.0', port=5000, threaded=True)