import React, { useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import { DataProvider, useData } from './context/DataContext';
import { AuthScreen } from './components/AuthScreen';
import { LayoutShell, type NavSection } from './components/LayoutShell';
import { DashboardView } from './components/DashboardView';
import { StudentsView } from './components/StudentsView';
import { AcademicsView } from './components/AcademicsView';
import { SyllabusView } from './components/SyllabusView';
import { AttendanceView } from './components/AttendanceView';
import { ExaminationsView, ResultsView, WeeklyTestsView } from './components/ExamsAndResultsView';
import { PaperGeneratorView, QuestionBankView } from './components/QuestionBankAndPaperView';
import { PaperCheckingView } from './components/PaperCheckingView';
import {
  AcademicYearsView,
  NotificationsView,
  SettingsAndBackupsView,
  UsersView,
} from './components/AdminOpsViews';

function AppRouter() {
  const { t } = useI18n();
  const { authReady, loadingData, firebaseUser, userProfile, isSandbox, activeRole } = useData();
  const [activeTab, setActiveTab] = useState<NavSection>('dashboard');

  if ((!authReady || loadingData) && !isSandbox) {
    return (
      <div className="min-h-screen bg-[#F9F8F4] flex items-center justify-center text-sm text-[#4B635E]">
        {t('loading')}
      </div>
    );
  }

  const isAuthenticatedWorkspace =
    isSandbox ||
    (Boolean(firebaseUser) && activeRole !== 'pending' && userProfile?.status !== 'inactive');

  if (!isAuthenticatedWorkspace) {
    return <AuthScreen />;
  }

  const renderSection = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView onNavigate={setActiveTab} />;
      case 'students':
        return <StudentsView />;
      case 'academics':
        return <AcademicsView />;
      case 'syllabus':
        return <SyllabusView />;
      case 'attendance':
        return <AttendanceView />;
      case 'weeklyTests':
        return <WeeklyTestsView />;
      case 'examinations':
        return <ExaminationsView />;
      case 'results':
        return <ResultsView />;
      case 'questionBank':
        return <QuestionBankView />;
      case 'paperGenerator':
        return <PaperGeneratorView />;
      case 'paperChecking':
        return <PaperCheckingView />;
      case 'users':
        return <UsersView />;
      case 'academicYears':
        return <AcademicYearsView />;
      case 'notifications':
        return <NotificationsView />;
      case 'settings':
        return <SettingsAndBackupsView />;
      default:
        return <DashboardView onNavigate={setActiveTab} />;
    }
  };

  return (
    <LayoutShell activeTab={activeTab} onSelectTab={setActiveTab}>
      {renderSection()}
    </LayoutShell>
  );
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
