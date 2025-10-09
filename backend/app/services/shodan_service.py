import requests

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
        
        try:
          
            # response = requests.get(f"https://api.shodan.io/shodan/host/{ip}?key=SHODAN_API_KEY")
            # return response.json()
            pass
        except Exception as e:
            return {"error": f"Shodan error: {str(e)}"}
    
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
            
            # Uncomment for real HTTP testing:
            """
            response = requests.get(url, timeout=10, verify=False)
            return {
                'url': url,
                'status_code': response.status_code,
                'headers': dict(response.headers),
                'accessible': response.status_code < 400
            }
            """
        except Exception as e:
            return {
                'url': url,
                'status_code': 0,
                'error': str(e),
                'accessible': False
            }