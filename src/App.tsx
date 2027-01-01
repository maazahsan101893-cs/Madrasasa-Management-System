import React, { useEffect } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import { DataProvider, useData } from './context/DataContext';
import { useRoute } from './lib/router';
import {
  canRoleAccessPortalPath,
  getPortalHomePath,
  getPortalLoginPath,
} from './utils/firestorePayloads';
import { PortalLanding } from './components/PortalLanding';
import {
  AdminLoginPage,
  RegistrationStatusScreen,
  StudentLoginPage,
  StudentRegisterPage,
  TeacherLoginPage,
  TeacherRegisterPage,
} from './components/PortalAuthPages';
import { StudentPortal } from './components/StudentPortal';
import { TeacherPortal } from './components/TeacherPortal';
import { AdminPortal } from './components/AdminPortal';

function AppRouter() {
  const { t } = useI18n();
  const { path, navigate } = useRoute();
  const { authReady, loadingData, firebaseUser, userProfile, activeRole } = useData();

  const isAuthPage =
    path === '/student/login' ||
    path === '/student/register' ||
    path === '/teacher/login' ||
    path === '/teacher/register' ||
    path === '/admin/login';

  const isProtectedPortal =
    (path.startsWith('/student/') && !isAuthPage) ||
    (path.startsWith('/teacher/') && !isAuthPage) ||
    (path.startsWith('/admin/') && !isAuthPage);

  // Strict route guard redirecting unauthorized cross-portal navigation
  useEffect(() => {
    if (!authReady) return;

    const signedIn = Boolean(firebaseUser && userProfile);
    const active = Boolean(signedIn && activeRole !== 'pending' && userProfile?.status === 'active');

    // Logged-in active user visiting landing or login page -> redirect to their dedicated portal dashboard
    if (active && (path === '/student/login' || path === '/teacher/login' || path === '/admin/login')) {
      navigate(getPortalHomePath(activeRole), true);
      return;
    }

    if (isProtectedPortal) {
      if (!signedIn) {
        navigate(getPortalLoginPath(path), true);
        return;
      }
      if (active && !canRoleAccessPortalPath(path, activeRole, userProfile?.status || null)) {
        navigate(getPortalHomePath(activeRole), true);
      }
    }
  }, [activeRole, authReady, firebaseUser, isProtectedPortal, navigate, path, userProfile]);

  if (!authReady || (loadingData && Boolean(firebaseUser))) {
    return (
      <div className="min-h-screen bg-[#F9F8F4] flex items-center justify-center text-sm text-[#4B635E]">
        {t('loading')}
      </div>
    );
  }

  // Public portal chooser
  if (path === '/') {
    return <PortalLanding />;
  }

  // Separate authentication and self-registration pages
  if (path === '/student/login') return <StudentLoginPage />;
  if (path === '/student/register') return <StudentRegisterPage />;
  if (path === '/teacher/login') return <TeacherLoginPage />;
  if (path === '/teacher/register') return <TeacherRegisterPage />;
  if (path === '/admin/login') return <AdminLoginPage />;

  // Pending, rejected, or inactive signed-in users cannot access any portal dashboard
  if (firebaseUser && (!userProfile || activeRole === 'pending' || userProfile.status !== 'active')) {
    const portalType: 'student' | 'teacher' | 'admin' = path.startsWith('/admin')
      ? 'admin'
      : path.startsWith('/teacher')
      ? 'teacher'
      : 'student';
    return <RegistrationStatusScreen portal={portalType} />;
  }

  // Separate role-isolated portals
  if (path.startsWith('/student/') && (activeRole === 'student' || activeRole === 'guardian')) {
    return <StudentPortal currentPath={path} />;
  }
  if (path.startsWith('/teacher/') && activeRole === 'teacher') {
    return <TeacherPortal currentPath={path} />;
  }
  if (path.startsWith('/admin/') && activeRole === 'admin') {
    return <AdminPortal currentPath={path} />;
  }

  return <PortalLanding />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <I18nProvider>
        <DataProvider>
          <AppRouter />
        </DataProvider>
      </I18nProvider>
    </ErrorBoundary>
  );
}
