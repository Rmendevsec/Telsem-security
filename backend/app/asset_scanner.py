import requests
import whois
import dns.resolver
import re
import json
import time
from urllib.parse import urlparse, urljoin
from bs4 import BeautifulSoup
from concurrent.futures import ThreadPoolExecutor, as_completed
import threading

class AssetFinder:
    def __init__(self, target_url, max_threads=10):
        self.target_url = target_url.rstrip('/')
        self.base_domain = urlparse(target_url).netloc
        self.max_threads = max_threads
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (AssetFinder/1.0)'
        })
        
        self.discovered_assets = {
            'subdomains': set(),
            'endpoints': set(),
            'technologies': set(),
            'files': set(),
            'emails': set(),
            'ip_addresses': set(),
            'dns_records': {}
        }
        
        # Common subdomain wordlist
        self.subdomains_list = [
            'www', 'api', 'admin', 'test', 'dev', 'staging', 'mail',
            'ftp', 'cpanel', 'webmail', 'blog', 'shop', 'store',
            'app', 'apps', 'secure', 'portal', 'dashboard', 'cdn',
            'static', 'assets', 'img', 'images', 'media', 'download',
            'forum', 'support', 'help', 'docs', 'documentation',
            'status', 'monitor', 'backup', 'old', 'new', 'beta'
        ]

    def get_domain_info(self):
        """Get WHOIS and domain information"""
        try:
            domain_info = whois.whois(self.base_domain)
            return {
                'registrar': domain_info.registrar,
                'creation_date': str(domain_info.creation_date),
                'expiration_date': str(domain_info.expiration_date),
                'name_servers': list(domain_info.name_servers) if domain_info.name_servers else []
            }
        except Exception as e:
            return {'error': str(e)}

    def get_dns_records(self):
        """Get DNS records for the domain"""
        record_types = ['A', 'AAAA', 'MX', 'TXT', 'CNAME', 'NS']
        dns_info = {}
        
        for record_type in record_types:
            try:
                answers = dns.resolver.resolve(self.base_domain, record_type)
                dns_info[record_type] = [str(rdata) for rdata in answers]
            except Exception:
                dns_info[record_type] = []
        
        return dns_info

    def find_subdomains(self):
        """Discover subdomains using common patterns"""
        print(f"[*] Scanning for subdomains on {self.base_domain}...")
        
        def check_subdomain(subdomain):
            full_domain = f"{subdomain}.{self.base_domain}"
            url = f"https://{full_domain}"
            
            try:
                response = self.session.get(url, timeout=5, verify=False)
                if response.status_code < 400:
                    self.discovered_assets['subdomains'].add(full_domain)
                    return full_domain
            except requests.exceptions.RequestException:
                pass
            return None

        with ThreadPoolExecutor(max_workers=self.max_threads) as executor:
            futures = [executor.submit(check_subdomain, sub) for sub in self.subdomains_list]
            
            for future in as_completed(futures):
                result = future.result()
                if result:
                    print(f"[+] Found subdomain: {result}")

    def crawl_for_assets(self):
        """Crawl the main site for assets"""
        print(f"[*] Crawling {self.target_url} for assets...")
        
        try:
            response = self.session.get(self.target_url)
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # Find all links
            for link in soup.find_all('a', href=True):
                href = link['href']
                full_url = urljoin(self.target_url, href)
                self.discovered_assets['endpoints'].add(full_url)
            
            # Find scripts and stylesheets
            for script in soup.find_all('script', src=True):
                src = script['src']
                full_url = urljoin(self.target_url, src)
                self.discovered_assets['files'].add(full_url)
            
            for link in soup.find_all('link', href=True):
                href = link['href']
                full_url = urljoin(self.target_url, href)
                self.discovered_assets['files'].add(full_url)
            
            # Find images
            for img in soup.find_all('img', src=True):
                src = img['src']
                full_url = urljoin(self.target_url, src)
                self.discovered_assets['files'].add(full_url)
            
            # Extract emails
            email_pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
            emails = re.findall(email_pattern, response.text)
            self.discovered_assets['emails'].update(emails)
            
            # Detect technologies
            self.detect_technologies(response)
            
        except Exception as e:
            print(f"[-] Crawling error: {e}")

    def detect_technologies(self, response):
        """Detect web technologies from response"""
        tech_indicators = {
            'React': ['react', 'react-dom'],
            'Vue.js': ['vue', 'vue-router'],
            'Angular': ['angular', 'ng-'],
            'jQuery': ['jquery'],
            'Bootstrap': ['bootstrap'],
            'WordPress': ['wp-content', 'wordpress'],
            'Django': ['csrfmiddlewaretoken', 'django'],
            'Laravel': ['laravel'],
            'Express.js': ['express'],
            'Nginx': ['nginx'],
            'Apache': ['apache']
        }
        
        headers = response.headers
        body = response.text.lower()
        
        for tech, indicators in tech_indicators.items():
            for indicator in indicators:
                if indicator in body or any(indicator in str(h).lower() for h in headers.values()):
                    self.discovered_assets['technologies'].add(tech)
                    break

    def scan_common_endpoints(self):
        """Scan for common API endpoints and files"""
        common_endpoints = [
            '/api', '/api/v1', '/api/v2', '/graphql', '/admin', '/wp-admin',
            '/phpmyadmin', '/cpanel', '/webmail', '/backup', '/config',
            '/.env', '/robots.txt', '/sitemap.xml', '/.git/config',
            '/package.json', '/composer.json', '/yarn.lock'
        ]
        
        def check_endpoint(endpoint):
            url = urljoin(self.target_url, endpoint)
            try:
                response = self.session.get(url, timeout=5)
                if response.status_code < 400:
                    self.discovered_assets['endpoints'].add(url)
                    return url
            except:
                pass
            return None

        with ThreadPoolExecutor(max_workers=self.max_threads) as executor:
            futures = [executor.submit(check_endpoint, ep) for ep in common_endpoints]
            
            for future in as_completed(futures):
                result = future.result()
                if result:
                    print(f"[+] Found endpoint: {result}")

    def scan(self):
        """Run complete asset discovery scan"""
        print(f"[*] Starting asset discovery for: {self.target_url}")
        
        # Get domain information
        print("[*] Gathering domain information...")
        self.discovered_assets['domain_info'] = self.get_domain_info()
        self.discovered_assets['dns_records'] = self.get_dns_records()
        
        # Run scans
        self.find_subdomains()
        self.crawl_for_assets()
        self.scan_common_endpoints()
        
        # Convert sets to lists for JSON serialization
        result = {}
        for key, value in self.discovered_assets.items():
            if isinstance(value, set):
                result[key] = list(value)
            else:
                result[key] = value
        
        print(f"[*] Scan completed! Found {len(result['subdomains'])} subdomains, {len(result['endpoints'])} endpoints")
        
        return result