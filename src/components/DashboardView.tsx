import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';
import { AlertTriangle, ArrowRight, Database, Download } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useData } from '../context/DataContext';
import { calculateMonthlyAttendancePercentage, calculateSyllabusProgress } from '../utils/academicLogic';
import { exportReportCardPdf } from '../utils/pdfGenerator';
import type { NavSection } from './LayoutShell';

export function DashboardView({ onNavigate }: { onNavigate: (tab: NavSection) => void }) {
  const { lang, t, isRtl } = useI18n();
  const {
    activeRole,
    isSandbox,
    firebaseUser,
    userProfile,
    activeYearId,
    academicYears,
    students,
    teachers,
    classes,
    courses,
    syllabus,
    attendance,
    weeklyTests,
    examinations,
    marks,
    results,
    notifications,
    auditLogs,
    seedInitialFirestore,
    showToast,
  } = useData();
  const [seeding, setSeeding] = useState(false);

  const yearStudents = students.filter((s) => s.academicYearId === activeYearId && s.status === 'active');
  const yearAttendance = attendance.filter((a) => a.academicYearId === activeYearId);
  const yearExams = examinations.filter((e) => e.academicYearId === activeYearId);
  const yearResults = results.filter((r) => r.academicYearId === activeYearId);
  const yearSyllabus = syllabus.filter((s) => s.academicYearId === activeYearId);

  const latestDate = yearAttendance.length > 0
    ? [...yearAttendance].sort((a, b) => b.date.localeCompare(a.date))[0].date
    : new Date().toISOString().slice(0, 10);
  const latestAtt = yearAttendance.filter((a) => a.date === latestDate);
  const presentToday = latestAtt.filter((a) => a.status === 'present').length;
  const absentToday = latestAtt.filter((a) => a.status === 'absent').length;
  const todayRate = latestAtt.length > 0 ? Math.round((presentToday / latestAtt.length) * 100) : 0;
  const pendingApprovalsCount =
    yearResults.filter((r) => r.approvalStatus === 'pending').length +
    yearExams.filter((e) => e.status === 'submitted').length;

  // Class strength chart data
  const classChartData = classes
    .filter((c) => c.academicYearId === activeYearId)
    .map((c) => ({
      name: isRtl ? c.nameUr : c.nameEn.split(' (')[0],
      students: yearStudents.filter((s) => s.classId === c.id).length,
    }));

  // Attendance trend by date
  const dateMap = new Map<string, { present: number; absent: number; leave: number }>();
  for (const a of yearAttendance) {
    const cur = dateMap.get(a.date) || { present: 0, absent: 0, leave: 0 };
    if (a.status === 'present') cur.present += 1;
    else if (a.status === 'absent') cur.absent += 1;
    else cur.leave += 1;
    dateMap.set(a.date, cur);
  }
  const attendanceTrendData = Array.from(dateMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-10)
    .map(([date, counts]) => {
      const denom = counts.present + counts.absent;
      const pct = denom > 0 ? Math.round((counts.present / denom) * 100) : 100;
      return { date: date.slice(5), attendancePct: pct, present: counts.present, absent: counts.absent };
    });

  // 1. STUDENT / GUARDIAN DASHBOARD
  if (activeRole === 'guardian') {
    const linkedStudents = isSandbox
      ? yearStudents.filter((s) => s.guardianUid === 'demo_guardian')
      : yearStudents.filter(
          (s) => s.guardianUid === firebaseUser?.uid || userProfile?.linkedStudentIds.includes(s.id)
        );

    const activeYearLabel = academicYears.find((y) => y.id === activeYearId)?.label || '';

    return (
      <div className="space-y-6">
        {linkedStudents.length === 0 ? (
          <div className="bg-white border border-[#E2E8E5] rounded-xl p-8 text-center">
            <p className="text-sm text-[#4B635E]">{t('noRecords')}</p>
          </div>
        ) : (
          linkedStudents.map((st) => {
            const stClass = classes.find((c) => c.id === st.classId);
            const stAtt = yearAttendance.filter((a) => a.studentId === st.id);
            const attSummary = calculateMonthlyAttendancePercentage(stAtt);
            const approvedResult = yearResults.find(
              (r) => r.studentId === st.id && r.approvalStatus === 'approved'
            );
            const stWeeklyMarks = marks.filter(
              (m) => m.studentId === st.id && m.assessmentType === 'weekly'
            );
            const classSyllabus = yearSyllabus.filter((sy) => sy.classId === st.classId);
            const sylProgress = calculateSyllabusProgress(classSyllabus);

            return (
              <div key={st.id} className="bg-white border border-[#E2E8E5] rounded-xl p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8E5] pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-[#0B4F4A]">{st.name}</h2>
                    <p className="text-xs text-[#4B635E] mt-1">
                      <span className="font-mono-num">{st.studentCode}</span> · {t('rollNumber')} <span className="font-mono-num">{st.rollNumber}</span> ·{' '}
                      {isRtl ? stClass?.nameUr : stClass?.nameEn}
                    </p>
                  </div>
                  {approvedResult ? (
                    <button
                      type="button"
                      onClick={async () => {
                        const courseMarks = courses.map((course) => ({
                          course,
                          mark: marks.find(
                            (m) => m.studentId === st.id && m.courseId === course.id && m.status === 'approved'
                          ),
                        }));
                        await exportReportCardPdf({
                          student: st,
                          className: (isRtl ? stClass?.nameUr : stClass?.nameEn) || '',
                          yearLabel: activeYearLabel,
                          result: approvedResult,
                          courseMarks,
                          language: lang,
                        });
                        showToast('success', t('downloadReportCard'));
                      }}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0D5C53] text-white text-xs font-semibold hover:bg-[#09433D]"
                    >
                      <Download className="w-4 h-4" />
                      <span>{t('downloadReportCard')}</span>
                    </button>
                  ) : (
                    <span className="text-xs text-amber-700 font-medium">{t('awaitingAdminApproval')}</span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="border border-[#E2E8E5] rounded-lg p-4">
                    <div className="text-xs text-[#4B635E]">{t('monthlyAttendancePct')}</div>
                    <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{attSummary.percentage}%</div>
                    <div className="text-[11px] text-[#64748B] mt-1">
                      {attSummary.presentDays}/{attSummary.applicableDays} {t('applicableDays')}
                    </div>
                  </div>
                  <div className="border border-[#E2E8E5] rounded-lg p-4">
                    <div className="text-xs text-[#4B635E]">{t('navSyllabus')}</div>
                    <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{sylProgress.percentage}%</div>
                    <div className="text-[11px] text-[#64748B] mt-1">
                      {sylProgress.completedChapters}/{sylProgress.totalChapters} {t('completed')}
                    </div>
                  </div>
                  <div className="border border-[#E2E8E5] rounded-lg p-4">
                    <div className="text-xs text-[#4B635E]">{t('navWeeklyTests')}</div>
                    <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{stWeeklyMarks.length}</div>
                    <div className="text-[11px] text-[#64748B] mt-1">
                      {stWeeklyMarks[0] ? `${stWeeklyMarks[0].percentage}%` : '-'}
                    </div>
                  </div>
                  <div className="border border-[#E2E8E5] rounded-lg p-4">
                    <div className="text-xs text-[#4B635E]">{t('grade')}</div>
                    <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">
                      {approvedResult ? `${approvedResult.grade} (${approvedResult.weightedPercentage}%)` : '-'}
                    </div>
                    <div className="text-[11px] text-[#64748B] mt-1">
                      {approvedResult ? `${t('classPosition')} #${approvedResult.classPosition}` : t('awaitingAdminApproval')}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    );
  }

  // 2. TEACHER / USTADHA DASHBOARD
  if (activeRole === 'teacher') {
    const teacherRecord = isSandbox
      ? teachers.find((tch) => tch.uid === 'demo_teacher')
      : teachers.find((tch) => tch.uid === firebaseUser?.uid);
    const assignedClassIds = teacherRecord?.assignedClassIds || userProfile?.assignedClassIds || [];
    const assignedCourseIds = teacherRecord?.assignedCourseIds || userProfile?.assignedCourseIds || [];

    const scopedClasses = classes.filter((c) => assignedClassIds.includes(c.id));
    const scopedCourses = courses.filter((c) => assignedCourseIds.includes(c.id));
    const scopedStudents = yearStudents.filter((s) => assignedClassIds.includes(s.classId));
    const scopedSyllabus = calculateSyllabusProgress(
      yearSyllabus.filter((sy) => assignedClassIds.includes(sy.classId))
    );

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
            <div className="text-xs text-[#4B635E]">{t('totalClasses')}</div>
            <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{scopedClasses.length}</div>
          </div>
          <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
            <div className="text-xs text-[#4B635E]">{t('totalCourses')}</div>
            <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{scopedCourses.length}</div>
          </div>
          <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
            <div className="text-xs text-[#4B635E]">{t('totalStudents')}</div>
            <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{scopedStudents.length}</div>
          </div>
          <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
            <div className="text-xs text-[#4B635E]">{t('navSyllabus')}</div>
            <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{scopedSyllabus.percentage}%</div>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8E5] rounded-xl p-6">
          <h2 className="text-base font-bold text-[#112A26] mb-4">{t('quickActions')}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {(
              [
                ['attendance', t('navAttendance')],
                ['weeklyTests', t('createWeeklyTest')],
                ['examinations', t('enterMarks')],
                ['syllabus', t('navSyllabus')],
                ['questionBank', t('navQuestionBank')],
                ['paperGenerator', t('generatePaperAI')],
                ['paperChecking', t('navPaperChecking')],
              ] as Array<[NavSection, string]>
            ).map(([tab, label]) => (
              <button
                key={tab}
                type="button"
                onClick={() => onNavigate(tab)}
                className="flex items-center justify-between gap-2 px-4 py-3 rounded-lg border border-[#CBD5E1] hover:border-[#0D5C53] hover:bg-[#F3F8F7] text-sm font-medium text-[#112A26] transition-colors"
              >
                <span className="truncate">{label}</span>
                <ArrowRight className={`w-4 h-4 text-[#0D5C53] shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 3. ADMIN / MOHTAMIMA DASHBOARD
  const alerts = notifications.filter((n) => n.type === 'attendance_alert' || !n.read).slice(0, 5);

  return (
    <div className="space-y-6">
      {!isSandbox && classes.length === 0 && (
        <div className="bg-white border border-[#0D5C53] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#0B4F4A]">{t('initializeDatabase')}</h2>
            <p className="text-xs text-[#4B635E] mt-1">
              {isRtl
                ? 'اپنے فائر اسٹور ڈیٹا بیس میں ابتدائی درجات، مضامین (صرف، نحو، فقہ، ترجمہ، عقیدہ) اور نصاب شامل کریں۔'
                : 'Populate initial classes, Sarf/Nahw/Fiqh/Tarjuma/Aqeeda courses, sample students, and question bank in Firestore.'}
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={async () => {
              setSeeding(true);
              try {
                await seedInitialFirestore();
              } catch {
                showToast('error', t('saveError'));
              } finally {
                setSeeding(false);
              }
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D] disabled:opacity-60"
          >
            <Database className="w-4 h-4" />
            <span>{seeding ? t('loading') : t('initializeDatabase')}</span>
          </button>
        </div>
      )}

      {/* 8 Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-4">
          <div className="text-xs text-[#4B635E]">{t('totalStudents')}</div>
          <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{yearStudents.length}</div>
        </div>
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-4">
          <div className="text-xs text-[#4B635E]">{t('totalTeachers')}</div>
          <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{teachers.length}</div>
        </div>
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-4">
          <div className="text-xs text-[#4B635E]">{t('totalClasses')}</div>
          <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{classes.length}</div>
        </div>
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-4">
          <div className="text-xs text-[#4B635E]">{t('totalCourses')}</div>
          <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{courses.length}</div>
        </div>
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-4">
          <div className="text-xs text-[#4B635E]">{t('todaysAttendance')}</div>
          <div className="text-2xl font-bold font-mono-num text-[#16A34A] mt-1">{todayRate}%</div>
        </div>
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-4">
          <div className="text-xs text-[#4B635E]">{t('absentStudents')}</div>
          <div className="text-2xl font-bold font-mono-num text-[#DC2626] mt-1">{absentToday}</div>
        </div>
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-4">
          <div className="text-xs text-[#4B635E]">{t('pendingApprovals')}</div>
          <div className="text-2xl font-bold font-mono-num text-[#D97706] mt-1">{pendingApprovalsCount}</div>
        </div>
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-4">
          <div className="text-xs text-[#4B635E]">{t('upcomingExams')}</div>
          <div className="text-2xl font-bold font-mono-num text-[#0B4F4A] mt-1">{yearExams.length}</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
          <h2 className="text-sm font-bold text-[#112A26] mb-4">{t('attendanceTrends')}</h2>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={attendanceTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E5" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#4B635E' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#4B635E' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="attendancePct"
                  stroke="#0D5C53"
                  fill="#CBE2DF"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
          <h2 className="text-sm font-bold text-[#112A26] mb-4">{t('classDistribution')}</h2>
          <div className="h-64 w-full" dir="ltr">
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
        </div>
      </div>

      {/* Alerts & Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#112A26] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#D97706]" />
              <span>{t('importantAlerts')}</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="text-xs font-semibold text-[#0D5C53] hover:underline"
            >
              {t('navNotifications')}
            </button>
          </div>
          {alerts.length === 0 ? (
            <p className="text-xs text-[#4B635E]">{t('noRecords')}</p>
          ) : (
            <div className="divide-y divide-[#E2E8E5]">
              {alerts.map((n) => (
                <div key={n.id} className="py-3">
                  <div className="text-xs font-semibold text-[#112A26]">
                    {isRtl && n.titleUr ? n.titleUr : n.titleEn}
                  </div>
                  <div className="text-xs text-[#4B635E] mt-1">
                    {isRtl && n.messageUr ? n.messageUr : n.messageEn}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#112A26]">{t('recentActivity')}</h2>
            <span className="text-xs text-[#64748B] font-mono-num">{weeklyTests.length} {t('navWeeklyTests')}</span>
          </div>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-[#4B635E]">{t('noRecords')}</p>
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
}
