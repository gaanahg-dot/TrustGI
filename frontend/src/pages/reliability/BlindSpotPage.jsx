import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Sliders,
  RefreshCw,
  Eye,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Send,
  HelpCircle,
  ExternalLink,
  X,
  FileImage,
  Database
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';

export default function BlindSpotPage() {
  const { user } = useAuth();
  const [cases, setCases] = useState([]);
  const [selectedCaseId, setSelectedCaseId] = useState('');
  const [currentImage, setCurrentImage] = useState(null);
  const [threshold, setThreshold] = useState(0.55);
  const [oodResult, setOodResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [fullscreenImage, setFullscreenImage] = useState(null);
  const [enqueuing, setEnqueuing] = useState(false);
  const [enqueueSuccess, setEnqueueSuccess] = useState(false);

  useEffect(() => {
    fetchCases();
  }, []);

  const fetchCases = async () => {
    try {
      const res = await api.get('/cases');
      if (res.success && res.data?.length > 0) {
        setCases(res.data);
        const first = res.data[0].case_id;
        setSelectedCaseId(first);
        runDetection(first, threshold);
      }
    } catch (err) {
      console.error('Failed to load cases', err);
    }
  };

  const runDetection = async (caseId, thresh) => {
    setLoading(true);
    setEnqueueSuccess(false);
    try {
      const oodRes = await api.post('/ood/detect', {
        case_id: caseId,
        threshold: thresh
      });
      if (oodRes.success && oodRes.data) {
        setOodResult(oodRes.data);
        if (oodRes.data.image_metadata) {
          setCurrentImage(oodRes.data.image_metadata);
        }
      }
    } catch (err) {
      console.error('Failed to detect OOD', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCaseChange = (e) => {
    const cid = e.target.value;
    setSelectedCaseId(cid);
    runDetection(cid, threshold);
  };

  const handleThresholdChange = (e) => {
    const val = parseFloat(e.target.value);
    setThreshold(val);
    if (selectedCaseId) {
      runDetection(selectedCaseId, val);
    }
  };

  const handleSendToReview = async () => {
    if (!selectedCaseId) return;
    setEnqueuing(true);
    try {
      const res = await api.post('/ood/send-to-review', {
        case_id: selectedCaseId,
        ood_score: oodResult?.ood_score,
        notes: `Forwarded to Expert Reviewer queue from Blind-Spot Detector (Status: ${oodResult?.status}).`,
        user_email: user?.email || 'researcher@trustgi.org'
      });
      if (res.success) {
        setEnqueueSuccess(true);
      }
    } catch (err) {
      alert(`Failed to enqueue case: ${err.message}`);
    } finally {
      setEnqueuing(false);
    }
  };

  const status = oodResult?.status || 'Familiar / In-Distribution';
  const score = oodResult?.ood_score || 0.42;
  const nearestCases = oodResult?.nearest_reference_cases || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">GI Blind-Spot Detector (OOD)</h1>
          <p className="text-xs text-slate-500 mt-1">
            Representation-space distance monitoring to identify unfamiliar, out-of-distribution endoscopic inputs before false predictions occur.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-xs font-semibold text-slate-600">Audit Case:</label>
          <select
            value={selectedCaseId}
            onChange={handleCaseChange}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold text-slate-800"
          >
            {cases.map((c) => (
              <option key={c.case_id} value={c.case_id}>
                {c.case_id} ({c.predicted_class?.replace(/_/g, ' ') || 'New'})
              </option>
            ))}
          </select>
          <button
            onClick={() => runDetection(selectedCaseId, threshold)}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
            title="Re-run OOD Audit"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500">Measuring representation manifold distance & extracting 2048-dim CNN embedding...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Visual Frame & Metric Gauge (5 Cols) */}
          <div className="lg:col-span-5 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Endoscopic Frame Under Audit</h2>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setZoomLevel((z) => Math.max(0.7, z - 0.2))}
                  className="p-1 rounded text-slate-500 hover:bg-slate-100"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-[10px] font-mono text-slate-500">{Math.round(zoomLevel * 100)}%</span>
                <button
                  onClick={() => setZoomLevel((z) => Math.min(2.2, z + 0.2))}
                  className="p-1 rounded text-slate-500 hover:bg-slate-100"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="aspect-square bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center relative group">
              {currentImage?.file_url ? (
                <div style={{ transform: `scale(${zoomLevel})` }} className="transition-transform duration-150 flex items-center justify-center w-full h-full">
                  <img src={currentImage.file_url} alt="Endoscopic Frame" className="max-h-[340px] max-w-full object-contain rounded-lg" />
                </div>
              ) : (
                <div className="text-slate-500 text-xs flex flex-col items-center gap-2">
                  <FileImage className="w-8 h-8 opacity-40" />
                  <span>No image loaded</span>
                </div>
              )}
              {currentImage?.file_url && (
                <button
                  onClick={() => setFullscreenImage({ url: currentImage.file_url, title: `Case ${selectedCaseId}` })}
                  className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-slate-900/80 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Full-Screen"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="pt-2 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100">
              <span>Resolution: {currentImage?.dimensions?.join('x') || '512x512'}</span>
              <span className="font-semibold text-slate-700">Case ID: {selectedCaseId}</span>
            </div>
          </div>

          {/* OOD Score & Threshold Controls (7 Cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Status Card */}
            <div className={`p-5 rounded-2xl border shadow-xs ${
              status === 'Familiar / In-Distribution'
                ? 'bg-emerald-50/50 border-emerald-200'
                : status === 'Potentially Unfamiliar / Out-of-Distribution'
                ? 'bg-rose-50/50 border-rose-200'
                : 'bg-amber-50/50 border-amber-200'
            }`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">Distribution Assessment</span>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                  status === 'Familiar / In-Distribution'
                    ? 'bg-emerald-100 text-emerald-800'
                    : status === 'Potentially Unfamiliar / Out-of-Distribution'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  {status}
                </span>
              </div>

              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900">{score.toFixed(3)}</span>
                <span className="text-xs text-slate-500">Normalized Distance Metric (0 = Core, 1 = Out-of-Distribution)</span>
              </div>

              {/* Visual Distance Meter */}
              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                  <span>0.0 (Identical to Core Manifold)</span>
                  <span className="font-semibold text-slate-700">Threshold: {threshold.toFixed(2)}</span>
                  <span>1.0 (Out-of-Distribution)</span>
                </div>
                <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden relative">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      score < threshold ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                    style={{ width: `${Math.min(100, score * 100)}%` }}
                  ></div>
                  {/* Threshold marker */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-slate-900 z-10"
                    style={{ left: `${threshold * 100}%` }}
                    title={`Detection Threshold: ${threshold}`}
                  ></div>
                </div>
              </div>

              <div className="mt-4 p-3 bg-white/90 rounded-xl border border-slate-200/60 text-xs text-slate-700 leading-relaxed space-y-1">
                <strong className="text-slate-900 block font-semibold">Review Guidance:</strong>
                <p>{oodResult?.recommendation}</p>
              </div>

              {/* Expert Review Action Button */}
              {status !== 'Familiar / In-Distribution' && (
                <div className="mt-3 pt-3 border-t border-rose-200/60 flex items-center justify-between">
                  <span className="text-xs text-rose-800 font-medium">Elevated risk of false classification detected.</span>
                  <button
                    onClick={handleSendToReview}
                    disabled={enqueuing || enqueueSuccess}
                    className="py-1.5 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs shadow-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{enqueueSuccess ? 'Dispatched to Queue ✓' : enqueuing ? 'Sending...' : 'Send to Expert Review Queue'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Threshold Slider Tuning */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-blue-600" />
                  <span>Configurable Detection Threshold</span>
                </h3>
                <span className="font-mono text-xs font-bold text-blue-600">{threshold.toFixed(2)}</span>
              </div>
              <p className="text-xs text-slate-500">
                Adjusting threshold alters model sensitivity. Threshold shifts dynamically re-evaluate the distribution status against reference manifold.
              </p>
              <input
                type="range"
                min="0.30"
                max="0.80"
                step="0.01"
                value={threshold}
                onChange={handleThresholdChange}
                className="w-full accent-blue-600 cursor-pointer"
              />
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>0.30 (High Sensitivity / Strict)</span>
                <span>0.55 (Calibrated Benchmark)</span>
                <span>0.80 (Permissive)</span>
              </div>
            </div>

            {/* Feature Distance Sub-Metrics */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs">
                <span className="text-slate-400 text-[10px] uppercase font-semibold">Closest Class Centroid</span>
                <p className="font-bold text-slate-800 capitalize mt-1">
                  {oodResult?.closest_reference_category?.replace(/_/g, ' ') || 'None'}
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">Cosine Dist: <strong>{oodResult?.min_centroid_distance ?? '—'}</strong></p>
              </div>

              <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs">
                <span className="text-slate-400 text-[10px] uppercase font-semibold">k-NN Embedding Distance</span>
                <p className="font-bold text-slate-800 mt-1">{oodResult?.knn_distance ?? '—'}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">Top-3 reference neighbors</p>
              </div>
            </div>

            {/* Top FAISS Nearest Reference Neighbors */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs space-y-2.5">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                FAISS Nearest Reference Cases in Manifold
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {nearestCases.map((match) => (
                  <div
                    key={match.case_id}
                    onClick={() => setFullscreenImage({ url: match.image_path, title: `${match.case_id} &bull; ${match.category}` })}
                    className="p-2 rounded-lg border border-slate-100 bg-slate-50/60 hover:bg-blue-50/50 cursor-pointer transition-colors text-[10px] space-y-1"
                  >
                    <div className="aspect-video bg-slate-900 rounded overflow-hidden">
                      <img src={match.image_path} alt={match.case_id} className="w-full h-full object-cover" />
                    </div>
                    <p className="font-bold text-slate-800 truncate">{match.case_id}</p>
                    <p className="text-slate-500 capitalize truncate">{match.category?.replace(/_/g, ' ')}</p>
                    <p className="text-blue-600 font-semibold">{match.similarity_score}% match</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Image Modal */}
      {fullscreenImage && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-bold text-slate-900">{fullscreenImage.title}</h3>
              <button
                onClick={() => setFullscreenImage(null)}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 bg-slate-950 flex items-center justify-center min-h-[400px]">
              <img src={fullscreenImage.url} alt="Fullscreen View" className="max-h-[70vh] max-w-full object-contain rounded-lg" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
