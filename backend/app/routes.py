import uuid
import json
import datetime
import threading
from functools import wraps

from flask import Blueprint, request, jsonify
from . import db, limiter
from .models import ScanResult
from .services.scanner import DomainScanner
from .services.subfinder_service import SubfinderService
from .utils.auth import token_required

main_bp = Blueprint('main', __name__)

# Initialize scanner
scanner = DomainScanner()

# Global variables for subdomain scanning
active_subdomain_scans = {}
subdomain_scan_results = {}
subdomain_scan_history = []

@main_bp.route('/api/scan', methods=['POST'])
@token_required
@limiter.limit("10 per minute")
def scan_domain(current_user_id):
    """Scan domain endpoint"""
    try:
        data = request.get_json()
        domain = data.get('domain')
        
        if not domain:
            return jsonify({'error': 'Domain is required'}), 400
        
        print(f"🎯 Starting scan for domain: {domain}, user: {current_user_id}")
        
        # Perform scan
        result = scanner.scan_domain(domain)
        
        if 'error' in result:
            return jsonify(result), 500
        
        # Save to database
        scan_record = ScanResult(
            domain=domain,
            subdomains_count=result['summary']['total_subdomains'],
            vulnerabilities_count=result['summary']['vulnerabilities_found'],
            open_ports_count=result['summary']['open_ports'],
            json_result=json.dumps(result)
        )
        db.session.add(scan_record)
        db.session.commit()
        
        # Convert to graph format
        graph_data = convert_scan_to_graph(result)
        
        return jsonify({
            'message': 'Scan completed successfully',
            'scan_data': result,
            'graph_data': graph_data,
            'scan_id': scan_record.id
        })
    
    except Exception as e:
        print(f"❌ Scan error: {str(e)}")
        return jsonify({'error': str(e)}), 500

