import React, { useState } from 'react';
import { Layers, UploadCloud, Play, CheckCircle2, RefreshCw, FileImage } from 'lucide-react';
import api from '../../api/client';

export default function BatchPage() {
  const [files, setFiles] = useState([]);
  const [batchResults, setBatchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);

  const handleFiles = (e) => {
    const fl = Array.from(e.target.files || []);
    setFiles(fl);
    setBatchResults([]);
  };

  const handleRunBatch = async () => {
    if (files.length === 0) return;
    setLoading(true);
    setProcessedCount(0);

    const formData = new FormData();
    files.forEach((f) => formData.append('images', f));

    try {
      // 1. Upload all batch images
      const uploadRes = await api.post('/images/batch', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (uploadRes.success && uploadRes.data?.uploaded) {
        const uploadedItems = uploadRes.data.uploaded;
        const results = [];

        // 2. Sequentially run inference on each
        for (let i = 0; i < uploadedItems.length; i++) {
          const item = uploadedItems[i];
          try {
            const predRes = await api.post('/predict', { image_id: item.image_id });
            if (predRes.success) {
              results.push({
                image_id: item.image_id,
                case_id: item.case_id,
                file_url: item.file_url,
                predicted: predRes.data.hybrid_result?.predicted_class,
                confidence: predRes.data.hybrid_result?.confidence,
                agree: predRes.data.hybrid_result?.models_agree
              });
            }
          } catch (e) {
            console.error(e);
          }
          setProcessedCount(i + 1);
        }
        setBatchResults(results);
      }
    } catch (err) {
      alert(`Batch processing failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Batch Endoscopic Image Intelligence</h1>
          <p className="text-xs text-slate-500 mt-1">
            Bulk ingestion, quality assessment, and multi-model classification across complete endoscopic video sequences or archives.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleRunBatch}
            disabled={loading || files.length === 0}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5 transition-all disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{loading ? `Analyzing (${processedCount}/${files.length})...` : `Run Batch (${files.length})`}</span>
          </button>
        </div>
      </div>

      {/* Upload Zone */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs text-center space-y-3">
        <div className="border-2 border-dashed border-slate-200 hover:border-blue-400 rounded-xl p-6 bg-slate-50/50 hover:bg-blue-50/20 transition-all cursor-pointer relative max-w-lg mx-auto">
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={handleFiles}
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
          />
          <UploadCloud className="w-10 h-10 text-blue-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">Select Multiple Endoscopy Frames</p>
          <p className="text-xs text-slate-400 mt-1">Select multiple PNG, JPG, or BMP images to analyze in batch</p>
        </div>
        {files.length > 0 && (
          <p className="text-xs font-semibold text-blue-600">{files.length} frames queued for batch execution</p>
        )}
      </div>

      {/* Results Table */}
      {batchResults.length > 0 && (
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs overflow-x-auto">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-4">
            Batch Inference Results ({batchResults.length})
          </h3>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] text-slate-400">
                <th className="py-2.5">Thumbnail</th>
                <th className="py-2.5">Case ID</th>
                <th className="py-2.5">Predicted Pathology</th>
                <th className="py-2.5">Confidence</th>
                <th className="py-2.5">Consensus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {batchResults.map((r) => (
                <tr key={r.image_id} className="hover:bg-slate-50/50">
                  <td className="py-2">
                    <img src={r.file_url} alt="" className="w-10 h-10 object-cover rounded-lg border border-slate-200" />
                  </td>
                  <td className="py-2 font-mono font-bold text-slate-800">{r.case_id}</td>
                  <td className="py-2 font-bold text-blue-700 capitalize">{r.predicted?.replace(/_/g, ' ')}</td>
                  <td className="py-2 font-mono text-slate-600">{Math.round(r.confidence * 100)}%</td>
                  <td className="py-2">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      r.agree ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {r.agree ? 'Agreement ✓' : 'Disagreement ⚠️'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
