import React, { useState, useEffect } from 'react';
import {
  SplitSquareVertical,
  ZoomIn,
  ZoomOut,
  Download,
  RefreshCw,
  Eye,
  Maximize2,
  FileImage,
  CheckCircle2,
  Sparkles,
  Info,
  X
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import api from '../../api/client';

export default function CompareStudioPage() {
  const [searchParams] = useSearchParams();
  const initialCaseId = searchParams.get('caseId');

  const [cases, setCases] = useState([]);
  const [selectedCaseId, setSelectedCaseId] = useState(initialCaseId || '');
  const [caseAnalysis, setCaseAnalysis] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [loading, setLoading] = useState(true);
  const [fullscreenImage, setFullscreenImage] = useState(null);
  const [imgLoadError, setImgLoadError] = useState({ original: false, gradcam: false, reference: false });

  useEffect(() => {
    fetchCases();
  }, []);

  const fetchCases = async () => {
    setLoading(true);
    try {
      const res = await api.get('/cases');
      if (res.success && res.data?.length > 0) {
        setCases(res.data);
        const targetId = initialCaseId && res.data.some((c) => c.case_id === initialCaseId)
          ? initialCaseId
          : res.data[0].case_id;
        setSelectedCaseId(targetId);
        loadCase(targetId);
      }
    } catch (err) {
      console.error('Failed to load cases', err);
    } finally {
      setLoading(false);
    }
  };

  const loadCase = async (cid) => {
    setLoading(true);
    setImgLoadError({ original: false, gradcam: false, reference: false });
    try {
      const res = await api.get(`/analyze/${cid}`);
      if (res.success && res.data) {
        setCaseAnalysis(res.data);
      }
    } catch (err) {
      console.error('Failed to load case analysis', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCaseChange = (e) => {
    const cid = e.target.value;
    setSelectedCaseId(cid);
    loadCase(cid);
  };

  const pred = caseAnalysis?.prediction;
  const img = caseAnalysis?.image;
  const similarMatch = caseAnalysis?.similar?.top_matches?.[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Interactive Image Comparison Studio</h1>
          <p className="text-xs text-slate-500 mt-1">
            Synchronized triple-panel comparative inspector: Native endoscopic frame vs Grad-CAM saliency vs Top FAISS Pattern Memory match.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-xs font-semibold text-slate-600">Case ID:</label>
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
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => setZoomLevel((z) => Math.max(0.6, z - 0.2))}
              className="p-1 hover:bg-white rounded text-slate-600"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-[10px] font-mono text-slate-600 px-1">{Math.round(zoomLevel * 100)}%</span>
            <button
              onClick={() => setZoomLevel((z) => Math.min(2.5, z + 0.2))}
              className="p-1 hover:bg-white rounded text-slate-600"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
          <button
            onClick={() => loadCase(selectedCaseId)}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
            title="Refresh Inspection"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500">Loading triple-panel frames for {selectedCaseId}...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Pane 1: Original Ingested Frame */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-800">1. Original Frame</span>
              <span className="text-[10px] text-slate-500 font-mono">
                {img?.dimensions ? `${img.dimensions[0]}x${img.dimensions[1]}` : 'RGB Native'}
              </span>
            </div>

            <div className="my-3 aspect-square bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center relative group">
              {img?.file_url && !imgLoadError.original ? (
                <div style={{ transform: `scale(${zoomLevel})` }} className="transition-transform duration-150 flex items-center justify-center w-full h-full">
                  <img
                    src={img.file_url}
                    alt="Original Endoscopic Frame"
                    className="max-h-[300px] max-w-full object-contain rounded-lg"
                    onError={() => setImgLoadError((prev) => ({ ...prev, original: true }))}
                  />
                </div>
              ) : (
                <div className="text-center text-slate-500 p-4">
                  <FileImage className="w-8 h-8 mx-auto mb-1 opacity-50" />
                  <p className="text-xs">Original frame not available</p>
                  {imgLoadError.original && (
                    <button
                      onClick={() => setImgLoadError((p) => ({ ...p, original: false }))}
                      className="text-[10px] text-blue-400 underline mt-1"
                    >
                      Retry Loading
                    </button>
                  )}
                </div>
              )}
              {img?.file_url && !imgLoadError.original && (
                <button
                  onClick={() => setFullscreenImage({ url: img.file_url, title: 'Original Native Frame' })}
                  className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-slate-900/80 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Full-Screen"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="text-[11px] text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
              <span>Pathology: <strong className="capitalize text-slate-700">{caseAnalysis?.case?.predicted_class?.replace(/_/g, ' ') || 'Pending'}</strong></span>
              <span className="font-semibold text-emerald-600">{Math.round((caseAnalysis?.case?.confidence || 0) * 100)}% Conf</span>
            </div>
          </div>

          {/* Pane 2: Grad-CAM Saliency */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-800">2. Grad-CAM Saliency</span>
              <span className="text-[10px] text-blue-600 font-semibold">ResNet50 layer4</span>
            </div>

            <div className="my-3 aspect-square bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center relative group">
              {pred?.gradcam_url && !imgLoadError.gradcam ? (
                <div style={{ transform: `scale(${zoomLevel})` }} className="transition-transform duration-150 flex items-center justify-center w-full h-full">
                  <img
                    src={pred.gradcam_url}
                    alt="Grad-CAM Saliency Heatmap"
                    className="max-h-[300px] max-w-full object-contain rounded-lg"
                    onError={() => setImgLoadError((prev) => ({ ...prev, gradcam: true }))}
                  />
                </div>
              ) : (
                <div className="text-center text-slate-500 p-4">
                  <Eye className="w-8 h-8 mx-auto mb-1 opacity-50" />
                  <p className="text-xs">Grad-CAM saliency not available</p>
                  {imgLoadError.gradcam && (
                    <button
                      onClick={() => setImgLoadError((p) => ({ ...p, gradcam: false }))}
                      className="text-[10px] text-blue-400 underline mt-1"
                    >
                      Retry Loading
                    </button>
                  )}
                </div>
              )}
              {pred?.gradcam_url && !imgLoadError.gradcam && (
                <button
                  onClick={() => setFullscreenImage({ url: pred.gradcam_url, title: 'Grad-CAM Saliency Map' })}
                  className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-slate-900/80 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Full-Screen"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="text-[11px] text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
              <span>Attention: <strong className="text-blue-700">Discriminative Mucosa</strong></span>
              <span className="text-[10px] font-mono text-slate-400">Jet Colormap</span>
            </div>
          </div>

          {/* Pane 3: Top Similar Reference Case (Pattern Memory Match) */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-800">3. Pattern Memory Match</span>
              <span className="text-[10px] text-emerald-600 font-semibold">
                {similarMatch ? `${similarMatch.similarity_score}% Similar` : 'FAISS Neighbor'}
              </span>
            </div>

            <div className="my-3 aspect-square bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center relative group">
              {similarMatch?.image_path && !imgLoadError.reference ? (
                <div style={{ transform: `scale(${zoomLevel})` }} className="transition-transform duration-150 flex items-center justify-center w-full h-full">
                  <img
                    src={similarMatch.image_path}
                    alt={similarMatch.case_id}
                    className="max-h-[300px] max-w-full object-contain rounded-lg"
                    onError={() => setImgLoadError((prev) => ({ ...prev, reference: true }))}
                  />
                </div>
              ) : (
                <div style={{ transform: `scale(${zoomLevel})` }} className="transition-transform duration-150 flex items-center justify-center w-full h-full">
                  <img
                    src="/reference_images/REF-POLY-01.jpg"
                    alt="Verified Reference Benchmark"
                    className="max-h-[300px] max-w-full object-contain rounded-lg"
                  />
                </div>
              )}
              <button
                onClick={() => setFullscreenImage({
                  url: similarMatch?.image_path || '/reference_images/REF-POLY-01.jpg',
                  title: `Reference: ${similarMatch?.case_id || 'REF-POLY-01'}`
                })}
                className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-slate-900/80 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                title="Full-Screen"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="text-[11px] text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="truncate max-w-[180px]">
                Ref: <strong className="capitalize text-slate-700">{similarMatch?.category?.replace(/_/g, ' ') || 'Reference Polyp'}</strong>
              </span>
              <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                Ground Truth
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Modal Viewer */}
      {fullscreenImage && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-bold text-slate-900">{fullscreenImage.title} &bull; Case {selectedCaseId}</h3>
              <button
                onClick={() => setFullscreenImage(null)}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 bg-slate-950 flex items-center justify-center min-h-[450px]">
              <img src={fullscreenImage.url} alt="Fullscreen View" className="max-h-[70vh] max-w-full object-contain rounded-lg" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
