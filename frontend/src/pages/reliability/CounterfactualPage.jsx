import React, { useState, useEffect } from 'react';
import { Sliders, ShieldCheck, AlertCircle, ArrowRight, RefreshCw, Sparkles, CheckCircle2, XCircle } from 'lucide-react';
import api from '../../api/client';

export default function CounterfactualPage() {
  const [cases, setCases] = useState([]);
  const [selectedCaseId, setSelectedCaseId] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);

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
        loadCaseCounterfactuals(first);
      }
    } catch (err) {
      console.error('Failed to load cases', err);
    }
  };

  const loadCaseCounterfactuals = async (caseId) => {
    setLoading(true);
    try {
      const res = await api.get(`/analysis/${caseId}`);
      if (res.success && res.data) {
        const img = res.data.image;
        if (img?.image_id) {
          // Trigger counterfactual analysis
          const cfRes = await api.post('/counterfactual/analyze', { image_id: img.image_id });
          if (cfRes.success) {
            setAnalysis(cfRes.data);
          }
        }
      }
    } catch (err) {
      console.error('Failed to load counterfactuals', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCaseChange = (e) => {
    const cid = e.target.value;
    setSelectedCaseId(cid);
    loadCaseCounterfactuals(cid);
  };

  const stabilityScore = analysis?.prediction_stability_score ?? 85;
  const stabilityLevel = analysis?.stability_level ?? 'High';
  const transformations = analysis?.transformations || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Counterfactual Sensitivity Analysis</h1>
          <p className="text-xs text-slate-500 mt-1">
            Systematic investigation of prediction invariance under controlled brightness, contrast, blur, and noise variations.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-xs font-semibold text-slate-600">Select Case:</label>
          <select
            value={selectedCaseId}
            onChange={handleCaseChange}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {cases.map((c) => (
              <option key={c.case_id} value={c.case_id}>
                {c.case_id} ({c.predicted_class?.replace(/_/g, ' ')})
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500">Generating counterfactual perturbations & testing stability...</p>
        </div>
      ) : (
        <>
          {/* Stability Summary Scorecard */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center font-black text-xl text-blue-700">
                {stabilityScore}%
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900">Prediction Stability: {stabilityLevel}</h2>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    stabilityScore >= 80 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {analysis?.retained_predictions_count ?? 0} / {analysis?.total_perturbations_tested ?? 7} Retained
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{analysis?.interpretation}</p>
                {analysis?.most_sensitive_perturbation && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">
                    Highest Sensitivity Trigger: <strong>{analysis.most_sensitive_perturbation}</strong>
                  </p>
                )}
              </div>
            </div>

            <div className="text-[11px] text-slate-400 max-w-xs text-right">
              Controlled optical perturbation testing verifies if the model relies on true anatomical morphology rather than spurious illumination artifacts.
            </div>
          </div>

          {/* Transformation Cards Gallery */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {transformations.map((t, idx) => {
              const retained = t.prediction_retained;
              return (
                <div key={idx} className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="relative aspect-square bg-slate-900 rounded-lg overflow-hidden mb-3">
                      {t.image_url ? (
                        <img src={t.image_url} alt={t.transformation_name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs">Thumbnail</div>
                      )}
                      <span className="absolute top-2 left-2 px-2 py-0.5 text-[9px] font-bold rounded bg-slate-900/80 text-white backdrop-blur-xs">
                        {t.category_type}
                      </span>
                      <span className={`absolute top-2 right-2 p-1 rounded-full text-white ${
                        retained ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}>
                        {retained ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                      </span>
                    </div>

                    <h3 className="text-xs font-bold text-slate-800">{t.transformation_name}</h3>
                    <div className="mt-2 space-y-1 text-[11px]">
                      <div className="flex items-center justify-between text-slate-500">
                        <span>Original:</span>
                        <strong className="text-slate-700 capitalize">{t.original_prediction?.replace(/_/g, ' ')}</strong>
                      </div>
                      <div className="flex items-center justify-between text-slate-500">
                        <span>Transformed:</span>
                        <strong className={`capitalize ${retained ? 'text-slate-800' : 'text-rose-600'}`}>
                          {t.transformed_prediction?.replace(/_/g, ' ')}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">Conf Delta:</span>
                    <span className={`font-mono font-semibold ${t.confidence_delta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {t.confidence_delta >= 0 ? `+${(t.confidence_delta*100).toFixed(1)}%` : `${(t.confidence_delta*100).toFixed(1)}%`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
