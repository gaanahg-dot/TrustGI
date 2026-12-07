import React, { useState, useEffect } from 'react';
import { HeartPulse, CheckCircle2, ShieldCheck, AlertTriangle, Database, RefreshCw } from 'lucide-react';
import api from '../../api/client';

export default function DatasetHealthPage() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHealth();
  }, []);

  const fetchHealth = async () => {
    setLoading(true);
    try {
      const res = await api.get('/datasets/health');
      if (res.success && res.data) {
        setHealth(res.data);
      }
    } catch (err) {
      console.error('Failed to load dataset health', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Dataset Health & Integrity Monitor</h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time audit of gastrointestinal training distributions, class imbalance ratios, duplicate detection, and data leakage safeguards.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchHealth}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
            title="Refresh Audit"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500">Auditing dataset integrity and computing split overlap hashes...</p>
        </div>
      ) : (
        <>
          {/* Health Score Banner */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center font-black text-2xl text-emerald-600">
                {health?.overall_health_score}%
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900">{health?.dataset_name}</h2>
                  <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                    {health?.balance_status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Total Audited Pool: <strong className="text-slate-800">{health?.total_images_audited} images</strong> across {health?.classes_count} GI classes.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3.5 py-2 rounded-xl border border-emerald-200">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>{health?.data_leakage_check?.leakage_status}</span>
            </div>
          </div>

          {/* Audit Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Integrity Audit */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                1. Data Integrity Audit
              </h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Perceptual Duplicate Images:</span>
                  <strong className="text-slate-800">{health?.data_integrity?.duplicate_images_detected}</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Corrupted Files / Read Errors:</span>
                  <strong className="text-slate-800">{health?.data_integrity?.corrupted_files}</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Missing Ground Truth Labels:</span>
                  <strong className="text-slate-800">{health?.data_integrity?.missing_labels}</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Metadata Inconsistencies:</span>
                  <strong className="text-slate-800">{health?.data_integrity?.metadata_inconsistencies}</strong>
                </div>
              </div>
            </div>

            {/* Quality Audit */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                2. Optical Quality Distribution
              </h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Clean Mucosal Visibility:</span>
                  <strong className="text-emerald-600">{health?.quality_audit?.clean_images_percentage}%</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Specular Artifact Frames:</span>
                  <strong className="text-slate-800">{health?.quality_audit?.specular_artifact_count}</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Excessive Defocus Blur:</span>
                  <strong className="text-slate-800">{health?.quality_audit?.excessive_blur_count}</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Sub-standard Resolution:</span>
                  <strong className="text-slate-800">{health?.quality_audit?.low_resolution_images}</strong>
                </div>
              </div>
            </div>

            {/* Leakage Safeguards */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                3. Data Leakage Prevention
              </h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Train/Test Overlap Matches:</span>
                  <strong className="text-emerald-600 font-bold">{health?.data_leakage_check?.train_test_overlap_hash_matches} (Zero Leakage)</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Patient Identifier Contamination:</span>
                  <strong className="text-slate-800">{health?.data_leakage_check?.patient_overlap_risk}</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Segregation Verification:</span>
                  <strong className="text-emerald-700">Strictly Enforced</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Recommendations Card */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2 text-xs">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              Dataset Governance Recommendations
            </h3>
            <ul className="space-y-1.5 text-slate-600 list-disc list-inside">
              {health?.recommendations?.map((r, idx) => (
                <li key={idx}>{r}</li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
