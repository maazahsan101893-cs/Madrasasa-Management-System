import React, { useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  CalendarCheck,
  Download,
  FileText,
  Globe,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  User,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useData } from '../context/DataContext';
import { navigate } from '../lib/router';
import { calculateMonthlyAttendancePercentage, calculateSyllabusProgress } from '../utils/academicLogic';
import { exportReportCardPdf } from '../utils/pdfGenerator';
import crestImg from '../assets/images/jamia_crest_emblem_1797150206754.jpg';

const CREST_SRC = crestImg;

const STUDENT_NAV = [
  { path: '/student/dashboard', labelKey: 'navDashboard', icon: LayoutDashboard },
  { path: '/student/profile', labelKey: 'navMyProfile', icon: User },
  { path: '/student/attendance', labelKey: 'navAttendance', icon: CalendarCheck },
  { path: '/student/courses', labelKey: 'navCourses', icon: BookOpen },
  { path: '/student/results', labelKey: 'navResults', icon: Award },
  { path: '/student/report-card', labelKey: 'navReportCard', icon: FileText },
  { path: '/student/notifications', labelKey: 'navNotifications', icon: Bell },
] as const;

export function StudentPortal({ currentPath }: { currentPath: string }) {
  const { lang, setLang, t, isRtl } = useI18n();
  const {
    firebaseUser,
    userProfile,
    academicYears,
    activeYearId,
    classes,
    courses,
    students,
    syllabus,
    attendance,
    marks,
    results,
    notifications,
    markNotificationRead,
    signOut,
    toast,
    clearToast,
    showToast,
  } = useData();
  const [menuOpen, setMenuOpen] = useState(false);

  const myStudent =
    students.find(
      (s) => s.studentUid === firebaseUser?.uid || userProfile?.linkedStudentIds.includes(s.id)
    ) || null;

  const myClass = myStudent ? classes.find((c) => c.id === myStudent.classId) : null;
  const myAttendance = myStudent ? attendance.filter((a) => a.studentId === myStudent.id) : [];
  const attSummary = calculateMonthlyAttendancePercentage(myAttendance);
  const mySyllabus = myStudent ? syllabus.filter((sy) => sy.classId === myStudent.classId) : [];
  const sylProgress = calculateSyllabusProgress(mySyllabus);
  const myWeeklyMarks = myStudent
    ? marks.filter((m) => m.studentId === myStudent.id && m.assessmentType === 'weekly')
    : [];
  const myApprovedMarks = myStudent
    ? marks.filter((m) => m.studentId === myStudent.id && m.status === 'approved')
    : [];
  const myApprovedResults = myStudent
    ? results.filter(
        (r) =>
          r.studentId === myStudent.id &&
          (r.approvalStatus === 'approved' || r.approvalStatus === 'published')
      )
    : [];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const activeYearLabel = academicYears.find((y) => y.id === (myStudent?.academicYearId || activeYearId))?.label || '';

  const currentNav = STUDENT_NAV.find((n) => n.path === currentPath) || STUDENT_NAV[0];

  const handleDownloadReportCard = async (res: (typeof myApprovedResults)[number]) => {
    if (!myStudent) return;
    const courseMarks = courses.map((course) => ({
      course,
      mark: myApprovedMarks.find((m) => m.courseId === course.id),
    }));
    await exportReportCardPdf({
      student: myStudent,
      className: (isRtl ? myClass?.nameUr : myClass?.nameEn) || '-',
      yearLabel: activeYearLabel,
      result: res,
      courseMarks,
      language: lang,
    });
    showToast('success', t('downloadReportCard'));
  };

  const renderContent = () => {
    switch (currentPath) {
      case '/student/profile':
        return (
          <div className="bg-white border border-[#E2E8E5] rounded-2xl p-6 space-y-5">
            <h2 className="text-lg font-bold text-[#0B4F4A]">{t('navMyProfile')}</h2>
            {!myStudent ? (
              <p className="text-sm text-[#4B635E]">{t('noRecords')}</p>
            ) : (
              <div className="flex flex-col sm:flex-row gap-6">
                {myStudent.photoUrl ? (
                  <img
                    src={myStudent.photoUrl}
                    alt={myStudent.name}
                    className="w-24 h-24 rounded-2xl object-cover border border-[#E2E8E5] shrink-0"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-2xl bg-[#EEF6F5] border border-[#CBE2DF] flex items-center justify-center text-[#0D5C53] shrink-0">
                    <GraduationCap className="w-10 h-10" />
                  </div>
                )}
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm flex-1">
                  <div><dt className="text-xs text-[#64748B]">{t('fullName')}</dt><dd className="font-semibold">{myStudent.name}</dd></div>
                  <div><dt className="text-xs text-[#64748B]">{t('fatherName')}</dt><dd className="font-semibold">{myStudent.guardianName}</dd></div>
                  <div><dt className="text-xs text-[#64748B]">{t('studentId')}</dt><dd className="font-mono-num">{myStudent.studentCode}</dd></div>
                  <div><dt className="text-xs text-[#64748B]">{t('rollNumber')}</dt><dd className="font-mono-num">{myStudent.rollNumber}</dd></div>
                  <div><dt className="text-xs text-[#64748B]">{t('selectClass')}</dt><dd>{(isRtl ? myClass?.nameUr : myClass?.nameEn) || '-'}</dd></div>
                  <div><dt className="text-xs text-[#64748B]">{t('dob')}</dt><dd className="font-mono-num">{myStudent.dob || '-'}</dd></div>
                  <div><dt className="text-xs text-[#64748B]">{t('phone')}</dt><dd className="font-mono-num">{myStudent.phone || '-'}</dd></div>
                  <div><dt className="text-xs text-[#64748B]">{t('guardianPhone')}</dt><dd className="font-mono-num">{myStudent.guardianPhone || '-'}</dd></div>
                  <div className="sm:col-span-2"><dt className="text-xs text-[#64748B]">{t('address')}</dt><dd>{myStudent.address || '-'}</dd></div>
                </dl>
              </div>
            )}
          </div>
        );

      case '/student/attendance':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white border border-[#E2E8E5] rounded-xl p-4">
                <div className="text-xs text-[#4B635E]">{t('monthlyAttendancePct')}</div>
                <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{attSummary.percentage}%</div>
              </div>
              <div className="bg-white border border-[#E2E8E5] rounded-xl p-4">
                <div className="text-xs text-[#4B635E]">{t('present')}</div>
                <div className="text-2xl font-bold font-mono-num text-emerald-700 mt-1">{attSummary.presentDays}</div>
              </div>
              <div className="bg-white border border-[#E2E8E5] rounded-xl p-4">
                <div className="text-xs text-[#4B635E]">{t('absent')}</div>
                <div className="text-2xl font-bold font-mono-num text-red-700 mt-1">{attSummary.absentDays}</div>
              </div>
              <div className="bg-white border border-[#E2E8E5] rounded-xl p-4">
                <div className="text-xs text-[#4B635E]">{t('applicableDays')}</div>
                <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{attSummary.applicableDays}</div>
              </div>
            </div>

            <div className="bg-white border border-[#E2E8E5] rounded-xl overflow-x-auto">
              {myAttendance.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#4B635E]">{t('noAttendanceRecords')}</div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-[#F9F8F4] border-b border-[#E2E8E5] text-xs text-[#4B635E]">
                    <tr>
                      <th className="text-start px-4 py-3 font-semibold">{t('attendanceDate')}</th>
                      <th className="text-start px-4 py-3 font-semibold">{t('status')}</th>
                      <th className="text-start px-4 py-3 font-semibold">{t('remarks')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8E5]">
                    {[...myAttendance].sort((a, b) => b.date.localeCompare(a.date)).map((rec) => (
                      <tr key={rec.id}>
                        <td className="px-4 py-3 font-mono-num">{rec.date}</td>
                        <td className="px-4 py-3 capitalize font-medium">{rec.status}</td>
                        <td className="px-4 py-3 text-[#4B635E]">{rec.remarks || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        );

      case '/student/courses':
        return (
          <div className="space-y-6">
            <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
              <h2 className="text-base font-bold text-[#0B4F4A] mb-3">{t('navCoursesMgmt')}</h2>
              {courses.length === 0 ? (
                <p className="text-sm text-[#4B635E]">{t('noCoursesYet')}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {courses.map((c) => (
                    <div key={c.id} className="border border-[#E2E8E5] rounded-xl p-4 space-y-1">
                      <div className="text-xs font-mono-num text-[#64748B]">{c.code}</div>
                      <div className="text-sm font-bold text-[#0B4F4A]">{isRtl ? c.nameUr : c.nameEn}</div>
                      <div className="text-xs text-[#4B635E]">{(isRtl ? c.bookUr : c.bookEn) || '-'}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-bold text-[#0B4F4A]">{t('navSyllabus')}</h2>
                <span className="text-sm font-bold font-mono-num text-[#0D5C53]">{sylProgress.percentage}%</span>
              </div>
              {mySyllabus.length === 0 ? (
                <p className="text-sm text-[#4B635E]">{t('noRecords')}</p>
              ) : (
                <div className="divide-y divide-[#E2E8E5]">
                  {mySyllabus.map((item) => (
                    <div key={item.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                      <div>
                        <div className="font-semibold">{isRtl && item.chapterNameUr ? item.chapterNameUr : item.chapterNameEn}</div>
                        <div className="text-xs text-[#4B635E]">{isRtl && item.topicNameUr ? item.topicNameUr : item.topicNameEn}</div>
                      </div>
                      <span className="font-mono-num text-xs text-[#0B4F4A]">
                        {item.completedChapters}/{item.totalChapters}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );

      case '/student/results':
        return (
          <div className="space-y-6">
            <div className="bg-white border border-[#E2E8E5] rounded-xl overflow-x-auto">
              <div className="px-5 py-4 border-b border-[#E2E8E5]">
                <h2 className="text-base font-bold text-[#0B4F4A]">{t('navWeeklyTests')}</h2>
              </div>
              {myWeeklyMarks.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#4B635E]">{t('noTestsYet')}</div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-[#F9F8F4] border-b border-[#E2E8E5] text-xs text-[#4B635E]">
                    <tr>
                      <th className="text-start px-4 py-3 font-semibold">{t('courseSubject')}</th>
                      <th className="text-start px-4 py-3 font-semibold">{t('obtainedMarks')}</th>
                      <th className="text-start px-4 py-3 font-semibold">{t('percentage')}</th>
                      <th className="text-start px-4 py-3 font-semibold">{t('status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8E5]">
                    {myWeeklyMarks.map((m) => {
                      const crs = courses.find((c) => c.id === m.courseId);
                      return (
                        <tr key={m.id}>
                          <td className="px-4 py-3 font-medium">{(isRtl ? crs?.nameUr : crs?.nameEn) || m.courseId}</td>
                          <td className="px-4 py-3 font-mono-num">{m.obtainedMarks}/{m.totalMarks}</td>
                          <td className="px-4 py-3 font-mono-num">{m.percentage}%</td>
                          <td className="px-4 py-3">{m.passed ? t('pass') : t('fail')}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            <div className="bg-white border border-[#E2E8E5] rounded-xl overflow-x-auto">
              <div className="px-5 py-4 border-b border-[#E2E8E5]">
                <h2 className="text-base font-bold text-[#0B4F4A]">{t('navExaminations')}</h2>
              </div>
              {myApprovedResults.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#4B635E]">{t('noResultsPublished')}</div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-[#F9F8F4] border-b border-[#E2E8E5] text-xs text-[#4B635E]">
                    <tr>
                      <th className="text-start px-4 py-3 font-semibold">{t('percentage')}</th>
                      <th className="text-start px-4 py-3 font-semibold">{t('grade')}</th>
                      <th className="text-start px-4 py-3 font-semibold">{t('classPosition')}</th>
                      <th className="text-start px-4 py-3 font-semibold">{t('status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8E5]">
                    {myApprovedResults.map((res) => (
                      <tr key={res.id}>
                        <td className="px-4 py-3 font-mono-num">{res.weightedPercentage}%</td>
                        <td className="px-4 py-3 font-bold text-[#0B4F4A]">{res.grade}</td>
                        <td className="px-4 py-3 font-mono-num">#{res.classPosition}</td>
                        <td className="px-4 py-3">{res.passed ? t('pass') : t('fail')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        );

      case '/student/report-card':
        return (
          <div className="bg-white border border-[#E2E8E5] rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0B4F4A]">{t('navReportCard')}</h2>
            {myApprovedResults.length === 0 ? (
              <p className="text-sm text-[#4B635E] py-6 text-center">{t('noResultsPublished')}</p>
            ) : (
              <div className="space-y-3">
                {myApprovedResults.map((res) => (
                  <div key={res.id} className="border border-[#E2E8E5] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-bold text-[#0B4F4A]">
                        {activeYearLabel || t('academicYear')} — {res.grade} ({res.weightedPercentage}%)
                      </div>
                      <div className="text-xs text-[#4B635E]">
                        {t('classPosition')} #{res.classPosition} · {t('monthlyAttendancePct')}: {res.attendancePercentage}%
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownloadReportCard(res)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0D5C53] text-white text-xs font-semibold hover:bg-[#09433D]"
                    >
                      <Download className="w-4 h-4" />
                      <span>{t('downloadReportCard')}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case '/student/notifications':
        return (
          <div className="bg-white border border-[#E2E8E5] rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0B4F4A]">{t('navNotifications')}</h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-[#4B635E] py-6 text-center">{t('noNotificationsYet')}</p>
            ) : (
              <div className="divide-y divide-[#E2E8E5]">
                {notifications.map((n) => (
                  <div key={n.id} className="py-3 flex items-start justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#112A26]">
                        {isRtl && n.titleUr ? n.titleUr : n.titleEn}
                      </div>
                      <p className="text-xs text-[#4B635E] mt-1">
                        {isRtl && n.messageUr ? n.messageUr : n.messageEn}
                      </p>
                    </div>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="text-xs font-semibold text-[#0D5C53] hover:underline shrink-0"
                      >
                        {t('markRead')}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      default:
        return (
          <div className="space-y-6">
            <div className="bg-white border border-[#E2E8E5] rounded-2xl p-6">
              <h2 className="text-xl font-bold text-[#0B4F4A]">
                {myStudent?.name || userProfile?.displayName || t('studentPortalTitle')}
              </h2>
              <p className="text-xs text-[#4B635E] mt-1">
                {myStudent
                  ? `${myStudent.studentCode} · ${t('rollNumber')} ${myStudent.rollNumber} · ${(isRtl ? myClass?.nameUr : myClass?.nameEn) || ''}`
                  : t('studentPortalDesc')}
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
                <div className="text-xs text-[#4B635E]">{t('monthlyAttendancePct')}</div>
                <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{attSummary.percentage}%</div>
                <div className="text-[11px] text-[#64748B] mt-1">{myAttendance.length} {t('totalAttendanceRecords')}</div>
              </div>
              <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
                <div className="text-xs text-[#4B635E]">{t('navSyllabus')}</div>
                <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{sylProgress.percentage}%</div>
              </div>
              <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
                <div className="text-xs text-[#4B635E]">{t('totalWeeklyTests')}</div>
                <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{myWeeklyMarks.length}</div>
              </div>
              <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
                <div className="text-xs text-[#4B635E]">{t('totalResults')}</div>
                <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{myApprovedResults.length}</div>
              </div>
            </div>

            {myAttendance.length === 0 && myApprovedResults.length === 0 && (
              <div className="bg-white border border-[#E2E8E5] rounded-xl p-8 text-center text-sm text-[#4B635E]">
                {t('noAttendanceRecords')} {t('noResultsPublished')}
              </div>
            )}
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
        <div className="p-4 border-b border-[#E2E8E5] flex items-center justify-between gap-2 bg-[#0D5C53] text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src={CREST_SRC} alt="Jamia Crest" className="w-9 h-9 rounded-lg object-cover shrink-0 bg-white" />
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">{t('studentPortalTitle')}</div>
              <div className="text-[11px] text-emerald-100 truncate">{t('roleStudent')}</div>
            </div>
          </div>
          <button type="button" onClick={() => setMenuOpen(false)} className="lg:hidden p-1 text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {STUDENT_NAV.map((item) => {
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
                  active ? 'bg-[#0D5C53] text-white' : 'text-[#334E49] hover:bg-[#F1F5F4]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t(item.labelKey)}</span>
                </span>
                {item.path === '/student/notifications' && unreadCount > 0 && (
                  <span className={`font-mono-num text-xs ${active ? 'text-emerald-100' : 'text-amber-700 font-semibold'}`}>
                    {unreadCount}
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

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">{renderContent()}</main>
      </div>
    </div>
  );
}
