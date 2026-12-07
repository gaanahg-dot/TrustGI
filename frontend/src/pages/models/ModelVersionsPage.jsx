import React, { useState, useEffect } from 'react';
import { Cpu, CheckCircle2, RotateCcw, ShieldCheck, ArrowRight, RefreshCw, Sparkles, Layers } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function ModelVersionsPage() {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [operating, setOperating] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    fetchVersions();
  }, []);

  const fetchVersions = async () => {
    setLoading(true);
    try {
      const res = await api.get('/models/versions');
      if (res.success && res.data) {
        setVersions(res.data);
      }
    } catch (err) {
      console.error('Failed to load model versions', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (versionTag) => {
    if (user?.role !== 'Administrator' && user?.role !== 'Researcher') {
      alert('Only Administrators and Researchers can approve models for production deployment.');
      return;
    }
    setOperating(true);
    try {
      const res = await api.post('/models/approve', {
        version_tag: versionTag,
        user_email: user?.email || 'admin@trustgi.org'
      });
      if (res.success) {
        alert(res.message);
        fetchVersions();
      }
    } catch (err) {
      alert(`Approval error: ${err.message}`);
    } finally {
      setOperating(false);
    }
  };

  const handleRollback = async (versionTag) => {
    if (user?.role !== 'Administrator') {
      alert('Rollback operations require Administrator privileges.');
      return;
    }
    setOperating(true);
    try {
      const res = await api.post('/models/rollback', {
        target_version: versionTag,
        user_email: user?.email || 'admin@trustgi.org'
      });
      if (res.success) {
        alert(res.message);
        fetchVersions();
      }
    } catch (err) {
      alert(`Rollback error: ${err.message}`);
    } finally {
      setOperating(false);
    }
  };

  const chartData = versions.map((v) => ({
    name: v.version_tag.split('-')[0],
    accuracy: Math.round(v.accuracy * 100),
    f1: Math.round(v.f1_score * 100)
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Model Version Governance & Rollback</h1>
          <p className="text-xs text-slate-500 mt-1">
            Complete lifecycle provenance, version tracking, benchmark comparison, and safe deployment switching for gastrointestinal models.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500">Loading model registry...</p>
        </div>
      ) : (
        <>
          {/* Comparison Chart */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-4">
              Version Performance Trajectory (Benchmark Held-Out Set)
            </h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[70, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="accuracy" fill="#2563EB" name="Accuracy (%)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="f1" fill="#7C3AED" name="F1-Score (%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Versions Table */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs overflow-x-auto">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-4">
              Registered Model Checkpoints
            </h3>
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] text-slate-400">
                  <th className="py-2.5">Version Tag</th>
                  <th className="py-2.5">Architecture</th>
                  <th className="py-2.5">Dataset Version</th>
                  <th className="py-2.5">Accuracy</th>
                  <th className="py-2.5">F1-Score</th>
                  <th className="py-2.5">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {versions.map((v) => (
                  <tr key={v.version_tag} className="hover:bg-slate-50/50">
                    <td className="py-3 font-mono font-bold text-slate-800">
                      {v.version_tag}
                      {v.is_deployed && (
                        <span className="ml-2 text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                          ACTIVE
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-slate-600">{v.base_architecture}</td>
                    <td className="py-3 font-mono text-slate-500">{v.dataset_version}</td>
                    <td className="py-3 font-mono font-bold text-emerald-600">{Math.round(v.accuracy * 100)}%</td>
                    <td className="py-3 font-mono font-bold text-purple-600">{Math.round(v.f1_score * 100)}%</td>
                    <td className="py-3">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        v.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {v.status}
                      </span>
                    </td>
                    <td className="py-3 text-right space-x-2">
                      {!v.is_deployed ? (
                        <>
                          <button
                            onClick={() => handleApprove(v.version_tag)}
                            disabled={operating}
                            className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[11px] transition-colors"
                          >
                            Deploy
                          </button>
                          <button
                            onClick={() => handleRollback(v.version_tag)}
                            disabled={operating}
                            className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-[11px] transition-colors"
                          >
                            Rollback To
                          </button>
                        </>
                      ) : (
                        <span className="text-[11px] font-semibold text-emerald-600">Currently Serving</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
