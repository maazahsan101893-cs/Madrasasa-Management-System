import React, { useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckSquare,
  ClipboardList,
  FileCheck,
  FileQuestion,
  Globe,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useData } from '../context/DataContext';
import type { TranslationKey } from '../i18n/translations';

export type NavSection =
  | 'dashboard'
  | 'students'
  | 'academics'
  | 'syllabus'
  | 'attendance'
  | 'weeklyTests'
  | 'examinations'
  | 'results'
  | 'questionBank'
  | 'paperGenerator'
  | 'paperChecking'
  | 'users'
  | 'academicYears'
  | 'notifications'
  | 'settings';

const CREST_SRC = '/src/assets/images/jamia_crest_emblem_1797150206754.jpg';

interface NavItem {
  id: NavSection;
  labelKey: TranslationKey;
  icon: React.ComponentType<{ className?: string }>;
  roles: Array<'admin' | 'teacher' | 'guardian'>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', labelKey: 'navDashboard', icon: LayoutDashboard, roles: ['admin', 'teacher', 'guardian'] },
  { id: 'students', labelKey: 'navStudents', icon: GraduationCap, roles: ['admin', 'teacher', 'guardian'] },
  { id: 'academics', labelKey: 'navClassesCourses', icon: BookOpen, roles: ['admin', 'teacher'] },
  { id: 'syllabus', labelKey: 'navSyllabus', icon: ClipboardList, roles: ['admin', 'teacher', 'guardian'] },
  { id: 'attendance', labelKey: 'navAttendance', icon: CheckSquare, roles: ['admin', 'teacher', 'guardian'] },
  { id: 'weeklyTests', labelKey: 'navWeeklyTests', icon: FileCheck, roles: ['admin', 'teacher', 'guardian'] },
  { id: 'examinations', labelKey: 'navExaminations', icon: Calendar, roles: ['admin', 'teacher', 'guardian'] },
  { id: 'results', labelKey: 'navResults', icon: Award, roles: ['admin', 'teacher', 'guardian'] },
  { id: 'questionBank', labelKey: 'navQuestionBank', icon: FileQuestion, roles: ['admin', 'teacher'] },
  { id: 'paperGenerator', labelKey: 'navPaperGenerator', icon: Sparkles, roles: ['admin', 'teacher'] },
  { id: 'paperChecking', labelKey: 'navPaperChecking', icon: FileCheck, roles: ['admin', 'teacher'] },
  { id: 'users', labelKey: 'navUsers', icon: Users, roles: ['admin'] },
  { id: 'academicYears', labelKey: 'navAcademicYears', icon: Calendar, roles: ['admin'] },
  { id: 'notifications', labelKey: 'navNotifications', icon: Bell, roles: ['admin', 'teacher', 'guardian'] },
  { id: 'settings', labelKey: 'navSettings', icon: Settings, roles: ['admin'] },
];

