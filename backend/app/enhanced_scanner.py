import nmap
import json
import yaml
import socket
import netaddr
from concurrent.futures import ThreadPoolExecutor
import time
import os

class EnhancedNetworkScanner:
    def __init__(self):
        self.nm = nmap.PortScanner()
        self.discovered_hosts = []
        # Local OUI database for MAC vendor lookup
        self.oui_database = {
            "00:50:56": "VMware, Inc.",
            "00:0C:29": "VMware, Inc.", 
            "00:1C:42": "Parallels, Inc.",
            "00:03:FF": "Microsoft",
            "00:1B:21": "Cisco Systems",
            "00:24:81": "Cisco Systems",
            "00:26:BB": "Cisco Systems",
            "08:00:27": "Oracle VirtualBox",
            "00:15:5D": "Microsoft Hyper-V",
            "00:1A:4B": "Raspberry Pi Foundation",
            "B8:27:EB": "Raspberry Pi Foundation",
            "DC:A6:32": "Raspberry Pi Foundation",
            "00:1E:06": "Netgear",
            "00:26:F2": "Netgear",
            "00:1F:33": "Netgear",
            "00:1B:2F": "Netgear",
            "00:18:4D": "Netgear",
            "00:14:6C": "Netgear",
            "00:0F:B5": "Netgear",
            "00:1E:2A": "TP-Link",
            "00:23:CD": "TP-Link",
            "00:1D:0F": "TP-Link",
            "00:17:3F": "TP-Link",
            "00:19:E0": "TP-Link",
            "00:21:27": "TP-Link",
            "00:26:4A": "TP-Link",
            "00:03:7F": "TP-Link",
            "00:13:10": "TP-Link",
            "00:14:78": "TP-Link",
            "00:16:E6": "TP-Link",
            "00:18:02": "TP-Link",
            "00:19:C0": "TP-Link",
            "00:1C:10": "D-Link",
            "00:1B:11": "D-Link",
            "00:1C:F0": "D-Link",
            "00:21:91": "D-Link",
            "00:26:5A": "D-Link",
            "00:50:BA": "D-Link",
            "00:0D:88": "D-Link",
            "00:13:46": "D-Link",
            "00:15:E9": "D-Link",
            "00:17:9A": "D-Link",
            "00:19:5B": "D-Link",
            "00:1A:A0": "D-Link",
            "00:22:B0": "D-Link",
            "00:24:01": "D-Link",
            "00:25:5E": "D-Link",
            "00:11:95": "Buffalo Inc.",
            "00:1D:73": "Buffalo Inc.",
            "00:24:A5": "Buffalo Inc.",
            "00:90:A2": "Intel",
            "00:02:B3": "Intel",
            "00:03:47": "Intel",
            "00:04:23": "Intel",
            "00:07:E9": "Intel",
            "00:0C:F1": "Intel",
            "00:11:11": "Intel",
            "00:13:02": "Intel",
            "00:13:20": "Intel",
            "00:15:17": "Intel",
            "00:16:6F": "Intel",
            "00:16:76": "Intel",
            "00:18:DE": "Intel",
            "00:19:D1": "Intel",
            "00:1B:77": "Intel",
            "00:1C:BF": "Intel",
            "00:1D:E0": "Intel",
            "00:1E:64": "Intel",
            "00:1E:67": "Intel",
            "00:21:6A": "Intel",
            "00:22:FA": "Intel",
            "00:23:14": "Intel",
            "00:24:D6": "Intel",
            "00:25:00": "Intel",
            "00:26:C7": "Intel",
            "00:50:8B": "Realtek",
            "00:E0:4C": "Realtek",
            "00:14:2A": "Realtek",
            "00:18:F3": "Realtek",
            "00:1F:1F": "Realtek",
            "00:21:85": "Realtek",
            "00:23:54": "Realtek",
            "00:24:1D": "Realtek",
            "00:26:18": "Realtek",
            "00:0C:6E": "QLogic",
            "00:0E:0C": "QLogic",
            "00:11:75": "QLogic",
            "00:14:EE": "QLogic",
            "00:1A:64": "QLogic",
            "00:1B:32": "QLogic",
            "00:1C:23": "QLogic",
            "00:1D:71": "QLogic",
            "00:1E:14": "QLogic",
            "00:1F:4B": "QLogic",
            "00:21:86": "QLogic",
            "00:22:38": "QLogic",
            "00:23:7D": "QLogic",
            "00:24:8C": "QLogic",
            "00:26:88": "QLogic",
            "00:90:27": "Broadcom",
            "00:05:B5": "Broadcom",
            "00:10:18": "Broadcom",
            "00:14:5F": "Broadcom",
            "00:17:F2": "Broadcom",
            "00:18:74": "Broadcom",
            "00:1A:A1": "Broadcom",
            "00:1B:FC": "Broadcom",
            "00:1C:43": "Broadcom",
            "00:1D:7E": "Broadcom",
            "00:1E:37": "Broadcom",
            "00:1F:84": "Broadcom",
            "00:21:5C": "Broadcom",
            "00:22:6B": "Broadcom",
            "00:23:AE": "Broadcom",
            "00:24:8D": "Broadcom",
            "00:26:5D": "Broadcom"
        }

    def load_config(self):
        """Load configuration from YAML file"""
        try:
            config_path = '../config/scanner_config.yaml'
            with open(config_path, 'r') as f:
                return yaml.safe_load(f)
        except Exception as e:
            print(f"Error loading config: {e}")
            # Return default config
            return {
                'network_ranges': ['192.168.1.0/24'],
                'scan_settings': {
                    'timeout': 2,
                    'max_workers': 50
                }
            }

    def get_mac_vendor(self, mac_address):
        """Get vendor information from MAC address using local OUI database."""
        if not mac_address or mac_address == 'Unknown':
            return "Unknown"
        
        try:
            # Normalize MAC address
            mac = mac_address.upper().replace('-', ':')
            
            # Extract OUI (first 8 characters including colons)
            oui = ':'.join(mac.split(':')[:3])
            
            # Check local database
            if oui in self.oui_database:
                return self.oui_database[oui]
            else:
                return "Unknown Vendor"
            
        except Exception as e:
            print(f"Error looking up MAC vendor: {e}")
            return "Unknown"

    def get_hostname(self, ip):
        """Try to resolve hostname for IP address"""
        try:
            return socket.gethostbyaddr(ip)[0]
        except:
            return "Unknown"

    def perform_os_detection(self, ip):
        """Perform OS detection using nmap"""
        try:
            print(f"  Performing OS detection on {ip}...")
            result = self.nm.scan(ip, arguments='-O')
            if ip in result['scan']:
                host_data = result['scan'][ip]
                if 'osmatch' in host_data and host_data['osmatch']:
                    return host_data['osmatch'][0]['name']
                elif 'osclass' in host_data and host_data['osclass']:
                    return host_data['osclass'][0]['osfamily']
            return "Unknown"
        except Exception as e:
            print(f"  OS detection failed for {ip}: {e}")
            return "Unknown"

    def perform_detailed_port_scan(self, ip):
        """Perform detailed port scan with service detection"""
        try:
            print(f"  Scanning ports on {ip}...")
            result = self.nm.scan(ip, arguments='-sS -sV --top-ports 100')
            open_ports = []
            
            if ip in result['scan']:
                host_data = result['scan'][ip]
                # Check TCP ports
                if 'tcp' in host_data:
                    for port, port_info in host_data['tcp'].items():
                        if port_info['state'] == 'open':
                            open_ports.append({
                                'port': port,
                                'service': port_info.get('name', 'unknown'),
                                'version': port_info.get('version', ''),
                                'state': port_info['state'],
                                'protocol': 'tcp'
                            })
                # Check UDP ports (optional - can be slow)
                if 'udp' in host_data:
                    for port, port_info in host_data['udp'].items():
                        if port_info['state'] == 'open':
                            open_ports.append({
                                'port': port,
                                'service': port_info.get('name', 'unknown'),
                                'version': port_info.get('version', ''),
                                'state': port_info['state'],
                                'protocol': 'udp'
                            })
            return open_ports
        except Exception as e:
            print(f"  Port scan failed for {ip}: {e}")
            return []

    def scan_single_host(self, ip):
        """Scan a single host and return detailed information"""
        try:
            print(f"Scanning {ip}...")
            
            # First do a basic ping scan to check if host is up
            ping_result = self.nm.scan(hosts=ip, arguments='-sn')
            
            if ip not in ping_result['scan']:
                return None
            
            host_data = ping_result['scan'][ip]
            
            # Get basic host information
            host_info = {
                'id': ip,
                'ip': ip,
                'label': f"Host_{ip.split('.')[-1]}",
                'mac': 'Unknown',
                'vendor': 'Unknown',
                'hostname': self.get_hostname(ip),
                'os': 'Unknown',
                'open_ports': [],
                'type': 'unknown',
                'status': 'up',
                'subnet': f"{'.'.join(ip.split('.')[:3])}.0/24"
            }
            
            # Get MAC address if available
            if 'addresses' in host_data and 'mac' in host_data['addresses']:
                host_info['mac'] = host_data['addresses']['mac']
                host_info['vendor'] = self.get_mac_vendor(host_info['mac'])
            
            # Perform detailed scans
            host_info['open_ports'] = self.perform_detailed_port_scan(ip)
            host_info['os'] = self.perform_os_detection(ip)
            
            # Determine device type based on open ports and OS
            host_info['type'] = self.classify_device(host_info)
            
            # Update label based on device type
            if host_info['type'] != 'unknown':
                host_info['label'] = f"{host_info['type'].replace('_', ' ').title()}_{ip.split('.')[-1]}"
            
            print(f"  ✅ Found: {ip} - {host_info['hostname']} - {host_info['os']}")
            return host_info
            
        except Exception as e:
            print(f"  ❌ Error scanning {ip}: {e}")
            return None

    def classify_device(self, host_info):
        """Classify device based on open ports and OS information"""
        if not host_info['open_ports']:
            return 'client'
        
        port_services = [port['service'] for port in host_info['open_ports']]
        os_info = host_info['os'].lower()
        
        # Check for specific services
        if 'http' in port_services or 'https' in port_services or 'www' in port_services:
            return 'web_server'
        elif 'ssh' in port_services:
            return 'linux_server'
        elif 'microsoft-ds' in port_services or 'netbios' in port_services or 'ms-wbt-server' in port_services:
            return 'windows_server'
        elif 'domain' in port_services:
            return 'dns_server'
        elif 'printer' in port_services or 'ipp' in port_services:
            return 'printer'
        elif 'router' in os_info or 'gateway' in os_info:
            return 'router'
        elif 'switch' in os_info:
            return 'switch'
        else:
            # Check OS for classification
            if 'linux' in os_info:
                return 'linux_server'
            elif 'windows' in os_info:
                return 'windows_server'
            else:
                return 'server'

    def scan_network_range(self, network_range):
        """Scan a specific network range"""
        print(f"🔍 Scanning network range: {network_range}")
        
        try:
            # Generate all IPs in the network range
            network = netaddr.IPNetwork(network_range)
            ip_list = [str(ip) for ip in network if ip != network.network and ip != network.broadcast]
            
            # Use threading for concurrent scanning
            discovered_hosts = []
            config = self.load_config()
            max_workers = config['scan_settings']['max_workers']
            
            with ThreadPoolExecutor(max_workers=max_workers) as executor:
                # Submit all scan tasks
                future_to_ip = {executor.submit(self.scan_single_host, ip): ip for ip in ip_list}
                
                # Collect results as they complete
                for future in future_to_ip:
                    result = future.result()
                    if result:
                        discovered_hosts.append(result)
            
            return discovered_hosts
            
        except Exception as e:
            print(f"❌ Error scanning network range {network_range}: {e}")
            return []

    def generate_network_graph(self):
        """Convert scan results to network graph format"""
        nodes = []
        edges = []
        
        # Create gateway nodes for each subnet
        subnets = set(host['subnet'] for host in self.discovered_hosts)
        
        for subnet in subnets:
            # Assume .1 is gateway for each subnet
            gateway_ip = subnet.replace('.0/24', '.1')
            gateway_node = {
                'id': f"gateway_{subnet.replace('/', '_')}",
                'label': f"Gateway_{subnet}",
                'type': 'router',
                'group': 'infrastructure',
                'ip': gateway_ip,
                'subnet': subnet,
                'title': f"Subnet Gateway: {subnet}",
                'status': 'up'
            }
            nodes.append(gateway_node)
        
        # Add discovered hosts
        for host in self.discovered_hosts:
            # Create detailed title/tooltip
            host['title'] = self.create_host_tooltip(host)
            nodes.append(host)
            
            # Connect to appropriate gateway
            gateway_id = f"gateway_{host['subnet'].replace('/', '_')}"
            edges.append({
                'from': gateway_id,
                'to': host['id'],
                'label': 'network',
                'type': 'connection'
            })
        
        # Create logical service connections
        self.create_service_connections(edges)
        
        return {
            'nodes': nodes,
            'edges': edges,
            'metadata': {
                'total_hosts': len(self.discovered_hosts),
                'scan_time': time.strftime('%Y-%m-%d %H:%M:%S'),
                'subnets': list(subnets)
            }
        }

    def create_host_tooltip(self, host):
        """Create detailed tooltip information for hosts"""
        tooltip = f"""
        <b>IP Address:</b> {host['ip']}<br/>
        <b>Hostname:</b> {host['hostname']}<br/>
        <b>MAC Address:</b> {host['mac']}<br/>
        <b>Vendor:</b> {host['vendor']}<br/>
        <b>OS:</b> {host['os']}<br/>
        <b>Type:</b> {host['type']}<br/>
        <b>Open Ports:</b> {len(host['open_ports'])}
        """
        
        if host['open_ports']:
            tooltip += "<br/><b>Port Details:</b><br/>"
            for port in host['open_ports'][:3]:  # Show first 3 ports
                tooltip += f"  Port {port['port']}: {port['service']} {port['version']}<br/>"
            if len(host['open_ports']) > 3:
                tooltip += f"  ... and {len(host['open_ports']) - 3} more"
        
        return tooltip

    def create_service_connections(self, edges):
        """Create logical connections between devices based on services"""
        web_servers = [h for h in self.discovered_hosts if h['type'] == 'web_server']
        dns_servers = [h for h in self.discovered_hosts if h['type'] == 'dns_server']
        clients = [h for h in self.discovered_hosts if h['type'] in ['client', 'unknown']]
        
        # Connect clients to web servers (simulating web traffic)
        for client in clients[:min(2, len(clients))]:
            for server in web_servers:
                edges.append({
                    'from': client['id'],
                    'to': server['id'],
                    'label': 'http',
                    'type': 'service'
                })
        
        # Connect all devices to DNS servers
        for dns_server in dns_servers:
            for client in clients[:min(3, len(clients))]:
                edges.append({
                    'from': client['id'],
                    'to': dns_server['id'],
                    'label': 'dns',
                    'type': 'service'
                })

    def scan_network(self):
        """Main scanning function"""
        config = self.load_config()
        network_ranges = config['network_ranges']
        
        print("🚀 Starting Enhanced Network Scanner")
        print("=" * 50)
        
        start_time = time.time()
        
        # Scan each network range
        for network_range in network_ranges:
            print(f"\n📡 Scanning: {network_range}")
            hosts = self.scan_network_range(network_range)
            self.discovered_hosts.extend(hosts)
        
        end_time = time.time()
        
        print("\n" + "=" * 50)
        print(f"✅ Scan completed in {end_time - start_time:.2f} seconds")
        print(f"📊 Found {len(self.discovered_hosts)} active hosts")
        
        # Generate network graph data
        network_data = self.generate_network_graph()
        
        # Save results
        self.save_results(network_data)
        
        return network_data

    def save_results(self, network_data):
        """Save scan results to files"""
        try:
            # Ensure data directory exists
            os.makedirs('../data', exist_ok=True)
            
            # Save raw scan results
            with open('../data/raw_scan_results.json', 'w') as f:
                json.dump(self.discovered_hosts, f, indent=2)
            
            # Save network graph data
            with open('../data/network_graph.json', 'w') as f:
                json.dump(network_data, f, indent=2)
            
            print(f"💾 Results saved to data folder")
            print(f"   - raw_scan_results.json ({len(self.discovered_hosts)} hosts)")
            print(f"   - network_graph.json ({len(network_data['nodes'])} nodes, {len(network_data['edges'])} edges)")
            
        except Exception as e:
            print(f"❌ Error saving results: {e}")

def main():
    scanner = EnhancedNetworkScanner()
    
    try:
        # Perform the enhanced scan
        network_data = scanner.scan_network()
        
        # Print summary
        if scanner.discovered_hosts:
            print("\n📋 Discovered Hosts Summary:")
            print("-" * 40)
            for host in scanner.discovered_hosts:
                print(f"   • {host['ip']} - {host['label']} ({host['type']})")
                if host['open_ports']:
                    print(f"     Open ports: {len(host['open_ports'])}")
        
    except Exception as e:
        print(f"❌ Scanning failed: {e}")

if __name__ == "__main__":
    main()