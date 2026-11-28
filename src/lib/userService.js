import { supabase } from './supabase';

export const USER_STORAGE_KEY = 'pretty_bakes_users';

export const DEFAULT_USERS = [
  {
    id: 'user-admin',
    username: 'admin',
    password: 'admin@4158',
    name: 'Admin',
    role: 'admin', // 'admin' | 'biller'
    createdAt: '2026-11-20T10:00:00.000Z',
  },
  {
    id: 'user-user1',
    username: 'user1',
    password: 'user1@123',
    name: 'User 1',
    role: 'biller',
    createdAt: '2026-11-28T10:00:00.000Z',
  },
  {
    id: 'user-user2',
    username: 'user2',
    password: 'user2@123',
    name: 'User 2',
    role: 'biller',
    createdAt: '2026-11-28T10:00:00.000Z',
  },
];

/**
 * Retrieve users from localStorage, ensuring default users are always present
 */
export function getLocalUsers() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    let users = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(users) || users.length === 0) {
      users = [...DEFAULT_USERS];
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(users));
      return users;
    }

    // Ensure admin user is always preserved
    const hasAdmin = users.some((u) => u.username?.toLowerCase() === 'admin');
    if (!hasAdmin) {
      users.unshift(DEFAULT_USERS[0]);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(users));
    }

    return users;
  } catch (err) {
    console.error('Error reading local users cache:', err);
    return [...DEFAULT_USERS];
  }
}

/**
 * Save users to localStorage
 */
export function saveLocalUsers(users) {
  try {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(users));
  } catch (err) {
    console.error('Error writing local users cache:', err);
  }
}

/**
 * Fetch users from Supabase with graceful fallback to localStorage
 */
export async function fetchUsers() {
  const localUsers = getLocalUsers();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('app_users')
        .select('*')
        .order('created_at', { ascending: true });

      if (!error && Array.isArray(data) && data.length > 0) {
        // Merge cloud users with local users
        const cloudUserMap = new Map();
        data.forEach((u) => cloudUserMap.set(u.username.toLowerCase(), u));

        // Keep any local users that might not be synced yet
        localUsers.forEach((u) => {
          if (!cloudUserMap.has(u.username.toLowerCase())) {
            cloudUserMap.set(u.username.toLowerCase(), u);
          }
        });

        const merged = Array.from(cloudUserMap.values());
        saveLocalUsers(merged);
        return merged;
      }
    } catch (err) {
      console.warn('Could not fetch app_users from Supabase (using local):', err);
    }
  }

  return localUsers;
}

/**
 * Create or update a user
 */
export async function saveUser({ id, username, password, name, role = 'biller' }) {
  const cleanUsername = String(username || '').trim().toLowerCase();
  const cleanName = String(name || cleanUsername).trim();
  const cleanPassword = String(password || '').trim();

  if (!cleanUsername) {
    return { success: false, error: 'Username is required.' };
  }
  if (!cleanPassword) {
    return { success: false, error: 'Password is required.' };
  }

  const localUsers = getLocalUsers();
  const existingIdx = localUsers.findIndex(
    (u) => u.username.toLowerCase() === cleanUsername || (id && u.id === id)
  );

  const userRecord = {
    id: id || (existingIdx >= 0 ? localUsers[existingIdx].id : `user-${Date.now()}`),
    username: cleanUsername,
    password: cleanPassword,
    name: cleanName,
    role: role === 'admin' ? 'admin' : 'biller',
    createdAt: existingIdx >= 0 ? localUsers[existingIdx].createdAt : new Date().toISOString(),
  };

  if (existingIdx >= 0) {
    localUsers[existingIdx] = userRecord;
  } else {
    localUsers.push(userRecord);
  }
  saveLocalUsers(localUsers);

  // Sync to Supabase if app_users table is available
  if (supabase) {
    try {
      const cloudRecord = {
        username: userRecord.username,
        password: userRecord.password,
        name: userRecord.name,
        role: userRecord.role,
      };
      await supabase
        .from('app_users')
        .upsert(cloudRecord, { onConflict: 'username' });
    } catch (err) {
      console.warn('Failed to sync user to Supabase app_users:', err);
    }
  }

  return { success: true, user: userRecord };
}

/**
 * Delete a user by username
 */
export async function deleteUser(username) {
  const cleanUsername = String(username || '').trim().toLowerCase();
  if (cleanUsername === 'admin') {
    return { success: false, error: 'The primary Admin account cannot be deleted.' };
  }

  const localUsers = getLocalUsers().filter(
    (u) => u.username.toLowerCase() !== cleanUsername
  );
  saveLocalUsers(localUsers);

  if (supabase) {
    try {
      await supabase
        .from('app_users')
        .delete()
        .eq('username', cleanUsername);
    } catch (err) {
      console.warn('Failed to delete user from Supabase:', err);
    }
  }

  return { success: true };
}
