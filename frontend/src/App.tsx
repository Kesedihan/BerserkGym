import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ADMIN_NAV, ADMIN_TOOLS, ATHLETE_NAV, RECEPTION_NAV, RECEPTION_TOOLS, Shell, TRAINER_NAV } from './components/layout/Shell';
import { ErrorBox, Spinner } from './components/ui';
import { ProfileSetupGate } from './components/ProfileSetupGate';
import { useAuth } from './lib/auth-store';
import {
  deleteUserReadCache,
  getPersistedQuerySnapshots,
  persistQuerySnapshot,
  queryCacheNamespace,
} from './lib/offline-storage';
import { isNative } from './lib/native';
import { PwaManager } from './components/PwaManager';
import { OfflineSyncStatus } from './components/OfflineSyncStatus';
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
const PublicProfilePage = lazy(() => import('./features/profile/PublicProfilePage'));
// Administración
const DashboardPage = lazy(() => import('./features/admin/DashboardPage'));
const UsersPage = lazy(() => import('./features/admin/UsersPage'));
const ManualMembersPage = lazy(() => import('./features/admin/ManualMembersPage'));
const UserDetailPage = lazy(() => import('./features/admin/UserDetailPage'));
const RenewalSuccessPage = lazy(() => import('./features/admin/RenewalSuccessPage'));
const AccessPage = lazy(() => import('./features/admin/AccessPage'));
const AccessResultPage = lazy(() => import('./features/admin/AccessResultPage'));
const AdminRoutinesPage = lazy(() => import('./features/admin/AdminRoutinesPage'));
const AdminRoutineEditorPage = lazy(() => import('./features/admin/AdminRoutineEditorPage'));
const EquipmentPage = lazy(() => import('./features/admin/EquipmentPage'));
const ExercisesAdminPage = lazy(() => import('./features/admin/ExercisesAdminPage'));
const AdminSettingsPage = lazy(() => import('./features/admin/AdminSettingsPage'));
const AdminMedalsPage = lazy(() => import('./features/admin/AdminMedalsPage'));
const AdminModulesPage = lazy(() => import('./features/admin/AdminModulesPage'));
const AdminChallengesPage = lazy(() => import('./features/admin/AdminChallengesPage'));

function homeForUser(user: { role: Role }) {
  return user.role === 'USER' ? '/' : user.role === 'TRAINER' ? '/admin/users' : user.role === 'ADMIN' || user.role === 'RECEPTION' ? '/admin' : '/';
}

