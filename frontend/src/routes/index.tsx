import React, { Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { PublicRoute } from './PublicRoute';
import { ProtectedRoute } from './ProtectedRoute';
import { MainLayout } from '../components/layout/MainLayout';
import { PageSkeleton } from '../components/common/PageSkeleton';
import { NotFound } from './NotFound';

// Lazy load route pages
const Login = React.lazy(() =>
  import('../features/auth/components/Login').then((m) => ({ default: m.Login }))
);
const Register = React.lazy(() =>
  import('../features/auth/components/Register').then((m) => ({ default: m.Register }))
);
const Dashboard = React.lazy(() =>
  import('../features/dashboard/components/Dashboard').then((m) => ({ default: m.Dashboard }))
);
const FormsList = React.lazy(() =>
  import('../features/forms/components/FormsList').then((m) => ({ default: m.FormsList }))
);
const SubmissionsPage = React.lazy(() =>
  import('../features/submissions/components/SubmissionsPage').then((m) => ({ default: m.SubmissionsPage }))
);
const SubmissionDetailPage = React.lazy(() =>
  import('../features/submissions/components/SubmissionDetailPage').then((m) => ({ default: m.SubmissionDetailPage }))
);
const TasksPage = React.lazy(() =>
  import('../features/tasks/components/TasksPage').then((m) => ({ default: m.TasksPage }))
);
const TaskDetailPage = React.lazy(() =>
  import('../features/tasks/components/TaskDetailPage').then((m) => ({ default: m.TaskDetailPage }))
);
const Settings = React.lazy(() =>
  import('../features/settings/components/Settings').then((m) => ({ default: m.Settings }))
);
const AuditLogsPage = React.lazy(() =>
  import('../features/audit-logs/components/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage }))
);
const BuilderWorkspace = React.lazy(() =>
  import('../features/form-builder/components/BuilderWorkspace').then((m) => ({ default: m.BuilderWorkspace }))
);
const PublicFormPage = React.lazy(() =>
  import('../features/public-forms/components/PublicFormPage').then((m) => ({ default: m.PublicFormPage }))
);

export const AppRoutes: React.FC = () => {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Routes>
        {/* Open Public Forms (anonymous) */}
        <Route path="/public-form/:slug" element={
          <Suspense fallback={<PageSkeleton />}>
            <PublicFormPage />
          </Suspense>
        } />
        <Route path="/public/forms/:slug" element={
          <Suspense fallback={<PageSkeleton />}>
            <PublicFormPage />
          </Suspense>
        } />

        {/* Public Routes */}
        <Route element={<PublicRoute />}>
          <Route path="/login" element={
            <Suspense fallback={<PageSkeleton />}>
              <Login />
            </Suspense>
          } />
          <Route path="/register" element={
            <Suspense fallback={<PageSkeleton />}>
              <Register />
            </Suspense>
          } />
        </Route>

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={
              <Suspense fallback={<PageSkeleton />}>
                <Dashboard />
              </Suspense>
            } />
            <Route path="/forms" element={
              <Suspense fallback={<PageSkeleton />}>
                <FormsList />
              </Suspense>
            } />
            <Route path="/submissions" element={
              <Suspense fallback={<PageSkeleton />}>
                <SubmissionsPage />
              </Suspense>
            } />
            <Route path="/submissions/:id" element={
              <Suspense fallback={<PageSkeleton />}>
                <SubmissionDetailPage />
              </Suspense>
            } />
            <Route path="/tasks" element={
              <Suspense fallback={<PageSkeleton />}>
                <TasksPage />
              </Suspense>
            } />
            <Route path="/tasks/:id" element={
              <Suspense fallback={<PageSkeleton />}>
                <TaskDetailPage />
              </Suspense>
            } />
            <Route path="/audit-logs" element={
              <Suspense fallback={<PageSkeleton />}>
                <AuditLogsPage />
              </Suspense>
            } />
            <Route path="/settings" element={
              <Suspense fallback={<PageSkeleton />}>
                <Settings />
              </Suspense>
            } />
          </Route>
          <Route path="/forms/:id/builder" element={
            <Suspense fallback={<PageSkeleton />}>
              <BuilderWorkspace />
            </Suspense>
          } />
          <Route path="/forms/:id/workflow" element={<Navigate to="../builder?step=workflow" replace />} />
        </Route>

        {/* 404 Fallback */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};
export default AppRoutes;
