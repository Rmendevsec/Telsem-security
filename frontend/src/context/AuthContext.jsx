// context/AuthContext.jsx - Fix the token exposure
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
    const [token, setToken] = useState(localStorage.getItem('token')); // Add token state

    // Check backend health on startup
    useEffect(() => {
        checkBackendHealth();
        checkStoredAuth();
    }, []);

    const checkBackendHealth = async () => {
        try {
            const response = await fetch('http://localhost:5000/api/health');
            if (response.ok) {
                setBackendStatus('connected');
                console.log('✅ Backend is connected');
            } else {
                setBackendStatus('error');
                console.log('❌ Backend health check failed');
            }
        } catch (error) {
            setBackendStatus('error');
            console.log('❌ Backend connection failed:', error);
        }
    };

    const checkStoredAuth = () => {
        const storedToken = localStorage.getItem('token');
        const userData = localStorage.getItem('user');
        
        if (storedToken && userData) {
            setUser(JSON.parse(userData));
            setToken(storedToken); // Set token state
        }
        setLoading(false);
    };

    const login = async (username, password) => {
        try {
            const response = await fetch('http://localhost:5000/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json();

            if (response.ok) {
                localStorage.setItem('token', data.access_token);
                localStorage.setItem('user', JSON.stringify(data.user));
                setUser(data.user);
                setToken(data.access_token); // Set token state
                return { success: true };
            } else {
                return { success: false, error: data.error };
            }
        } catch (error) {
            return { success: false, error: 'Failed to connect to server' };
        }
    };

    const register = async (username, email, password) => {
        try {
            const response = await fetch('http://localhost:5000/api/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, email, password }),
            });

            const data = await response.json();

            if (response.ok) {
                return { success: true };
            } else {
                return { success: false, error: data.error };
            }
        } catch (error) {
            return { success: false, error: 'Failed to connect to server' };
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
        setToken(null); // Clear token state
    };

    const getAuthHeaders = () => {
        const currentToken = token || localStorage.getItem('token');
        if (!currentToken) {
            throw new Error('No authentication token found');
        }
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${currentToken}`
        };
    };

    // Add isAuthenticated computed property
    const isAuthenticated = !!user && !!token;

    const value = {
        user,
        token, // Expose token
        isAuthenticated,
        backendStatus,
        login,
        register,
        logout,
        getAuthHeaders,
        loading
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};