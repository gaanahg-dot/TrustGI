import React, { useState, useEffect } from 'react';
import {
  FlaskConical,
  Play,
  RotateCcw,
  CheckCircle2,
  LineChart as ChartIcon,
  Layers,
  FileCheck,
  RefreshCw,
  Sliders
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import api from '../../api/client';

export default function RobustnessPage() {
  const [modelName, setModelName] = useState('TrustGI Hybrid Classifier');
  const [corruptionType, setCorruptionType] = useState('gaussian_noise');
  const [severityLevel, setSeverityLevel] = useState(3);
  const [loading, setLoading] = useState(false);
  const [experimentResult, setExperimentResult] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await api.get('/experiments');
      if (res.success && res.data?.length > 0) {
        setHistory(res.data);
        setExperimentResult(res.data[0]);
      }
    } catch (err) {
      console.error('Failed to load experiments', err);
    }
  };

  const handleRunExperiment = async () => {
    setLoading(true);
    try {
      const res = await api.post('/experiments/run', {
        dataset_name: 'Kvasir-Heldout-Test',
        model_name: modelName,
        corruption_type: corruptionType,
        severity_level: severityLevel
      });
      if (res.success && res.data) {
        setExperimentResult(res.data);
        fetchHistory();
      }
    } catch (err) {
      alert(`Experiment failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const metrics = experimentResult?.metrics || {};
  const catMetrics = experimentResult?.category_metrics || [];
  const cm = experimentResult?.confusion_matrix || [];
  const labels = experimentResult?.labels || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">TrustGI Experiment Engine</h1>
          <p className="text-xs text-slate-500 mt-1">
            Automated robustness testing on untouched held-out GI endoscopy test benchmark under controlled optical corruptions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full border border-emerald-200">
            Segregated Test Split (Untouched)
          </span>
        </div>
      </div>

      {/* Configuration Form Card */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
        <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Configure Robustness Experiment</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target Model</label>
            <select
              value={modelName}
              onChange={(e) => setModelName(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="TrustGI Hybrid Classifier">TrustGI Hybrid (Fused)</option>
              <option value="CNN ResNet50 Backbone">CNN ResNet50 Backbone</option>
              <option value="GLRLM + XGBoost Classifier">GLRLM + XGBoost Classifier</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Optical Corruption</label>
            <select
              value={corruptionType}
              onChange={(e) => setCorruptionType(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="gaussian_noise">Gaussian Sensor Noise</option>
              <option value="gaussian_blur">Gaussian Defocus Blur</option>
              <option value="contrast_reduction">Contrast Reduction</option>
              <option value="brightness_shift">Illumination Range Clipping</option>
              <option value="specular_reflection">Specular Glare Over-saturation</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">Severity Level</label>
              <span className="text-xs font-bold text-blue-600">Level {severityLevel}</span>
            </div>
            <input
              type="range"
              min="1"
              max="5"
              step="1"
              value={severityLevel}
              onChange={(e) => setSeverityLevel(parseInt(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer mt-2"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>L1 (Mild)</span>
              <span>L3</span>
              <span>L5 (Severe)</span>
            </div>
          </div>

          <div className="flex items-end">
            <button
              onClick={handleRunExperiment}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm shadow-blue-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{loading ? 'Evaluating Split...' : 'Start Robustness Audit'}</span>
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500">Injecting corruption & evaluating classification metrics across 160 test samples...</p>
        </div>
      ) : experimentResult ? (
        <>
          {/* Key Metrics Banner */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
              <span className="text-[11px] font-semibold text-slate-400">Accuracy</span>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {Math.round((metrics.accuracy || 0) * 100)}%
              </div>
              <span className="text-[10px] text-slate-400">Total accuracy</span>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
              <span className="text-[11px] font-semibold text-slate-400">Precision (Macro)</span>
              <div className="text-2xl font-black text-blue-600 mt-1">
                {Math.round((metrics.precision || 0) * 100)}%
              </div>
              <span className="text-[10px] text-slate-400">Across 8 categories</span>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
              <span className="text-[11px] font-semibold text-slate-400">Recall (Sensitivity)</span>
              <div className="text-2xl font-black text-emerald-600 mt-1">
                {Math.round((metrics.recall || 0) * 100)}%
              </div>
              <span className="text-[10px] text-slate-400">True positive rate</span>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
              <span className="text-[11px] font-semibold text-slate-400">F1-Score</span>
              <div className="text-2xl font-black text-purple-600 mt-1">
                {Math.round((metrics.f1_score || 0) * 100)}%
              </div>
              <span className="text-[10px] text-slate-400">Harmonic mean</span>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
              <span className="text-[11px] font-semibold text-slate-400">Specificity</span>
              <div className="text-2xl font-black text-teal-600 mt-1">
                {Math.round((metrics.specificity || 0) * 100)}%
              </div>
              <span className="text-[10px] text-slate-400">True negative rate</span>
            </div>
          </div>

          {/* Degradation Curve & Category Breakdown Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Degradation Profile (5 Cols) */}
            <div className="lg:col-span-5 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-4">
                Stress Degradation Curve
              </h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={experimentResult.robustness_curve || []}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="severity" tick={{ fontSize: 10 }} label={{ value: 'Severity (1 to 5)', position: 'insideBottom', offset: -5, fontSize: 10 }} />
                    <YAxis domain={[0.4, 1.0]} tick={{ fontSize: 10 }} tickFormatter={(val) => `${Math.round(val * 100)}%`} />
                    <Tooltip formatter={(value) => [`${Math.round(value * 100)}%`, 'Accuracy']} />
                    <Line type="monotone" dataKey="accuracy" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[11px] text-slate-500 mt-2 text-center">
                Quantifies accuracy drop under escalating sensor/optical stress.
              </p>
            </div>

            {/* Category Breakdown Table (7 Cols) */}
            <div className="lg:col-span-7 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs overflow-x-auto">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
                Category-Wise Performance Metrics
              </h3>
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] text-slate-400">
                    <th className="py-2">GI Category</th>
                    <th className="py-2">Precision</th>
                    <th className="py-2">Recall</th>
                    <th className="py-2">F1-Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {catMetrics.map((cmRow) => (
                    <tr key={cmRow.category} className="hover:bg-slate-50/50">
                      <td className="py-2 font-semibold text-slate-800 capitalize">
                        {cmRow.display_name || cmRow.category.replace(/_/g, ' ')}
                      </td>
                      <td className="py-2 font-mono text-slate-600">{Math.round(cmRow.precision * 100)}%</td>
                      <td className="py-2 font-mono text-slate-600">{Math.round(cmRow.recall * 100)}%</td>
                      <td className="py-2 font-mono font-bold text-blue-700">{Math.round(cmRow.f1_score * 100)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Confusion Matrix Table */}
          {cm.length > 0 && (
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs overflow-x-auto">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
                Full 8x8 Confusion Matrix (Rows: Ground Truth, Cols: Model Prediction)
              </h3>
              <div className="overflow-x-auto">
                <table className="min-w-full text-[11px] text-center border border-slate-200">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600">
                      <th className="p-2 border border-slate-200 text-left">Actual \ Pred</th>
                      {labels.map((l) => (
                        <th key={l} className="p-2 border border-slate-200 truncate max-w-[80px]" title={l}>
                          {l.slice(0, 7)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {cm.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50">
                        <td className="p-2 border border-slate-200 font-semibold text-left text-slate-700">
                          {labels[rIdx] || `C${rIdx}`}
                        </td>
                        {row.map((val, cIdx) => {
                          const isDiag = rIdx === cIdx;
                          return (
                            <td
                              key={cIdx}
                              className={`p-2 border border-slate-200 font-mono font-semibold ${
                                isDiag ? 'bg-blue-50 text-blue-700' : val > 0 ? 'bg-rose-50 text-rose-700' : 'text-slate-300'
                              }`}
                            >
                              {val}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
