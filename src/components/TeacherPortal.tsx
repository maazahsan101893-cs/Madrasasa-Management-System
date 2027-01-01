import React, { useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  ClipboardList,
  FileCheck,
  FileQuestion,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  User,
  X,
  Calendar,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useData } from '../context/DataContext';
import { navigate } from '../lib/router';
import { AttendanceView } from './AttendanceView';
import { ExaminationsView, WeeklyTestsView } from './ExamsAndResultsView';
import { SyllabusView } from './SyllabusView';
import { PaperGeneratorView, QuestionBankView } from './QuestionBankAndPaperView';
import { PaperCheckingView } from './PaperCheckingView';
import crestImg from '../assets/images/jamia_crest_emblem_1797150206754.jpg';

const CREST_SRC = crestImg;

const TEACHER_NAV = [
  { path: '/teacher/dashboard', labelKey: 'navDashboard', icon: LayoutDashboard },
  { path: '/teacher/profile', labelKey: 'navMyProfile', icon: User },
  { path: '/teacher/classes', labelKey: 'navMyClasses', icon: BookOpen },
  { path: '/teacher/attendance', labelKey: 'navAttendance', icon: CheckSquare },
  { path: '/teacher/tests', labelKey: 'navWeeklyTests', icon: FileCheck },
  { path: '/teacher/marks', labelKey: 'navMarksEntry', icon: Calendar },
  { path: '/teacher/syllabus', labelKey: 'navSyllabus', icon: ClipboardList },
  { path: '/teacher/question-bank', labelKey: 'navQuestionBank', icon: FileQuestion },
  { path: '/teacher/paper-generator', labelKey: 'navPaperGenerator', icon: Sparkles },
  { path: '/teacher/paper-checking', labelKey: 'navPaperChecking', icon: FileCheck },
] as const;

