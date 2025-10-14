import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import logo from '../components/logo.png';
import './Auth.css';

const Register = () => {
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        confirmPassword: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    
    const { register, backendStatus, isAuthenticated } = useAuth();
    const navigate = useNavigate();

    // Redirect if already logged in
    useEffect(() => {
        if (isAuthenticated) {
            navigate('/dashboard');
        }
    }, [isAuthenticated, navigate]);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
        // Clear error when user starts typing
        if (error) setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        // Validation
        if (!formData.username || !formData.email || !formData.password || !formData.confirmPassword) {
            setError('Please fill in all fields');
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (formData.password.length < 6) {
            setError('Password must be at least 6 characters long');
            return;
        }

        if (!/\S+@\S+\.\S+/.test(formData.email)) {
            setError('Please enter a valid email address');
            return;
        }

        setLoading(true);

        try {
            const result = await register(formData.username, formData.email, formData.password);
            
            if (result.success) {
                console.log(' Registration successful, redirecting to login...');
                setError('');
                navigate('/login', { 
                    state: { message: 'Registration successful! Please log in.' }
                });
            } else {
                setError(result.error || 'Registration failed');
            }
        } catch (err) {
            console.error(' Registration error:', err);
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
                
                {error && <div className="error">{error}</div>}
                
                <form onSubmit={handleSubmit}>
                    <div className="register-group">
                        <input
                            type="text"
                            name="username"
                            value={formData.username}
                            onChange={handleChange}
                            placeholder='Username'
                            required
                            disabled={loading}
                            className={error ? 'error-input' : ''}
                        />
                    </div>
                    
                    <div className="register-group">
                        <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            placeholder='Email'
                            required
                            disabled={loading}
                            className={error ? 'error-input' : ''}
                        />
                    </div>
                    
                    <div className="register-group">
                        <input
                            type="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            placeholder='Password (min 6 characters)'
                            required
                            disabled={loading}
                            className={error ? 'error-input' : ''}
                        />
                    </div>
                    
                    <div className="register-group">
                        <input
                            type="password"
                            name="confirmPassword"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            placeholder='Confirm Password'
                            required
                            disabled={loading}
                            className={error ? 'error-input' : ''}
                        />
                    </div>
                    
                    <button 
                        type="submit" 
                        disabled={loading || backendStatus === 'error'} 
                        className='sbt-btn'
                    >
                        {loading ? 'Registering...' : 'Register'}
                    </button>
                </form>
                
                <div className="auth-footer">
                    <p>Already have an account? <Link to="/login">Login here</Link></p>
                    <p>Back to home? <Link to="/">Home</Link></p>
                </div>
            </div>
            <div className='reg-shadow'></div>
        </div>
    );
};

export default Register;