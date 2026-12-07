import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('trustgi_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('trustgi_token') || null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      localStorage.setItem('trustgi_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('trustgi_user');
    }
    if (token) {
      localStorage.setItem('trustgi_token', token);
    } else {
      localStorage.removeItem('trustgi_token');
    }
  }, [user, token]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.success && res.data) {
        setUser(res.data.user);
        setToken(res.data.token);
        return { success: true, user: res.data.user };
      }
      throw new Error(res.error || 'Authentication failed. Please verify your credentials.');
    } catch (err) {
      return { success: false, error: err.response?.data?.error || err.message || 'Login failed' };
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    setLoading(true);
    try {
      // Requirement 16.4: Do NOT authenticate user automatically upon registration.
      const res = await api.post('/auth/register', userData);
      if (res.success) {
        return {
          success: true,
          message: res.message || 'Account created successfully! Please log in with your registered email and password.'
        };
      }
      throw new Error(res.error || 'Registration failed');
    } catch (err) {
      return { success: false, error: err.response?.data?.error || err.message || 'Registration failed' };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('trustgi_token');
    localStorage.removeItem('trustgi_user');
  };

  const switchRole = async (newRole) => {
    try {
      const res = await api.post('/auth/switch-role', { role: newRole });
      if (res.success && res.data) {
        setUser(res.data.user);
        setToken(res.data.token);
        return { success: true };
      }
    } catch (err) {
      console.warn('Backend switch-role error:', err);
      return { success: false, error: err.response?.data?.error || err.message };
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, switchRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
