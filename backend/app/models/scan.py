from .database import db
from datetime import datetime

class Scan(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    target = db.Column(db.String(200), nullable=False)
    status = db.Column(db.String(20), default='pending')  # pending, in-progress, completed, failed
    issues = db.Column(db.Integer, default=0)
    duration = db.Column(db.String(20))
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'target': self.target,
            'status': self.status,
            'issues': self.issues,
            'duration': self.duration,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None
        }