import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import logo from '../components/logo.png';
import './Auth.css';

const Login = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    
    const { login, user, backendStatus, isAuthenticated } = useAuth();
    const navigate = useNavigate();

    // Redirect if already logged in
    useEffect(() => {
        if (isAuthenticated && user) {
            console.log('User already authenticated, redirecting to dashboard');
            navigate('/dashboard');
        }
    }, [isAuthenticated, user, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        
        if (!username || !password) {
            setError('Please fill in all fields');
            return;
        }

        setLoading(true);

        try {
            const result = await login(username, password);
            if (result.success) {
                console.log('Login successful, redirecting to dashboard...');
                setError('');
                navigate('/dashboard');
            } else {
                setError(result.error || 'Login failed');
            }
        } catch (err) {
            console.error(' Login error:', err);
            setError('An unexpected error occurred');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-form">
                <h2>
                    <img src={logo} alt="Security Hub Logo" width={120}/>
                </h2>

                {backendStatus === 'error' && (
                    <div className="error backend-error">
                        Backend server not connected. Make sure Flask is running on port 5000.
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    {error && <div className="error">{error}</div>}
                    
                    <div className="register-group">
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Enter your username"
                            required
                            disabled={loading}
                            className={error ? 'error-input' : ''}
                        />
                    </div>

                    <div className="register-group">
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            required
                            disabled={loading}
                            className={error ? 'error-input' : ''}
                        />
                    </div>

                    <button 
                        type="submit" 
                        className="sbt-btn"
                        disabled={loading || backendStatus === 'error'}
                    >
                        {loading ? 'Signing in...' : 'Sign in'}
                    </button>
                </form>

                <div className="auth-footer">
                    <p>Don't have an account? <Link to="/register">Sign up</Link></p>
                    <p>Back to home? <Link to="/">Home</Link></p>
                </div>
            </div>
        </div>
    );
};

export default Login;