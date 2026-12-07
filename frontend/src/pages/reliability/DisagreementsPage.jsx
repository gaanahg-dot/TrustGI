import React, { useState, useEffect } from 'react';
import {
  GitCompare,
  CheckCircle2,
  AlertTriangle,
  Upload,
  FileText,
  UserCheck,
  RefreshCw,
  Search,
  ArrowRight,
  ShieldAlert,
  ChevronRight,
  Clock,
  Layers
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';

export default function DisagreementsPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const [disagreements, setDisagreements] = useState([]);
  const [selectedCaseId, setSelectedCaseId] = useState(searchParams.get('caseId') || null);
  const [investigation, setInvestigation] = useState(null);
  const [loading, setLoading] = useState(true);

  // Agree state
  const [agreeNotes, setAgreeNotes] = useState('');
  const [confirmingAgree, setConfirmingAgree] = useState(false);
  const [agreeSuccess, setAgreeSuccess] = useState(false);

  // Disagree & Evidence state
  const [showEvidenceModal, setShowEvidenceModal] = useState(false);
  const [proposedCategory, setProposedCategory] = useState('polyps');
  const [disagreementReason, setDisagreementReason] = useState('');
  const [evidenceType, setEvidenceType] = useState('Expert Annotation');
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [reviewerComments, setReviewerComments] = useState('');
  const [reviewerConfidence, setReviewerConfidence] = useState(0.95);
  const [additionalExplanation, setAdditionalExplanation] = useState('');
  const [submittingEvidence, setSubmittingEvidence] = useState(false);
  const [evidenceSuccess, setEvidenceSuccess] = useState(false);

  // Adjudication tracking state
  const [adjudicationDossier, setAdjudicationDossier] = useState(null);

  useEffect(() => {
    fetchDisagreements();
  }, []);

  useEffect(() => {
    if (selectedCaseId) {
      loadInvestigation(selectedCaseId);
    }
  }, [selectedCaseId]);

  const fetchDisagreements = async () => {
    setLoading(true);
    try {
      const res = await api.get('/disagreements');
      if (res.success && res.data) {
        setDisagreements(res.data);
        if (!selectedCaseId && res.data.length > 0) {
          setSelectedCaseId(res.data[0].case_id);
        }
      }
    } catch (err) {
      console.error('Failed to load disagreements', err);
    } finally {
      setLoading(false);
    }
  };

  const loadInvestigation = async (caseId) => {
    try {
      const res = await api.get(`/disagreements/${caseId}`);
      if (res.success && res.data) {
        setInvestigation(res.data);
        setAgreeSuccess(false);
        setEvidenceSuccess(false);
      }
    } catch (err) {
      console.error('Failed to load investigation', err);
    }
  };

  // Scenario 1: Expert agrees with AI
  const handleConfirmAgree = async () => {
    if (!selectedCaseId) return;
    setConfirmingAgree(true);
    try {
      const res = await api.post(`/adjudications/cases/${selectedCaseId}/agree`, {
        notes: agreeNotes || 'Expert confirmed that mucosal appearance matches predicted category.'
      });
      if (res.success) {
        setAgreeSuccess(true);
        loadInvestigation(selectedCaseId);
        fetchDisagreements();
      }
    } catch (err) {
      alert(`Agreement verification failed: ${err.message}`);
    } finally {
      setConfirmingAgree(false);
    }
  };

  // Scenario 2: Expert disagrees with AI -> Submit Evidence
  const handleSubmitEvidence = async (e) => {
    e.preventDefault();
    if (!selectedCaseId) return;
    if (!disagreementReason.trim()) {
      alert('Please provide a meaningful reason for disagreement.');
      return;
    }

    setSubmittingEvidence(true);
    try {
      const formData = new FormData();
      formData.append('proposed_category', proposedCategory);
      formData.append('reason', disagreementReason);
      formData.append('evidence_type', evidenceType);
      formData.append('reviewer_comments', reviewerComments);
      formData.append('reviewer_confidence', reviewerConfidence);
      formData.append('additional_explanation', additionalExplanation);
      if (evidenceFile) {
        formData.append('evidence_file', evidenceFile);
      }

      const res = await api.post(`/adjudications/cases/${selectedCaseId}/disagree`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.success) {
        setEvidenceSuccess(true);
        setShowEvidenceModal(false);
        loadInvestigation(selectedCaseId);
        fetchDisagreements();
      }
    } catch (err) {
      alert(`Evidence submission failed: ${err.message}`);
    } finally {
      setSubmittingEvidence(false);
    }
  };

  const categories = [
    'esophagitis',
    'polyps',
    'ulcerative_colitis',
    'dyed_lifted_polyps',
    'dyed_resection_margins',
    'normal_cecum',
    'normal_pylorus',
    'normal_z_line'
  ];

  const evidenceTypes = [
    'Research Paper / Guideline',
    'Verified Reference Image',
    'Verified Dataset Annotation',
    'Expert Clinical Annotation',
    'Histopathological Confirmation',
    'Other Supporting Material'
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Evidence-Based Adjudication & Disagreement Investigator</h1>
          <p className="text-xs text-slate-500 mt-1">
            Forensic investigation of CNN vs GLRLM+XGBoost divergence with evidence-gated expert correction and active learning enrollment.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold bg-rose-50 text-rose-700 px-3 py-1 rounded-full border border-rose-200 flex items-center gap-1.5">
            <GitCompare className="w-3.5 h-3.5" />
            <span>{disagreements.filter((d) => !d.resolved).length} Pending Forensic Reviews</span>
          </span>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500">Loading forensic dossiers...</p>
        </div>
      ) : disagreements.length === 0 ? (
        <div className="p-12 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">
          No model disagreements detected. All architectures exhibit consistent consensus across processed cases.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Disagreement Queue (4 Cols) */}
          <div className="lg:col-span-4 space-y-3">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Disagreement Queue</h2>
            <div className="space-y-2">
              {disagreements.map((d) => {
                const isSelected = d.case_id === selectedCaseId;
                return (
                  <div
                    key={d.case_id}
                    onClick={() => setSelectedCaseId(d.case_id)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-blue-50/50 border-blue-400 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">{d.case_id}</span>
                      <span className={`text-[9px] font-semibold px-2 py-0.5 rounded-full ${
                        d.resolved ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {d.resolved ? 'Resolved ✓' : 'Divergent'}
                      </span>
                    </div>

                    <div className="mt-2 text-[11px] grid grid-cols-2 gap-2 text-slate-600">
                      <div>CNN: <strong className="capitalize">{d.cnn_predicted?.replace(/_/g, ' ')}</strong></div>
                      <div>XGB: <strong className="capitalize">{d.xgb_predicted?.replace(/_/g, ' ')}</strong></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Forensic Investigation & Evidence Workspace (8 Cols) */}
          <div className="lg:col-span-8 space-y-5">
            {investigation && (
              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Case Investigation: {investigation.case_id}</h3>
                    <p className="text-xs text-slate-500">Cross-architecture divergence analysis</p>
                  </div>
                  <span className="text-xs font-bold text-purple-700 bg-purple-50 border border-purple-200 px-3 py-1 rounded-full">
                    {investigation.disagreement_level} Divergence
                  </span>
                </div>

                {/* Imagery Row */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Original Endoscopy</span>
                    <div className="aspect-video bg-slate-900 rounded-xl overflow-hidden border border-slate-200">
                      {investigation.image_url ? (
                        <img src={investigation.image_url} alt="Original" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs">No image</div>
                      )}
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Grad-CAM Spatial Focus</span>
                    <div className="aspect-video bg-slate-900 rounded-xl overflow-hidden border border-slate-200">
                      {investigation.gradcam_url ? (
                        <img src={investigation.gradcam_url} alt="Grad-CAM" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs">No Grad-CAM</div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Model Predictions Comparison Grid */}
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 bg-blue-50/50 border border-blue-200 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-blue-600">CNN Model (Deep Spatial)</span>
                    <p className="text-xs font-bold text-slate-900 capitalize mt-1">
                      {investigation.cnn_prediction?.replace(/_/g, ' ')}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Conf: {Math.round(investigation.cnn_confidence * 100)}%</p>
                  </div>

                  <div className="p-3 bg-teal-50/50 border border-teal-200 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-teal-600">GLRLM + XGB (Texture)</span>
                    <p className="text-xs font-bold text-slate-900 capitalize mt-1">
                      {investigation.xgb_prediction?.replace(/_/g, ' ')}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Conf: {Math.round(investigation.xgb_confidence * 100)}%</p>
                  </div>

                  <div className="p-3 bg-purple-50/50 border border-purple-200 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-purple-600">TrustGI Hybrid (Fused)</span>
                    <p className="text-xs font-bold text-purple-900 capitalize mt-1">
                      {investigation.hybrid_prediction?.replace(/_/g, ' ')}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Conf: {Math.round(investigation.hybrid_confidence * 100)}%</p>
                  </div>
                </div>

                {/* Multi-Dimensional Audit Findings */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="text-slate-400 text-[10px] uppercase font-semibold">Image Quality</span>
                    <p className="font-bold text-slate-800 mt-0.5">{investigation.image_quality}</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="text-slate-400 text-[10px] uppercase font-semibold">OOD Status</span>
                    <p className="font-bold text-slate-800 mt-0.5">{investigation.ood_status}</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="text-slate-400 text-[10px] uppercase font-semibold">Stability Score</span>
                    <p className="font-bold text-slate-800 mt-0.5">{investigation.prediction_stability}%</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="text-slate-400 text-[10px] uppercase font-semibold">Current State</span>
                    <p className="font-bold text-slate-800 mt-0.5">{investigation.status}</p>
                  </div>
                </div>

                {/* Structured Investigation Conclusion */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                  <strong className="text-slate-900 block font-semibold">Investigative Conclusion:</strong>
                  <p className="text-slate-600 leading-relaxed">{investigation.conclusion}</p>
                </div>

                {/* Success Banners */}
                {agreeSuccess && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>GREEN STATUS: Expert Verified Successfully. AI prediction confirmed without retraining requirement.</span>
                  </div>
                )}

                {evidenceSuccess && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-semibold flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600" />
                    <span>STATUS: PENDING ADJUDICATION. Supporting evidence recorded; original AI prediction preserved until authorized sign-off.</span>
                  </div>
                )}

                {/* 2 Scenarios: Agree with AI OR Disagree with AI */}
                <div className="pt-4 border-t border-slate-100 space-y-4">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Expert Adjudication Actions
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* SCENARIO 1: Expert Agrees with AI */}
                    <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-900">Scenario 1: Confirm AI Prediction</span>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        If the clinical presentation corresponds to the AI fused category ({investigation.hybrid_prediction?.replace(/_/g, ' ')}), record confirmation.
                      </p>
                      <input
                        type="text"
                        placeholder="Confirmation rationale (optional)..."
                        value={agreeNotes}
                        onChange={(e) => setAgreeNotes(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none"
                      />
                      <button
                        onClick={handleConfirmAgree}
                        disabled={confirmingAgree}
                        className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition-colors disabled:opacity-50"
                      >
                        {confirmingAgree ? 'Recording...' : 'Confirm Analysis (Expert Verified)'}
                      </button>
                    </div>

                    {/* SCENARIO 2: Expert Disagrees with AI */}
                    <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/40 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-rose-900">Scenario 2: Propose Correction</span>
                        <AlertTriangle className="w-4 h-4 text-rose-600" />
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        If the AI prediction is incorrect, provide required supporting rationale, reference evidence, and expert justification.
                      </p>
                      <button
                        onClick={() => setShowEvidenceModal(true)}
                        className="w-full py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs shadow-xs transition-colors"
                      >
                        File Disagreement & Attach Evidence &rarr;
                      </button>
                    </div>
                  </div>
                </div>

                {/* 8-Stage Adjudication Status Tracker */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Continuous Learning Adjudication Progress Tracker
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
                    {[
                      { step: 1, name: 'AI Analysis Completed', status: 'Completed' },
                      { step: 2, name: 'Expert Disagreement Submitted', status: evidenceSuccess ? 'Completed' : 'Pending' },
                      { step: 3, name: 'Evidence Validation', status: evidenceSuccess ? 'Validated' : 'Pending' },
                      { step: 4, name: 'Pending Adjudication', status: evidenceSuccess ? 'Active' : 'Pending' },
                      { step: 5, name: 'Adjudication Decision', status: 'Awaiting Auth' },
                      { step: 6, name: 'Annotation Verification', status: 'Pending' },
                      { step: 7, name: 'Learning Eligibility', status: 'Pending' },
                      { step: 8, name: 'Active Learning Retraining', status: 'Controlled Batch' },
                    ].map((s) => (
                      <div key={s.step} className="p-2 rounded-lg border border-slate-100 bg-slate-50 space-y-1">
                        <div className="flex items-center justify-between text-slate-400">
                          <span>Stage {s.step}</span>
                          <span className={`w-1.5 h-1.5 rounded-full ${s.status === 'Completed' || s.status === 'Validated' ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                        </div>
                        <p className="font-semibold text-slate-800 leading-tight">{s.name}</p>
                        <span className="text-[9px] text-slate-500 block">{s.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Evidence Submission Modal */}
      {showEvidenceModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Expert Disagreement & Supporting Evidence</h3>
                <p className="text-xs text-slate-500">Case ID: {selectedCaseId}</p>
              </div>
              <button
                onClick={() => setShowEvidenceModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitEvidence} className="space-y-3.5 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-400 text-[10px] block">AI Predicted Category:</span>
                  <strong className="text-slate-800 capitalize">{investigation?.hybrid_prediction?.replace(/_/g, ' ')}</strong>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block">Proposed Correct Category:</span>
                  <select
                    value={proposedCategory}
                    onChange={(e) => setProposedCategory(e.target.value)}
                    className="w-full text-xs font-semibold bg-white border border-slate-200 rounded p-1 capitalize"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Reason for Disagreement <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={2}
                  value={disagreementReason}
                  onChange={(e) => setDisagreementReason(e.target.value)}
                  placeholder="Detail endoscopic vascular/mucosal pattern that contradicts the AI classification..."
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Evidence Type</label>
                  <select
                    value={evidenceType}
                    onChange={(e) => setEvidenceType(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                  >
                    {evidenceTypes.map((et) => (
                      <option key={et} value={et}>{et}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Reviewer Confidence</label>
                  <select
                    value={reviewerConfidence}
                    onChange={(e) => setReviewerConfidence(parseFloat(e.target.value))}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                  >
                    <option value={0.99}>99% - Confirmed via Histopathology</option>
                    <option value={0.95}>95% - High Clinical Certainty</option>
                    <option value={0.85}>85% - Probable Diagnosis</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Upload Reference Document / Image Attachment
                </label>
                <input
                  type="file"
                  onChange={(e) => setEvidenceFile(e.target.files[0])}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">Accepted: PDF, PNG, JPG, TIFF, DOCX</span>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Additional Explanation & Comments</label>
                <input
                  type="text"
                  value={additionalExplanation}
                  onChange={(e) => setAdditionalExplanation(e.target.value)}
                  placeholder="Additional context for the adjudicating panel..."
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEvidenceModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEvidence}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm disabled:opacity-50"
                >
                  {submittingEvidence ? 'Validating & Submitting...' : 'Submit Evidence Dossier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
