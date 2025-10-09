from .. import db
from datetime import datetime

class ScanResult(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    domain = db.Column(db.String(255), nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    subdomains_count = db.Column(db.Integer, default=0)
    vulnerabilities_count = db.Column(db.Integer, default=0)
    open_ports_count = db.Column(db.Integer, default=0)
    json_result = db.Column(db.Text)
    
    def to_dict(self):
        return {
            'id': self.id,
            'domain': self.domain,
            'timestamp': self.timestamp.isoformat(),
            'subdomains_count': self.subdomains_count,
            'vulnerabilities_count': self.vulnerabilities_count,
            'open_ports_count': self.open_ports_count
        }