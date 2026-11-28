import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  X,
  UserPlus,
  Users,
  Shield,
  UserCheck,
  Trash2,
  Edit2,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

export default function UserManagementModal({ isOpen, onClose }) {
  const { users, addUser, updateUser, removeUser, currentUser } = useAuth();

  const [isAdding, setIsAdding] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  // Form fields
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('biller');
  const [showPassword, setShowPassword] = useState(false);

  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [deleteConfirmUser, setDeleteConfirmUser] = useState(null);

  if (!isOpen) return null;

  const resetForm = () => {
    setUsername('');
    setName('');
    setPassword('');
    setRole('biller');
    setFormError('');
    setFormSuccess('');
    setIsAdding(false);
    setEditingUser(null);
    setShowPassword(false);
  };

  const startEdit = (user) => {
    setEditingUser(user);
    setUsername(user.username);
    setName(user.name || user.username);
    setPassword(user.password || '');
    setRole(user.role || 'biller');
    setIsAdding(false);
    setFormError('');
    setFormSuccess('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    const cleanUsername = username.trim().toLowerCase();
    const cleanPassword = password.trim();
    const cleanName = name.trim() || cleanUsername;

    if (!cleanUsername) {
      setFormError('Please enter a username.');
      return;
    }
    if (!cleanPassword) {
      setFormError('Please enter a password.');
      return;
    }

    if (!editingUser) {
      const exists = users.some((u) => u.username.toLowerCase() === cleanUsername);
      if (exists) {
        setFormError(`Username "${cleanUsername}" already exists. Please choose another.`);
        return;
      }
    }

    const userData = {
      id: editingUser ? editingUser.id : undefined,
      username: cleanUsername,
      name: cleanName,
      password: cleanPassword,
      role: role,
    };

    let res;
    if (editingUser) {
      res = await updateUser(userData);
    } else {
      res = await addUser(userData);
    }

    if (res.success) {
      setFormSuccess(
        editingUser
          ? `User "${cleanUsername}" updated successfully!`
          : `New user "${cleanUsername}" created successfully!`
      );
      setTimeout(() => {
        resetForm();
      }, 1200);
    } else {
      setFormError(res.error || 'Failed to save user.');
    }
  };

  const handleDelete = async (targetUsername) => {
    const res = await removeUser(targetUsername);
    if (res.success) {
      setDeleteConfirmUser(null);
      setFormSuccess(`User "${targetUsername}" deleted.`);
      setTimeout(() => setFormSuccess(''), 2500);
    } else {
      setFormError(res.error || 'Failed to delete user.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-0 sm:p-4 md:p-6 animate-in fade-in duration-150">
      <div className="bg-white w-full max-w-3xl h-full sm:h-auto sm:max-h-[90vh] sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="truncate">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>User Management</span>
                <span className="text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                  {users.length} Users
                </span>
              </h2>
              <p className="text-[11px] text-slate-400 font-medium truncate hidden sm:block">
                Create cashiers and administrators.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              resetForm();
              onClose();
            }}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Global Notifications */}
        {formSuccess && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-2 text-xs text-emerald-800 flex items-center gap-2 shrink-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{formSuccess}</span>
          </div>
        )}

        {formError && (
          <div className="bg-rose-50 border-b border-rose-200 px-4 py-2 text-xs text-rose-800 flex items-center gap-2 shrink-0">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-semibold">{formError}</span>
          </div>
        )}

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
          {/* Top action bar: Add button */}
          {!isAdding && !editingUser && (
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-800">Staff Accounts</h3>
                <p className="text-[11px] text-slate-400">
                  Cashiers can sign in to record and print bills.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setIsAdding(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer transition-all shrink-0"
              >
                <UserPlus className="w-4 h-4" />
                <span>Add User</span>
              </button>
            </div>
          )}

          {/* Form for Adding / Editing User */}
          {(isAdding || editingUser) && (
            <div className="bg-amber-50/50 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-3 sm:space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between pb-2 border-b border-amber-200/60">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-amber-600 text-white flex items-center justify-center">
                    {editingUser ? <Edit2 className="w-3 h-3" /> : <UserPlus className="w-3 h-3" />}
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                    {editingUser ? `Edit: @${editingUser.username}` : 'Add New User'}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer font-medium"
                >
                  Cancel
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Username */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Username <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      disabled={Boolean(editingUser)}
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s+/g, ''))}
                      placeholder="e.g. user3"
                      className="w-full px-3 py-2 text-base sm:text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent font-mono text-slate-900 disabled:bg-slate-100 disabled:text-slate-500 min-h-[40px] sm:min-h-0"
                    />
                  </div>

                  {/* Display Name */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Display / Staff Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Morning Cashier"
                      className="w-full px-3 py-2 text-base sm:text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-slate-900 min-h-[40px] sm:min-h-0"
                    />
                  </div>

                  {/* Password */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Password <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full pl-3 pr-9 py-2 text-base sm:text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-slate-900 font-mono min-h-[40px] sm:min-h-0"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Role Selector */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Role
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setRole('biller')}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                          role === 'biller'
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Cashier</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setRole('admin')}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                          role === 'admin'
                            ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <Shield className="w-3.5 h-3.5" />
                        <span>Admin</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 font-medium hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl shadow-xs cursor-pointer min-h-[40px] sm:min-h-0"
                  >
                    {editingUser ? 'Save Changes' : 'Create User'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Users List - Mobile Cards (sm:hidden) */}
          <div className="sm:hidden space-y-2">
            {users.map((u) => {
              const isCurrent = currentUser?.username?.toLowerCase() === u.username.toLowerCase();
              const isAdminUser = u.role === 'admin' || u.username === 'admin';

              return (
                <div key={u.id || u.username} className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white shadow-xs shrink-0 text-xs ${
                        isAdminUser
                          ? 'bg-gradient-to-tr from-amber-600 to-amber-500'
                          : 'bg-gradient-to-tr from-emerald-600 to-teal-500'
                      }`}
                    >
                      {u.username.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="truncate">
                      <div className="font-bold text-slate-900 text-xs flex items-center gap-1 truncate">
                        <span>{u.name || u.username}</span>
                        {isCurrent && (
                          <span className="text-[9px] bg-slate-100 text-slate-600 px-1 py-0.2 rounded">
                            You
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        @{u.username} • {isAdminUser ? 'Admin' : 'Cashier'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(u)}
                      className="p-1.5 text-slate-500 hover:text-amber-700 rounded-lg cursor-pointer"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    {u.username.toLowerCase() !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => handleDelete(u.username)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Users Table (hidden sm:block) */}
          <div className="hidden sm:block bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs text-slate-700 border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Password</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const isCurrent = currentUser?.username?.toLowerCase() === u.username.toLowerCase();
                  const isAdminUser = u.role === 'admin' || u.username === 'admin';

                  return (
                    <tr key={u.id || u.username} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white shadow-xs ${
                              isAdminUser
                                ? 'bg-gradient-to-tr from-amber-600 to-amber-500'
                                : 'bg-gradient-to-tr from-emerald-600 to-teal-500'
                            }`}
                          >
                            {u.username.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{u.name || u.username}</span>
                              {isCurrent && (
                                <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-medium">
                                  You
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono">
                              @{u.username}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        {isAdminUser ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                            <Shield className="w-3 h-3 text-amber-700" />
                            <span>Administrator</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                            <UserCheck className="w-3 h-3 text-emerald-700" />
                            <span>Cashier / Biller</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 font-mono text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <Lock className="w-3 h-3 text-slate-400" />
                          <span>••••••••</span>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEdit(u)}
                            className="p-1.5 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                            title="Edit User"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {u.username.toLowerCase() !== 'admin' && (
                            <>
                              {deleteConfirmUser === u.username ? (
                                <button
                                  type="button"
                                  onClick={() => handleDelete(u.username)}
                                  className="px-2 py-1 bg-rose-600 text-white rounded text-[10px] font-bold cursor-pointer hover:bg-rose-700"
                                >
                                  Sure?
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setDeleteConfirmUser(u.username)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                  title="Delete User"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <div>
            Total <span className="font-semibold text-slate-800">{users.length}</span> staff accounts
          </div>
          <button
            type="button"
            onClick={() => {
              resetForm();
              onClose();
            }}
            className="px-4 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
