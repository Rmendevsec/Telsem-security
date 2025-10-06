from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from config import Config

db = SQLAlchemy()

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    
    CORS(app)
    db.init_app(app)
    
    from app.routes.dashboard import dashboard_bp
    from app.routes.scans import scans_bp
    from app.routes.vulnerabilities import vulnerabilities_bp
    from app.routes.system import system_bp
    
    app.register_blueprint(dashboard_bp, url_prefix='/api')
    app.register_blueprint(scans_bp, url_prefix='/api')
    app.register_blueprint(vulnerabilities_bp, url_prefix='/api')
    app.register_blueprint(system_bp, url_prefix='/api')
    
    return app