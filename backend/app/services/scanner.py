from .subfinder_service import SubfinderService
from .shodan_service import ShodanService
import time

class DomainScanner:
    def __init__(self):
        self.subfinder = SubfinderService()
        self.shodan = ShodanService()
    
    def scan_domain(self, domain):
        """Main scanning function"""
        start_time = time.time()
        
        # Step 1: Find subdomains
        print(f"Finding subdomains for {domain}...")
        subdomains_result = self.subfinder.find_subdomains(domain)
        
        if isinstance(subdomains_result, dict) and 'error' in subdomains_result:
            return {"error": subdomains_result['error']}
        
        subdomains = subdomains_result[:20]  # Limit for demo
        
        # Step 2: Process each subdomain
        results = {
            'domain': domain,
            'scan_time': time.time() - start_time,
            'subdomains': [],
            'summary': {
                'total_subdomains': len(subdomains),
                'vulnerabilities_found': 0,
                'open_ports': 0,
                'accessible_endpoints': 0
            }
        }
        
        # Process subdomains
        for subdomain in subdomains:
            subdomain_result = self.process_subdomain(subdomain)
            if subdomain_result:
                results['subdomains'].append(subdomain_result)
                
                # Update summary
                if subdomain_result.get('accessible'):
                    results['summary']['accessible_endpoints'] += 1
                results['summary']['open_ports'] += len(subdomain_result.get('ports', []))
                results['summary']['vulnerabilities_found'] += len(subdomain_result.get('vulnerabilities', []))
        
        return results
    
    def process_subdomain(self, subdomain):
        """Process individual subdomain"""
        if not subdomain:
            return None
        
        result = {
            'subdomain': subdomain,
            'ip': None,
            'shodan_data': {},
            'accessible': False,
            'ports': [],
            'vulnerabilities': []
        }
        
        # Resolve IP
        result['ip'] = self.subfinder.resolve_ip(subdomain)
        
        # Get Shodan data if IP exists
        if result['ip']:
            shodan_result = self.shodan.get_host_info(result['ip'])
            if not shodan_result.get('error'):
                result['shodan_data'] = shodan_result
                result['ports'] = shodan_result.get('ports', [])
                result['vulnerabilities'] = shodan_result.get('vulnerabilities', [])
        
        # Test endpoint accessibility
        for protocol in ['https', 'http']:
            url = f"{protocol}://{subdomain}"
            endpoint_test = self.shodan.test_endpoint(url)
            if endpoint_test.get('accessible'):
                result['accessible'] = True
                result['tested_url'] = url
                break
        
        return result
class ShodanService:
    def __init__(self):
        self.api_key = None  # Set your Shodan API key here
    
    def get_host_info(self, ip):
        """Get host information from Shodan"""
        if not self.api_key:
            # Return sample data for demo
            return {
                'ip': ip,
                'ports': [80, 443, 22, 21],
                'vulnerabilities': ['CVE-2021-44228', 'CVE-2022-22965'] if ip == "192.168.1.103" else [],
                'org': 'Sample Organization',
                'os': 'Linux',
                'data': []
            }
    
    def test_endpoint(self, url):
        """Test if an endpoint is accessible"""
        try:
            # For demo, simulate responses
            accessible_domains = ['www.', 'api.', 'mail.']
            is_accessible = any(domain in url for domain in accessible_domains)
            
            return {
                'url': url,
                'status_code': 200 if is_accessible else 404,
                'accessible': is_accessible
            }
        except Exception as e:
            return {
                'url': url,
                'status_code': 0,
                'error': str(e),
                'accessible': False
            }