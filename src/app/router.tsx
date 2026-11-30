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
                {/* Os avisos ficam dentro da área logada: saem junto com a sessão,
                    em vez de aparecer na tela de login. */}
                <ToastProvider>
                  <FunctionsProvider>
                    <EditorProvider>
                      <ProjectProvider>
                        <AppLayout />
                      </ProjectProvider>
                    </EditorProvider>
                  </FunctionsProvider>
                </ToastProvider>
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
                  <ToastProvider>
                    <FunctionsProvider>
                      <AdminFunctionsPage />
                    </FunctionsProvider>
                  </ToastProvider>
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
