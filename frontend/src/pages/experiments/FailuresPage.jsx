import React, { useState, useEffect } from 'react';
import { Bug, AlertOctagon, RefreshCw, Search, ArrowRight, Layers, Sliders } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import api from '../../api/client';

export default function FailuresPage() {
  const [analytics, setAnalytics] = useState(null);
  const [selectedFailure, setSelectedFailure] = useState(null);
  const [failureDetail, setFailureDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  const [categoryFilter, setCategoryFilter] = useState('all');
  const [errorFilter, setErrorFilter] = useState('all');

  useEffect(() => {
    fetchFailures();
  }, [categoryFilter, errorFilter]);

  const fetchFailures = async () => {
    setLoading(true);
    try {
      const params = {};
      if (categoryFilter !== 'all') params.category = categoryFilter;
      if (errorFilter !== 'all') params.error_type = errorFilter;
      const res = await api.get('/failures', { params });
      if (res.success && res.data) {
        setAnalytics(res.data);
        if (res.data.recent_failures?.length > 0) {
          loadDetail(res.data.recent_failures[0].failure_id);
        } else {
          setSelectedFailure(null);
          setFailureDetail(null);
        }
      }
    } catch (err) {
      console.error('Failed to load failure analytics', err);
    } finally {
      setLoading(false);
    }
  };

  const loadDetail = async (failId) => {
    try {
      const res = await api.get(`/failures/${failId}`);
      if (res.success && res.data) {
        setSelectedFailure(res.data.failure);
        setFailureDetail(res.data);
      }
    } catch (err) {
      console.error('Failed to load failure detail', err);
    }
  };

  const errBreakdownData = Object.entries(analytics?.error_type_breakdown || {}).map(([type, count]) => ({
    name: type.length > 20 ? type.slice(0, 18) + '...' : type,
    full: type,
    count
  }));

  const catBreakdownData = Object.entries(analytics?.category_breakdown || {}).map(([cat, count]) => ({
    category: cat.replace(/_/g, ' '),
    count
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">GI Failure Knowledge Base</h1>
          <p className="text-xs text-slate-500 mt-1">
            Systematic repository and forensic clustering of benchmark misclassifications, optical noise failures, and confusion patterns.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-500">Filter Category:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-slate-700 outline-none"
            >
              <option value="all">All Categories</option>
              {Object.keys(analytics?.category_breakdown || {}).map((cat) => (
                <option key={cat} value={cat}>{cat.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-500">Filter Failure Type:</span>
            <select
              value={errorFilter}
              onChange={(e) => setErrorFilter(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-slate-700 outline-none"
            >
              <option value="all">All Types</option>
              {Object.keys(analytics?.error_type_breakdown || {}).map((et) => (
                <option key={et} value={et}>{et}</option>
              ))}
            </select>
          </div>
          <span className="text-xs font-bold text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
            {analytics?.filtered_count !== undefined ? analytics.filtered_count : analytics?.total_failures || 0} Logged
          </span>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500">Querying failure knowledge base...</p>
        </div>
      ) : (
        <>
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Failure by Error Category */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-4">
                Failures by Optical Distortion Mechanism
              </h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={errBreakdownData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#EF4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Failure by True Pathological Class */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-4">
                Vulnerable GI Endoscopic Classes
              </h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={catBreakdownData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="category" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#7C3AED" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Failure Records Table & Selected Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Failure List (7 Cols) */}
            <div className="lg:col-span-7 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs overflow-x-auto">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
                Logged Classification Failures
              </h3>
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] text-slate-400">
                    <th className="py-2">Failure ID</th>
                    <th className="py-2">True Label</th>
                    <th className="py-2">Predicted</th>
                    <th className="py-2">Error Category</th>
                    <th className="py-2">Conf</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {(analytics?.recent_failures || []).map((f) => {
                    const isSelected = selectedFailure?.failure_id === f.failure_id;
                    return (
                      <tr
                        key={f.failure_id}
                        onClick={() => loadDetail(f.failure_id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50/60'
                        }`}
                      >
                        <td className="py-2 font-mono font-bold text-slate-800">{f.failure_id}</td>
                        <td className="py-2 capitalize font-semibold text-slate-700">{f.actual_label.replace(/_/g, ' ')}</td>
                        <td className="py-2 capitalize font-bold text-rose-600">{f.predicted_label.replace(/_/g, ' ')}</td>
                        <td className="py-2 text-[11px] text-slate-500 truncate max-w-[140px]">{f.error_category}</td>
                        <td className="py-2 font-mono text-slate-600">{Math.round(f.confidence * 100)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Failure Detail Inspector (5 Cols) */}
            <div className="lg:col-span-5 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Failure Forensic Dossier
              </h3>

              {selectedFailure ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-rose-50/50 border border-rose-100 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-rose-900">{selectedFailure.failure_id}</span>
                      <span className="text-[10px] font-semibold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full">
                        Severity {selectedFailure.severity}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-rose-100">
                      <div>
                        <span className="text-slate-400 text-[10px] block">Actual Pathology:</span>
                        <strong className="text-slate-800 capitalize">{selectedFailure.actual_label.replace(/_/g, ' ')}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 text-[10px] block">Erroneous Prediction:</span>
                        <strong className="text-rose-700 capitalize">{selectedFailure.predicted_label.replace(/_/g, ' ')}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="text-xs space-y-1.5 text-slate-600">
                    <p><strong>Distortion Mechanism:</strong> {selectedFailure.error_category}</p>
                    <p><strong>Model Architecture:</strong> {selectedFailure.model_name}</p>
                    <p><strong>Evaluation Experiment:</strong> {selectedFailure.experiment_id}</p>
                  </div>

                  {/* Similar Failures */}
                  <div className="pt-3 border-t border-slate-100">
                    <span className="text-[11px] font-bold text-slate-800 uppercase">Clustered Similar Failures</span>
                    <div className="mt-2 space-y-1.5">
                      {(failureDetail?.similar_failures || []).map((sf) => (
                        <div
                          key={sf.failure_id}
                          onClick={() => loadDetail(sf.failure_id)}
                          className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-xs flex items-center justify-between hover:bg-slate-100 cursor-pointer"
                        >
                          <span className="font-mono text-slate-700">{sf.failure_id}</span>
                          <span className="text-[10px] text-rose-600 font-semibold">{sf.predicted_label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400">Select a failure record from the table to inspect details.</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
