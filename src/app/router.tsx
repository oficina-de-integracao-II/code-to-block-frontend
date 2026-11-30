import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { ToastProvider } from '../components/ui/ToastProvider';
import { AdminFunctionsPage } from '../features/admin/AdminFunctionsPage';
import { AdminRoute } from '../features/auth/AdminRoute';
import { AuthProvider } from '../features/auth/AuthProvider';
import { LoginPage } from '../features/auth/LoginPage';
import { ProtectedRoute } from '../features/auth/ProtectedRoute';
import { PublicOnlyRoute } from '../features/auth/PublicOnlyRoute';
import { RegisterPage } from '../features/auth/RegisterPage';
import { EditorProvider } from '../features/editor/EditorProvider';
import { FunctionsProvider } from '../features/functions/FunctionsProvider';
import { ProjectProvider } from '../features/projects/ProjectProvider';

function WorkspacePage() {
  return <p>Bem-vindo ao editor!</p>;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <LoginPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicOnlyRoute>
                  <RegisterPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <FunctionsProvider>
                    <EditorProvider>
                      <ProjectProvider>
                        <AppLayout />
                      </ProjectProvider>
                    </EditorProvider>
                  </FunctionsProvider>
                </ProtectedRoute>
              }
            >
              <Route index element={<WorkspacePage />} />
            </Route>
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <FunctionsProvider>
                      <AdminFunctionsPage />
                    </FunctionsProvider>
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/app" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}