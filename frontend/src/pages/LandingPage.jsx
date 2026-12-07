import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Stethoscope,
  ScanEye,
  ShieldAlert,
  GitCompare,
  Database,
  FlaskConical,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Activity,
  Cpu,
  FileCheck
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F7F9FC] text-slate-800">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-slate-900 tracking-tight text-lg">TrustGI</span>
              <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-blue-100 text-blue-700 rounded">
                Research v1.2
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <NavLink
              to="/login"
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-2 transition-colors"
            >
              Sign In
            </NavLink>
            <NavLink
              to="/dashboard"
              className="text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg shadow-sm shadow-blue-500/20 flex items-center gap-1.5 transition-all"
            >
              <span>Explore Platform</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </NavLink>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-6 max-w-5xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-medium mb-6">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Next-Generation Endoscopic AI Research Platform</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
          Beyond Prediction. <br />
          <span className="bg-gradient-to-r from-blue-600 to-teal-600 bg-clip-text text-transparent">
            Towards Trustworthy Medical AI.
          </span>
        </h1>

        <p className="mt-6 text-base sm:text-lg text-slate-600 max-w-3xl mx-auto leading-relaxed">
          An intelligent gastrointestinal endoscopic image analysis platform that investigates prediction reliability, identifies unfamiliar images, retrieves similar reference cases, explains model behaviour, detects classification failures, and supports continuous learning through expert-verified annotations.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <NavLink
            to="/dashboard"
            className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-md shadow-blue-500/20 flex items-center gap-2 transition-all"
          >
            <span>Launch Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </NavLink>
          <NavLink
            to="/intelligence/studio"
            className="px-6 py-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold shadow-sm transition-all"
          >
            <span>Open Intelligence Studio</span>
          </NavLink>
        </div>

        {/* Regulatory Advisory */}
        <div className="mt-12 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-3 text-left max-w-2xl mx-auto">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <strong className="font-semibold">Academic Decision-Support Prototype:</strong> TrustGI is an academic research platform and is not clinically certified. Predictions should never be presented as confirmed medical diagnoses.
          </div>
        </div>
      </section>

      {/* Advanced Capabilities Grid */}
      <section className="py-16 px-6 max-w-7xl mx-auto border-t border-slate-200">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Engineered for Transparency & Clinical Rigor
          </h2>
          <p className="mt-2 text-sm text-slate-500 max-w-xl mx-auto">
            Traditional AI outputs single labels without explanation. TrustGI audits every prediction across six investigative dimensions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
              <ScanEye className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Image Intelligence & Grad-CAM</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Combines deep CNN spatial features (ResNet50) with GLRLM run-length texture matrices and XGBoost in an adaptive late-fusion architecture with real-time Grad-CAM heatmaps.
            </p>
          </div>

          {/* Card 2 */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">GI Blind-Spot Detector</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Embedding-distance OOD detection identifies when an endoscopic view deviates from the model's training distribution, preventing overconfident misclassifications on unfamiliar tissue.
            </p>
          </div>

          {/* Card 3 */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-4">
              <Database className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">GI Pattern Memory</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Case-based reasoning retrieves top visually and semantically similar reference cases with verified pathology labels, highlighting consensus or disagreement.
            </p>
          </div>

          {/* Card 4 */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
              <GitCompare className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Disagreement Investigator</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Automatically flags cases where CNN deep features and GLRLM mucosal texture models diverge, analyzing Jensen-Shannon divergence, image quality, and retrieved cases.
            </p>
          </div>

          {/* Card 5 */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4">
              <FlaskConical className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">TrustGI Experiment Engine</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Automated stress-testing against controlled corruptions (blur, noise, brightness, contrast) across five severity levels, tracking degradation curves and confusion matrices.
            </p>
          </div>

          {/* Card 6 */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Continuous Active Learning</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Uncertainty and diversity sampling prioritize the most informative cases for gastroenterologist review, enabling verified active retraining with rollback safeguards.
            </p>
          </div>
        </div>
      </section>

      {/* Technology Stack Footer */}
      <section className="py-12 px-6 bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-blue-400" />
                <span className="font-bold text-lg">TrustGI Academic Research Prototype</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Full-stack intelligent GI endoscopy analysis, active learning and failure analysis framework.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-300">PyTorch</span>
              <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-300">ResNet-50</span>
              <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-300">GLRLM Texture</span>
              <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-300">XGBoost</span>
              <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-300">MongoDB</span>
              <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-300">Flask REST</span>
              <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-300">React + Vite</span>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 text-center mt-6">
            TrustGI is intended for clinical AI research, decision support study, and model robustness benchmarking. Strictly not for autonomous diagnostic execution.
          </p>
        </div>
      </section>
    </div>
  );
}
