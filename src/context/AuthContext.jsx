import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  fetchUsers,
  getLocalUsers,
  saveUser as saveUserToService,
  deleteUser as deleteUserFromService,
  DEFAULT_USERS,
} from '../lib/userService';

const AuthContext = createContext(null);

const AUTH_STORAGE_KEY = 'pretty_bakes_auth_session';
const AUTH_USER_STORAGE_KEY = 'pretty_bakes_auth_user';

function getInitialUser() {
  try {
    const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY);
    if (!raw) return DEFAULT_USERS[0];
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.username) {
        return parsed;
      }
    } catch {
      // Fallback if stored as string username
      const local = getLocalUsers();
      const found = local.find((u) => u.username.toLowerCase() === raw.toLowerCase());
      return found || { id: `user-${raw}`, username: raw, name: raw, role: raw === 'admin' ? 'admin' : 'biller' };
    }
  } catch {
    return DEFAULT_USERS[0];
  }
  return DEFAULT_USERS[0];
}

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    try {
      return localStorage.getItem(AUTH_STORAGE_KEY) === 'authenticated';
    } catch {
      return false;
    }
  });

  const [currentUser, setCurrentUser] = useState(getInitialUser);
  const [users, setUsers] = useState(getLocalUsers);

  // Load latest users from cloud/local on mount
  const refreshUsers = useCallback(async () => {
    try {
      const loaded = await fetchUsers();
      if (Array.isArray(loaded) && loaded.length > 0) {
        setUsers(loaded);
      }
    } catch (err) {
      console.warn('Error fetching users:', err);
    }
  }, []);

  useEffect(() => {
    refreshUsers();
  }, [refreshUsers]);

  const isAdmin = Boolean(
    currentUser?.role === 'admin' || currentUser?.username?.toLowerCase() === 'admin'
  );

  const login = (username, password) => {
    const trimmedUser = (username || '').trim().toLowerCase();
    const trimmedPass = (password || '').trim();

    // Check against active users
    const allUsers = users.length > 0 ? users : getLocalUsers();
    let matchedUser = allUsers.find(
      (u) => u.username.toLowerCase() === trimmedUser && u.password === trimmedPass
    );

    // Hardcoded fallback for default admin
    if (!matchedUser && trimmedUser === 'admin' && trimmedPass === 'admin@4158') {
      matchedUser = DEFAULT_USERS[0];
    }

    if (matchedUser) {
      setIsAuthenticated(true);
      setCurrentUser(matchedUser);
      try {
        localStorage.setItem(AUTH_STORAGE_KEY, 'authenticated');
        localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(matchedUser));
      } catch (err) {
        console.error('Error saving session:', err);
      }
      return { success: true, user: matchedUser };
    }

    return {
      success: false,
      error: 'Invalid username or password. Please verify credentials.',
    };
  };

  const logout = () => {
    setIsAuthenticated(false);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      localStorage.removeItem(AUTH_USER_STORAGE_KEY);
    } catch (err) {
      console.error('Error clearing session:', err);
    }
  };

  const addUser = async (userData) => {
    const res = await saveUserToService(userData);
    if (res.success) {
      await refreshUsers();
    }
    return res;
  };

  const updateUser = async (userData) => {
    const res = await saveUserToService(userData);
    if (res.success) {
      if (currentUser?.username?.toLowerCase() === userData.username?.toLowerCase()) {
        setCurrentUser(res.user);
        try {
          localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(res.user));
        } catch (e) {
          console.error(e);
        }
      }
      await refreshUsers();
    }
    return res;
  };

  const removeUser = async (username) => {
    const res = await deleteUserFromService(username);
    if (res.success) {
      await refreshUsers();
    }
    return res;
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        currentUser,
        isAdmin,
        users,
        refreshUsers,
        addUser,
        updateUser,
        removeUser,
        login,
        logout,
      }}
    >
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
