import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LandingPage } from './pages/LandingPage';
import {
  AboutPage,
  DocumentationPage,
  FeaturesPage,
  HowItWorksPage,
  NotFoundPage,
  PrivacyPolicyPage,
  TermsOfServicePage,
} from './pages/PublicInfoPages';
import { ContactPage } from './pages/ContactPage';
import { SupportCenterPage } from './pages/SupportCenterPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardOverviewPage } from './pages/DashboardOverviewPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { CreateProjectPage } from './pages/CreateProjectPage';
import { ProjectDetailsPage } from './pages/ProjectDetailsPage';
import { EndpointManagementPage } from './pages/EndpointManagementPage';
import { EventLogsPage } from './pages/EventLogsPage';
import { EventInspectorPage } from './pages/EventInspectorPage';
import { DeliveryHistoryPage } from './pages/DeliveryHistoryPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { DeveloperPlaygroundPage } from './pages/DeveloperPlaygroundPage';
import { SystemStatusPage } from './pages/SystemStatusPage';
import { WorkspaceMembersPage } from './pages/WorkspaceMembersPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SupportTicketsPage } from './pages/SupportTicketsPage';
import { SupportAdminPage } from './pages/SupportAdminPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/features" element={<FeaturesPage />} />
                <Route path="/how-it-works" element={<HowItWorksPage />} />
                <Route path="/docs" element={<DocumentationPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/support" element={<SupportCenterPage />} />
                <Route path="/privacy" element={<PrivacyPolicyPage />} />
                <Route path="/terms" element={<TermsOfServicePage />} />
              </Route>

              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/onboarding" element={<OnboardingPage />} />
                  <Route path="/dashboard" element={<DashboardOverviewPage />} />
                  <Route path="/projects" element={<ProjectsPage />} />
                  <Route path="/projects/new" element={<CreateProjectPage />} />
                  <Route path="/projects/:id" element={<ProjectDetailsPage />} />
                  <Route path="/endpoints" element={<EndpointManagementPage />} />
                  <Route path="/events" element={<EventLogsPage />} />
                  <Route path="/events/:id" element={<EventInspectorPage />} />
                  <Route path="/deliveries" element={<DeliveryHistoryPage />} />
                  <Route path="/analytics" element={<AnalyticsPage />} />
                  <Route path="/playground" element={<DeveloperPlaygroundPage />} />
                  <Route path="/status" element={<SystemStatusPage />} />
                  <Route path="/team" element={<WorkspaceMembersPage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/tickets" element={<SupportTicketsPage />} />
                  <Route path="/admin/support" element={<SupportAdminPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>
              </Route>

              <Route element={<PublicLayout />}>
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
