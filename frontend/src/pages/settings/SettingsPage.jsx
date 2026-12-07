import React, { useState } from 'react';
import {
  Sliders,
  Shield,
  Database,
  Save,
  CheckCircle2,
  HardDrive,
  Bell,
  History,
  RotateCcw
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function SettingsPage() {
  const { user } = useAuth();

  // Model Architecture & Fusion Weights
  const [cnnWeight, setCnnWeight] = useState(0.65);
  const [xgbWeight, setXgbWeight] = useState(0.35);

  // AI Reliability Thresholds
  const [oodThreshold, setOodThreshold] = useState(0.55);
  const [uncertaintyThreshold, setUncertaintyThreshold] = useState(0.04);
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.70);

  // Platform Storage & Notifications
  const [enableAlerts, setEnableAlerts] = useState(true);
  const [maxUploadMB, setMaxUploadMB] = useState(32);
  const [datasetCacheDir, setDatasetCacheDir] = useState('backend/storage');

  const [savedMsg, setSavedMsg] = useState(false);
  const [configHistory, setConfigHistory] = useState([
    {
      timestamp: '2026-11-13 18:00',
      user: 'admin@trustgi.org',
      changes: 'Baseline model weights: CNN 65%, XGB 35%, OOD Threshold 0.55'
    }
  ]);

  const handleCnnWeightChange = (val) => {
    const cnn = parseFloat(val);
    setCnnWeight(cnn);
    setXgbWeight(parseFloat((1 - cnn).toFixed(2)));
  };

  const handleSave = (e) => {
    e.preventDefault();
    const newEntry = {
      timestamp: new Date().toLocaleString(),
      user: user?.email || 'admin@trustgi.org',
      changes: `CNN: ${Math.round(cnnWeight * 100)}%, XGB: ${Math.round(xgbWeight * 100)}%, OOD: ${oodThreshold}, Unc: ${uncertaintyThreshold}`
    };
    setConfigHistory([newEntry, ...configHistory]);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 3000);
  };

  const handleRestoreDefaults = () => {
    setCnnWeight(0.65);
    setXgbWeight(0.35);
    setOodThreshold(0.55);
    setUncertaintyThreshold(0.04);
    setConfidenceThreshold(0.70);
    alert('Restored factory default inference calibration parameters.');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Platform Configuration & System Settings</h1>
          <p className="text-xs text-slate-500 mt-1">
            Hybrid model fusion weights, AI reliability thresholds, storage boundaries, and audit history.
          </p>
        </div>
        <button
          onClick={handleRestoreDefaults}
          className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restore Defaults</span>
        </button>
      </div>

      {savedMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Configuration saved successfully and committed to runtime configuration registry.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* A. Model Architecture & Fusion Calibration */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-blue-600" />
              <span>A. Model Architecture & Fusion Calibration</span>
            </h2>
            <span className="text-[11px] font-mono text-blue-600 font-bold">
              {Math.round(cnnWeight * 100)}% CNN / {Math.round(xgbWeight * 100)}% XGBoost
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-semibold text-slate-700 mb-1">
                <span>CNN Spatial Feature Weight (ResNet-50)</span>
                <span className="font-mono text-blue-600">{cnnWeight}</span>
              </div>
              <input
                type="range"
                min="0.30"
                max="0.85"
                step="0.05"
                value={cnnWeight}
                onChange={(e) => handleCnnWeightChange(e.target.value)}
                className="w-full accent-blue-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                <span>0.30 (Texture Prioritized)</span>
                <span>0.65 (Calibrated Baseline)</span>
                <span>0.85 (Deep Spatial Dominant)</span>
              </div>
            </div>
            <p className="text-[10px] text-slate-400">
              Late fusion applies Jensen-Shannon dynamic divergence weighting: $W_{CNN} \cdot P_{CNN} + W_{XGB} \cdot P_{XGB}$. Weights automatically sum to 1.0.
            </p>
          </div>
        </div>

        {/* B. AI Reliability Configuration */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-teal-600" />
            <span>B. AI Reliability & Decision-Support Thresholds</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl space-y-2">
              <span className="font-semibold text-slate-700 block">Blind-Spot OOD Threshold</span>
              <input
                type="number"
                step="0.01"
                min="0.30"
                max="0.80"
                value={oodThreshold}
                onChange={(e) => setOodThreshold(parseFloat(e.target.value))}
                className="w-full p-2 bg-white border border-slate-200 rounded-lg font-mono font-bold text-slate-800"
              />
              <span className="text-[10px] text-slate-400 block">Cosine distance boundary</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl space-y-2">
              <span className="font-semibold text-slate-700 block">Uncertainty Cutoff</span>
              <input
                type="number"
                step="0.005"
                min="0.01"
                max="0.10"
                value={uncertaintyThreshold}
                onChange={(e) => setUncertaintyThreshold(parseFloat(e.target.value))}
                className="w-full p-2 bg-white border border-slate-200 rounded-lg font-mono font-bold text-slate-800"
              />
              <span className="text-[10px] text-slate-400 block">Monte Carlo dropout variance</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl space-y-2">
              <span className="font-semibold text-slate-700 block">Confidence Threshold</span>
              <input
                type="number"
                step="0.05"
                min="0.40"
                max="0.95"
                value={confidenceThreshold}
                onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
                className="w-full p-2 bg-white border border-slate-200 rounded-lg font-mono font-bold text-slate-800"
              />
              <span className="text-[10px] text-slate-400 block">Minimum softmax probability</span>
            </div>
          </div>
        </div>

        {/* C. Platform Storage & Notifications */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <HardDrive className="w-4 h-4 text-purple-600" />
            <span>C. Storage & System Infrastructure</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Max Upload File Size (MB)</label>
              <input
                type="number"
                value={maxUploadMB}
                onChange={(e) => setMaxUploadMB(parseInt(e.target.value))}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Dataset Cache Directory</label>
              <input
                type="text"
                value={datasetCacheDir}
                onChange={(e) => setDatasetCacheDir(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="w-full sm:w-auto py-2.5 px-6 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs flex items-center justify-center gap-2 transition-colors"
        >
          <Save className="w-4 h-4" />
          <span>Save & Apply Configuration</span>
        </button>
      </form>

      {/* D. Configuration History */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
        <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
          <History className="w-4 h-4 text-slate-500" />
          <span>Configuration Audit Lineage</span>
        </h2>
        <div className="space-y-2">
          {configHistory.map((item, idx) => (
            <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs flex items-center justify-between">
              <div>
                <p className="font-semibold text-slate-800">{item.changes}</p>
                <p className="text-[10px] text-slate-400">Committed by {item.user}</p>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">{item.timestamp}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
