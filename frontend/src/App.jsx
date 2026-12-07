import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import AppLayout from './components/layout/AppLayout';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';

import StudioPage from './pages/intelligence/StudioPage';
import BatchPage from './pages/intelligence/BatchPage';
import CompareStudioPage from './pages/intelligence/CompareStudioPage';

import CounterfactualPage from './pages/reliability/CounterfactualPage';
import PatternMemoryPage from './pages/reliability/PatternMemoryPage';
import BlindSpotPage from './pages/reliability/BlindSpotPage';
import DisagreementsPage from './pages/reliability/DisagreementsPage';

import RobustnessPage from './pages/experiments/RobustnessPage';
import FailuresPage from './pages/experiments/FailuresPage';

import ActiveLearningPage from './pages/learning/ActiveLearningPage';
import DatasetManagementPage from './pages/datasets/DatasetManagementPage';
import DatasetHealthPage from './pages/datasets/DatasetHealthPage';
import ModelVersionsPage from './pages/models/ModelVersionsPage';
import ModelDriftPage from './pages/models/ModelDriftPage';

import CasesPage from './pages/cases/CasesPage';
import CaseTimelinePage from './pages/cases/CaseTimelinePage';
import ReportsPage from './pages/reports/ReportsPage';
import SettingsPage from './pages/settings/SettingsPage';
import UserManagementPage from './pages/settings/UserManagementPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public / Landing */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Authenticated Application with AppLayout */}
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />

            {/* Image Intelligence */}
            <Route path="/intelligence/studio" element={<StudioPage />} />
            <Route path="/intelligence/batch" element={<BatchPage />} />
            <Route path="/intelligence/compare" element={<CompareStudioPage />} />

            {/* AI Reliability */}
            <Route path="/reliability/assessment" element={<StudioPage />} />
            <Route path="/reliability/counterfactuals" element={<CounterfactualPage />} />
            <Route path="/reliability/pattern-memory" element={<PatternMemoryPage />} />
            <Route path="/reliability/blind-spot" element={<BlindSpotPage />} />
            <Route path="/reliability/disagreements" element={<DisagreementsPage />} />

            {/* Experiment Center */}
            <Route path="/experiments/robustness" element={<RobustnessPage />} />
            <Route path="/experiments/failures" element={<FailuresPage />} />
            <Route path="/experiments/evaluation" element={<RobustnessPage />} />

            {/* Learning Center */}
            <Route path="/learning/queue" element={<ActiveLearningPage />} />
            <Route path="/learning/expert-review" element={<ActiveLearningPage />} />
            <Route path="/learning/retraining" element={<ActiveLearningPage />} />

            {/* Datasets Workspace */}
            <Route path="/datasets/management" element={<DatasetManagementPage />} />
            <Route path="/datasets/overview" element={<Navigate to="/datasets/management" replace />} />
            <Route path="/datasets/health" element={<Navigate to="/datasets/management" replace />} />
            <Route path="/datasets/categories" element={<PatternMemoryPage />} />

            {/* Models */}
            <Route path="/models/versions" element={<ModelVersionsPage />} />
            <Route path="/models/drift" element={<ModelDriftPage />} />

            {/* Cases */}
            <Route path="/cases" element={<CasesPage />} />
            <Route path="/cases/timeline" element={<CaseTimelinePage />} />

            {/* Reports & Settings */}
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/users" element={<UserManagementPage />} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
