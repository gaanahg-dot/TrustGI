import React from 'react';
import {
  UserCheck,
  AlertOctagon,
  GitCompare,
  Eye,
  CheckCircle2,
  Clock,
  ScanEye,
  RefreshCw,
  ArrowRight,
  ShieldAlert
} from 'lucide-react';
import { NavLink } from 'react-router-dom';

export default function ExpertDashboard({ data, onRefresh }) {
  const stats = data?.statistics || {};
  const casesAwaitingReview = data?.cases_awaiting_review || [];
  const highUncertaintyCases = data?.high_uncertainty_cases || [];
  const modelDisagreements = data?.model_disagreement_cases || [];
  const unfamiliarCases = data?.unfamiliar_cases || [];
  const recentAdjudications = data?.recent_adjudications || [];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Clinical Review Workspace</h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200">
              Expert Reviewer Portal
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Investigate AI endoscopic predictions, resolve high-divergence cases, examine Grad-CAM attention, and submit evidence-backed adjudications.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onRefresh}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
            title="Refresh Clinical Review Queue"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <NavLink
            to="/reliability/disagreements"
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-all"
          >
            <GitCompare className="w-4 h-4" />
            <span>Disagreement Investigator</span>
          </NavLink>
        </div>
      </div>

      {/* 6 Expert Reviewer Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold text-slate-500">Pending Reviews</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-600">{stats.pending_reviews ?? 0}</div>
          <p className="text-[10px] text-slate-400 mt-1">Require clinical triage</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold text-slate-500">Completed Reviews</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{stats.completed_reviews ?? 0}</div>
          <p className="text-[10px] text-emerald-600 font-medium mt-1">Signed off cases</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold text-slate-500">Approved Annotations</span>
            <UserCheck className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-blue-700">{stats.approved_annotations ?? 0}</div>
          <p className="text-[10px] text-slate-400 mt-1">High consensus verification</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold text-slate-500">Rejected Annotations</span>
            <AlertOctagon className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold text-rose-600">{stats.rejected_annotations ?? 0}</div>
          <p className="text-[10px] text-slate-400 mt-1">Baseline model retained</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold text-slate-500">Pending Adjudications</span>
            <GitCompare className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-purple-700">{stats.pending_adjudications ?? 0}</div>
          <p className="text-[10px] text-purple-600 font-medium mt-1">Evidence dossier submitted</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold text-slate-500">Uncertain Cases</span>
            <Eye className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-slate-800">{stats.uncertain_cases ?? 0}</div>
          <p className="text-[10px] text-slate-400 mt-1">High Shannon entropy</p>
        </div>
      </div>

      {/* Main Grid: Cases Awaiting Review (Left 8 cols) & High Uncertainty/OOD (Right 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Cases Awaiting Review */}
        <div className="lg:col-span-8 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Cases Awaiting Expert Review</h3>
              <p className="text-xs text-slate-500">Priority triage feed requiring expert diagnostic confirmation</p>
            </div>
            <NavLink to="/cases" className="text-xs font-semibold text-blue-600 hover:underline">
              View All &rarr;
            </NavLink>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {casesAwaitingReview.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center col-span-2">No pending cases awaiting review.</p>
            ) : (
              casesAwaitingReview.map((c) => (
                <div key={c.case_id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex gap-3">
                  <div className="w-16 h-16 rounded-lg bg-slate-200 overflow-hidden shrink-0 border border-slate-200">
                    {c.image_url ? (
                      <img src={c.image_url} alt={c.case_id} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <ScanEye className="w-6 h-6" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 truncate">{c.case_id}</span>
                      <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                        Pending
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-blue-700 capitalize mt-1 truncate">
                      {c.predicted_class?.replace(/_/g, ' ') || 'Pending Inference'}
                    </p>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2">
                      <span>Conf: {Math.round((c.confidence || 0) * 100)}%</span>
                      <NavLink
                        to={`/reliability/disagreements?caseId=${c.case_id}`}
                        className="font-semibold text-blue-600 hover:underline flex items-center gap-1"
                      >
                        Investigate &rarr;
                      </NavLink>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* High Uncertainty & Blind-Spot Cases */}
        <div className="lg:col-span-4 space-y-6">
          {/* High Uncertainty Alerts */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Uncertain Predictions</h3>
              <ShieldAlert className="w-4 h-4 text-amber-500" />
            </div>
            <div className="space-y-2">
              {highUncertaintyCases.length === 0 ? (
                <p className="text-xs text-slate-400">All predictions have high confidence.</p>
              ) : (
                highUncertaintyCases.map((hu) => (
                  <div key={hu.prediction_id} className="p-2.5 rounded-lg bg-amber-50/50 border border-amber-100 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-amber-900">{hu.case_id}</span>
                      <span className="text-[10px] text-amber-700 font-semibold">
                        MC Var: {hu.cnn_result?.uncertainty?.toFixed(3)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1 capitalize">
                      Predicted: {hu.hybrid_result?.predicted_class?.replace(/_/g, ' ')}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Model Disagreements */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Active Disagreements</h3>
              <GitCompare className="w-4 h-4 text-purple-600" />
            </div>
            <div className="space-y-2">
              {modelDisagreements.length === 0 ? (
                <p className="text-xs text-slate-400">No active model divergences.</p>
              ) : (
                modelDisagreements.map((md) => (
                  <div key={md.case_id} className="p-2.5 rounded-lg bg-purple-50/50 border border-purple-100 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-purple-900">{md.case_id}</span>
                      <NavLink to={`/reliability/disagreements?caseId=${md.case_id}`} className="text-blue-600 font-semibold text-[10px] hover:underline">
                        Review &rarr;
                      </NavLink>
                    </div>
                    <div className="text-[10px] text-slate-600 mt-1 grid grid-cols-2 gap-1">
                      <span>CNN: <strong>{md.cnn_predicted}</strong></span>
                      <span>XGB: <strong>{md.xgb_predicted}</strong></span>
                    </div>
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
