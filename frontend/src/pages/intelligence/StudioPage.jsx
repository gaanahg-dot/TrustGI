import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  UploadCloud,
  FileImage,
  ScanEye,
  Sliders,
  Database,
  ShieldAlert,
  GitCompare,
  Download,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Eye,
  Sparkles,
  RefreshCw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  FileText
} from 'lucide-react';
import api from '../../api/client';

export default function StudioPage() {
  const [searchParams] = useSearchParams();
  const initialCaseId = searchParams.get('caseId');

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [caseNotes, setCaseNotes] = useState('');
  const [customCaseId, setCustomCaseId] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [zoomLevel, setZoomLevel] = useState(1);
  const [overlayOpacity, setOverlayOpacity] = useState(0.5);
  const [recentCases, setRecentCases] = useState([]);
  const [generatingReport, setGeneratingReport] = useState(false);

  useEffect(() => {
    fetchRecentCases();
    if (initialCaseId) {
      loadExistingCase(initialCaseId);
    }
  }, [initialCaseId]);

  const fetchRecentCases = async () => {
    try {
      const res = await api.get('/cases');
      if (res.success && res.data) {
        setRecentCases(res.data.slice(0, 5));
      }
    } catch (err) {
      console.error('Failed to load recent cases', err);
    }
  };

  const loadExistingCase = async (caseId) => {
    setLoading(true);
    try {
      const res = await api.get(`/analysis/${caseId}`);
      if (res.success && res.data) {
        const pred = res.data.prediction;
        const img = res.data.image;
        setAnalysisResult({
          prediction_id: pred.prediction_id,
          case_id: pred.case_id,
          image_id: pred.image_id,
          image_url: img?.file_url,
          cnn_result: pred.cnn_result,
          xgb_result: pred.xgb_result,
          hybrid_result: pred.hybrid_result,
          gradcam_url: pred.gradcam_url,
          quality_report: pred.quality_report,
          ood_result: pred.ood_result,
          reliability_assessment: pred.reliability_assessment
        });
        setPreviewUrl(img?.file_url);
        setCustomCaseId(caseId);
      }
    } catch (err) {
      console.error('Error loading case:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setAnalysisResult(null);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setAnalysisResult(null);
    }
  };

  const handleRunAnalysis = async () => {
    if (!selectedFile && !analysisResult) return;
    setLoading(true);
    try {
      let imageId = analysisResult?.image_id;

      // Upload first if new file selected
      if (selectedFile) {
        const formData = new FormData();
        formData.append('image', selectedFile);
        if (customCaseId.trim()) formData.append('case_id', customCaseId.trim());
        if (caseNotes.trim()) formData.append('notes', caseNotes.trim());

        const uploadRes = await api.post('/images/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        if (!uploadRes.success) throw new Error(uploadRes.error);
        imageId = uploadRes.data.image_id;
      }

      // Run complete ML pipeline
      const analyzeRes = await api.post('/analyze', {
        image_id: imageId,
        run_counterfactuals: true,
        run_similarity: true
      });

      if (analyzeRes.success && analyzeRes.data) {
        setAnalysisResult({
          ...analyzeRes.data,
          image_url: previewUrl
        });
        fetchRecentCases();
      }
    } catch (err) {
      alert(`Analysis failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!analysisResult?.case_id) return;
    setGeneratingReport(true);
    try {
      const res = await api.post('/reports/generate', { case_id: analysisResult.case_id });
      if (res.success && res.data?.download_url) {
        window.open(res.data.download_url, '_blank');
      }
    } catch (err) {
      alert(`Report generation failed: ${err.message}`);
    } finally {
      setGeneratingReport(false);
    }
  };

  const hybrid = analysisResult?.hybrid_result;
  const cnn = analysisResult?.cnn_result;
  const xgb = analysisResult?.xgb_result;
  const quality = analysisResult?.quality_report;
  const reliability = analysisResult?.reliability_assessment;
  const ood = analysisResult?.ood_result;

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Image Intelligence Studio</h1>
          <p className="text-xs text-slate-500 mt-1">
            Endoscopic mucosal feature extraction, multi-model consensus, Grad-CAM interpretability, and automated reliability verification.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {analysisResult && (
            <button
              onClick={handleDownloadPDF}
              disabled={generatingReport}
              className="px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs"
            >
              <Download className="w-4 h-4 text-slate-500" />
              <span>{generatingReport ? 'Generating PDF...' : 'Download PDF Report'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main 3-Column Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Upload & Parameters (3 Cols) */}
        <div className="lg:col-span-3 space-y-4">
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs space-y-3">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Endoscopic Image Input</h2>

            {/* Drag & Drop Area */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              className="border-2 border-dashed border-slate-200 hover:border-blue-400 rounded-xl p-4 text-center bg-slate-50/50 hover:bg-blue-50/20 transition-all cursor-pointer relative"
            >
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <UploadCloud className="w-8 h-8 text-blue-500 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-700">Click or Drag & Drop Image</p>
              <p className="text-[10px] text-slate-400 mt-1">PNG, JPG, BMP up to 32MB</p>
            </div>

            {/* Case Identifier */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Case Identifier (Optional)</label>
              <input
                type="text"
                placeholder="e.g. CASE-2026-ENDO"
                value={customCaseId}
                onChange={(e) => setCustomCaseId(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            {/* Clinical Notes */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Procedure Notes</label>
              <textarea
                rows={2}
                placeholder="Endoscopic landmarks, patient history..."
                value={caseNotes}
                onChange={(e) => setCaseNotes(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            {/* Action Button */}
            <button
              onClick={handleRunAnalysis}
              disabled={loading || (!selectedFile && !previewUrl)}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm shadow-blue-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              <ScanEye className="w-4 h-4" />
              <span>{loading ? 'Analyzing Features...' : 'Run Complete Analysis'}</span>
            </button>
          </div>

          {/* Quick Demo Cases Selector */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">Load Demo Cases</h2>
            <div className="space-y-1.5">
              {recentCases.map((rc) => (
                <button
                  key={rc.case_id}
                  onClick={() => loadExistingCase(rc.case_id)}
                  className="w-full text-left p-2 rounded-lg border border-slate-100 hover:border-blue-300 hover:bg-blue-50/40 text-xs flex items-center justify-between transition-colors"
                >
                  <span className="font-semibold text-slate-700 truncate">{rc.case_id}</span>
                  <span className="text-[10px] text-blue-600 font-medium capitalize">{rc.predicted_class?.replace(/_/g, ' ')}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* CENTER COLUMN: Visual Inspector & Grad-CAM (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between min-h-[460px]">
            {/* Controls Bar */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-800">Visual Inspection & Heatmap</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setZoomLevel((z) => Math.max(0.8, z - 0.2))}
                  className="p-1 rounded text-slate-500 hover:bg-slate-100"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-[10px] font-medium text-slate-400 w-10 text-center">{Math.round(zoomLevel * 100)}%</span>
                <button
                  onClick={() => setZoomLevel((z) => Math.min(2.0, z + 0.2))}
                  className="p-1 rounded text-slate-500 hover:bg-slate-100"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Viewer Display */}
            <div className="flex-1 my-3 bg-slate-900 rounded-xl overflow-hidden flex items-center justify-center relative min-h-[340px]">
              {previewUrl ? (
                <div
                  className="relative transition-transform duration-150"
                  style={{ transform: `scale(${zoomLevel})` }}
                >
                  <img
                    src={previewUrl}
                    alt="Original Endoscopy"
                    className="max-h-[320px] max-w-full object-contain rounded-lg"
                  />
                  {analysisResult?.gradcam_url && (
                    <img
                      src={analysisResult.gradcam_url}
                      alt="Grad-CAM Overlay"
                      className="absolute inset-0 max-h-[320px] max-w-full object-contain rounded-lg pointer-events-none transition-opacity"
                      style={{ opacity: overlayOpacity }}
                    />
                  )}
                </div>
              ) : (
                <div className="text-center text-slate-500 p-6">
                  <FileImage className="w-12 h-12 mx-auto mb-2 opacity-40" />
                  <p className="text-xs">Upload an endoscopic frame to visualize</p>
                </div>
              )}
            </div>

            {/* Grad-CAM Opacity Slider */}
            {analysisResult?.gradcam_url && (
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span className="font-semibold flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-blue-600" />
                  <span>Grad-CAM Activation Blend</span>
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={overlayOpacity}
                    onChange={(e) => setOverlayOpacity(parseFloat(e.target.value))}
                    className="w-28 accent-blue-600 cursor-pointer"
                  />
                  <span className="text-[11px] font-mono text-slate-500 w-8">{Math.round(overlayOpacity * 100)}%</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Multi-Model Predictions & Quality (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Fused Prediction Card */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Classification Verdict</span>
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${getStatusBadgeClass(reliability?.system_status)}`}>
                {reliability?.system_status || 'Awaiting Analysis'}
              </span>
            </div>

            <div className="mt-3">
              <div className="text-xl font-extrabold text-blue-700 capitalize">
                {hybrid ? hybrid.predicted_class?.replace(/_/g, ' ') : '—'}
              </div>
              <div className="flex items-center justify-between mt-2 text-xs text-slate-500">
                <span>Hybrid Confidence:</span>
                <strong className="text-slate-800">{hybrid ? Math.round(hybrid.confidence * 100) : 0}%</strong>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full mt-1.5 overflow-hidden">
                <div
                  className="bg-blue-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${hybrid ? Math.round(hybrid.confidence * 100) : 0}%` }}
                ></div>
              </div>
            </div>

            {/* Architecture Comparison */}
            <div className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">CNN (ResNet50):</span>
                <span className="font-semibold text-slate-800 capitalize">
                  {cnn?.predicted_class?.replace(/_/g, ' ')} ({cnn ? Math.round(cnn.confidence * 100) : 0}%)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">GLRLM + XGBoost:</span>
                <span className="font-semibold text-slate-800 capitalize">
                  {xgb?.predicted_class?.replace(/_/g, ' ')} ({xgb ? Math.round(xgb.confidence * 100) : 0}%)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Cross-Model Consensus:</span>
                <span className={`font-semibold ${hybrid?.models_agree ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {hybrid?.models_agree ? 'Full Agreement ✓' : 'Divergent Predictions ⚠️'}
                </span>
              </div>
            </div>
          </div>

          {/* Image Quality Scorecard */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Optical Quality Audit</span>
              <span className="text-xs font-bold text-slate-800">{quality?.overall_score ?? '—'}/100</span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
              <div className="p-2 bg-slate-50 rounded-lg">
                <p className="text-slate-400">Blur Metric</p>
                <p className="font-semibold text-slate-800">{quality?.metrics?.blur?.score ?? '—'} / 100</p>
              </div>
              <div className="p-2 bg-slate-50 rounded-lg">
                <p className="text-slate-400">Illumination</p>
                <p className="font-semibold text-slate-800">{quality?.metrics?.brightness?.status ?? '—'}</p>
              </div>
              <div className="p-2 bg-slate-50 rounded-lg">
                <p className="text-slate-400">Contrast (RMS)</p>
                <p className="font-semibold text-slate-800">{quality?.metrics?.contrast?.score ?? '—'} / 100</p>
              </div>
              <div className="p-2 bg-slate-50 rounded-lg">
                <p className="text-slate-400">Resolution</p>
                <p className="font-semibold text-slate-800">{quality?.metrics?.resolution?.dimensions ?? '—'}</p>
              </div>
            </div>
            <p className="mt-2 text-[10px] text-slate-500 italic">
              {quality?.clinical_impact || 'Awaiting quality assessment...'}
            </p>
          </div>
        </div>
      </div>

      {/* DETAILED RESULTS MULTI-TAB CONTAINER */}
      {analysisResult && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          {/* Tabs Navigation */}
          <div className="flex items-center gap-1 px-4 pt-3 border-b border-slate-200 overflow-x-auto">
            {[
              { id: 'overview', label: 'Overview & Consensus', icon: ScanEye },
              { id: 'probabilities', label: 'Class Probabilities', icon: Sparkles },
              { id: 'reliability', label: '5-Pillars Reliability', icon: ShieldAlert },
              { id: 'similar', label: 'Pattern Memory', icon: Database },
              { id: 'counterfactual', label: 'Counterfactual Stability', icon: Sliders },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-all ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab 1: Overview */}
          {activeTab === 'overview' && (
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-xs font-semibold text-slate-500">Blind-Spot Status</span>
                  <div className="mt-1 text-sm font-bold text-slate-900">{ood?.status}</div>
                  <p className="text-[11px] text-slate-500 mt-1">{ood?.recommendation}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-xs font-semibold text-slate-500">Epistemic Uncertainty</span>
                  <div className="mt-1 text-sm font-bold text-slate-900">
                    Entropy: {cnn?.entropy ? cnn.entropy.toFixed(2) : 0} (Certainty: {reliability?.pillars?.prediction_certainty?.score}%)
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">Shannon entropy over 8-class softmax</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-xs font-semibold text-slate-500">Optical Quality Grade</span>
                  <div className="mt-1 text-sm font-bold text-slate-900">{quality?.quality_category}</div>
                  <p className="text-[11px] text-slate-500 mt-1">{quality?.clinical_impact}</p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Probabilities */}
          {activeTab === 'probabilities' && (
            <div className="p-6">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-4">
                Multi-Model Probability Distribution
              </h3>
              <div className="space-y-3">
                {Object.entries(hybrid?.probabilities || {}).map(([cat, prob]) => {
                  const pct = Math.round(prob * 100);
                  const isTop = cat === hybrid?.predicted_class;
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className={`capitalize ${isTop ? 'font-bold text-blue-700' : 'text-slate-600'}`}>
                          {cat.replace(/_/g, ' ')} {isTop && '★'}
                        </span>
                        <span className="font-semibold text-slate-700">{pct}%</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${isTop ? 'bg-blue-600' : 'bg-slate-300'}`}
                          style={{ width: `${pct}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 3: Reliability Framework */}
          {activeTab === 'reliability' && (
            <div className="p-6 space-y-4">
              <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-100 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-blue-900">Composite AI Reliability Score</span>
                  <p className="text-[11px] text-blue-700 mt-0.5">{reliability?.formula_documentation}</p>
                </div>
                <div className="text-2xl font-black text-blue-700">
                  {reliability?.composite_reliability_score}%
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">1. Quality</span>
                  <div className="text-sm font-bold text-slate-800">{reliability?.pillars?.image_quality?.score}%</div>
                  <p className="text-[10px] text-slate-500 mt-0.5">{reliability?.pillars?.image_quality?.category}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">2. Certainty</span>
                  <div className="text-sm font-bold text-slate-800">{reliability?.pillars?.prediction_certainty?.score}%</div>
                  <p className="text-[10px] text-slate-500 mt-0.5">Entropy: {reliability?.pillars?.prediction_certainty?.entropy}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">3. Consensus</span>
                  <div className="text-sm font-bold text-slate-800">{reliability?.pillars?.model_agreement?.score}%</div>
                  <p className="text-[10px] text-slate-500 mt-0.5">{reliability?.pillars?.model_agreement?.disagreement_level} Disagree</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">4. Familiarity</span>
                  <div className="text-sm font-bold text-slate-800">{reliability?.pillars?.feature_familiarity?.score}%</div>
                  <p className="text-[10px] text-slate-500 mt-0.5">OOD: {reliability?.pillars?.feature_familiarity?.ood_score}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">5. Stability</span>
                  <div className="text-sm font-bold text-slate-800">{reliability?.pillars?.counterfactual_stability?.score}%</div>
                  <p className="text-[10px] text-slate-500 mt-0.5">Perturbation Test</p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Similar Cases */}
          {activeTab === 'similar' && (
            <div className="p-6">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-4">
                Retrieved Reference Cases (GI Pattern Memory)
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Deep feature nearest neighbors retrieved from verified reference case library.
              </p>
              <div className="text-center py-6">
                <NavLink
                  to={`/reliability/pattern-memory`}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition-colors"
                >
                  Explore Full Pattern Memory Gallery &rarr;
                </NavLink>
              </div>
            </div>
          )}

          {/* Tab 5: Counterfactuals */}
          {activeTab === 'counterfactual' && (
            <div className="p-6">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-4">
                Controlled Counterfactual Perturbations
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Assessing prediction sensitivity under brightness, contrast, blur, and noise variations.
              </p>
              <div className="text-center py-6">
                <NavLink
                  to={`/reliability/counterfactuals`}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition-colors"
                >
                  Open Counterfactual Inspection Studio &rarr;
                </NavLink>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function getStatusBadgeClass(status) {
  switch (status) {
    case 'Consistent model behaviour':
      return 'bg-emerald-100 text-emerald-800';
    case 'Additional review recommended':
      return 'bg-blue-100 text-blue-800';
    case 'Potentially unfamiliar input':
      return 'bg-amber-100 text-amber-800';
    case 'Uncertain result':
      return 'bg-rose-100 text-rose-800';
    default:
      return 'bg-slate-100 text-slate-700';
  }
}
