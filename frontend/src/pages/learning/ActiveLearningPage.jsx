import React, { useState, useEffect } from 'react';
import { Sparkles, RefreshCw, CheckCircle2, XCircle, UserCheck, ArrowRight, ShieldCheck, Cpu } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function ActiveLearningPage() {
  const [queue, setQueue] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [verifiedLabel, setVerifiedLabel] = useState('polyps');
  const [reviewNotes, setReviewNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [retraining, setRetraining] = useState(false);
  const [retrainResult, setRetrainResult] = useState(null);
  const [strategy, setStrategy] = useState('priority');
  const { user } = useAuth();

  useEffect(() => {
    fetchQueue(strategy);
  }, [strategy]);

  const fetchQueue = async (strat) => {
    setLoading(true);
    try {
      const res = await api.post('/learning/select', { strategy: strat, limit: 20 });
      if (res.success && res.data) {
        setQueue(res.data);
        if (res.data.length > 0) {
          setSelectedItem(res.data[0]);
          setVerifiedLabel(res.data[0].predicted_label);
        }
      }
    } catch (err) {
      console.error('Failed to load active learning queue', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAnnotate = async (action) => {
    if (!selectedItem) return;
    setSubmitting(true);
    try {
      const res = await api.post('/annotations', {
        case_id: selectedItem.case_id,
        verified_label: action === 'rejected' ? 'REJECTED' : verifiedLabel,
        reviewer_email: user?.email || 'expert@trustgi.org',
        notes: reviewNotes,
        action: action
      });
      if (res.success) {
        alert(`Sample ${selectedItem.case_id} ${action} successfully! Added to verified pool.`);
        fetchQueue(strategy);
      }
    } catch (err) {
      alert(`Annotation error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetrain = async () => {
    setRetraining(true);
    try {
      const res = await api.post('/models/retrain', {
        user_email: user?.email || 'researcher@trustgi.org'
      });
      if (res.success && res.data) {
        setRetrainResult(res.data);
        alert('Active learning retraining completed! Model benchmarked against untouched test split.');
      }
    } catch (err) {
      alert(`Retraining failed: ${err.message}`);
    } finally {
      setRetraining(false);
    }
  };

  const categories = [
    'esophagitis',
    'polyps',
    'ulcerative_colitis',
    'dyed_lifted_polyps',
    'dyed_resection_margins',
    'normal_cecum',
    'normal_pylorus',
    'normal_z_line'
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Continuous Active Learning Center</h1>
          <p className="text-xs text-slate-500 mt-1">
            Uncertainty and diversity sampling prioritizes the most informative ambiguous cases for gastroenterologist review to retrain models without label pollution.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleRetrain}
            disabled={retraining}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5 transition-all disabled:opacity-50"
          >
            <Cpu className="w-4 h-4" />
            <span>{retraining ? 'Retraining Model...' : 'Execute Active Retraining'}</span>
          </button>
        </div>
      </div>

      {/* Retraining Results Banner (If executed) */}
      {retrainResult && (
        <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <h3 className="text-sm font-bold text-emerald-950">
                New Model Version Generated: {retrainResult.new_version_tag}
              </h3>
            </div>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-200 text-emerald-900">
              Evaluated on Untouched Test Set
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div className="p-3 bg-white rounded-xl border border-emerald-100">
              <span className="text-slate-400 text-[10px] uppercase font-semibold">Previous Accuracy</span>
              <p className="font-bold text-slate-800 text-base">{Math.round(retrainResult.previous_metrics.accuracy * 100)}%</p>
            </div>
            <div className="p-3 bg-white rounded-xl border border-emerald-100">
              <span className="text-slate-400 text-[10px] uppercase font-semibold">New Accuracy</span>
              <p className="font-black text-emerald-600 text-base">{Math.round(retrainResult.new_metrics.accuracy * 100)}%</p>
            </div>
            <div className="p-3 bg-white rounded-xl border border-emerald-100">
              <span className="text-slate-400 text-[10px] uppercase font-semibold">Accuracy Gain</span>
              <p className="font-bold text-emerald-700 text-base">+{Math.round(retrainResult.performance_delta.accuracy_change * 100 * 10) / 10}%</p>
            </div>
            <div className="p-3 bg-white rounded-xl border border-emerald-100">
              <span className="text-slate-400 text-[10px] uppercase font-semibold">Verified Samples Used</span>
              <p className="font-bold text-slate-800 text-base">{retrainResult.verified_samples_used}</p>
            </div>
          </div>
        </div>
      )}

      {/* Sampling Strategy Selector */}
      <div className="flex items-center gap-2 p-3 bg-white rounded-xl border border-slate-200 text-xs">
        <span className="font-semibold text-slate-500">Query Sampling Strategy:</span>
        {[
          { id: 'priority', label: 'Composite Priority' },
          { id: 'uncertainty', label: 'Uncertainty (Entropy)' },
          { id: 'disagreement', label: 'Cross-Model Disagreement' },
          { id: 'diversity', label: 'Feature Diversity' },
        ].map((s) => (
          <button
            key={s.id}
            onClick={() => setStrategy(s.id)}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
              strategy === s.id
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500">Computing active learning priority ranking...</p>
        </div>
      ) : queue.length === 0 ? (
        <div className="p-12 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">
          Annotation queue is clear. No uncertain or discordant cases currently require review.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Priority Queue (5 Cols) */}
          <div className="lg:col-span-5 space-y-3">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Prioritized Ambiguity Queue ({queue.length})
            </h2>

            <div className="space-y-2">
              {queue.map((q) => {
                const isSelected = selectedItem?.queue_id === q.queue_id;
                return (
                  <div
                    key={q.queue_id}
                    onClick={() => {
                      setSelectedItem(q);
                      setVerifiedLabel(q.predicted_label);
                    }}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-blue-50/50 border-blue-400 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">{q.case_id}</span>
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                        Priority: {q.priority_score}
                      </span>
                    </div>

                    <div className="mt-2 grid grid-cols-3 gap-2 text-[10px] text-slate-500">
                      <div>Entropy: <strong className="text-slate-700">{q.entropy}</strong></div>
                      <div>Disagree: <strong className="text-slate-700">{q.model_disagreement ? 'Yes' : 'No'}</strong></div>
                      <div>OOD: <strong className="text-slate-700">{q.ood_score}</strong></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Expert Annotation Workspace (7 Cols) */}
          <div className="lg:col-span-7 space-y-4">
            {selectedItem && (
              <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Expert Verification: {selectedItem.case_id}
                    </h3>
                    <p className="text-xs text-slate-500">Priority Score: {selectedItem.priority_score} / 100</p>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 bg-amber-50 text-amber-800 rounded-full border border-amber-200">
                    Model Conf: {Math.round(selectedItem.confidence * 100)}%
                  </span>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Algorithm Predicted Category:</span>
                    <strong className="text-slate-900 capitalize">{selectedItem.predicted_label?.replace(/_/g, ' ')}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Epistemic Uncertainty:</span>
                    <strong className="text-slate-900">{selectedItem.entropy}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Multi-Model Disagreement:</span>
                    <strong className="text-slate-900">{selectedItem.model_disagreement ? 'Present (CNN != XGBoost)' : 'None'}</strong>
                  </div>
                </div>

                {/* Form Controls */}
                <div className="space-y-3 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Verified Clinical Diagnosis (Expert Annotation)
                    </label>
                    <select
                      value={verifiedLabel}
                      onChange={(e) => setVerifiedLabel(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 capitalize font-medium"
                    >
                      {categories.map((c) => (
                        <option key={c} value={c}>
                          {c.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Clinical Pathology Notes
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Mucosal architecture, friability, pit pattern classification..."
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Actions */}
                  <div className="grid grid-cols-3 gap-3 pt-2">
                    <button
                      onClick={() => handleAnnotate('approved')}
                      disabled={submitting}
                      className="py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve Label</span>
                    </button>

                    <button
                      onClick={() => handleAnnotate('corrected')}
                      disabled={submitting}
                      className="py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Submit Correction</span>
                    </button>

                    <button
                      onClick={() => handleAnnotate('rejected')}
                      disabled={submitting}
                      className="py-2 px-3 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs border border-rose-200 flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject Sample</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
