import React, { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [backendStatus, setBackendStatus] = useState('checking');
    const [token, setToken] = useState(null);

    const API_BASE = 'http://localhost:5000/api';

    useEffect(() => {
        const initializeAuth = async () => {
            await checkBackendHealth();
            checkStoredAuth();
        };
        initializeAuth();
    }, []);

    const checkBackendHealth = async () => {
        try {
            const response = await fetch(`${API_BASE}/health`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
                timeout: 5000
            });
            if (response.ok) {
                setBackendStatus('connected');
                console.log('Backend is connected');
            } else {
                setBackendStatus('error');
                console.log(' Backend health check failed');
            }
        } catch (error) {
            setBackendStatus('error');
            console.log(' Backend connection failed:', error);
        }
    };

    const checkStoredAuth = () => {
        const storedToken = localStorage.getItem('authToken');
        const userData = localStorage.getItem('user');
        
        if (storedToken && userData) {
            try {
                const parsedUser = JSON.parse(userData);
                setUser(parsedUser);
                setToken(storedToken);
                console.log('Restored user session:', parsedUser.username);
                
                // Verify token is still valid
                verifyToken(storedToken);
            } catch (error) {
                console.error(' Error parsing stored user data:', error);
                handleLogout();
            }
        }
        setLoading(false);
    };

    const verifyToken = async (tokenToVerify) => {
        try {
            const response = await fetch(`${API_BASE}/auth/verify`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${tokenToVerify}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                console.log(' Token verification failed');
                handleLogout();
            }
        } catch (error) {
            console.error(' Token verification error:', error);
            handleLogout();
        }
    };

    const login = async (username, password) => {
        try {
            console.log(' Attempting login for user:', username);
            
            const response = await fetch(`${API_BASE}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json();

            if (response.ok && data.token) {
                // Store token and user data
                localStorage.setItem('authToken', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                setUser(data.user);
                setToken(data.token);
                
                console.log('Login successful for user:', data.user.username);
                return { success: true, user: data.user };
            } else {
                console.log(' Login failed:', data.error);
                return { success: false, error: data.error || 'Login failed' };
            }
        } catch (error) {
            console.error(' Network error during login:', error);
            return { success: false, error: 'Failed to connect to server' };
        }
    };

    const register = async (username, email, password) => {
        try {
            console.log('👤 Attempting registration for user:', username);
            
            const response = await fetch(`${API_BASE}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, email, password }),
            });

            const data = await response.json();

            if (response.ok) {
                console.log('Registration successful for user:', username);
                return { success: true };
            } else {
                console.log(' Registration failed:', data.error);
                return { success: false, error: data.error || 'Registration failed' };
            }
        } catch (error) {
            console.error(' Network error during registration:', error);
            return { success: false, error: 'Failed to connect to server' };
        }
    };

    const logout = () => {
        console.log(' Logging out user:', user?.username);
        
        // Clear local storage
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        
        // Reset states
        setUser(null);
        setToken(null);
        
        // Optional: Call backend logout endpoint
        fetch(`${API_BASE}/auth/logout`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
        }).catch(err => console.log('Backend logout call failed:', err));
        
        console.log('Logout completed');
    };

    const handleLogout = () => {
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        setUser(null);
        setToken(null);
    };

    const getAuthHeaders = () => {
        const currentToken = token || localStorage.getItem('authToken');
        if (!currentToken) {
            console.warn('⚠️ No authentication token found when requesting headers');
            throw new Error('No authentication token found. Please log in again.');
        }
        
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${currentToken}`
        };
    };

    const requireAuth = (actionCallback) => {
        if (!user || !token) {
            console.log('🔒 Authentication required for action');
            return false;
        }
        return true;
    };

    const isAuthenticated = !!user && !!token;

    const debugAuthState = () => {
        console.log('🔍 Auth State Debug:');
        console.log('  - User:', user);
        console.log('  - Token exists:', !!token);
        console.log('  - Is Authenticated:', isAuthenticated);
        console.log('  - Backend Status:', backendStatus);
        console.log('  - Local Storage Token:', !!localStorage.getItem('authToken'));
        console.log('  - Local Storage User:', !!localStorage.getItem('user'));
    };

    const value = {
        user,
        token,
        isAuthenticated,
        backendStatus,
        loading,
        login,
        register,
        logout,
        getAuthHeaders,
        requireAuth,
        debugAuthState,
        checkBackendHealth
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};