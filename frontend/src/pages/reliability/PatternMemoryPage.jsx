import React, { useState, useEffect } from 'react';
import {
  Database,
  Search,
  CheckCircle2,
  AlertTriangle,
  Layers,
  ExternalLink,
  RefreshCw,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Download,
  X,
  Sparkles,
  GitCompare,
  Upload
} from 'lucide-react';
import api from '../../api/client';

export default function PatternMemoryPage() {
  const [gallery, setGallery] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Dynamic FAISS Query State
  const [activeTab, setActiveTab] = useState('gallery'); // 'gallery' | 'similar'
  const [recentCases, setRecentCases] = useState([]);
  const [selectedQueryCase, setSelectedQueryCase] = useState(null);
  const [faissResults, setFaissResults] = useState(null);
  const [queryLoading, setQueryLoading] = useState(false);

  // Interactive Image Viewer Modal
  const [viewerItem, setViewerItem] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1);

  useEffect(() => {
    fetchGallery();
    fetchRecentCases();
  }, []);

  const fetchGallery = async () => {
    setLoading(true);
    try {
      const res = await api.get('/memory/reference-gallery');
      if (res.success && res.data) {
        setGallery(res.data);
      }
    } catch (err) {
      console.error('Failed to load reference gallery', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecentCases = async () => {
    try {
      const res = await api.get('/cases');
      if (res.success && res.data) {
        setRecentCases(res.data);
        if (res.data.length > 0) {
          setSelectedQueryCase(res.data[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load recent cases for FAISS retrieval', err);
    }
  };

  const handleRunFaissSearch = async (caseObj) => {
    if (!caseObj?.primary_image_id) return;
    setQueryLoading(true);
    try {
      const res = await api.post('/memory/search', {
        image_id: caseObj.primary_image_id,
        top_k: 6
      });
      if (res.success && res.data) {
        setFaissResults(res.data);
      }
    } catch (err) {
      console.error('FAISS similarity search error:', err);
    } finally {
      setQueryLoading(false);
    }
  };

  const filteredGallery = gallery.filter((item) => {
    const matchesCat = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch =
      searchQuery === '' ||
      item.case_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const categories = [
    'all',
    'polyps',
    'ulcerative_colitis',
    'esophagitis',
    'normal_cecum',
    'normal_pylorus',
    'normal_z_line',
    'dyed_lifted_polyps',
    'dyed_resection_margins'
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">GI Pattern Memory</h1>
          <p className="text-xs text-slate-500 mt-1">
            Case-based reasoning memory bank: authentic Kvasir-V2 benchmark reference cases indexed in 2048-dimensional representation space.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
            <button
              onClick={() => setActiveTab('gallery')}
              className={`px-3 py-1.5 rounded-md font-semibold transition-all ${
                activeTab === 'gallery' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Reference Gallery ({gallery.length})
            </button>
            <button
              onClick={() => {
                setActiveTab('similar');
                if (selectedQueryCase && !faissResults) {
                  handleRunFaissSearch(selectedQueryCase);
                }
              }}
              className={`px-3 py-1.5 rounded-md font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'similar' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>FAISS Dynamic Retrieval</span>
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'gallery' ? (
        <>
          {/* Category Filter Pills & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-2xl">
              {categories.map((c) => {
                const count = c === 'all' ? gallery.length : gallery.filter((g) => g.category === c).length;
                return (
                  <button
                    key={c}
                    onClick={() => setSelectedCategory(c)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors capitalize ${
                      selectedCategory === c
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {c.replace(/_/g, ' ')} ({count})
                  </button>
                );
              })}
            </div>

            <div className="relative w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                placeholder="Search reference cases..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Gallery Cards Grid */}
          {loading ? (
            <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
              <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
              <p className="text-xs text-slate-500">Loading Kvasir-V2 verified reference cases...</p>
            </div>
          ) : filteredGallery.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">
              No reference cases found matching criteria.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {filteredGallery.map((c) => (
                <div
                  key={c.case_id}
                  className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div
                      onClick={() => {
                        setViewerItem(c);
                        setZoomLevel(1);
                      }}
                      className="relative aspect-square bg-slate-900 rounded-xl overflow-hidden mb-3 border border-slate-100 cursor-pointer"
                    >
                      <img
                        src={c.image_path}
                        alt={c.case_id}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = '/hero.png';
                        }}
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 text-[9px] font-bold rounded-full bg-slate-900/80 text-white backdrop-blur-xs">
                        {c.case_id}
                      </span>
                      <span className="absolute top-2 right-2 p-1 rounded-full bg-emerald-500 text-white shadow-xs" title="Verified Ground Truth">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </span>
                      <div className="absolute inset-0 bg-slate-950/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                        <span className="text-[10px] font-bold bg-slate-900/80 px-2 py-1 rounded flex items-center gap-1">
                          <Maximize2 className="w-3 h-3" /> Inspect Image
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 capitalize">{c.category.replace(/_/g, ' ')}</span>
                      <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                        Ground Truth
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-500 mt-2 line-clamp-3 leading-relaxed">
                      {c.description}
                    </p>
                  </div>

                  <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                    <span>Source: Kvasir-V2</span>
                    <span className="font-semibold text-blue-600">FAISS Indexed</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* FAISS Dynamic Similar Case Retrieval View */
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Select Uploaded Endoscopic Case</h3>
              <p className="text-[11px] text-slate-500">Query the FAISS index to find the Top-6 nearest mucosal neighbors</p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={selectedQueryCase?.case_id || ''}
                onChange={(e) => {
                  const found = recentCases.find((rc) => rc.case_id === e.target.value);
                  setSelectedQueryCase(found);
                  if (found) handleRunFaissSearch(found);
                }}
                className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800 outline-none"
              >
                {recentCases.map((rc) => (
                  <option key={rc.case_id} value={rc.case_id}>
                    {rc.case_id} ({rc.predicted_class || 'Pending'})
                  </option>
                ))}
              </select>
              <button
                onClick={() => selectedQueryCase && handleRunFaissSearch(selectedQueryCase)}
                disabled={queryLoading}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${queryLoading ? 'animate-spin' : ''}`} />
                <span>Search FAISS Index</span>
              </button>
            </div>
          </div>

          {queryLoading ? (
            <div className="flex flex-col items-center justify-center min-h-[35vh] gap-3 bg-white rounded-2xl border border-slate-200">
              <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
              <p className="text-xs text-slate-500">Computing 2048-dim cosine distances across FAISS index...</p>
            </div>
          ) : !faissResults || !faissResults.top_matches ? (
            <div className="p-12 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">
              Select a case and launch FAISS similarity retrieval.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">
                  Retrieved {faissResults.top_matches.length} Visually Similar Reference Cases:
                </span>
                <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
                  Dominant Cluster: {faissResults.dominant_category}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {faissResults.top_matches.map((match) => (
                  <div
                    key={match.case_id}
                    className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div
                        onClick={() => {
                          setViewerItem(match);
                          setZoomLevel(1);
                        }}
                        className="relative aspect-video bg-slate-900 rounded-lg overflow-hidden mb-2.5 cursor-pointer"
                      >
                        <img
                          src={match.image_path}
                          alt={match.case_id}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = '/hero.png';
                          }}
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 text-[9px] font-bold rounded-full bg-slate-900/80 text-white">
                          {match.case_id}
                        </span>
                        <span className="absolute top-2 right-2 px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-600 text-white shadow-xs">
                          {match.similarity_score}% Match
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 capitalize">
                          {match.category.replace(/_/g, ' ')}
                        </span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                          match.agrees_with_prediction ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {match.agrees_with_prediction ? 'Agrees with Prediction' : 'Class Divergence'}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                        {match.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Interactive Modal Image Viewer */}
      {viewerItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {viewerItem.case_id} &mdash; <span className="capitalize">{viewerItem.category.replace(/_/g, ' ')}</span>
                </h3>
                <p className="text-[10px] text-slate-500">Verified Endoscopic Reference Ground Truth &bull; Simula Kvasir-V2</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setZoomLevel((prev) => Math.min(prev + 0.25, 2.5))}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setZoomLevel((prev) => Math.max(prev - 0.25, 0.75))}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <a
                  href={viewerItem.image_path}
                  download={`${viewerItem.case_id}.jpg`}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                  title="Download Reference"
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  onClick={() => setViewerItem(null)}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-400"
                  title="Close Viewer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 bg-slate-950 flex items-center justify-center min-h-[400px] overflow-hidden">
              <img
                src={viewerItem.image_path}
                alt={viewerItem.case_id}
                style={{ transform: `scale(${zoomLevel})` }}
                className="max-h-[60vh] max-w-full object-contain rounded-lg transition-transform duration-200"
              />
            </div>

            <div className="p-4 bg-white border-t border-slate-100 text-xs text-slate-600 flex items-center justify-between">
              <span><strong>Pathology Notes:</strong> {viewerItem.description}</span>
              <span className="font-semibold text-emerald-600">Expert Panel Certified Ground Truth</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
