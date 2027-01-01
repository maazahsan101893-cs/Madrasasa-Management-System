import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckSquare,
  ClipboardCheck,
  Globe,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
  X,
  Bell,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useI18n } from '../i18n/I18nContext';
import { useData } from '../context/DataContext';
import { navigate } from '../lib/router';
import { StudentsView } from './StudentsView';
import { AcademicsView } from './AcademicsView';
import { AttendanceView } from './AttendanceView';
import { ExaminationsView, ResultsView } from './ExamsAndResultsView';
import { AdminRegistrationsView } from './AdminRegistrationsView';
import {
  AcademicYearsView,
  NotificationsView,
  SettingsAndBackupsView,
  UsersView,
} from './AdminOpsViews';
import crestImg from '../assets/images/jamia_crest_emblem_1797150206754.jpg';

const CREST_SRC = crestImg;

const ADMIN_NAV = [
  { path: '/admin/dashboard', labelKey: 'navDashboard', icon: LayoutDashboard },
  { path: '/admin/registrations', labelKey: 'navRegistrations', icon: ClipboardCheck },
  { path: '/admin/students', labelKey: 'navStudents', icon: GraduationCap },
  { path: '/admin/teachers', labelKey: 'navTeachers', icon: Users },
  { path: '/admin/classes', labelKey: 'navClasses', icon: BookOpen },
  { path: '/admin/courses', labelKey: 'navCoursesMgmt', icon: BookOpen },
  { path: '/admin/attendance', labelKey: 'navAttendance', icon: CheckSquare },
  { path: '/admin/examinations', labelKey: 'navExaminations', icon: Calendar },
  { path: '/admin/results', labelKey: 'navResults', icon: Award },
  { path: '/admin/reports', labelKey: 'navReports', icon: BarChart3 },
  { path: '/admin/settings', labelKey: 'navSettings', icon: Settings },
] as const;

