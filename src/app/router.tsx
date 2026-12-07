import {AdminHub,AdminOverview} from '@/features/admin/AdminHub';
import {AdminAnnouncementsPage,AdminAuditPage,AdminFeedbackPage} from '@/features/admin/AdminRecords';
import {LocalPage} from '@/features/local/LocalPage';
import { createBrowserRouter, type RouteObject } from 'react-router';
import { ErrorFallback } from '@/components/common/ErrorFallback';
import { AdminRoute } from '@/features/admin/AdminRoute';
import { StaffRoute } from '@/features/admin/StaffRoute';
import { GovServicesPage } from '@/features/govservices/GovServicesPage';
import { ServiceDetailPage } from '@/features/govservices/ServiceDetailPage';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage';
import { SignInPage } from '@/features/auth/SignInPage';
import { SignUpPage } from '@/features/auth/SignUpPage';
import { EmergencyPage } from '@/features/emergency/EmergencyPage';
import { ContactPage } from '@/features/feedback/ContactPage';
import { HomePage } from '@/features/home/HomePage';
import { AboutPage } from '@/features/pages/AboutPage';
import { AssignmentsPage } from '@/features/student/AssignmentsPage';
import { CalculatorsPage } from '@/features/student/CalculatorsPage';
import { ExamsPage } from '@/features/student/ExamsPage';
import { NotesPage } from '@/features/student/NotesPage';
import { ProgressPage } from '@/features/student/ProgressPage';
import { StudentHome } from '@/features/student/StudentHome';
import { StudentLayout } from '@/features/student/StudentLayout';
import { SubjectsPage } from '@/features/student/SubjectsPage';
import { TimetablePage } from '@/features/student/TimetablePage';
import { WorkspaceProvider } from '@/features/student/workspace';
import { FarmerPage } from '@/features/farmers/FarmerPage';
import { ArticlePage } from '@/features/pages/DetailPages';
import { ServicesPage } from '@/features/pages/ServicesPage';
import { SafetyPage } from '@/features/safety/SafetyPage';
import { SearchPage } from '@/features/search/SearchPage';
import { CalculatorPage } from '@/features/tools/CalculatorPage';
import { ToolsPage } from '@/features/tools/ToolsPage';
import { ProfilePage } from '@/features/profile/ProfilePage';
import { AppLayout } from './AppLayout';
import { NotFoundPage } from './pages';

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    errorElement: <ErrorFallback />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'services', element: <ServicesPage /> },
      { path: 'services/:serviceId', element: <ServiceDetailPage /> },
      { path: 'articles/:slug', element: <ArticlePage /> },
      { path: 'government', element: <GovServicesPage /> },
      {
        path: 'students',
        element: <StudentLayout />,
        children: [
          { index: true, element: <StudentHome /> },
          { path: 'calculators', element: <CalculatorsPage /> },
          {
            element: <ProtectedRoute />,
            children: [{
              element: <WorkspaceProvider />,
              children: [
                { path: 'timetable', element: <TimetablePage /> },
                { path: 'assignments', element: <AssignmentsPage /> },
                { path: 'exams', element: <ExamsPage /> },
                { path: 'subjects', element: <SubjectsPage /> },
                { path: 'notes', element: <NotesPage /> },
                { path: 'progress', element: <ProgressPage /> },
              ],
            }],
          },
        ],
      },
      { path: 'farmers', element: <FarmerPage /> },
      { path: 'tools', element: <ToolsPage /> },
      { path: 'tools/:toolId', element: <CalculatorPage /> },
      { path: 'digital-safety', element: <SafetyPage /> },
      { path: 'local-help', element: <LocalPage /> },
      { path: 'emergency', element: <EmergencyPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'contact', element: <ContactPage /> },
      { path: 'search', element: <SearchPage /> },
      { path: 'sign-in', element: <SignInPage /> },
      { path: 'sign-up', element: <SignUpPage /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
      { path: 'reset-password', element: <ResetPasswordPage /> },
      {
        element: <ProtectedRoute />,
        children: [
          { path: 'documents', lazy: async () => ({ Component: (await import('@/features/documents/DocumentsPage')).DocumentsPage }) },
          { path: 'money', lazy: async () => ({ Component: (await import('@/features/money/MoneyPage')).MoneyPage }) },
          { path: 'notifications', lazy: async () => ({ Component: (await import('@/features/notifications/NotificationsPage')).NotificationsPage }) },
          { path: 'dashboard', lazy: async () => ({ Component: (await import('@/features/dashboard/DashboardPage')).DashboardPage }) },
          { path: 'profile', element: <ProfilePage /> },
          { element: <StaffRoute />, children: [{ path: 'admin', element: <AdminHub />, children: [
            { index: true, element: <AdminOverview /> },
            { path: 'services', lazy: async () => ({ Component: (await import('@/features/admin/services/AdminServicesPage')).AdminServicesPage }) },
            { path: 'services/new', lazy: async () => ({ Component: (await import('@/features/admin/services/ServiceEditorPage')).ServiceEditorPage }) },
            { path: 'services/:serviceId', lazy: async () => ({ Component: (await import('@/features/admin/services/ServiceEditorPage')).ServiceEditorPage }) },
            { path: 'feedback', element: <AdminFeedbackPage /> },
            { element: <AdminRoute />, children: [
              { path: 'users', lazy: async () => ({ Component: (await import('@/features/admin/AdminUsersPage')).AdminUsersPage }) },
              { path: 'announcements', element: <AdminAnnouncementsPage /> },
              { path: 'audit', element: <AdminAuditPage /> },
              { path: 'farmers', lazy: async () => ({ Component: (await import('@/features/farmers/AdminFarmerPage')).AdminFarmerPage }) },
              { path: 'safety', lazy: async () => ({ Component: (await import('@/features/safety/AdminSafetyPage')).AdminSafetyPage }) },
              { path: 'emergency', lazy: async () => ({ Component: (await import('@/features/emergency/AdminEmergencyPage')).AdminEmergencyPage }) },
              { path: 'local-help', lazy: async () => ({ Component: (await import('@/features/local/AdminLocalPage')).AdminLocalPage }) },
            ] },
          ] }] },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
