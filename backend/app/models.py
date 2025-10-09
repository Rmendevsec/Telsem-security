from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import func

db = SQLAlchemy()

class Scan(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    domain = db.Column(db.String(255), nullable=False)
    timestamp = db.Column(db.DateTime(timezone=True), server_default=func.now())
    subdomains_count = db.Column(db.Integer, default=0)
    vulnerabilities_count = db.Column(db.Integer, default=0)
    json_result = db.Column(db.Text, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "domain": self.domain,
            "timestamp": self.timestamp.isoformat(),
            "subdomains_count": self.subdomains_count,
            "vulnerabilities_count": self.vulnerabilities_count
        }