@main_bp.route('/api/upload', methods=['POST'])
@token_required
@limiter.limit("10 per minute")
def upload_json(current_user_id):
    """Upload and parse JSON file"""
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file uploaded'}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if file and file.filename.endswith('.json'):
            data = json.load(file)
            graph_data = convert_scan_to_graph(data)
            return jsonify({
                'message': 'File uploaded successfully',
                'scan_data': data,
                'graph_data': graph_data
            })
        else:
            return jsonify({'error': 'Invalid file type. Please upload JSON.'}), 400
    
    except json.JSONDecodeError:
        return jsonify({'error': 'Invalid JSON file'}), 400
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@main_bp.route('/api/history', methods=['GET'])
@token_required
@limiter.limit("30 per minute")
def get_history(current_user_id):
    """Get scan history"""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        
        scans = ScanResult.query.order_by(ScanResult.timestamp.desc()).paginate(
            page=page, per_page=per_page, error_out=False
        )
        
        return jsonify({
            'scans': [scan.to_dict() for scan in scans.items],
            'total': scans.total,
            'pages': scans.pages,
            'current_page': page
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@main_bp.route('/api/scan-results', methods=['GET'])
@token_required
@limiter.limit("30 per minute")
def get_scan_results_graph(current_user_id):
    """Get scan results formatted for graph visualization"""
    try:
        domain = request.args.get('domain', 'example.com')
        
        print(f"🔍 Fetching graph data for domain: {domain}, user: {current_user_id}")
        
        # Check if we have existing scan results for this domain
        scan_data = ScanResult.query.filter(
            ScanResult.domain.contains(domain)
        ).order_by(ScanResult.timestamp.desc()).first()
        
        if scan_data and scan_data.json_result:
            print("✅ Found existing scan results")
            # Convert existing scan results to graph format
            scan_results = json.loads(scan_data.json_result)
            graph_data = convert_scan_to_graph(scan_results)
            return jsonify(graph_data), 200
        else:
            print("📊 Generating sample graph data")
            # Generate sample graph data based on domain structure
            return jsonify(generate_domain_graph(domain)), 200
            
    except Exception as e:
        print(f"❌ Error getting scan results: {str(e)}")
        # Fallback to sample data
        return jsonify(generate_domain_graph(domain)), 200

@main_bp.route('/api/subdomain/start-scan', methods=['POST'])
@token_required
@limiter.limit("5 per minute")
def start_subdomain_scan(current_user_id):
    try:
        data = request.get_json()
        domain = data.get('domain')
        
        if not domain:
            return jsonify({'error': 'Domain is required'}), 400
        
        scan_id = str(uuid.uuid4())
        scanner = SubfinderService(domain)
        
        # Store scan in active scans
        active_subdomain_scans[scan_id] = {
            'status': 'running',
            'progress': 0,
            'found': 0,
            'scanned': 0,
            'start_time': datetime.datetime.now().isoformat()
        }
        
        # Start scan in background thread
        thread = threading.Thread(target=scanner.run_scan, args=(scan_id,))
        thread.daemon = True
        thread.start()
        
        return jsonify({
            'scanId': scan_id,
            'status': 'started',
            'message': f'Subdomain scan started for {domain}'
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@main_bp.route('/api/subdomain/scan-results/<scan_id>', methods=['GET'])
@token_required
@limiter.limit("30 per minute")
def get_subdomain_scan_results(current_user_id, scan_id):
    try:
        if scan_id not in active_subdomain_scans:
            return jsonify({'error': 'Subdomain scan not found'}), 404
        
        scan_data = active_subdomain_scans[scan_id]
        
        if scan_data['status'] == 'completed' and scan_id in subdomain_scan_results:
            return jsonify({'status': 'completed', 'results': subdomain_scan_results[scan_id]})
        
        if scan_data['status'] == 'running':
            return jsonify({
                'status': 'running',
                'stats': {
                    'progress': scan_data['progress'],
                    'found': scan_data['found'],
                    'scanned': scan_data['scanned']
                }
            })
        
        if scan_data['status'] == 'failed':
            return jsonify({'status': 'failed', 'error': scan_data.get('error', 'Unknown error')})
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@main_bp.route('/api/scan/status/<int:scan_id>', methods=['GET'])
@token_required
@limiter.limit("30 per minute")
def get_scan_status(current_user_id, scan_id):
    """Get scan status and updated graph data"""
    try:
        scan_data = ScanResult.query.filter_by(id=scan_id).first()
        
        if not scan_data:
            return jsonify({'error': 'Scan not found'}), 404
        
        response = {'status': 'completed'}  # Assuming all scans are completed immediately for now
        
        if scan_data.json_result:
            results = json.loads(scan_data.json_result)
            response['graph'] = convert_scan_to_graph(results)
            response['vulnerabilities'] = len(results.get('vulnerabilities', []))
        
        return jsonify(response), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@main_bp.route('/api/sample-graph', methods=['GET'])
@limiter.limit("60 per minute")
def get_sample_graph():
    """Get sample graph data without authentication"""
    domain = request.args.get('domain', 'example.com')
    return jsonify(generate_domain_graph(domain)), 200

@main_bp.route('/api/health', methods=['GET'])
@limiter.limit("100 per minute")
def health_check():
    return jsonify({'status': 'healthy', 'message': 'Subdomain Intelligence API is running'})

@main_bp.route('/api/debug/routes', methods=['GET'])
def debug_routes():
    """Debug endpoint to see all available routes"""
    routes = []
    for rule in main_bp.url_map.iter_rules():
        if rule.endpoint != 'static':
            routes.append({
                'endpoint': rule.endpoint,
                'methods': list(rule.methods),
                'path': str(rule)
            })
    return jsonify({'routes': routes})

@main_bp.route('/api/register', methods=['POST'])
@limiter.limit("10 per minute")
def register():
    """User registration endpoint"""
    from .utils.auth import hash_password
    import sqlite3
    
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No JSON data received'}), 400
        
        username = data.get('username')
        email = data.get('email')
        password = data.get('password')
        
        if not all([username, email, password]):
            return jsonify({'error': 'All fields are required'}), 400
        
        hashed_password = hash_password(password)
        
        # Simple user creation for demo
        conn = sqlite3.connect('securityhub.db')
        cursor = conn.cursor()
        
        cursor.execute(
            'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
            (username, email, hashed_password, 'user')
        )
        conn.commit()
        conn.close()
        
        return jsonify({'message': 'User created successfully'}), 201
        
    except sqlite3.IntegrityError:
        return jsonify({'error': 'Username or email already exists'}), 400
    except Exception as e:
        return jsonify({'error': f'Registration failed: {str(e)}'}), 500

@main_bp.route('/api/login', methods=['POST'])
@limiter.limit("10 per minute")
def login():
    """User login endpoint"""
    from .utils.auth import hash_password
    import sqlite3
    import jwt
    import datetime
    
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No JSON data received'}), 400
        
        username = data.get('username')
        password = data.get('password')
        
        if not username or not password:
            return jsonify({'error': 'Username and password are required'}), 400
        
        hashed_password = hash_password(password)
        
        conn = sqlite3.connect('securityhub.db')
        cursor = conn.cursor()
        
        user = cursor.execute(
            'SELECT * FROM users WHERE username = ? AND password = ?', 
            (username, hashed_password)
        ).fetchone()
        
        conn.close()
        
        if user:
            token_payload = {
                'user_id': user[0],
                'username': user[1],
                'exp': datetime.datetime.utcnow() + datetime.timedelta(hours=24)
            }
            token = jwt.encode(token_payload, 'jwt-super-secret-key-change-this-too', algorithm='HS256')
            
            return jsonify({
                'message': 'Login successful',
                'access_token': token,
                'user': {
                    'id': user[0],
                    'username': user[1],
                    'email': user[2],
                    'role': user[4]
                }
            }), 200
        
        return jsonify({'error': 'Invalid credentials'}), 401
        
    except Exception as e:
        return jsonify({'error': f'Login failed: {str(e)}'}), 500

def generate_domain_graph(domain):
    """Generate sample graph structure for a domain"""
    base_nodes = [
        {"id": "root", "label": domain, "type": "domain"},
        {"id": "www", "label": f"www.{domain}", "type": "subdomain"},
        {"id": "api", "label": f"api.{domain}", "type": "subdomain"},
        {"id": "mail", "label": f"mail.{domain}", "type": "subdomain"},
        {"id": "admin", "label": f"admin.{domain}", "type": "subdomain"},
        {"id": "ip1", "label": "192.168.1.100", "type": "ip"},
        {"id": "ip2", "label": "192.168.1.101", "type": "ip"},
        {"id": "ip3", "label": "192.168.1.102", "type": "ip"},
        {"id": "endpoint1", "label": "/api/v1/users", "type": "endpoint"},
        {"id": "endpoint2", "label": "/login", "type": "endpoint"},
        {"id": "endpoint3", "label": "/admin", "type": "endpoint"},
    ]
    
    base_edges = [
        {"source": "root", "target": "www", "label": "has subdomain"},
        {"source": "root", "target": "api", "label": "has subdomain"},
        {"source": "root", "target": "mail", "label": "has subdomain"},
        {"source": "root", "target": "admin", "label": "has subdomain"},
        {"source": "www", "target": "ip1", "label": "resolvesTo"},
        {"source": "api", "target": "ip2", "label": "resolvesTo"},
        {"source": "mail", "target": "ip3", "label": "resolvesTo"},
        {"source": "www", "target": "endpoint1", "label": "hosts endpoint"},
        {"source": "www", "target": "endpoint2", "label": "hosts endpoint"},
        {"source": "api", "target": "endpoint3", "label": "hosts endpoint"},
        {"source": "ip1", "target": "endpoint1", "label": "serves"},
        {"source": "ip1", "target": "endpoint2", "label": "serves"},
        {"source": "ip2", "target": "endpoint3", "label": "serves"},
    ]
    
    return {
        "nodes": base_nodes,
        "edges": base_edges,
        "scan_timestamp": datetime.datetime.now().isoformat(),
        "domain": domain,
        "total_nodes": len(base_nodes),
        "total_edges": len(base_edges),
        "message": "Sample data - integrate with real scanners for live data"
    }

def convert_scan_to_graph(scan_data):
    """Convert security scan results to graph format"""
    nodes = []
    edges = []
    node_id_map = {}
    
    target = scan_data.get('domain', 'unknown')
    
    # Add main domain node
    domain_node_id = "domain_root"
    nodes.append({"id": domain_node_id, "label": target, "type": "domain"})
    node_id_map[target] = domain_node_id
    
    # Process subdomains
    for i, subdomain_data in enumerate(scan_data.get('subdomains', [])):
        subdomain = subdomain_data.get('subdomain', '')
        if subdomain and subdomain not in node_id_map:
            subdomain_id = f"subdomain_{i}"
            nodes.append({
                "id": subdomain_id, 
                "label": subdomain, 
                "type": "subdomain",
                "data": subdomain_data
            })
            node_id_map[subdomain] = subdomain_id
            
            # Connect to domain
            edges.append({
                "source": domain_node_id, 
                "target": subdomain_id, 
                "label": "has subdomain"
            })
            
            # Add IP if available
            ip = subdomain_data.get('ip')
            if ip and ip not in node_id_map:
                ip_id = f"ip_{len(nodes)}"
                nodes.append({"id": ip_id, "label": ip, "type": "ip"})
                node_id_map[ip] = ip_id
                edges.append({
                    "source": subdomain_id,
                    "target": ip_id,
                    "label": "resolvesTo"
                })
                
                # Add ports
                for port in subdomain_data.get('ports', []):
                    port_id = f"port_{len(nodes)}"
                    nodes.append({"id": port_id, "label": f"Port {port}", "type": "port"})
                    edges.append({
                        "source": ip_id,
                        "target": port_id,
                        "label": "has port"
                    })
                
                # Add vulnerabilities
                for vuln in subdomain_data.get('vulnerabilities', []):
                    vuln_id = f"vuln_{len(nodes)}"
                    nodes.append({
                        "id": vuln_id, 
                        "label": vuln, 
                        "type": "vulnerability",
                        "style": {"backgroundColor": "#ef4444"}
                    })
                    edges.append({
                        "source": ip_id,
                        "target": vuln_id,
                        "label": "has vulnerability",
                        "style": {"stroke": "#ef4444"}
                    })
    
    return {
        "nodes": nodes,
        "edges": edges,
        "scan_timestamp": scan_data.get('scan_time'),
        "domain": target,
        "total_nodes": len(nodes),
        "total_edges": len(edges)
    }