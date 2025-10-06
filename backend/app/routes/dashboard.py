from flask import Blueprint, jsonify
from app.models.scan import Scan
from app.models.vulnerability import Vulnerability
from app.models.database import db

dashboard_bp = Blueprint('dashboard', __name__)

@dashboard_bp.route('/dashboard/stats', methods=['GET'])
def get_dashboard_stats():
    total_scans = Scan.query.count()
    critical_issues = Vulnerability.query.filter_by(severity='critical', status='open').count()
    resolved_issues = Vulnerability.query.filter_by(status='resolved').count()
    
    stats = {
        'totalScans': total_scans,
        'criticalIssues': critical_issues,
        'resolvedIssues': resolved_issues,
        'successRate': 94,
        'activeProjects': 8,
        'teamMembers': 15,
        'uptime': 99.8,
        'responseTime': '2.3s'
    }
    return jsonify(stats)

@dashboard_bp.route('/dashboard/recent-scans', methods=['GET'])
def get_recent_scans():
    scans = Scan.query.order_by(Scan.timestamp.desc()).limit(5).all()
    return jsonify([scan.to_dict() for scan in scans])

@dashboard_bp.route('/dashboard/active-vulnerabilities', methods=['GET'])
def get_active_vulnerabilities():
    vulnerabilities = Vulnerability.query.filter(Vulnerability.status != 'resolved')\
        .order_by(db.case(
            (Vulnerability.severity == 'critical', 1),
            (Vulnerability.severity == 'high', 2),
            (Vulnerability.severity == 'medium', 3),
            (Vulnerability.severity == 'low', 4),
            else_=5
        )).all()
    return jsonify([vuln.to_dict() for vuln in vulnerabilities])