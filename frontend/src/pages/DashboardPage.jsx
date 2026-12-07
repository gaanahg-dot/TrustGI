import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

import AdminDashboard from './dashboards/AdminDashboard';
import ExpertDashboard from './dashboards/ExpertDashboard';
import ResearcherDashboard from './dashboards/ResearcherDashboard';

export default function DashboardPage() {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  const activeRole = user?.role || 'Researcher';

  const fetchRoleDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.get('/dashboard/role-metrics');
      if (res.success && res.data) {
        setDashboardData(res.data);
      }
    } catch (err) {
      console.error('Failed to load role metrics, falling back to overview:', err);
      try {
        const ovRes = await api.get('/dashboard/overview');
        if (ovRes.success) {
          setDashboardData({
            role: activeRole,
            statistics: ovRes.data.statistics,
            ...ovRes.data
          });
        }
      } catch (e) {
        console.error(e);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoleDashboard();
  }, [activeRole]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Loading {activeRole} Workspace...</p>
      </div>
    );
  }

  // Render role-specific dashboard based on verified active role
  if (activeRole === 'Administrator') {
    return <AdminDashboard data={dashboardData} onRefresh={fetchRoleDashboard} />;
  }

  if (activeRole === 'Expert Reviewer') {
    return <ExpertDashboard data={dashboardData} onRefresh={fetchRoleDashboard} />;
  }

  return <ResearcherDashboard data={dashboardData} onRefresh={fetchRoleDashboard} />;
}
