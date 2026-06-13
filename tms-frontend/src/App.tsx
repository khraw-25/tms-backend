import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { useEffect } from 'react'
import { AuthProvider } from './context/AuthContext'
import { WorkspaceProvider } from './context/WorkspaceContext'
import { ToastProvider } from './context/ToastContext'
import { NetworkProvider, useNetwork, bindNetworkReporters } from './context/NetworkContext'
import { ThemeProvider } from './context/ThemeContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AppShell } from './components/layout/AppShell'

import { AuthLayout } from './pages/auth/AuthLayout'
import { LoginPage } from './pages/auth/LoginPage'
import { RegisterPage } from './pages/auth/RegisterPage'
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage'
import { TwoFactorPage } from './pages/auth/TwoFactorPage'
import { VerifyEmailPage } from './pages/auth/VerifyEmailPage'

import { HomePage } from './pages/HomePage'
import { OrganizationsPage } from './pages/organizations/OrganizationsPage'
import { OrgSettingsPage } from './pages/organizations/OrgSettingsPage'
import { ProjectsPage } from './pages/projects/ProjectsPage'
import { ProjectSettingsPage } from './pages/projects/ProjectSettingsPage'
import { BoardPage } from './pages/board/BoardPage'
import { TaskListPage } from './pages/board/TaskListPage'
import { TimelinePage } from './pages/board/TimelinePage'
import { CalendarPage } from './pages/calendar/CalendarPage'
import { ReportsPage } from './pages/reports/ReportsPage'
import { NotificationsPage } from './pages/notifications/NotificationsPage'
import { ProfilePage } from './pages/profile/ProfilePage'
import { MembersPage } from './pages/members/MembersPage'
import { ActivityPage } from './pages/activity/ActivityPage'

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <NetworkProvider>
          <NetworkBinder />
          <ToastProvider>
            <AuthProvider>
          <Routes>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/two-factor" element={<TwoFactorPage />} />
            </Route>

            <Route
              path="/verify-email"
              element={
                <ProtectedRoute requireVerified={false}>
                  <AuthLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<VerifyEmailPage />} />
            </Route>

            <Route
              element={
                <ProtectedRoute>
                  <WorkspaceProvider>
                    <AppShell />
                  </WorkspaceProvider>
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<HomePage />} />
              <Route path="/organizations" element={<OrganizationsPage />} />
              <Route path="/organizations/:organizationId/settings" element={<OrgSettingsPage />} />
              <Route path="/organizations/:organizationId/projects" element={<ProjectsPage />} />
              <Route path="/organizations/:organizationId/projects/:projectId/board" element={<BoardPage />} />
              <Route path="/organizations/:organizationId/projects/:projectId/list" element={<TaskListPage />} />
              <Route path="/organizations/:organizationId/projects/:projectId/timeline" element={<TimelinePage />} />
              <Route path="/organizations/:organizationId/projects/:projectId/settings" element={<ProjectSettingsPage />} />
              <Route path="/organizations/:organizationId/members" element={<MembersPage />} />
              <Route path="/organizations/:organizationId/activity" element={<ActivityPage />} />
              <Route path="/organizations/:organizationId/calendar" element={<CalendarPage />} />
              <Route path="/organizations/:organizationId/reports" element={<ReportsPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
          </ToastProvider>
        </NetworkProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}

/** Bridges the API client's module-level callbacks to the NetworkProvider state. */
function NetworkBinder() {
  const { reportNetworkError, reportNetworkOk } = useNetwork()
  useEffect(() => {
    bindNetworkReporters(reportNetworkError, reportNetworkOk)
  }, [reportNetworkError, reportNetworkOk])
  return null
}
