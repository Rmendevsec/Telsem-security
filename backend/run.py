from app import create_app, db

app = create_app()

with app.app_context():
    db.create_all()
    
    # Create users table if it doesn't exist
    import sqlite3
    conn = sqlite3.connect('securityhub.db')
    cursor = conn.cursor()
    
    # Create users table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT DEFAULT 'user',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Create default admin user if not exists
    from app.utils.auth import hash_password
    cursor.execute('SELECT * FROM users WHERE username = ?', ('admin',))
    if not cursor.fetchone():
        hashed_password = hash_password('admin123')
        cursor.execute(
            'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
            ('admin', 'admin@securityhub.com', hashed_password, 'admin')
        )
    
    conn.commit()
    conn.close()

if __name__ == '__main__':
    print("🚀 Starting Subdomain Intelligence Backend...")
    print("📍 API running on http://localhost:5000")
    print("🔧 Available Features: Subdomain Discovery, Graph Visualization")
    print("🌐 CORS enabled for: http://localhost:5173")
    print("⏰ Rate limiting enabled")
    print("🔑 Default admin credentials: admin / admin123")
    app.run(debug=True, host='0.0.0.0', port=5000, use_reloader=False)