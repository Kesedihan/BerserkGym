import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ADMIN_NAV, ATHLETE_NAV, Shell } from './components/layout/Shell';
import { Spinner } from './components/ui';
import { useAuth } from './lib/auth-store';
import { isNative, registerPush } from './lib/native';
import { PwaManager } from './components/PwaManager';
import type { Role } from './types/api';

// Autenticación
const WelcomePage = lazy(() => import('./features/auth/WelcomePage'));
const LoginPage = lazy(() => import('./features/auth/LoginPage'));
const RegisterPage = lazy(() => import('./features/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./features/auth/ForgotPasswordPage'));
// Atleta
const HomePage = lazy(() => import('./features/home/HomePage'));
const QrPassPage = lazy(() => import('./features/home/QrPassPage'));
const TrainingPage = lazy(() => import('./features/training/TrainingPage'));
const RoutineDetailPage = lazy(() => import('./features/training/RoutineDetailPage'));
const RoutineEditorPage = lazy(() => import('./features/training/RoutineEditorPage'));
const WorkoutSessionPage = lazy(() => import('./features/training/WorkoutSessionPage'));
const RanksPage = lazy(() => import('./features/ranks/RanksPage'));
const CommunityPage = lazy(() => import('./features/community/CommunityPage'));
const ChallengeDetailPage = lazy(() => import('./features/community/ChallengeDetailPage'));
const ProfilePage = lazy(() => import('./features/profile/ProfilePage'));
// Administración
const DashboardPage = lazy(() => import('./features/admin/DashboardPage'));
const UsersPage = lazy(() => import('./features/admin/UsersPage'));
const UserDetailPage = lazy(() => import('./features/admin/UserDetailPage'));
const RenewalSuccessPage = lazy(() => import('./features/admin/RenewalSuccessPage'));
const AccessPage = lazy(() => import('./features/admin/AccessPage'));
const AccessResultPage = lazy(() => import('./features/admin/AccessResultPage'));
const AdminRoutinesPage = lazy(() => import('./features/admin/AdminRoutinesPage'));
const AdminRoutineEditorPage = lazy(() => import('./features/admin/AdminRoutineEditorPage'));
const EquipmentPage = lazy(() => import('./features/admin/EquipmentPage'));
const ExercisesAdminPage = lazy(() => import('./features/admin/ExercisesAdminPage'));
const AdminSettingsPage = lazy(() => import('./features/admin/AdminSettingsPage'));

function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { accessToken, user } = useAuth();
  const location = useLocation();
  if (!accessToken || !user) return <Navigate to="/welcome" replace state={{ from: location.pathname }} />;
  if (user.role !== role) return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/'} replace />;
  return <>{children}</>;
}

function GuestOnly({ children }: { children: ReactNode }) {
  const user = useAuth((s) => s.user);
  if (user) return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/'} replace />;
  return <>{children}</>;
}

export function App() {
  const userId = useAuth((s) => s.user?.id);
  useEffect(() => {
    if (userId) registerPush();
  }, [userId]);

  return (
    <BrowserRouter>
      <Suspense fallback={<Spinner className="min-h-dvh" />}>
        <Routes>
          <Route path="/welcome" element={<GuestOnly><WelcomePage /></GuestOnly>} />
          <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
          <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ForgotPasswordPage />} />

          <Route element={<RequireRole role="USER"><Shell nav={ATHLETE_NAV} /></RequireRole>}>
            <Route index element={<HomePage />} />
            <Route path="pass" element={<QrPassPage />} />
            <Route path="train" element={<TrainingPage />} />
            <Route path="train/routines/new" element={<RoutineEditorPage />} />
            <Route path="train/routines/:id" element={<RoutineDetailPage />} />
            <Route path="train/routines/:id/edit" element={<RoutineEditorPage />} />
            <Route path="train/session" element={<WorkoutSessionPage />} />
            <Route path="ranks" element={<RanksPage />} />
            <Route path="community" element={<CommunityPage />} />
            <Route path="community/challenges/:id" element={<ChallengeDetailPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>

          <Route path="admin" element={<RequireRole role="ADMIN"><Shell nav={ADMIN_NAV} /></RequireRole>}>
            <Route index element={<DashboardPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="users/:id" element={<UserDetailPage />} />
            <Route path="users/:id/renewed" element={<RenewalSuccessPage />} />
            <Route path="access" element={<AccessPage />} />
            <Route path="access/result" element={<AccessResultPage />} />
            <Route path="routines" element={<AdminRoutinesPage />} />
            <Route path="routines/new" element={<AdminRoutineEditorPage />} />
            <Route path="routines/:id/edit" element={<AdminRoutineEditorPage />} />
            <Route path="equipment" element={<EquipmentPage />} />
            <Route path="exercises" element={<ExercisesAdminPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      {!isNative() && <PwaManager />}
    </BrowserRouter>
  );
}
