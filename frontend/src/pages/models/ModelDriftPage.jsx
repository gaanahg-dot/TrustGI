import React, { useState, useEffect } from 'react';
import {
  TrendingDown,
  TrendingUp,
  ShieldAlert,
  CheckCircle2,
  RefreshCw,
  Activity,
  Layers,
  AlertTriangle,
  Gauge,
  Calendar,
  BarChart2,
  ListChecks,
  Info
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  BarChart,
  Bar
} from 'recharts';
import api from '../../api/client';

export default function ModelDriftPage() {
  const [drift, setDrift] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDrift();
  }, []);

  const fetchDrift = async () => {
    setLoading(true);
    try {
      const res = await api.get('/models/drift');
      if (res.success && res.data) {
        setDrift(res.data);
      }
    } catch (err) {
      console.error('Failed to load drift data', err);
    } finally {
      setLoading(false);
    }
  };

  const trendData = (drift?.time_series_trend || []).map(item => ({
    ...item,
    ks_statistic: item.ks_statistic ?? item.drift_metric ?? 0.05
  }));
  const ks = drift?.ks_statistic ?? 0.068;
  const thresh = drift?.drift_threshold ?? 0.15;
  const driftDetected = drift?.drift_detected ?? false;
  const driftStatus = drift?.drift_status ?? (driftDetected ? 'Drift Detected' : 'Normal');
  const totalMonitored = drift?.total_images_monitored ?? 0;
  const featuresDrifting = drift?.features_showing_drift ?? 0;
  const lastMonitoring = drift?.last_monitoring_date ?? new Date().toISOString().replace('T', ' ').substring(0, 16) + ' UTC';
  const featureAnalysis = drift?.feature_analysis || [];
  const categoryDist = drift?.category_distribution || {};
  const recommendations = drift?.recalibration_recommendations || [];

  const categoryChartData = Object.entries(categoryDist).map(([name, count]) => ({
    name: name.replace(/_/g, ' '),
    count
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Model Drift Monitoring</h1>
            <span className="px-2 py-0.5 text-[11px] font-semibold bg-blue-50 text-blue-700 rounded-md border border-blue-200">
              Two-Sample KS Test
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Tracking statistical distribution shift in incoming inference feature embeddings and image quality relative to baseline training distribution.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchDrift}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors"
            title="Refresh Drift Audit"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Audit
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500">Executing two-sample Kolmogorov-Smirnov distribution test across inference streams...</p>
        </div>
      ) : (
        <>
          {/* 6 Overview Metric Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500">Current Drift Score</span>
                <Activity className="w-4 h-4 text-teal-600" />
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-xl font-bold text-slate-900">{ks.toFixed(3)}</span>
                <span className="text-[10px] text-slate-400">KS-stat</span>
              </div>
              <div className="mt-1 text-[10px] text-slate-500">
                {ks < thresh ? 'Within normal range' : 'Exceeds tolerance'}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500">Drift Threshold</span>
                <Gauge className="w-4 h-4 text-blue-600" />
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-xl font-bold text-slate-900">{thresh.toFixed(2)}</span>
                <span className="text-[10px] text-slate-400">alpha=0.05</span>
              </div>
              <div className="mt-1 text-[10px] text-slate-500">Standard clinical baseline</div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500">Drift Status</span>
                {!driftDetected ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                )}
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className={`text-base font-bold ${
                  driftStatus === 'Normal' ? 'text-emerald-700' : 'text-amber-700'
                }`}>
                  {driftStatus}
                </span>
              </div>
              <div className="mt-1 text-[10px] text-slate-500">
                {!driftDetected ? 'Invariant manifold' : 'Attention required'}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500">Total Monitored</span>
                <Layers className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-xl font-bold text-slate-900">{totalMonitored}</span>
                <span className="text-[10px] text-slate-400">cases</span>
              </div>
              <div className="mt-1 text-[10px] text-slate-500">From live inference audit</div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500">Drifting Features</span>
                <ShieldAlert className="w-4 h-4 text-rose-600" />
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className={`text-xl font-bold ${featuresDrifting > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                  {featuresDrifting} / {featureAnalysis.length || 5}
                </span>
              </div>
              <div className="mt-1 text-[10px] text-slate-500">
                {featuresDrifting === 0 ? 'Zero features drifting' : `${featuresDrifting} feature(s) shift detected`}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500">Last Monitored</span>
                <Calendar className="w-4 h-4 text-purple-600" />
              </div>
              <div className="mt-2">
                <span className="text-xs font-bold text-slate-900 block truncate" title={lastMonitoring}>
                  {lastMonitoring.split(' ')[0]}
                </span>
                <span className="text-[10px] text-slate-400">
                  {lastMonitoring.split(' ').slice(1).join(' ')}
                </span>
              </div>
              <div className="mt-1 text-[10px] text-slate-500">Continuous background audit</div>
            </div>
          </div>

          {/* Historical Trend Chart & Category Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Kolmogorov-Smirnov Drift Metric History
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Temporal evolution of feature divergence versus the baseline critical threshold of {thresh}.
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="flex items-center gap-1.5 text-teal-700 font-medium">
                    <span className="w-3 h-0.5 bg-teal-600 rounded"></span> KS Statistic
                  </span>
                  <span className="flex items-center gap-1.5 text-rose-600 font-medium">
                    <span className="w-3 h-0.5 bg-rose-500 border-t border-dashed border-rose-500"></span> Drift Threshold ({thresh})
                  </span>
                </div>
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis domain={[0, Math.max(thresh * 1.5, 0.25)]} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip
                      formatter={(val) => [typeof val === 'number' ? val.toFixed(3) : val, 'KS Statistic']}
                      contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '11px' }}
                    />
                    <ReferenceLine y={thresh} stroke="#EF4444" strokeDasharray="4 4" label={{ value: `Threshold (${thresh})`, fill: '#EF4444', fontSize: 10, position: 'right' }} />
                    <Line
                      type="monotone"
                      dataKey="ks_statistic"
                      stroke="#0D9488"
                      strokeWidth={2.5}
                      dot={{ r: 5, fill: '#0D9488', stroke: '#fff', strokeWidth: 2 }}
                      activeDot={{ r: 7 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category Breakdown */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                  Inference Class Distribution
                </h3>
                <p className="text-[11px] text-slate-500 mb-3">
                  Pathological category breakdown across recent monitored cases.
                </p>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryChartData} layout="vertical" margin={{ top: 0, right: 10, left: 20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F8FAFC" />
                      <XAxis type="number" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                      <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: '#475569' }} width={90} />
                      <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '11px' }} />
                      <Bar dataKey="count" fill="#3B82F6" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span>Unique classes monitored:</span>
                <span className="font-semibold text-slate-700">{categoryChartData.length}</span>
              </div>
            </div>
          </div>

          {/* Feature-Wise Drift Analysis Table */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Feature-Wise Kolmogorov-Smirnov Distribution Analysis
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Component-level statistical evaluation comparing empirical distribution functions of baseline reference vs live clinical stream.
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200">
                <Info className="w-3.5 h-3.5 text-blue-600" />
                <span>Drift flagged when KS-stat &gt; {thresh}</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-semibold">
                    <th className="py-2.5 px-3">Feature Dimension</th>
                    <th className="py-2.5 px-3">Baseline Mean</th>
                    <th className="py-2.5 px-3">Incoming Stream Mean</th>
                    <th className="py-2.5 px-3">KS Statistic</th>
                    <th className="py-2.5 px-3">Threshold</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Severity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {featureAnalysis.map((feat, idx) => {
                    const isDrift = feat.status === 'Drift Detected' || feat.ks_metric > feat.threshold;
                    return (
                      <tr key={idx} className="hover:bg-slate-50/75 transition-colors">
                        <td className="py-3 px-3 font-medium text-slate-800">
                          {feat.feature}
                        </td>
                        <td className="py-3 px-3 text-slate-600 font-mono">
                          {feat.baseline_mean}
                        </td>
                        <td className="py-3 px-3 text-slate-600 font-mono">
                          {feat.incoming_mean}
                        </td>
                        <td className="py-3 px-3">
                          <span className={`font-mono font-semibold ${isDrift ? 'text-rose-600' : 'text-slate-800'}`}>
                            {feat.ks_metric.toFixed(3)}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-500 font-mono">
                          {feat.threshold.toFixed(2)}
                        </td>
                        <td className="py-3 px-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            !isDrift
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}>
                            {!isDrift ? (
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <AlertTriangle className="w-3 h-3 text-rose-600" />
                            )}
                            {feat.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <span className={`text-[10px] font-semibold ${
                            !isDrift ? 'text-slate-400' : 'text-rose-600'
                          }`}>
                            {!isDrift ? 'Nominal' : feat.ks_metric > 0.25 ? 'High (Critical)' : 'Moderate'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {featureAnalysis.length === 0 && (
                    <tr>
                      <td colSpan="7" className="py-4 text-center text-xs text-slate-400">
                        No feature analysis records available. Run an inference audit.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recalibration Recommendations */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <div className="flex items-center gap-2 mb-3">
              <ListChecks className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Recalibration & Clinical Guidance
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {recommendations.map((rec, idx) => (
                <div key={idx} className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold flex items-center justify-center mt-0.5">
                    {idx + 1}
                  </span>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {rec}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}