export function LayoutShell({
  activeTab,
  onSelectTab,
  children,
}: {
  activeTab: NavSection;
  onSelectTab: (tab: NavSection) => void;
  children: React.ReactNode;
}) {
  const { lang, setLang, t, isRtl } = useI18n();
  const {
    activeRole,
    isSandbox,
    enterSandbox,
    exitSandbox,
    signOut,
    academicYears,
    activeYearId,
    setActiveYearId,
    notifications,
    allUsers,
    toast,
    clearToast,
  } = useData();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleNav = NAV_ITEMS.filter(
    (item) => activeRole !== 'pending' && activeRole !== 'student' && item.roles.includes(activeRole)
  );
  const unreadCount = notifications.filter((n) => !n.read).length;
  const pendingUsersCount = activeRole === 'admin' ? allUsers.filter((u) => u.role === 'pending').length : 0;

  const roleLabel =
    activeRole === 'admin'
      ? t('roleAdmin')
      : activeRole === 'teacher'
      ? t('roleTeacher')
      : t('roleGuardian');

  const handleNavClick = (tab: NavSection) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F9F8F4] text-[#112A26] flex flex-col lg:flex-row">
      {/* Desktop & Mobile Sidebar */}
      <aside
        className={`fixed inset-y-0 ${isRtl ? 'right-0 border-l' : 'left-0 border-r'} z-40 w-64 bg-white border-[#E2E8E5] flex flex-col transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : isRtl ? 'translate-x-full lg:translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 border-b border-[#E2E8E5] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={CREST_SRC}
              alt="Jamia Crest"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-cover border border-[#E2E8E5] shrink-0"
            />
            <div className="min-w-0">
              <div className={`text-sm font-bold text-[#0B4F4A] ${isRtl ? 'leading-[1.9]' : 'truncate'}`}>{t('appName')}</div>
              <div className={`text-[11px] text-[#4B635E] ${isRtl ? 'leading-[1.8]' : 'truncate'}`}>{roleLabel}</div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#4B635E] hover:bg-[#F1F5F4]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Main navigation">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 ${isRtl ? 'py-2' : 'py-2.5'} rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#0D5C53] text-white'
                    : 'text-[#334E49] hover:bg-[#F1F5F4] hover:text-[#0B4F4A]'
                }`}
              >
                <span className={`flex items-center gap-2.5 min-w-0 ${isRtl ? 'leading-[2]' : 'truncate'}`}>
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className={isRtl ? 'leading-[2] py-0.5' : 'truncate'}>{t(item.labelKey)}</span>
                </span>
                {item.id === 'notifications' && unreadCount > 0 && (
                  <span className={`font-mono-num text-xs shrink-0 ${active ? 'text-emerald-100' : 'text-[#B45309] font-semibold'}`}>
                    {unreadCount}
                  </span>
                )}
                {item.id === 'users' && pendingUsersCount > 0 && (
                  <span className={`font-mono-num text-xs shrink-0 ${active ? 'text-emerald-100' : 'text-[#B45309] font-semibold'}`}>
                    {pendingUsersCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E2E8E5] space-y-2">
          {isSandbox && (
            <div className="space-y-1">
              <label htmlFor="sandbox-role-switch" className="block text-[11px] text-[#4B635E]">
                {t('selectRolePreview')}
              </label>
              <select
                id="sandbox-role-switch"
                value={activeRole}
                onChange={(e) => {
                  enterSandbox(e.target.value as 'admin' | 'teacher' | 'guardian');
                  onSelectTab('dashboard');
                }}
                className="w-full text-xs border border-[#CBD5E1] rounded-lg px-2.5 py-2 bg-white text-[#112A26]"
              >
                <option value="admin">{t('roleAdmin')}</option>
                <option value="teacher">{t('roleTeacher')}</option>
                <option value="guardian">{t('roleGuardian')}</option>
              </select>
            </div>
          )}
          <button
            type="button"
            onClick={() => (isSandbox ? exitSandbox() : signOut())}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#334E49] hover:bg-[#F1F5F4]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t('signOut')}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-[#E2E8E5] px-4 sm:px-6 py-3 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E2E8E5] text-[#112A26] hover:bg-[#F1F5F4]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className={`text-base sm:text-lg font-bold text-[#112A26] ${isRtl ? 'leading-[2] py-0.5' : 'truncate'}`}>
                {t(NAV_ITEMS.find((n) => n.id === activeTab)?.labelKey || 'navDashboard')}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5">
              <label htmlFor="header-year-select" className="text-xs text-[#4B635E] whitespace-nowrap">
                {t('academicYear')}:
              </label>
              <select
                id="header-year-select"
                value={activeYearId}
                onChange={(e) => setActiveYearId(e.target.value)}
                className="text-xs font-medium border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 bg-white text-[#112A26]"
              >
                {academicYears.length === 0 && <option value="">-</option>}
                {academicYears.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.label} ({y.status === 'active' ? t('activeYear') : t('archivedYear')})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center bg-[#F1F5F4] p-0.5 rounded-lg border border-[#E2E8E5]">
              <Globe className="w-3.5 h-3.5 text-[#4B635E] mx-1.5 hidden sm:block" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  lang === 'en' ? 'bg-white text-[#0B4F4A] shadow-xs' : 'text-[#4B635E]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('ur')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 font-urdu ${
                  lang === 'ur' ? 'bg-white text-[#0B4F4A] shadow-xs' : 'text-[#4B635E]'
                }`}
              >
                اردو
              </button>
            </div>
          </div>
        </header>

        {isSandbox && (
          <div className="bg-[#EEF6F5] border-b border-[#CBE2DF] px-4 sm:px-6 py-2 text-xs text-[#0B4F4A] flex items-center justify-between gap-4">
            <span>{t('sandboxBanner')}</span>
            <button
              type="button"
              onClick={exitSandbox}
              className="font-semibold border-b border-[#0B4F4A]/50 pb-0.5 hover:opacity-80 whitespace-nowrap shrink-0"
            >
              {t('signInWithGoogle')}
            </button>
          </div>
        )}

        {toast && (
          <div
            role="status"
            className={`mx-4 sm:mx-6 mt-4 px-4 py-3 rounded-lg border text-sm flex items-center justify-between gap-4 ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            <span>{toast.message}</span>
            <button type="button" onClick={clearToast} aria-label={t('close')} className="text-xs font-semibold">
              ×
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
