import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

const AUTH_STORAGE_KEY = 'pretty_bakes_auth_session';
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'admin@4158';

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    try {
      return localStorage.getItem(AUTH_STORAGE_KEY) === 'authenticated';
    } catch {
      return false;
    }
  });

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return localStorage.getItem('pretty_bakes_auth_user') || 'admin';
    } catch {
      return 'admin';
    }
  });

  const login = (username, password) => {
    const trimmedUser = (username || '').trim();
    const trimmedPass = (password || '').trim();

    if (trimmedUser === ADMIN_USER && trimmedPass === ADMIN_PASS) {
      setIsAuthenticated(true);
      setCurrentUser(trimmedUser);
      try {
        localStorage.setItem(AUTH_STORAGE_KEY, 'authenticated');
        localStorage.setItem('pretty_bakes_auth_user', trimmedUser);
      } catch (err) {
        console.error('Error saving session:', err);
      }
      return { success: true };
    }

    return {
      success: false,
      error: 'Invalid credentials. Please enter the correct admin username and password.',
    };
  };

  const logout = () => {
    setIsAuthenticated(false);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      localStorage.removeItem('pretty_bakes_auth_user');
    } catch (err) {
      console.error('Error clearing session:', err);
    }
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, currentUser, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
