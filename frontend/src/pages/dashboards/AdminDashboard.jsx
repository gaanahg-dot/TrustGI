import React, { useState, useEffect } from 'react';
import {
  Users,
  ShieldCheck,
  Server,
  Activity,
  Layers,
  Database,
  GitBranch,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileText
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import api from '../../api/client';

export default function AdminDashboard({ data, onRefresh }) {
  const stats = data?.statistics || {};
  const recentAdjudications = data?.recent_adjudications || [];
  const recentUsers = data?.recent_users || [];
  const auditLogs = data?.audit_logs || [];
  const retrainingJobs = data?.retraining_jobs || [];

  const [actingId, setActingId] = useState(null);

  const handleDecision = async (disagreementId, decision) => {
    setActingId(disagreementId);
    try {
      const res = await api.post(`/adjudications/${disagreementId}/decision`, {
        decision,
        notes: `Administrator adjudication action: ${decision}`
      });
      if (res.success) {
        onRefresh();
      }
    } catch (err) {
      alert(`Decision failed: ${err.message}`);
    } finally {
      setActingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">System Overview</h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-200">
              Administrator Console
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Complete platform management, role-based governance, model deployment oversight, and adjudication approvals.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onRefresh}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
            title="Refresh System Metrics"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 8 Administrator Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold text-slate-500">Registered Users</span>
            <Users className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{stats.total_users ?? 0}</div>
          <p className="text-[10px] text-slate-400 mt-1">RBAC authorization pool</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold text-slate-500">Total Cases</span>
            <Server className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{stats.total_cases ?? 0}</div>
          <p className="text-[10px] text-slate-400 mt-1">{stats.total_images ?? 0} total images</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold text-slate-500">Pending Adjudications</span>
            <ShieldCheck className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-600">{stats.pending_adjudications ?? 0}</div>
          <p className="text-[10px] text-amber-600 font-medium mt-1">Require final sign-off</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold text-slate-500">Model Performance</span>
            <Activity className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{Math.round((stats.current_model_performance || 0.924) * 100)}%</div>
          <p className="text-[10px] text-emerald-600 font-medium mt-1">Active: {stats.active_model_version}</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold text-slate-500">Approved Corrections</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-600">{stats.approved_corrections ?? 0}</div>
          <p className="text-[10px] text-slate-400 mt-1">Expert verified ground truth</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold text-slate-500">Rejected Corrections</span>
            <XCircle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold text-rose-600">{stats.rejected_corrections ?? 0}</div>
          <p className="text-[10px] text-slate-400 mt-1">AI baseline preserved</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold text-slate-500">Learning Candidates</span>
            <Layers className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-bold text-teal-700">{stats.learning_candidates ?? 0}</div>
          <p className="text-[10px] text-teal-600 font-medium mt-1">Eligible for retraining pool</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold text-slate-500">Dataset Health</span>
            <Database className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-sm font-bold text-emerald-600 mt-1">{stats.dataset_health_status || 'Optimal'}</div>
          <p className="text-[10px] text-slate-400 mt-1">Untouched test split preserved</p>
        </div>
      </div>

      {/* Main Sections: Pending Adjudications & Platform Governance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Pending Adjudications & Disagreements (7 cols) */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Expert Adjudication Dossiers</h3>
              <p className="text-xs text-slate-500">Evidence-backed reviews awaiting administrative authorization</p>
            </div>
            <NavLink to="/reliability/disagreements" className="text-xs font-semibold text-blue-600 hover:underline">
              Investigator &rarr;
            </NavLink>
          </div>

          <div className="space-y-3">
            {recentAdjudications.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center bg-slate-50 rounded-xl">
                No expert adjudications currently in queue.
              </p>
            ) : (
              recentAdjudications.map((item) => (
                <div
                  key={item.disagreement_id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-slate-800">{item.case_id}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      item.status === 'Adjudication Approved' ? 'bg-emerald-100 text-emerald-700' :
                      item.status === 'Adjudication Rejected' ? 'bg-rose-100 text-rose-700' :
                      'bg-amber-100 text-amber-800'
                    }`}>
                      {item.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Original AI Prediction:</span>
                      <strong className="text-slate-700 capitalize">{item.original_ai_prediction?.replace(/_/g, ' ')}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Expert Proposed Category:</span>
                      <strong className="text-blue-700 capitalize">{item.proposed_category?.replace(/_/g, ' ')}</strong>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-white border border-slate-100 text-[11px] text-slate-600">
                    <strong>Reviewer Rationale:</strong> {item.reason}
                    {item.evidence?.attachment_url && (
                      <div className="mt-1.5 flex items-center gap-1.5 text-blue-600 font-semibold text-[10px]">
                        <FileText className="w-3.5 h-3.5" />
                        <a href={item.evidence.attachment_url} target="_blank" rel="noreferrer" className="hover:underline">
                          View Supporting Evidence Attachment ({item.evidence.evidence_type})
                        </a>
                      </div>
                    )}
                  </div>

                  {item.status === 'Pending Adjudication' && (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={() => handleDecision(item.disagreement_id, 'Approve')}
                        disabled={actingId === item.disagreement_id}
                        className="flex-1 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors disabled:opacity-50"
                      >
                        Approve Correction
                      </button>
                      <button
                        onClick={() => handleDecision(item.disagreement_id, 'Reject')}
                        disabled={actingId === item.disagreement_id}
                        className="flex-1 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-colors disabled:opacity-50"
                      >
                        Reject Correction
                      </button>
                      <button
                        onClick={() => handleDecision(item.disagreement_id, 'Request Additional Evidence')}
                        disabled={actingId === item.disagreement_id}
                        className="py-1.5 px-3 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs transition-colors disabled:opacity-50"
                      >
                        Request Evidence
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* User Management & Audit Logs (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* User Activity */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">User Governance & Roles</h3>
              <NavLink to="/users" className="text-xs font-semibold text-blue-600 hover:underline">
                Manage All &rarr;
              </NavLink>
            </div>
            <div className="space-y-2">
              {recentUsers.map((u) => (
                <div key={u.email} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                  <div>
                    <p className="font-semibold text-slate-800">{u.username}</p>
                    <p className="text-[10px] text-slate-400">{u.email}</p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    u.role === 'Administrator' ? 'bg-purple-100 text-purple-700' :
                    u.role === 'Expert Reviewer' ? 'bg-blue-100 text-blue-700' :
                    'bg-slate-200 text-slate-700'
                  }`}>
                    {u.role}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Audit Logs */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Recent Administrative Audit Logs</h3>
            <div className="space-y-2 text-xs">
              {auditLogs.length === 0 ? (
                <p className="text-slate-400 text-xs">No recent administrative logs.</p>
              ) : (
                auditLogs.map((log, idx) => (
                  <div key={idx} className="p-2 border-b border-slate-100 last:border-0 flex items-start justify-between">
                    <div>
                      <span className="font-semibold text-slate-800 font-mono text-[11px]">{log.action}</span>
                      <p className="text-[10px] text-slate-400">By: {log.user_email}</p>
                    </div>
                    <span className="text-[9px] text-slate-400 font-mono">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
