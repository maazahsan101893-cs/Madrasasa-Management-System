import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, CheckCheck, Save } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useData } from '../context/DataContext';
import { calculateMonthlyAttendancePercentage, detectConsecutiveAbsences } from '../utils/academicLogic';
import type { AttendanceStatus } from '../types';

export function AttendanceView() {
  const { t, isRtl } = useI18n();
  const {
    activeRole,
    activeYearId,
    classes,
    students,
    attendance,
    settings,
    saveDailyAttendance,
    showToast,
  } = useData();

  const yearClasses = classes.filter((c) => c.academicYearId === activeYearId);
  const [classId, setClassId] = useState('');
  const [date, setDate] = useState('');
  const [draftStatuses, setDraftStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [saving, setSaving] = useState(false);

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === classId && s.academicYearId === activeYearId && s.status === 'active')
        .sort((a, b) => a.rollNumber - b.rollNumber),
    [students, classId, activeYearId]
  );

  // Sync existing attendance records for selected date & class
  useEffect(() => {
    const initial: Record<string, AttendanceStatus> = {};
    for (const st of classStudents) {
      const existing = attendance.find(
        (a) => a.studentId === st.id && a.classId === classId && a.date === date
      );
      initial[st.id] = existing?.status || 'present';
    }
    setDraftStatuses(initial);
  }, [classStudents, attendance, classId, date]);

  const canMark = activeRole === 'admin' || activeRole === 'teacher';

  const markAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    for (const st of classStudents) {
      next[st.id] = 'present';
    }
    setDraftStatuses(next);
  };

  const handleSave = async () => {
    if (!classId || !date) {
      showToast('error', t('requiredFieldError'));
      return;
    }
    if (classStudents.length === 0) return;
    setSaving(true);
    try {
      await saveDailyAttendance({
        classId,
        date,
        entries: classStudents.map((st) => ({
          studentId: st.id,
          status: draftStatuses[st.id] || 'present',
        })),
      });
      showToast('success', t('attendanceSaved'));
    } catch {
      showToast('error', t('saveError'));
    } finally {
      setSaving(false);
    }
  };

  const threshold = settings.consecutiveAbsenceThreshold;
  const flaggedStudents =
    threshold > 0
      ? classStudents
          .map((st) => ({
            student: st,
            alert: detectConsecutiveAbsences(
              attendance.filter((a) => a.academicYearId === activeYearId),
              st.id,
              threshold
            ),
          }))
          .filter((item) => item.alert.triggered)
      : [];

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="bg-white border border-[#E2E8E5] rounded-xl p-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs font-medium text-[#334E49] mb-1">{t('selectClass')}</label>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value="">-- {t('selectClass')} --</option>
              {yearClasses.map((c) => (
                <option key={c.id} value={c.id}>
                  {isRtl ? c.nameUr : c.nameEn}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334E49] mb-1">{t('attendanceDate')}</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
            />
          </div>
        </div>

        {canMark && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={markAllPresent}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#0D5C53] text-[#0D5C53] text-sm font-semibold hover:bg-[#EEF6F5] min-h-[44px]"
            >
              <CheckCheck className="w-4 h-4" />
              <span>{t('markAllPresent')}</span>
            </button>
            <button
              type="button"
              disabled={saving || classStudents.length === 0}
              onClick={handleSave}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D] disabled:opacity-60 min-h-[44px]"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? t('loading') : t('saveAttendance')}</span>
            </button>
          </div>
        )}
      </div>

      {/* 3-Day Consecutive Absence Warning */}
      {flaggedStudents.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-1">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
            <AlertTriangle className="w-4 h-4" />
            <span>{t('consecutiveAbsenceAlert')}</span>
          </div>
          <div className="text-xs text-amber-800">
            {flaggedStudents.map((f) => `${f.student.name} (${f.alert.streak} days)`).join(' · ')}
          </div>
        </div>
      )}

      {/* Touch-Friendly Roll Call & Monthly Percentage */}
      <div className="bg-white border border-[#E2E8E5] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F3F7F6] border-b border-[#E2E8E5] text-xs text-[#334E49]">
              <tr>
                <th className="px-4 py-3 text-start">{t('rollNumber')}</th>
                <th className="px-4 py-3 text-start">{t('studentName')}</th>
                <th className="px-4 py-3 text-start">{t('status')} ({date})</th>
                <th className="px-4 py-3 text-end">{t('monthlyAttendancePct')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8E5]">
              {classStudents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-xs text-[#4B635E]">
                    {t('noRecords')}
                  </td>
                </tr>
              ) : (
                classStudents.map((st) => {
                  const curStatus = draftStatuses[st.id] || 'present';
                  const monthly = calculateMonthlyAttendancePercentage(
                    attendance.filter((a) => a.studentId === st.id && a.academicYearId === activeYearId)
                  );
                  return (
                    <tr key={st.id} className="hover:bg-[#F9F8F4]">
                      <td className="px-4 py-3 font-mono-num">{st.rollNumber}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#112A26]">{st.name}</div>
                        <div className="text-[11px] font-mono-num text-[#64748B]">{st.studentCode}</div>
                      </td>
                      <td className="px-4 py-3">
                        {canMark ? (
                          <div className="flex flex-wrap gap-2">
                            {(
                              [
                                ['present', t('present'), 'bg-emerald-600 text-white border-emerald-600'],
                                ['absent', t('absent'), 'bg-red-600 text-white border-red-600'],
                                ['leave', t('leave'), 'bg-amber-600 text-white border-amber-600'],
                              ] as Array<[AttendanceStatus, string, string]>
                            ).map(([val, label, activeCls]) => (
                              <button
                                key={val}
                                type="button"
                                onClick={() => setDraftStatuses((prev) => ({ ...prev, [st.id]: val }))}
                                className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors inline-flex items-center gap-1 ${
                                  curStatus === val
                                    ? activeCls
                                    : 'bg-white text-[#334E49] border-[#CBD5E1] hover:bg-[#F1F5F4]'
                                }`}
                              >
                                {curStatus === val && <Check className="w-3.5 h-3.5" />}
                                <span>{label}</span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs font-semibold">{t(curStatus)}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-end">
                        <div className="font-mono-num font-bold text-[#0B4F4A]">{monthly.percentage}%</div>
                        <div className="text-[11px] text-[#64748B] font-mono-num">
                          {monthly.presentDays}/{monthly.applicableDays} ({monthly.leaveDays} {t('leave')})
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
