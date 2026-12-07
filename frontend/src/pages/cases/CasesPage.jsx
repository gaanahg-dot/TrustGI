import React, { useState, useEffect } from 'react';
import { NavLink, useSearchParams } from 'react-router-dom';
import { Briefcase, Search, Download, History, ScanEye, RefreshCw, Filter } from 'lucide-react';
import api from '../../api/client';

export default function CasesPage() {
  const [searchParams] = useSearchParams();
  const searchParam = searchParams.get('search') || '';

  const [cases, setCases] = useState([]);
  const [search, setSearch] = useState(searchParam);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCases();
  }, [statusFilter]);

  const fetchCases = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (search) queryParams.append('search', search);
      if (statusFilter) queryParams.append('status', statusFilter);

      const res = await api.get(`/cases?${queryParams.toString()}`);
      if (res.success && res.data) {
        setCases(res.data);
      }
    } catch (err) {
      console.error('Failed to load cases', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchCases();
  };

  const handleDownloadPDF = async (caseId) => {
    try {
      const res = await api.post('/reports/generate', { case_id: caseId });
      if (res.success && res.data?.download_url) {
        window.open(res.data.download_url, '_blank');
      }
    } catch (err) {
      alert(`Report download failed: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Case Management & Cohort Registry</h1>
          <p className="text-xs text-slate-500 mt-1">
            Complete registry of pseudonymized gastrointestinal endoscopy cases, analysis records, and review histories.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <NavLink
            to="/intelligence/studio"
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <ScanEye className="w-4 h-4" />
            <span>Upload New Case</span>
          </NavLink>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by Case ID, category, or notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
          />
        </form>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value="Analyzed">Analyzed</option>
            <option value="Uploaded">Uploaded</option>
          </select>
        </div>
      </div>

      {/* Cases Table */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500">Querying cases...</p>
        </div>
      ) : cases.length === 0 ? (
        <div className="p-12 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">
          No cases found matching query.
        </div>
      ) : (
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] text-slate-400">
                <th className="py-2.5">Case Identifier</th>
                <th className="py-2.5">Upload Date</th>
                <th className="py-2.5">Predicted Pathology</th>
                <th className="py-2.5">Confidence</th>
                <th className="py-2.5">Reliability Status</th>
                <th className="py-2.5">Review Status</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {cases.map((c) => (
                <tr key={c.case_id} className="hover:bg-slate-50/50">
                  <td className="py-3 font-mono font-bold text-slate-900">{c.case_id}</td>
                  <td className="py-3 text-slate-500">{c.created_at ? c.created_at.slice(0, 10) : '—'}</td>
                  <td className="py-3 font-semibold text-blue-700 capitalize">
                    {c.predicted_class?.replace(/_/g, ' ') || 'Pending'}
                  </td>
                  <td className="py-3 font-mono text-slate-700">
                    {c.confidence ? `${Math.round(c.confidence * 100)}%` : '—'}
                  </td>
                  <td className="py-3">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${getStatusBadgeClass(c.reliability_status)}`}>
                      {c.reliability_status || 'Consistent'}
                    </span>
                  </td>
                  <td className="py-3">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      c.review_status?.includes('Verified')
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {c.review_status || 'Pending'}
                    </span>
                  </td>
                  <td className="py-3 text-right space-x-2">
                    <NavLink
                      to={`/intelligence/studio?caseId=${c.case_id}`}
                      className="px-2.5 py-1 rounded bg-slate-100 hover:bg-blue-50 hover:text-blue-600 text-slate-700 font-semibold text-[11px] transition-colors"
                    >
                      Studio
                    </NavLink>
                    <NavLink
                      to={`/cases/timeline?caseId=${c.case_id}`}
                      className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] transition-colors"
                    >
                      Timeline
                    </NavLink>
                    <button
                      onClick={() => handleDownloadPDF(c.case_id)}
                      className="px-2 py-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                      title="Download PDF Report"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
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
