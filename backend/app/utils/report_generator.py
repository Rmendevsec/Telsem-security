import json
from datetime import datetime
from typing import Dict, List, Any
from database import SessionLocal
from models import Scan, Project, Vulnerability, User

class ReportGenerator:
    """Generate security reports in various formats"""
    
    def __init__(self):
        self.db = SessionLocal()
    
    async def generate_scan_report(self, scan_id: str, format: str = "json") -> Dict[str, Any]:
        """Generate report for a specific scan"""
        scan = self.db.query(Scan).filter(Scan.id == scan_id).first()
        if not scan:
            raise ValueError("Scan not found")
        
        report = {
            "scan_id": str(scan.id),
            "scan_name": scan.name,
            "target": scan.target,
            "type": scan.type,
            "tool": scan.tool,
            "status": scan.status,
            "created_at": scan.created_at.isoformat(),
            "completed_at": scan.completed_at.isoformat() if scan.completed_at else None,
            "results": scan.results or {},
            "vulnerabilities": self._get_scan_vulnerabilities(scan_id)
        }
        
        if format == "pdf":
            return self._format_pdf_report(report)
        elif format == "html":
            return self._format_html_report(report)
        else:  # json
            return report
    
    async def generate_project_report(self, project_id: str, format: str = "json") -> Dict[str, Any]:
        """Generate comprehensive project report"""
        project = self.db.query(Project).filter(Project.id == project_id).first()
        if not project:
            raise ValueError("Project not found")
        
        # Get project scans
        scans = self.db.query(Scan).filter(Scan.project_id == project_id).all()
        
        # Get project vulnerabilities
        vulnerabilities = self.db.query(Vulnerability).filter(
            Vulnerability.project_id == project_id
        ).all()
        
        # Calculate statistics
        stats = self._calculate_project_statistics(project_id)
        
        report = {
            "project_id": str(project.id),
            "project_name": project.name,
            "description": project.description,
            "target": project.target,
            "type": project.type,
            "status": project.status,
            "timeline": {
                "start_date": project.start_date.isoformat() if project.start_date else None,
                "end_date": project.end_date.isoformat() if project.end_date else None
            },
            "statistics": stats,
            "scans": [
                {
                    "id": str(scan.id),
                    "name": scan.name,
                    "status": scan.status,
                    "created_at": scan.created_at.isoformat(),
                    "results_summary": scan.results.get("summary", {}) if scan.results else {}
                }
                for scan in scans
            ],
            "vulnerabilities": [
                {
                    "id": str(vuln.id),
                    "title": vuln.title,
                    "severity": vuln.severity,
                    "status": vuln.status,
                    "discovered_at": vuln.created_at.isoformat()
                }
                for vuln in vulnerabilities
            ]
        }
        
        if format == "pdf":
            return self._format_pdf_report(report)
        elif format == "html":
            return self._format_html_report(report)
        else:  # json
            return report
    
    async def generate_dashboard_report(self, user_id: str) -> Dict[str, Any]:
        """Generate dashboard overview report"""
        user = self.db.query(User).filter(User.id == user_id).first()
        if not user:
            raise ValueError("User not found")
        
        # Get user's projects
        projects = self.db.query(Project).filter(Project.owner_id == user_id).all()
        
        # Calculate overall statistics
        total_scans = 0
        critical_issues = 0
        resolved_issues = 0
        active_projects = 0
        
        for project in projects:
            project_stats = self._calculate_project_statistics(str(project.id))
            total_scans += project_stats["total_scans"]
            critical_issues += project_stats["critical_issues"]
            resolved_issues += project_stats["resolved_issues"]
            if project.status == "in-progress":
                active_projects += 1
        
        success_rate = round((resolved_issues / critical_issues * 100) if critical_issues > 0 else 100, 1)
        
        return {
            "user": {
                "username": user.username,
                "email": user.email,
                "role": user.role
            },
            "statistics": {
                "total_scans": total_scans,
                "critical_issues": critical_issues,
                "resolved_issues": resolved_issues,
                "success_rate": success_rate,
                "active_projects": active_projects,
                "team_members": 1,  # Simplified
                "uptime": 99.8,  # Mock data
                "response_time": "2.3s"  # Mock data
            },
            "recent_activity": self._get_recent_activity(user_id),
            "projects_overview": [
                {
                    "id": str(project.id),
                    "name": project.name,
                    "status": project.status,
                    "progress": project_stats["progress"],
                    "critical_issues": project_stats["critical_issues"]
                }
                for project in projects[:5]  # Top 5 projects
            ]
        }
    
    def _get_scan_vulnerabilities(self, scan_id: str) -> List[Dict[str, Any]]:
        """Get vulnerabilities for a scan"""
        vulnerabilities = self.db.query(Vulnerability).filter(
            Vulnerability.scan_id == scan_id
        ).all()
        
        return [
            {
                "id": str(vuln.id),
                "title": vuln.title,
                "severity": vuln.severity,
                "description": vuln.description,
                "status": vuln.status,
                "evidence": vuln.evidence,
                "remediation": getattr(vuln, 'remediation_steps', None)
            }
            for vuln in vulnerabilities
        ]
    
    def _calculate_project_statistics(self, project_id: str) -> Dict[str, Any]:
        """Calculate statistics for a project"""
        scans = self.db.query(Scan).filter(Scan.project_id == project_id).all()
        vulnerabilities = self.db.query(Vulnerability).filter(
            Vulnerability.project_id == project_id
        ).all()
        
        total_scans = len(scans)
        completed_scans = len([s for s in scans if s.status == "completed"])
        
        severity_counts = {"critical": 0, "high": 0, "medium": 0, "low": 0}
        status_counts = {"open": 0, "in-progress": 0, "resolved": 0, "false-positive": 0, "risk-accepted": 0}
        
        for vuln in vulnerabilities:
            severity_counts[vuln.severity] += 1
            status_counts[vuln.status] += 1
        
        return {
            "total_scans": total_scans,
            "completed_scans": completed_scans,
            "progress": round((completed_scans / total_scans * 100) if total_scans > 0 else 0, 1),
            "critical_issues": severity_counts["critical"],
            "total_issues": len(vulnerabilities),
            "severity_distribution": severity_counts,
            "status_distribution": status_counts
        }
    
    def _get_recent_activity(self, user_id: str) -> List[Dict[str, Any]]:
        """Get recent activity for user"""
        # Get recent scans
        recent_scans = self.db.query(Scan).filter(
            Scan.owner_id == user_id
        ).order_by(Scan.created_at.desc()).limit(10).all()
        
        activity = []
        for scan in recent_scans:
            activity.append({
                "type": "scan",
                "action": "completed" if scan.status == "completed" else "started",
                "title": scan.name,
                "timestamp": scan.created_at.isoformat(),
                "details": f"Target: {scan.target}"
            })
        
        return activity
    
    def _format_pdf_report(self, report: Dict[str, Any]) -> Dict[str, Any]:
        """Format report as PDF (mock implementation)"""
        # In production, this would use a library like ReportLab or WeasyPrint
        return {
            "format": "pdf",
            "content": "PDF content would be generated here",
            "report_data": report,
            "generated_at": datetime.utcnow().isoformat()
        }
    
    def _format_html_report(self, report: Dict[str, Any]) -> Dict[str, Any]:
        """Format report as HTML"""
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <title>Security Report</title>
            <style>
                body {{ font-family: Arial, sans-serif; margin: 20px; }}
                .header {{ background: #f0f0f0; padding: 20px; border-radius: 5px; }}
                .section {{ margin: 20px 0; }}
                .vulnerability {{ border: 1px solid #ddd; padding: 10px; margin: 5px 0; }}
                .critical {{ border-left: 4px solid #ff4444; }}
                .high {{ border-left: 4px solid #ffaa00; }}
                .medium {{ border-left: 4px solid #0088ff; }}
                .low {{ border-left: 4px solid #00aa00; }}
            </style>
        </head>
        <body>
            <div class="header">
                <h1>Security Assessment Report</h1>
                <p>Generated: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')}</p>
            </div>
            
            <div class="section">
                <h2>Overview</h2>
                <p>This report contains security findings and recommendations.</p>
            </div>
            
            <!-- Report content would be dynamically generated based on report type -->
            
        </body>
        </html>
        """
        
        return {
            "format": "html",
            "content": html_content,
            "report_data": report,
            "generated_at": datetime.utcnow().isoformat()
        }
    
    def export_report(self, report: Dict[str, Any], format: str = "json") -> str:
        """Export report to various formats"""
        if format == "json":
            return json.dumps(report, indent=2, default=str)
        elif format == "csv":
            # Simplified CSV export for vulnerabilities
            vulnerabilities = report.get("vulnerabilities", [])
            if vulnerabilities:
                csv_lines = ["Title,Severity,Status,Description"]
                for vuln in vulnerabilities:
                    csv_lines.append(
                        f'"{vuln["title"]}","{vuln["severity"]}","{vuln["status"]}","{vuln["description"]}"'
                    )
                return "\n".join(csv_lines)
            return ""
        else:
            return str(report)
    
    def __del__(self):
        """Clean up database session"""
        if hasattr(self, 'db'):
            self.db.close()