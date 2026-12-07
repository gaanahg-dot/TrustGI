import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { History, Clock, User, CheckCircle2, ScanEye, RefreshCw, ArrowLeft } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import api from '../../api/client';

export default function CaseTimelinePage() {
  const [searchParams] = useSearchParams();
  const caseIdParam = searchParams.get('caseId');

  const [cases, setCases] = useState([]);
  const [selectedCaseId, setSelectedCaseId] = useState(caseIdParam || '');
  const [caseData, setCaseData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchCases();
  }, []);

  useEffect(() => {
    if (selectedCaseId) {
      loadTimeline(selectedCaseId);
    }
  }, [selectedCaseId]);

  const fetchCases = async () => {
    try {
      const res = await api.get('/cases');
      if (res.success && res.data?.length > 0) {
        setCases(res.data);
        if (!selectedCaseId) {
          setSelectedCaseId(res.data[0].case_id);
        }
      }
    } catch (err) {
      console.error('Failed to load cases', err);
    }
  };

  const loadTimeline = async (cid) => {
    setLoading(true);
    try {
      const res = await api.get(`/cases/${cid}`);
      if (res.success && res.data) {
        setCaseData(res.data);
      }
    } catch (err) {
      console.error('Failed to load case timeline', err);
    } finally {
      setLoading(false);
    }
  };

  const timeline = caseData?.timeline || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Longitudinal Case Timeline</h1>
          <p className="text-xs text-slate-500 mt-1">
            Audit trail of image ingestion, algorithmic predictions, optical quality assessments, expert annotations, and retraining involvement.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-xs font-semibold text-slate-600">Active Case:</label>
          <select
            value={selectedCaseId}
            onChange={(e) => setSelectedCaseId(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {cases.map((c) => (
              <option key={c.case_id} value={c.case_id}>
                {c.case_id} ({c.predicted_class?.replace(/_/g, ' ') || 'New'})
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500">Loading chronological case timeline...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Metadata Card (4 Cols) */}
          <div className="lg:col-span-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Case Overview</h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Case ID:</span>
                <strong className="font-mono text-slate-900">{caseData?.case?.case_id}</strong>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Predicted Pathology:</span>
                <strong className="text-blue-700 capitalize">
                  {caseData?.case?.predicted_class?.replace(/_/g, ' ') || 'Pending'}
                </strong>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Reliability Status:</span>
                <strong className="text-slate-800">{caseData?.case?.reliability_status || 'Consistent'}</strong>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Review Status:</span>
                <strong className="text-emerald-700">{caseData?.case?.review_status}</strong>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Verified Pathology:</span>
                <strong className="text-slate-800">{caseData?.case?.verified_category || 'Pending Verification'}</strong>
              </div>
            </div>

            <div className="pt-2">
              <NavLink
                to={`/intelligence/studio?caseId=${selectedCaseId}`}
                className="w-full py-2 px-3 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <ScanEye className="w-3.5 h-3.5" />
                <span>Open in Intelligence Studio</span>
              </NavLink>
            </div>
          </div>

          {/* Timeline View (8 Cols) */}
          <div className="lg:col-span-8 p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              Lifecycle Event Ledger
            </h3>

            {timeline.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No lifecycle events recorded yet.</p>
            ) : (
              <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {timeline.map((event, idx) => (
                  <div key={idx} className="relative">
                    {/* Event Dot */}
                    <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full bg-blue-600 ring-4 ring-white"></div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900">{event.action}</span>
                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{event.timestamp ? event.timestamp.slice(0, 19).replace('T', ' ') : '—'}</span>
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{event.details}</p>
                      <p className="text-[10px] text-slate-400 mt-2 flex items-center gap-1">
                        <User className="w-3 h-3" />
                        <span>Actor: {event.user}</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
