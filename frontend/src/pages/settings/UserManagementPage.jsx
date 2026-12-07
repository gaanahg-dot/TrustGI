import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Shield,
  Search,
  CheckCircle2,
  XCircle,
  KeyRound,
  RefreshCw,
  Edit2,
  Trash2,
  UserCheck
} from 'lucide-react';
import api from '../../api/client';

export default function UserManagementPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Create User Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'Researcher',
    institution: 'Department of Gastroenterology'
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users');
      if (res.success && res.data) {
        setUsers(res.data);
      }
    } catch (err) {
      console.error('Failed to load users', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (email, newRole) => {
    try {
      const res = await api.put(`/users/${email}/role`, { role: newRole });
      if (res.success) {
        fetchUsers();
      }
    } catch (err) {
      alert(`Failed to update role: ${err.message}`);
    }
  };

  const handleToggleStatus = async (email, currentActive) => {
    try {
      const res = await api.put(`/users/${email}/status`, { is_active: !currentActive });
      if (res.success) {
        fetchUsers();
      }
    } catch (err) {
      alert(`Failed to update status: ${err.message}`);
    }
  };

  const handleResetPassword = async (email) => {
    if (!window.confirm(`Reset password for ${email} to default (TrustGI@2026)?`)) return;
    try {
      const res = await api.post(`/users/${email}/reset-password`, { new_password: 'TrustGI@2026' });
      if (res.success) {
        alert(`Password for ${email} has been reset to TrustGI@2026`);
      }
    } catch (err) {
      alert(`Reset failed: ${err.message}`);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/users/create', formData);
      if (res.success) {
        setShowCreateModal(false);
        setFormData({ username: '', email: '', password: '', role: 'Researcher', institution: 'Department of Gastroenterology' });
        fetchUsers();
      }
    } catch (err) {
      alert(`Create user failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.institution?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && u.is_active) ||
      (statusFilter === 'inactive' && !u.is_active);
    return matchesSearch && matchesRole && matchesStatus;
  });

  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.is_active).length;
  const inactiveUsers = totalUsers - activeUsers;
  const researchers = users.filter((u) => u.role === 'Researcher').length;
  const experts = users.filter((u) => u.role === 'Expert Reviewer').length;
  const admins = users.filter((u) => u.role === 'Administrator').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">User Governance & Access Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Role-based authorization control (RBAC), credential lifecycle management, and account activation registry.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add New User</span>
          </button>
        </div>
      </div>

      {/* 6 User Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500">Total Users</span>
          <div className="text-2xl font-bold text-slate-900 mt-1">{totalUsers}</div>
          <p className="text-[10px] text-slate-400 mt-0.5">Enrolled accounts</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500">Active Accounts</span>
          <div className="text-2xl font-bold text-emerald-600 mt-1">{activeUsers}</div>
          <p className="text-[10px] text-emerald-600 font-medium mt-0.5">Authorized logins</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500">Inactive / Suspended</span>
          <div className="text-2xl font-bold text-slate-500 mt-1">{inactiveUsers}</div>
          <p className="text-[10px] text-slate-400 mt-0.5">Access disabled</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500">Researchers</span>
          <div className="text-2xl font-bold text-purple-700 mt-1">{researchers}</div>
          <p className="text-[10px] text-slate-400 mt-0.5">AI/ML Workspace</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500">Expert Reviewers</span>
          <div className="text-2xl font-bold text-blue-700 mt-1">{experts}</div>
          <p className="text-[10px] text-slate-400 mt-0.5">Clinical Adjudication</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500">Administrators</span>
          <div className="text-2xl font-bold text-slate-800 mt-1">{admins}</div>
          <p className="text-[10px] text-slate-400 mt-0.5">Platform governance</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by username, email, institution..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 outline-none"
          >
            <option value="all">All Roles</option>
            <option value="Administrator">Administrator</option>
            <option value="Expert Reviewer">Expert Reviewer</option>
            <option value="Researcher">Researcher</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* User Management Table */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead>
            <tr className="border-b border-slate-100 text-[11px] text-slate-400 font-semibold">
              <th className="py-2.5">User</th>
              <th className="py-2.5">Institution</th>
              <th className="py-2.5">Assigned Role</th>
              <th className="py-2.5">Status</th>
              <th className="py-2.5">Registered</th>
              <th className="py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400">
                  No users found matching query.
                </td>
              </tr>
            ) : (
              filteredUsers.map((u) => (
                <tr key={u.email} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3">
                    <p className="font-bold text-slate-900">{u.username}</p>
                    <p className="text-[10px] text-slate-400">{u.email}</p>
                  </td>
                  <td className="py-3 text-slate-600 truncate max-w-[180px]">{u.institution || 'TrustGI Academic'}</td>
                  <td className="py-3">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.email, e.target.value)}
                      className="text-[11px] font-semibold bg-slate-50 border border-slate-200 rounded-md px-2 py-1 text-slate-700 outline-none"
                    >
                      <option value="Administrator">Administrator</option>
                      <option value="Expert Reviewer">Expert Reviewer</option>
                      <option value="Researcher">Researcher</option>
                    </select>
                  </td>
                  <td className="py-3">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      u.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                    }`}>
                      {u.is_active ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="py-3 text-[10px] text-slate-400 font-mono">
                    {u.created_at ? new Date(u.created_at).toLocaleDateString() : 'Baseline'}
                  </td>
                  <td className="py-3 text-right space-x-1.5">
                    <button
                      onClick={() => handleToggleStatus(u.email, u.is_active)}
                      className={`px-2 py-1 rounded text-[10px] font-semibold transition-colors ${
                        u.is_active ? 'bg-amber-50 text-amber-700 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                      title={u.is_active ? 'Suspend Account' : 'Reactivate Account'}
                    >
                      {u.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      onClick={() => handleResetPassword(u.email)}
                      className="px-2 py-1 rounded text-[10px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                      title="Reset Password to Default"
                    >
                      Reset PWD
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add User Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Provision New User Account</h3>
            <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Username</label>
                <input
                  required
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="e.g. DrSmithEndo"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">Email</label>
                <input
                  required
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="name@trustgi.org"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">Initial Password</label>
                <input
                  required
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="Min 6 characters"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Role</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                  >
                    <option value="Researcher">Researcher</option>
                    <option value="Expert Reviewer">Expert Reviewer</option>
                    <option value="Administrator">Administrator</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Institution</label>
                  <input
                    type="text"
                    value={formData.institution}
                    onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs disabled:opacity-50"
                >
                  {saving ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
