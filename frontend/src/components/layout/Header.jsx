import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  Bell,
  ExternalLink,
  ShieldAlert,
  GitCompare,
  User,
  LogOut,
  ChevronDown,
  Activity,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';

export default function Header({ sidebarCollapsed }) {
  const { user, logout, switchRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [alerts, setAlerts] = useState([]);
  const [showNotificationMenu, setShowNotificationMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    try {
      const res = await api.get('/dashboard/overview');
      if (res.success && res.data?.alerts) {
        setAlerts(res.data.alerts);
      }
    } catch (err) {
      console.error('Failed to load alerts', err);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/cases?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  // Generate readable breadcrumb
  const pathParts = location.pathname.split('/').filter(Boolean);
  const breadcrumb = pathParts.length > 0
    ? pathParts.map((p) => p.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())).join(' / ')
    : 'Dashboard';

  return (
    <header
      className={`fixed top-0 right-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200 transition-all duration-300 flex items-center justify-between px-6 ${
        sidebarCollapsed ? 'left-20' : 'left-64'
      }`}
    >
      {/* Left: Breadcrumbs */}
      <div className="flex items-center gap-3">
        <div className="text-xs font-medium text-slate-400">
          TrustGI <span className="text-slate-300">/</span> <span className="text-slate-700 font-semibold">{breadcrumb}</span>
        </div>
      </div>

      {/* Center: Global Search */}
      <form onSubmit={handleSearch} className="hidden md:flex items-center relative w-80">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
        <input
          type="text"
          placeholder="Search Case ID, category, or notes..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-700 placeholder:text-slate-400 transition-all"
        />
      </form>

      {/* Right: Quick Actions, Alerts, Role Switcher, Profile */}
      <div className="flex items-center gap-3">
        {/* Active Model Version Tag */}
        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-medium">
          <Activity className="w-3 h-3 text-emerald-500 animate-pulse" />
          <span>Model: <strong className="font-semibold text-slate-800">v1.2.0-hybrid</strong></span>
        </div>

        {/* Landing Page Link */}
        <NavLink
          to="/"
          className="hidden sm:flex items-center gap-1 text-xs text-slate-500 hover:text-blue-600 transition-colors px-2 py-1"
          title="View Landing Page"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Landing Page</span>
        </NavLink>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotificationMenu(!showNotificationMenu)}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 relative transition-colors"
            title="Notifications & Alerts"
          >
            <Bell className="w-4 h-4" />
            {alerts.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white"></span>
            )}
          </button>

          {showNotificationMenu && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg shadow-slate-200/50 py-2 z-50">
              <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">Active System Alerts</span>
                <span className="text-[10px] font-semibold bg-rose-50 text-rose-600 px-2 py-0.5 rounded-full">
                  {alerts.length} Pending
                </span>
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-50">
                {alerts.length === 0 ? (
                  <div className="px-4 py-6 text-center text-xs text-slate-400">No active alerts. All systems normal.</div>
                ) : (
                  alerts.map((al, idx) => (
                    <div
                      key={idx}
                      onClick={() => {
                        setShowNotificationMenu(false);
                        if (al.type === 'disagreement') navigate('/reliability/disagreements');
                        else navigate('/reliability/blind-spot');
                      }}
                      className="px-4 py-2.5 hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <div className="flex items-start gap-2">
                        {al.type === 'disagreement' ? (
                          <GitCompare className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
                        ) : (
                          <ShieldAlert className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                        )}
                        <div>
                          <p className="text-xs font-semibold text-slate-800">{al.title}</p>
                          <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{al.message}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Role Switcher & Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-sm">
              {user?.username ? user.username.slice(0, 2).toUpperCase() : 'TG'}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-slate-800 leading-tight">{user?.username || 'Researcher'}</p>
              <p className="text-[10px] text-blue-600 font-medium">{user?.role || 'Researcher'}</p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-lg shadow-slate-200/50 py-2 z-50">
              <div className="px-4 py-2 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-800">{user?.username}</p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{user?.institution}</p>
              </div>

              {/* Fast Role Switcher */}
              <div className="px-3 py-2 border-b border-slate-100">
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Simulate Role Access
                </p>
                <div className="grid grid-cols-1 gap-1">
                  {['Administrator', 'Expert Reviewer', 'Researcher'].map((r) => (
                    <button
                      key={r}
                      onClick={() => {
                        switchRole(r);
                        setShowUserMenu(false);
                      }}
                      className={`text-left text-xs px-2.5 py-1.5 rounded-md font-medium transition-colors ${
                        user?.role === r
                          ? 'bg-blue-50 text-blue-700 font-semibold'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {r} {user?.role === r && '✓'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-1">
                <button
                  onClick={() => {
                    logout();
                    navigate('/login');
                  }}
                  className="flex items-center gap-2 w-full px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
