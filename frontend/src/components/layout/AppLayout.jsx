import React, { useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AppLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { user, token } = useAuth();

  // Requirement 16.6: Prevent unauthenticated users from accessing protected dashboards and routes
  if (!user || !token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-slate-800">
      <Sidebar collapsed={sidebarCollapsed} setCollapsed={setSidebarCollapsed} />
      <Header sidebarCollapsed={sidebarCollapsed} />

      <main
        className={`pt-16 transition-all duration-300 min-h-screen flex flex-col ${
          sidebarCollapsed ? 'pl-20' : 'pl-64'
        }`}
      >
        {/* Prominent Regulatory / Clinical Advisory Banner */}
        <div className="bg-amber-50/80 border-b border-amber-200/80 px-6 py-2 flex items-center justify-between text-amber-800 text-[11px]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>ACADEMIC RESEARCH & DECISION-SUPPORT PROTOTYPE:</strong> TrustGI is an experimental ML framework. Predictions are investigative and must never be treated as confirmed medical diagnoses.
            </span>
          </div>
          <span className="font-semibold text-[10px] bg-amber-200/70 text-amber-900 px-2 py-0.5 rounded">
            Non-Diagnostic
          </span>
        </div>

        {/* Dynamic Page Outlet */}
        <div className="flex-1 p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </div>

        {/* Global Footer */}
        <footer className="border-t border-slate-200 bg-white px-6 py-4 text-center text-xs text-slate-400">
          TrustGI Research Platform &copy; 2026. Continuous Gastrointestinal Learning, Blind-Spot Detection & Disagreement Investigation.
        </footer>
      </main>
    </div>
  );
}