export function TeacherPortal({ currentPath }: { currentPath: string }) {
  const { lang, setLang, t, isRtl } = useI18n();
  const {
    firebaseUser,
    userProfile,
    teachers,
    classes,
    courses,
    students,
    questionBank,
    generatedPapers,
    weeklyTests,
    signOut,
    toast,
    clearToast,
  } = useData();
  const [menuOpen, setMenuOpen] = useState(false);

  const myTeacher = teachers.find((tch) => tch.uid === firebaseUser?.uid) || null;
  const assignedClassIds = myTeacher?.assignedClassIds || userProfile?.assignedClassIds || [];
  const assignedCourseIds = myTeacher?.assignedCourseIds || userProfile?.assignedCourseIds || [];

  const myClasses = classes.filter((c) => assignedClassIds.includes(c.id));
  const myCourses = courses.filter((c) => assignedCourseIds.includes(c.id));
  const myStudents = students.filter((s) => assignedClassIds.includes(s.classId));
  const currentNav = TEACHER_NAV.find((n) => n.path === currentPath) || TEACHER_NAV[0];

  const renderContent = () => {
    switch (currentPath) {
      case '/teacher/profile':
        return (
          <div className="bg-white border border-[#E2E8E5] rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0B4F4A]">{t('navMyProfile')}</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div><dt className="text-xs text-[#64748B]">{t('fullName')}</dt><dd className="font-semibold">{myTeacher?.name || userProfile?.displayName || '-'}</dd></div>
              <div><dt className="text-xs text-[#64748B]">{t('emailAddress')}</dt><dd>{myTeacher?.email || userProfile?.email || '-'}</dd></div>
              <div><dt className="text-xs text-[#64748B]">{t('phone')}</dt><dd className="font-mono-num">{myTeacher?.phone || '-'}</dd></div>
              <div><dt className="text-xs text-[#64748B]">{t('qualifications')}</dt><dd>{myTeacher?.qualification || '-'}</dd></div>
              <div><dt className="text-xs text-[#64748B]">{t('assignedClasses')}</dt><dd className="font-mono-num">{myClasses.length}</dd></div>
              <div><dt className="text-xs text-[#64748B]">{t('assignedCourses')}</dt><dd className="font-mono-num">{myCourses.length}</dd></div>
            </dl>
          </div>
        );

      case '/teacher/classes':
        return (
          <div className="space-y-6">
            <div className="bg-white border border-[#E2E8E5] rounded-xl p-6">
              <h2 className="text-base font-bold text-[#0B4F4A] mb-3">{t('assignedClasses')}</h2>
              {myClasses.length === 0 ? (
                <p className="text-sm text-[#4B635E]">{t('noClassesYet')}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {myClasses.map((c) => (
                    <div key={c.id} className="border border-[#E2E8E5] rounded-xl p-4">
                      <div className="text-sm font-bold text-[#0B4F4A]">{isRtl ? c.nameUr : c.nameEn}</div>
                      <div className="text-xs text-[#4B635E] mt-1">
                        {t('totalStudents')}: <span className="font-mono-num">{myStudents.filter((s) => s.classId === c.id).length}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E2E8E5] rounded-xl p-6">
              <h2 className="text-base font-bold text-[#0B4F4A] mb-3">{t('assignedCourses')}</h2>
              {myCourses.length === 0 ? (
                <p className="text-sm text-[#4B635E]">{t('noCoursesYet')}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {myCourses.map((c) => (
                    <div key={c.id} className="border border-[#E2E8E5] rounded-xl p-4">
                      <div className="text-xs font-mono-num text-[#64748B]">{c.code}</div>
                      <div className="text-sm font-bold text-[#0B4F4A]">{isRtl ? c.nameUr : c.nameEn}</div>
                      <div className="text-xs text-[#4B635E] mt-1">{(isRtl ? c.bookUr : c.bookEn) || '-'}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );

      case '/teacher/attendance':
        return <AttendanceView />;
      case '/teacher/tests':
        return <WeeklyTestsView />;
      case '/teacher/marks':
        return <ExaminationsView />;
      case '/teacher/syllabus':
        return <SyllabusView />;
      case '/teacher/question-bank':
        return <QuestionBankView />;
      case '/teacher/paper-generator':
        return <PaperGeneratorView />;
      case '/teacher/paper-checking':
        return <PaperCheckingView />;

      default:
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
                <div className="text-xs text-[#4B635E]">{t('assignedClasses')}</div>
                <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{myClasses.length}</div>
              </div>
              <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
                <div className="text-xs text-[#4B635E]">{t('assignedCourses')}</div>
                <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{myCourses.length}</div>
              </div>
              <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
                <div className="text-xs text-[#4B635E]">{t('totalWeeklyTests')}</div>
                <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{weeklyTests.length}</div>
              </div>
              <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
                <div className="text-xs text-[#4B635E]">{t('totalQuestionBank')}</div>
                <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{questionBank.length}</div>
              </div>
            </div>

            {myClasses.length === 0 && (
              <div className="bg-white border border-[#E2E8E5] rounded-xl p-8 text-center text-sm text-[#4B635E]">
                {isRtl
                  ? 'ابھی آپ کو کوئی درجہ یا مضمون تفویض نہیں کیا گیا۔ مہتممہ کے تفویض کرنے کے بعد یہاں تفصیل ظاہر ہوگی۔'
                  : 'No classes or courses have been assigned yet. Once the Administrator assigns classes and subjects, they will appear here.'}
              </div>
            )}

            <div className="bg-white border border-[#E2E8E5] rounded-xl p-6">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-bold text-[#0B4F4A]">{t('quickActions')}</h2>
                <span className="text-xs font-mono-num text-[#64748B]">{generatedPapers.length} {t('totalGeneratedPapers')}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {TEACHER_NAV.slice(2).map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => navigate(item.path)}
                    className="px-4 py-3 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-[#112A26] hover:border-[#0B4F4A] hover:bg-[#F3F8F7] text-start"
                  >
                    {t(item.labelKey)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F8F4] text-[#112A26] flex flex-col lg:flex-row">
      <aside
        className={`fixed inset-y-0 ${isRtl ? 'right-0 border-l' : 'left-0 border-r'} z-40 w-64 bg-white border-[#E2E8E5] flex flex-col transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          menuOpen ? 'translate-x-0' : isRtl ? 'translate-x-full lg:translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 border-b border-[#E2E8E5] flex items-center justify-between gap-2 bg-[#0B4F4A] text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src={CREST_SRC} alt="Jamia Crest" className="w-9 h-9 rounded-lg object-cover shrink-0 bg-white" />
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">{t('teacherPortalTitle')}</div>
              <div className="text-[11px] text-emerald-100 truncate">{t('roleTeacher')}</div>
            </div>
          </div>
          <button type="button" onClick={() => setMenuOpen(false)} className="lg:hidden p-1 text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {TEACHER_NAV.map((item) => {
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
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active ? 'bg-[#0B4F4A] text-white' : 'text-[#334E49] hover:bg-[#F1F5F4]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{t(item.labelKey)}</span>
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
            <h1 className="text-base sm:text-lg font-bold text-[#0B4F4A] truncate">{t(currentNav.labelKey)}</h1>
          </div>
          <div className="flex items-center bg-[#F1F5F4] p-0.5 rounded-lg border border-[#E2E8E5] shrink-0">
            <Globe className="w-3.5 h-3.5 text-[#4B635E] mx-1.5 hidden sm:block" />
            <button type="button" onClick={() => setLang('en')} className={`px-2.5 py-1 text-xs font-medium rounded-md ${lang === 'en' ? 'bg-white text-[#0B4F4A]' : 'text-[#4B635E]'}`}>EN</button>
            <button type="button" onClick={() => setLang('ur')} className={`px-2.5 py-1 text-xs font-medium rounded-md font-urdu ${lang === 'ur' ? 'bg-white text-[#0B4F4A]' : 'text-[#4B635E]'}`}>اردو</button>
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
