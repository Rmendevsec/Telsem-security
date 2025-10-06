from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
import bcrypt
from datetime import datetime, timedelta
import os
import random
app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Configuration
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///app.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = 'your-super-secret-key-change-this-in-production'
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=24)

# Initialize extensions
db = SQLAlchemy(app)
jwt = JWTManager(app)

# User Model
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(128), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def set_password(self, password):
        self.password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

    def check_password(self, password):
        return bcrypt.checkpw(password.encode('utf-8'), self.password_hash.encode('utf-8'))

    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

# Post Model
class Post(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    content = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    
    author = db.relationship('User', backref='posts')

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'content': self.content,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'user_id': self.user_id,
            'author_name': self.author.username if self.author else 'Unknown'
        }

# Create tables
with app.app_context():
    db.create_all()
    print("Database tables created successfully!")

# JWT user loader
@jwt.user_identity_loader
def user_identity_lookup(user):
    return user.id

@jwt.user_lookup_loader
def user_lookup_callback(_jwt_header, jwt_data):
    identity = jwt_data["sub"]
    return User.query.get(identity)

# Routes
@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'message': 'Backend is running!'})

@app.route('/auth/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        print(f"Registration attempt: {data}")

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        username = data.get('username')
        email = data.get('email')
        password = data.get('password')

        if not username or not email or not password:
            return jsonify({'error': 'Username, email and password are required'}), 400

        # Check if user already exists
        if User.query.filter_by(username=username).first():
            return jsonify({'error': 'Username already exists'}), 400
        
        if User.query.filter_by(email=email).first():
            return jsonify({'error': 'Email already exists'}), 400

        # Create new user
        user = User(username=username, email=email)
        user.set_password(password)
        
        db.session.add(user)
        db.session.commit()

        return jsonify({
            'message': 'User created successfully',
            'user': user.to_dict()
        }), 201

    except Exception as e:
        db.session.rollback()
        print(f"Registration error: {str(e)}")
        return jsonify({'error': 'Registration failed'}), 500

@app.route('/auth/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        print(f"Login attempt: {data}")

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        username = data.get('username')
        password = data.get('password')

        if not username or not password:
            return jsonify({'error': 'Username and password are required'}), 400

        # Find user
        user = User.query.filter_by(username=username).first()
        
        if user and user.check_password(password):
            # Create access token
            access_token = create_access_token(identity=user)
            
            return jsonify({
                'access_token': access_token,
                'token_type': 'bearer',
                'user': user.to_dict()
            }), 200
        else:
            return jsonify({'error': 'Invalid credentials'}), 401

    except Exception as e:
        print(f"Login error: {str(e)}")
        return jsonify({'error': 'Login failed'}), 500

@app.route('/api/profile', methods=['GET'])
@jwt_required()
def profile():
    try:
        current_user = get_jwt_identity()
        user = User.query.get(current_user)
        return jsonify(user.to_dict())
    except Exception as e:
        return jsonify({'error': 'Unable to fetch profile'}), 500

# Post CRUD routes
@app.route('/api/posts', methods=['GET'])
@jwt_required()
def get_posts():
    posts = Post.query.all()
    return jsonify([post.to_dict() for post in posts])

@app.route('/api/posts', methods=['POST'])
@jwt_required()
def create_post():
    try:
        data = request.get_json()
        current_user = get_jwt_identity()
        
        post = Post(
            title=data.get('title'),
            content=data.get('content'),
            user_id=current_user
        )
        
        db.session.add(post)
        db.session.commit()
        
        return jsonify(post.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Failed to create post'}), 500

@app.route('/api/posts/<int:post_id>', methods=['GET'])
@jwt_required()
def get_post(post_id):
    post = Post.query.get_or_404(post_id)
    return jsonify(post.to_dict())

@app.route('/api/posts/<int:post_id>', methods=['PUT'])
@jwt_required()
def update_post(post_id):
    try:
        post = Post.query.get_or_404(post_id)
        current_user = get_jwt_identity()
        
        if post.user_id != current_user:
            return jsonify({'error': 'Unauthorized'}), 403
        
        data = request.get_json()
        post.title = data.get('title', post.title)
        post.content = data.get('content', post.content)
        
        db.session.commit()
        return jsonify(post.to_dict())
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Failed to update post'}), 500

@app.route('/api/posts/<int:post_id>', methods=['DELETE'])
@jwt_required()
def delete_post(post_id):
    try:
        post = Post.query.get_or_404(post_id)
        current_user = get_jwt_identity()
        
        if post.user_id != current_user:
            return jsonify({'error': 'Unauthorized'}), 403
        
        db.session.delete(post)
        db.session.commit()
        
        return jsonify({'message': 'Post deleted successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Failed to delete post'}), 500

if __name__ == '__main__':
    print("Starting Flask server...")
    app.run(debug=True, host='0.0.0.0', port=5000)
    
    
    


app = Flask(__name__)
CORS(app)  # allow frontend connection

# --- Helper: Mock Vulnerability Generator ---
def generate_vulnerabilities(scan_type):
    vulnerabilities = [
        {
            "id": 1,
            "name": "SQL Injection Vulnerability",
            "severity": "High",
            "description": "Potential SQL injection point detected in login form",
            "confidence": random.randint(70, 95),
            "remediation": "Use parameterized queries and input validation"
        },
        {
            "id": 2,
            "name": "Cross-Site Scripting (XSS)",
            "severity": "Medium",
            "description": "Reflected XSS vulnerability in search parameter",
            "confidence": random.randint(70, 90),
            "remediation": "Implement output encoding and Content Security Policy"
        },
        {
            "id": 3,
            "name": "Security Misconfiguration",
            "severity": "Low",
            "description": "Server version disclosure in HTTP headers",
            "confidence": random.randint(80, 100),
            "remediation": "Remove server version information from headers"
        }
    ]

    if scan_type == "owasp":
        vulnerabilities.append({
            "id": 4,
            "name": "Broken Authentication",
            "severity": "High",
            "description": "Weak session token generation detected.",
            "confidence": random.randint(80, 95),
            "remediation": "Use strong random session tokens and secure cookie flags"
        })

    return vulnerabilities


# --- Main Scan Route ---
@app.route('/api/scan', methods=['POST'])
def run_scan():
    data = request.get_json()
    target = data.get('target')
    scan_type = data.get('scan_type', 'OWASP Top 10')

    if not target:
        return jsonify({"error": "Target URL is required"}), 400

    # Generate mock vulnerabilities
    vulnerabilities = generate_vulnerabilities(scan_type)

    # Calculate summary
    summary = {
        "total": len(vulnerabilities),
        "high": sum(1 for v in vulnerabilities if v["severity"].lower() == "high"),
        "medium": sum(1 for v in vulnerabilities if v["severity"].lower() == "medium"),
        "low": sum(1 for v in vulnerabilities if v["severity"].lower() == "low"),
        "info": 0
    }

    # Construct response
    result = {
        "target": target,
        "scanType": scan_type,
        "timestamp": datetime.datetime.utcnow().isoformat(),
        "vulnerabilities": vulnerabilities,
        "summary": summary
    }

    return jsonify(result)


# --- Health Check (Optional) ---
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "ok", "timestamp": datetime.datetime.utcnow().isoformat()})


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
