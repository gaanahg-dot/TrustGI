import React, { useState, useEffect } from 'react';
import { FileText, Download, CheckCircle2, ShieldCheck, RefreshCw, ExternalLink } from 'lucide-react';
import api from '../../api/client';

export default function ReportsPage() {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    fetchCases();
  }, []);

  const fetchCases = async () => {
    setLoading(true);
    try {
      const res = await api.get('/cases');
      if (res.success && res.data) {
        setCases(res.data);
      }
    } catch (err) {
      console.error('Failed to load cases', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async (caseId) => {
    setDownloadingId(caseId);
    try {
      const res = await api.post('/reports/generate', { case_id: caseId });
      if (res.success && res.data?.download_url) {
        window.open(res.data.download_url, '_blank');
      }
    } catch (err) {
      alert(`Report download failed: ${err.message}`);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Reports & Clinical AI Documentation</h1>
          <p className="text-xs text-slate-500 mt-1">
            Generate and download standardized, audit-ready PDF reports with full model consensus, optical quality grading, and Grad-CAM interpretability.
          </p>
        </div>
      </div>

      {/* Reports Directory */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500">Loading analysis reports index...</p>
        </div>
      ) : cases.length === 0 ? (
        <div className="p-12 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">
          No case reports available yet. Run an analysis in the Studio first.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {cases.map((c) => (
            <div
              key={c.case_id}
              className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    PDF Report
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-900">{c.case_id}</h3>
                <p className="text-xs text-blue-600 capitalize font-medium mt-0.5">
                  Pathology: {c.predicted_class?.replace(/_/g, ' ') || 'Pending'}
                </p>

                <div className="mt-3 p-3 bg-slate-50 rounded-xl space-y-1 text-[11px] text-slate-500">
                  <div className="flex justify-between">
                    <span>Reliability:</span>
                    <strong className="text-slate-700">{c.reliability_status || 'Consistent'}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Review:</span>
                    <strong className="text-slate-700">{c.review_status || 'Pending'}</strong>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100">
                <button
                  onClick={() => handleDownloadPDF(c.case_id)}
                  disabled={downloadingId === c.case_id}
                  className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{downloadingId === c.case_id ? 'Rendering PDF...' : 'Download Analysis PDF'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
