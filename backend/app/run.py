from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
import os

db = SQLAlchemy()

def create_app():
    app = Flask(__name__)
    
    # Configuration
    app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY') or 'dev-secret-key'
    app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL') or 'sqlite:///security_dashboard.db'
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    
    CORS(app)
    db.init_app(app)
    
    # Import and register blueprints
    from app.routes.dashboard import dashboard_bp
    from app.routes.scans import scans_bp
    from app.routes.vulnerabilities import vulnerabilities_bp
    from app.routes.system import system_bp
    
    app.register_blueprint(dashboard_bp, url_prefix='/api')
    app.register_blueprint(scans_bp, url_prefix='/api')
    app.register_blueprint(vulnerabilities_bp, url_prefix='/api')
    app.register_blueprint(system_bp, url_prefix='/api')
    
    return app