export function AdminPortal({ currentPath }: { currentPath: string }) {
  const { lang, setLang, t, isRtl } = useI18n();
  const {
    academicYears,
    activeYearId,
    setActiveYearId,
    students,
    teachers,
    classes,
    courses,
    attendance,
    weeklyTests,
    examinations,
    questionBank,
    generatedPapers,
    results,
    notifications,
    auditLogs,
    studentRegistrations,
    teacherRegistrations,
    signOut,
    toast,
    clearToast,
  } = useData();
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsSubTab, setSettingsSubTab] = useState<'settings' | 'years' | 'notifications'>('settings');

  const pendingRegistrationsCount =
    studentRegistrations.filter((r) => r.status === 'pending').length +
    teacherRegistrations.filter((r) => r.status === 'pending').length;

  const currentNav = ADMIN_NAV.find((n) => n.path === currentPath) || ADMIN_NAV[0];

  const kpiCards = [
    { label: t('totalStudents'), value: students.length },
    { label: t('totalTeachers'), value: teachers.length },
    { label: t('totalClasses'), value: classes.length },
    { label: t('totalCourses'), value: courses.length },
    { label: t('totalAttendanceRecords'), value: attendance.length },
    { label: t('totalExaminations'), value: examinations.length },
    { label: t('totalWeeklyTests'), value: weeklyTests.length },
    { label: t('totalQuestionBank'), value: questionBank.length },
    { label: t('totalGeneratedPapers'), value: generatedPapers.length },
    { label: t('totalResults'), value: results.length },
    { label: t('totalPendingRegs'), value: pendingRegistrationsCount, highlight: pendingRegistrationsCount > 0 },
  ];

  // Real chart data computed strictly from live Firestore collections
  const dateMap = new Map<string, { present: number; absent: number }>();
  for (const a of attendance) {
    const cur = dateMap.get(a.date) || { present: 0, absent: 0 };
    if (a.status === 'present') cur.present += 1;
    else if (a.status === 'absent') cur.absent += 1;
    dateMap.set(a.date, cur);
  }
  const attendanceTrendData = Array.from(dateMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-10)
    .map(([date, counts]) => {
      const denom = counts.present + counts.absent;
      return { date: date.slice(5), pct: denom > 0 ? Math.round((counts.present / denom) * 100) : 0 };
    });

  const classChartData = classes.map((c) => ({
    name: isRtl ? c.nameUr : c.nameEn.split(' (')[0],
    students: students.filter((s) => s.classId === c.id).length,
  }));

  const renderDashboard = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {kpiCards.map((kpi) => (
          <div
            key={kpi.label}
            className={`bg-white border rounded-xl p-4 ${kpi.highlight ? 'border-amber-300' : 'border-[#E2E8E5]'}`}
          >
            <div className="text-xs text-[#4B635E]">{kpi.label}</div>
            <div className={`text-2xl font-bold font-mono-num mt-1 ${kpi.highlight ? 'text-amber-700' : 'text-[#0B4F4A]'}`}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Charts only render when live database records exist — zero fake charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
          <h2 className="text-sm font-bold text-[#112A26] mb-4">{t('attendanceTrends')}</h2>
          {attendanceTrendData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-sm text-[#4B635E]">
              {t('noAttendanceRecords')}
            </div>
          ) : (
            <div className="h-56 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={attendanceTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E5" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#4B635E' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#4B635E' }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="pct" stroke="#0D5C53" fill="#CBE2DF" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
          <h2 className="text-sm font-bold text-[#112A26] mb-4">{t('classDistribution')}</h2>
          {classChartData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-sm text-[#4B635E]">
              {t('noClassesYet')}
            </div>
          ) : (
            <div className="h-56 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={classChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E5" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#4B635E' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#4B635E' }} />
                  <Tooltip />
                  <Bar dataKey="students" fill="#0D5C53" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
          <h2 className="text-sm font-bold text-[#112A26] mb-3">{t('navNotifications')}</h2>
          {notifications.length === 0 ? (
            <p className="text-xs text-[#4B635E]">{t('noNotificationsYet')}</p>
          ) : (
            <div className="divide-y divide-[#E2E8E5]">
              {notifications.slice(0, 5).map((n) => (
                <div key={n.id} className="py-2.5 text-xs">
                  <div className="font-semibold text-[#112A26]">{isRtl && n.titleUr ? n.titleUr : n.titleEn}</div>
                  <div className="text-[#4B635E] mt-0.5">{isRtl && n.messageUr ? n.messageUr : n.messageEn}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
          <h2 className="text-sm font-bold text-[#112A26] mb-3">{t('recentActivity')}</h2>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-[#4B635E]">{t('noActivityYet')}</p>
          ) : (
            <div className="divide-y divide-[#E2E8E5]">
              {auditLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="py-2.5 flex items-start justify-between gap-4 text-xs">
                  <div>
                    <div className="font-semibold text-[#112A26]">{log.action}</div>
                    <div className="text-[#4B635E]">{log.details}</div>
                  </div>
                  <span className="font-mono-num text-[#64748B] shrink-0">{log.actorRole}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (currentPath) {
      case '/admin/registrations':
        return <AdminRegistrationsView />;
      case '/admin/students':
        return <StudentsView />;
      case '/admin/teachers':
        return <UsersView />;
      case '/admin/classes':
      case '/admin/courses':
        return <AcademicsView />;
      case '/admin/attendance':
        return <AttendanceView />;
      case '/admin/examinations':
        return <ExaminationsView />;
      case '/admin/results':
        return <ResultsView />;
      case '/admin/reports':
        return renderDashboard();
      case '/admin/settings':
        return (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2 bg-white border border-[#E2E8E5] rounded-xl p-1 w-fit">
              <button
                type="button"
                onClick={() => setSettingsSubTab('settings')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold ${settingsSubTab === 'settings' ? 'bg-[#083B37] text-white' : 'text-[#4B635E]'}`}
              >
                {t('navSettings')}
              </button>
              <button
                type="button"
                onClick={() => setSettingsSubTab('years')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold ${settingsSubTab === 'years' ? 'bg-[#083B37] text-white' : 'text-[#4B635E]'}`}
              >
                {t('navAcademicYears')}
              </button>
              <button
                type="button"
                onClick={() => setSettingsSubTab('notifications')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold ${settingsSubTab === 'notifications' ? 'bg-[#083B37] text-white' : 'text-[#4B635E]'}`}
              >
                <Bell className="w-3.5 h-3.5" />
                <span>{t('navNotifications')}</span>
              </button>
            </div>
            {settingsSubTab === 'settings' && <SettingsAndBackupsView />}
            {settingsSubTab === 'years' && <AcademicYearsView />}
            {settingsSubTab === 'notifications' && <NotificationsView />}
          </div>
        );
      default:
        return renderDashboard();
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F8F4] text-[#112A26] flex flex-col lg:flex-row">
      <aside
        className={`fixed inset-y-0 ${isRtl ? 'right-0 border-l' : 'left-0 border-r'} z-40 w-64 bg-white border-[#E2E8E5] flex flex-col transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          menuOpen ? 'translate-x-0' : isRtl ? 'translate-x-full lg:translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 border-b border-[#E2E8E5] flex items-center justify-between gap-2 bg-[#083B37] text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src={CREST_SRC} alt="Jamia Crest" className="w-9 h-9 rounded-lg object-cover shrink-0 bg-white" />
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">{t('adminPanelTitle')}</div>
              <div className="text-[11px] text-emerald-100 truncate">{t('roleAdmin')}</div>
            </div>
          </div>
          <button type="button" onClick={() => setMenuOpen(false)} className="lg:hidden p-1 text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = currentPath === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  navigate(item.path);
                  setMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active ? 'bg-[#083B37] text-white' : 'text-[#334E49] hover:bg-[#F1F5F4]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t(item.labelKey)}</span>
                </span>
                {item.path === '/admin/registrations' && pendingRegistrationsCount > 0 && (
                  <span className={`font-mono-num text-xs ${active ? 'text-emerald-100' : 'text-amber-700 font-bold'}`}>
                    {pendingRegistrationsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E2E8E5]">
          <button
            type="button"
            onClick={async () => {
              await signOut();
              navigate('/');
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#334E49] hover:bg-[#F1F5F4]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t('signOut')}</span>
          </button>
        </div>
      </aside>

      {menuOpen && <div className="fixed inset-0 bg-black/30 z-30 lg:hidden" onClick={() => setMenuOpen(false)} />}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-[#E2E8E5] px-4 sm:px-6 py-3 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={() => setMenuOpen(true)} className="lg:hidden p-2 rounded-lg border border-[#E2E8E5]">
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-[#083B37] truncate">{t(currentNav.labelKey)}</h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5">
              <label htmlFor="admin-year-select" className="text-xs text-[#4B635E] whitespace-nowrap">
                {t('academicYear')}:
              </label>
              <select
                id="admin-year-select"
                value={activeYearId}
                onChange={(e) => setActiveYearId(e.target.value)}
                className="text-xs font-medium border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 bg-white text-[#112A26]"
              >
                {academicYears.length === 0 && <option value="">-</option>}
                {academicYears.map((y) => (
                  <option key={y.id} value={y.id}>{y.label}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center bg-[#F1F5F4] p-0.5 rounded-lg border border-[#E2E8E5]">
              <Globe className="w-3.5 h-3.5 text-[#4B635E] mx-1.5 hidden sm:block" />
              <button type="button" onClick={() => setLang('en')} className={`px-2.5 py-1 text-xs font-medium rounded-md ${lang === 'en' ? 'bg-white text-[#083B37]' : 'text-[#4B635E]'}`}>EN</button>
              <button type="button" onClick={() => setLang('ur')} className={`px-2.5 py-1 text-xs font-medium rounded-md font-urdu ${lang === 'ur' ? 'bg-white text-[#083B37]' : 'text-[#4B635E]'}`}>اردو</button>
            </div>
          </div>
        </header>

        {toast && (
          <div className={`mx-4 sm:mx-6 mt-4 px-4 py-3 rounded-lg border text-sm flex items-center justify-between ${toast.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'}`}>
            <span>{toast.message}</span>
            <button type="button" onClick={clearToast}>×</button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">{renderContent()}</main>
      </div>
    </div>
  );
}