function RequireRoles({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { accessToken, user } = useAuth();
  const location = useLocation();
  if (!accessToken || !user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  const allowed = roles.some((role) => role === user.role || (role === 'USER' && user.athleteAccess));
  if (!allowed) return <Navigate to={homeForUser(user)} replace />;
  return <>{children}</>;
}

function GuestOnly({ children }: { children: ReactNode }) {
  const user = useAuth((s) => s.user);
  if (user) return <Navigate to={homeForUser(user)} replace />;
  return <>{children}</>;
}

function AthleteShell() {
  return <ProfileSetupGate><Shell nav={ATHLETE_NAV} /></ProfileSetupGate>;
}

function StaffShell() {
  const role = useAuth((s) => s.user?.role);
  const shell = <Shell
    nav={role === 'TRAINER' ? TRAINER_NAV : role === 'RECEPTION' ? RECEPTION_NAV : ADMIN_NAV}
    tools={role === 'RECEPTION' ? RECEPTION_TOOLS : role === 'ADMIN' ? ADMIN_TOOLS : undefined}
  />;
  if (role === 'RECEPTION') return shell;
  return (
    <ProfileSetupGate>
      {shell}
    </ProfileSetupGate>
  );
}

function StaffLanding() {
  const role = useAuth((s) => s.user?.role);
  return role === 'TRAINER' ? <Navigate to="/admin/users" replace /> : role === 'ADMIN' ? <AdminModulesPage /> : <DashboardPage />;
}

function QueryCacheBootstrap({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const userId = useAuth((state) => state.user?.id ?? null);
  const previousUserId = useRef<number | null>(null);
  const [ready, setReady] = useState(false);
  const [cacheError, setCacheError] = useState<string | null>(null);

  useLayoutEffect(() => {
    let active = true;
    const previous = previousUserId.current;
    previousUserId.current = userId;
    if (previous !== null && previous !== userId) {
      queryClient.removeQueries({
        predicate: (query) => queryCacheNamespace(query.queryKey, previous) !== 'public',
      });
      void deleteUserReadCache(previous).catch((error: unknown) => {
        console.error('No se pudo borrar la caché de lectura local de la cuenta anterior.', error);
      });
    }

    setReady(false);
    setCacheError(null);
    const namespaces = userId === null ? ['public'] : ['public', `user:${userId}`];
    void Promise.all(namespaces.map((namespace) => getPersistedQuerySnapshots(namespace)))
      .then((groups) => {
        if (!active) return;
        groups.flat().forEach((snapshot) => {
          queryClient.setQueryData(snapshot.queryKey, snapshot.data, { updatedAt: snapshot.updatedAt });
        });
        setReady(true);
      })
      .catch((error: unknown) => {
        console.error('No se pudo hidratar la caché offline de BerserkGym.', error);
        if (active) {
          setCacheError('No se pudo leer la caché local. La app continuará cargando los datos desde la red.');
          setReady(true);
        }
      });

    return () => {
      active = false;
    };
  }, [queryClient, userId]);

  useEffect(() => queryClient.getQueryCache().subscribe((event) => {
    if (event.type !== 'updated' || event.action.type !== 'success') return;
    const query = event.query;
    const namespace = queryCacheNamespace(query.queryKey, userId);
    if (!namespace || query.state.data === undefined) return;
    void persistQuerySnapshot(namespace, query.queryKey, query.state.data, query.state.dataUpdatedAt)
      .catch((error: unknown) => console.error('No se pudo guardar una consulta en la caché offline.', error));
  }), [queryClient, userId]);

  if (!ready) return <Spinner className="min-h-dvh" />;
  return (
    <>
      {cacheError && <div className="fixed inset-x-3 top-3 z-[60] mx-auto max-w-lg"><ErrorBox message={cacheError} /></div>}
      {children}
    </>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <QueryCacheBootstrap>
        <OfflineSyncStatus />
        <Suspense fallback={<Spinner className="min-h-dvh" />}>
          <Routes>
          <Route path="/welcome" element={<GuestOnly><WelcomePage /></GuestOnly>} />
          <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
          <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ForgotPasswordPage />} />

          <Route element={<RequireRoles roles={['USER', 'TRAINER']}><AthleteShell /></RequireRoles>}>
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
            <Route path="users/:id" element={<PublicProfilePage />} />
          </Route>

          <Route path="admin" element={<RequireRoles roles={['ADMIN', 'TRAINER', 'RECEPTION']}><StaffShell /></RequireRoles>}>
            <Route index element={<StaffLanding />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="manual-members" element={<RequireRoles roles={['ADMIN', 'RECEPTION']}><ManualMembersPage /></RequireRoles>} />
              <Route path="users/new" element={<RequireRoles roles={['ADMIN']}><RegisterPage adminMode /></RequireRoles>} />
            <Route path="users/:id" element={<UserDetailPage />} />
            <Route path="users/:id/renewed" element={<RequireRoles roles={['ADMIN', 'RECEPTION']}><RenewalSuccessPage /></RequireRoles>} />
            <Route path="overview" element={<RequireRoles roles={['ADMIN', 'RECEPTION']}><DashboardPage /></RequireRoles>} />
            <Route path="access" element={<AccessPage />} />
            <Route path="access/result" element={<AccessResultPage />} />
            <Route path="routines" element={<RequireRoles roles={['ADMIN', 'TRAINER']}><AdminRoutinesPage /></RequireRoles>} />
            <Route path="routines/new" element={<RequireRoles roles={['ADMIN', 'TRAINER']}><AdminRoutineEditorPage /></RequireRoles>} />
            <Route path="routines/:id/edit" element={<RequireRoles roles={['ADMIN', 'TRAINER']}><AdminRoutineEditorPage /></RequireRoles>} />
            <Route path="equipment" element={<RequireRoles roles={['ADMIN', 'RECEPTION']}><EquipmentPage /></RequireRoles>} />
            <Route path="exercises" element={<RequireRoles roles={['ADMIN']}><ExercisesAdminPage /></RequireRoles>} />
            <Route path="settings" element={<RequireRoles roles={['ADMIN', 'RECEPTION']}><AdminSettingsPage /></RequireRoles>} />
            <Route path="medals" element={<AdminMedalsPage />} />
            <Route path="challenges" element={<RequireRoles roles={['ADMIN']}><AdminChallengesPage /></RequireRoles>} />
            <Route path="challenges/:id" element={<RequireRoles roles={['ADMIN']}><ChallengeDetailPage /></RequireRoles>} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        {!isNative() && <PwaManager />}
      </QueryCacheBootstrap>
    </BrowserRouter>
  );
}
