from flask import jsonify
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from models import User
from database import db
from datetime import timedelta
import traceback

jwt = JWTManager()

def init_auth(app):
    app.config['JWT_SECRET_KEY'] = 'your-secret-key-change-in-production'  # Change this!
    app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=24)
    jwt.init_app(app)

@jwt.user_identity_loader
def user_identity_lookup(user):
    return user.id

@jwt.user_lookup_loader
def user_lookup_callback(_jwt_header, jwt_data):
    identity = jwt_data["sub"]
    return User.query.get(identity)

def register_user(username, email, password):
    try:
        print(f"Attempting to register user: {username}, {email}")
        
        # Check if user already exists
        if User.query.filter_by(username=username).first():
            print("Username already exists")
            return None, "Username already exists"
        
        if User.query.filter_by(email=email).first():
            print("Email already exists")
            return None, "Email already exists"
        
        # Create new user
        user = User(username=username, email=email)
        user.set_password(password)
        
        db.session.add(user)
        db.session.commit()
        
        print(f"User registered successfully: {user.id}")
        return user, None
        
    except Exception as e:
        db.session.rollback()
        error_msg = f"Registration error: {str(e)}"
        print(error_msg)
        print(traceback.format_exc())
        return None, "Registration failed"

def login_user(username, password):
    try:
        print(f"Attempting login for user: {username}")
        
        user = User.query.filter_by(username=username).first()
        print(f"User found: {user is not None}")
        
        if user:
            print("Checking password...")
            password_valid = user.check_password(password)
            print(f"Password valid: {password_valid}")
            
            if password_valid:
                print("Creating access token...")
                access_token = create_access_token(identity=user)
                print("Login successful")
                return access_token, None
        
        print("Invalid credentials")
        return None, "Invalid credentials"
        
    except Exception as e:
        error_msg = f"Login error: {str(e)}"
        print(error_msg)
        print(traceback.format_exc())
        return None, "Login failed"