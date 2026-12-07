import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FolderTree,
  HeartPulse,
  Cpu,
  GitBranch,
  ShieldAlert,
  GitCompare,
  TrendingDown,
  Layers,
  BarChart3,
  FileText,
  Settings,
  ChevronRight,
  ChevronDown,
  Menu,
  Stethoscope,
  ScanEye,
  SplitSquareVertical,
  Sliders,
  Database,
  FlaskConical,
  Bug,
  LineChart,
  UserCheck,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Sidebar({ collapsed, setCollapsed }) {
  const { user } = useAuth();
  const role = user?.role || 'Researcher';
  const location = useLocation();

  // Expandable sections state
  const [expandedSections, setExpandedSections] = useState({
    intelligence: true,
    experiments: true,
    reliability: false,
    models: false,
    datasets: false,
  });

  const toggleSection = (sec) => {
    setExpandedSections((prev) => ({ ...prev, [sec]: !prev[sec] }));
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-all ${
      isActive
        ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  const childNavLinkClass = ({ isActive }) =>
    `flex items-center gap-2 pl-7 pr-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
      isActive
        ? 'text-blue-600 bg-blue-50/80 font-semibold'
        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
    }`;

  const sectionHeaderClass =
    'flex items-center justify-between w-full px-3 py-2 text-xs font-semibold text-slate-700 rounded-lg hover:bg-slate-100 transition-colors';

  return (
    <aside
      className={`fixed top-0 left-0 z-40 h-screen transition-all duration-300 bg-white border-r border-slate-200 flex flex-col ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-slate-200">
        <NavLink to="/dashboard" className="flex items-center gap-3 overflow-hidden">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-md shadow-blue-500/20 shrink-0">
            <Stethoscope className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-slate-900 tracking-tight text-lg">TrustGI</span>
                <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-blue-100 text-blue-700 rounded">
                  {role === 'Administrator' ? 'ADMIN' : role === 'Expert Reviewer' ? 'EXPERT' : 'RESEARCH'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium">Endoscopic Intelligence</p>
            </div>
          )}
        </NavLink>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {collapsed ? <ChevronRight className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Role Badge */}
      {!collapsed && (
        <div className="px-4 py-2 bg-slate-50 border-b border-slate-100">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Active Workspace</span>
          <p className="text-xs font-bold text-slate-800">{role}</p>
        </div>
      )}

      {/* Navigation Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {/* Universal: Overview */}
        <NavLink to="/dashboard" className={navLinkClass} title="Overview Dashboard">
          <LayoutDashboard className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Overview</span>}
        </NavLink>

        {/* ----------------- ADMINISTRATOR ROLE ----------------- */}
        {role === 'Administrator' && (
          <>
            <NavLink to="/users" className={navLinkClass} title="User Management">
              <Users className="w-4 h-4 shrink-0" />
              {!collapsed && <span>User Management</span>}
            </NavLink>

            {/* Dataset Management Unified Workspace */}
            <NavLink to="/datasets/management" className={navLinkClass} title="Dataset Management">
              <FolderTree className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Dataset Management</span>}
            </NavLink>

            {/* Models Expandable */}
            <div>
              <button
                onClick={() => toggleSection('models')}
                className={sectionHeaderClass}
                title="Model Management"
              >
                <div className="flex items-center gap-2.5">
                  <Cpu className="w-4 h-4 text-slate-500 shrink-0" />
                  {!collapsed && <span>Model Management</span>}
                </div>
                {!collapsed && (
                  expandedSections.models ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
              {expandedSections.models && !collapsed && (
                <div className="space-y-0.5 mt-0.5">
                  <NavLink to="/models/versions" className={childNavLinkClass}>
                    <span>Model Lineage & Versions</span>
                  </NavLink>
                  <NavLink to="/models/drift" className={childNavLinkClass}>
                    <span>Model Drift Monitoring</span>
                  </NavLink>
                  <NavLink to="/experiments/evaluation" className={childNavLinkClass}>
                    <span>Model Evaluation</span>
                  </NavLink>
                </div>
              )}
            </div>

            <NavLink to="/reliability/disagreements" className={navLinkClass} title="Adjudication Management">
              <GitCompare className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Adjudication Management</span>}
            </NavLink>

            <NavLink to="/reports" className={navLinkClass} title="System Analytics & Audit Logs">
              <BarChart3 className="w-4 h-4 shrink-0" />
              {!collapsed && <span>System Analytics</span>}
            </NavLink>

            <NavLink to="/settings" className={navLinkClass} title="Settings">
              <Settings className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Settings</span>}
            </NavLink>
          </>
        )}

        {/* ----------------- EXPERT REVIEWER ROLE ----------------- */}
        {role === 'Expert Reviewer' && (
          <>
            <NavLink to="/cases" className={navLinkClass} title="Review Queue & Case Investigation">
              <Clock className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Review Queue</span>}
            </NavLink>

            {/* IMAGE INTELLIGENCE Expandable Parent */}
            <div>
              <button
                onClick={() => toggleSection('intelligence')}
                className={sectionHeaderClass}
                title="Image Intelligence"
              >
                <div className="flex items-center gap-2.5">
                  <ScanEye className="w-4 h-4 text-blue-600 shrink-0" />
                  {!collapsed && <span>Image Intelligence</span>}
                </div>
                {!collapsed && (
                  expandedSections.intelligence ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
              {expandedSections.intelligence && !collapsed && (
                <div className="space-y-0.5 mt-0.5">
                  <NavLink to="/intelligence/studio" className={childNavLinkClass}>
                    <span>Single Image Analysis</span>
                  </NavLink>
                  <NavLink to="/intelligence/compare" className={childNavLinkClass}>
                    <span>Comparison Studio</span>
                  </NavLink>
                </div>
              )}
            </div>

            <NavLink to="/reliability/pattern-memory" className={navLinkClass} title="GI Pattern Memory">
              <Database className="w-4 h-4 shrink-0" />
              {!collapsed && <span>GI Pattern Memory</span>}
            </NavLink>

            <NavLink to="/reliability/blind-spot" className={navLinkClass} title="Blind-Spot Detection">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Blind-Spot Detection</span>}
            </NavLink>

            <NavLink to="/reliability/disagreements" className={navLinkClass} title="Disagreement Investigation">
              <GitCompare className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Disagreement Investigation</span>}
            </NavLink>

            <NavLink to="/reliability/counterfactuals" className={navLinkClass} title="Counterfactual Analysis">
              <Sliders className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Counterfactual Analysis</span>}
            </NavLink>

            <NavLink to="/learning/queue" className={navLinkClass} title="Annotation History">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Annotation History</span>}
            </NavLink>

            <NavLink to="/reports" className={navLinkClass} title="Review Reports">
              <FileText className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Review Reports</span>}
            </NavLink>

            <NavLink to="/settings" className={navLinkClass} title="Profile Settings">
              <Settings className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Profile Settings</span>}
            </NavLink>
          </>
        )}

        {/* ----------------- RESEARCHER ROLE ----------------- */}
        {role === 'Researcher' && (
          <>
            {/* IMAGE INTELLIGENCE Expandable Parent */}
            <div>
              <button
                onClick={() => toggleSection('intelligence')}
                className={sectionHeaderClass}
                title="Image Intelligence"
              >
                <div className="flex items-center gap-2.5">
                  <ScanEye className="w-4 h-4 text-blue-600 shrink-0" />
                  {!collapsed && <span>Image Intelligence</span>}
                </div>
                {!collapsed && (
                  expandedSections.intelligence ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
              {expandedSections.intelligence && !collapsed && (
                <div className="space-y-0.5 mt-0.5">
                  <NavLink to="/intelligence/studio" className={childNavLinkClass}>
                    <span>Single Image Analysis</span>
                  </NavLink>
                  <NavLink to="/intelligence/batch" className={childNavLinkClass}>
                    <span>Batch Analysis</span>
                  </NavLink>
                  <NavLink to="/intelligence/compare" className={childNavLinkClass}>
                    <span>Comparison Studio</span>
                  </NavLink>
                </div>
              )}
            </div>

            {/* AI Reliability Expandable */}
            <div>
              <button
                onClick={() => toggleSection('reliability')}
                className={sectionHeaderClass}
                title="AI Reliability"
              >
                <div className="flex items-center gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-teal-600 shrink-0" />
                  {!collapsed && <span>AI Reliability</span>}
                </div>
                {!collapsed && (
                  expandedSections.reliability ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
              {expandedSections.reliability && !collapsed && (
                <div className="space-y-0.5 mt-0.5">
                  <NavLink to="/reliability/counterfactuals" className={childNavLinkClass}>
                    <span>Counterfactual Analysis</span>
                  </NavLink>
                  <NavLink to="/reliability/pattern-memory" className={childNavLinkClass}>
                    <span>GI Pattern Memory</span>
                  </NavLink>
                  <NavLink to="/reliability/blind-spot" className={childNavLinkClass}>
                    <span>Blind-Spot Detection</span>
                  </NavLink>
                  <NavLink to="/reliability/disagreements" className={childNavLinkClass}>
                    <span>Disagreement Investigator</span>
                  </NavLink>
                </div>
              )}
            </div>

            {/* Experiment Center Expandable */}
            <div>
              <button
                onClick={() => toggleSection('experiments')}
                className={sectionHeaderClass}
                title="Experiment Center"
              >
                <div className="flex items-center gap-2.5">
                  <FlaskConical className="w-4 h-4 text-purple-600 shrink-0" />
                  {!collapsed && <span>Experiment Center</span>}
                </div>
                {!collapsed && (
                  expandedSections.experiments ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
              {expandedSections.experiments && !collapsed && (
                <div className="space-y-0.5 mt-0.5">
                  <NavLink to="/experiments/robustness" className={childNavLinkClass}>
                    <span>Robustness Testing</span>
                  </NavLink>
                  <NavLink to="/experiments/failures" className={childNavLinkClass}>
                    <span>Failure Analysis</span>
                  </NavLink>
                  <NavLink to="/experiments/evaluation" className={childNavLinkClass}>
                    <span>Model Evaluation</span>
                  </NavLink>
                </div>
              )}
            </div>

            {/* Dataset Management Unified Workspace */}
            <NavLink to="/datasets/management" className={navLinkClass} title="Dataset Management">
              <FolderTree className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Dataset Management</span>}
            </NavLink>

            <NavLink to="/models/versions" className={navLinkClass} title="Model Comparison">
              <Cpu className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Model Comparison</span>}
            </NavLink>

            <NavLink to="/reports" className={navLinkClass} title="Reports & Analytics">
              <BarChart3 className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Reports & Analytics</span>}
            </NavLink>
          </>
        )}
      </div>
    </aside>
  );
}
