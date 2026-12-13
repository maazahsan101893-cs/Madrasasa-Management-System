import React, { useEffect, useState } from 'react';
import { Bell, Check, Database, Download, Plus, Shield, Trash2 } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useData } from '../context/DataContext';
import type { Teacher, UserProfile, UserRole } from '../types';

export function UsersView() {
  const { t, isRtl } = useI18n();
  const {
    firebaseUser,
    teachers,
    classes,
    courses,
    students,
    allUsers,
    isSandbox,
    createTeacherRecord,
    deleteTeacherRecord,
    deleteUserProfile,
    assignUserRole,
    showToast,
  } = useData();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [qualification, setQualification] = useState('');
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [confirmDeleteTeacher, setConfirmDeleteTeacher] = useState<Teacher | null>(null);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState<UserProfile | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('error', t('requiredFieldError'));
      return;
    }
    try {
      await createTeacherRecord({
        uid: `tch_uid_${Date.now()}`,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        qualification: qualification.trim(),
        assignedClassIds: selectedClasses,
        assignedCourseIds: selectedCourses,
        status: 'active',
      });
      setName('');
      setEmail('');
      setPhone('');
      setQualification('');
      setSelectedClasses([]);
      setSelectedCourses([]);
      showToast('success', t('saveSuccess'));
    } catch {
      showToast('error', t('saveError'));
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreateTeacher} className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#0B4F4A]">{t('roleTeacher')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ustadha Name *" className="border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className="border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
          <input type="text" value={qualification} onChange={(e) => setQualification(e.target.value)} placeholder="Qualification (e.g., Alimah Fazilah)" className="border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap gap-2 text-xs">
            {classes.map((c) => (
              <label key={c.id} className="inline-flex items-center gap-1.5 border border-[#CBD5E1] rounded px-2 py-1">
                <input
                  type="checkbox"
                  checked={selectedClasses.includes(c.id)}
                  onChange={() =>
                    setSelectedClasses((prev) =>
                      prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                    )
                  }
                />
                <span>{isRtl ? c.nameUr : c.nameEn}</span>
              </label>
            ))}
          </div>
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D5C53] text-white text-xs font-semibold">
            <Plus className="w-4 h-4" />
            <span>{t('save')}</span>
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#E2E8E5] rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F3F7F6] border-b border-[#E2E8E5] text-xs text-[#334E49]">
            <tr>
              <th className="px-4 py-3 text-start">{t('roleTeacher')}</th>
              <th className="px-4 py-3 text-start">Email / Phone</th>
              <th className="px-4 py-3 text-start">{t('totalClasses')}</th>
              <th className="px-4 py-3 text-start">{t('totalCourses')}</th>
              <th className="px-4 py-3 text-end">{t('actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8E5]">
            {teachers.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-xs text-[#4B635E]">
                  {t('noRecords')}
                </td>
              </tr>
            ) : (
              teachers.map((tch) => (
                <tr key={tch.id}>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{tch.name}</div>
                    <div className="text-xs text-[#4B635E]">{tch.qualification || '-'}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#4B635E]">
                    <div>{tch.email || '-'}</div>
                    <div>{tch.phone || '-'}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">{tch.assignedClassIds.join(', ') || '-'}</td>
                  <td className="px-4 py-3 text-xs">{tch.assignedCourseIds.join(', ') || '-'}</td>
                  <td className="px-4 py-3 text-end">
                    <button
                      type="button"
                      aria-label={`${t('delete')} ${tch.name}`}
                      onClick={() => setConfirmDeleteTeacher(tch)}
                      className="text-xs font-medium text-red-700 hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('delete')}</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {!isSandbox && allUsers.length > 0 && (
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#0B4F4A]">Registered Firebase Users & Role Assignment</h3>
          <div className="divide-y divide-[#E2E8E5] text-xs">
            {allUsers.map((u) => (
              <div key={u.uid} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold">{u.displayName} ({u.email})</div>
                  <div className="text-[#64748B] font-mono-num">{u.uid}</div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={u.role}
                    onChange={async (e) => {
                      try {
                        await assignUserRole(
                          u.uid,
                          e.target.value as UserRole,
                          classes.map((c) => c.id),
                          courses.map((c) => c.id),
                          students.slice(0, 1).map((s) => s.id)
                        );
                        showToast('success', t('saveSuccess'));
                      } catch {
                        showToast('error', t('saveError'));
                      }
                    }}
                    className="border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 bg-white"
                  >
                    <option value="pending">pending</option>
                    <option value="admin">admin</option>
                    <option value="teacher">teacher</option>
                    <option value="guardian">guardian</option>
                  </select>
                  {u.uid !== firebaseUser?.uid && (
                    <button
                      type="button"
                      aria-label={`${t('delete')} ${u.displayName}`}
                      onClick={() => setConfirmDeleteUser(u)}
                      className="text-xs font-medium text-red-700 hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('delete')}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {confirmDeleteTeacher && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-teacher-dialog-title"
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E2E8E5] rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 id="delete-teacher-dialog-title" className="text-base font-bold text-[#112A26]">
              {t('delete')} — {confirmDeleteTeacher.name}
            </h3>
            <p className="text-sm text-[#4B635E]">{t('confirmDeleteTeacher')}</p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteTeacher(null)}
                className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-sm font-medium"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await deleteTeacherRecord(confirmDeleteTeacher.id);
                    setConfirmDeleteTeacher(null);
                    showToast('success', t('deleteSuccess'));
                  } catch {
                    showToast('error', t('deleteError'));
                  } finally {
                    setDeleting(false);
                  }
                }}
                className="px-4 py-2 rounded-lg bg-red-700 text-white text-sm font-semibold hover:bg-red-800 disabled:opacity-60"
              >
                {deleting ? t('loading') : t('delete')}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDeleteUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-user-dialog-title"
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E2E8E5] rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 id="delete-user-dialog-title" className="text-base font-bold text-[#112A26]">
              {t('delete')} — {confirmDeleteUser.displayName}
            </h3>
            <p className="text-sm text-[#4B635E]">
              {t('confirmDeleteUser')} ({confirmDeleteUser.email})
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteUser(null)}
                className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-sm font-medium"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await deleteUserProfile(confirmDeleteUser.uid);
                    setConfirmDeleteUser(null);
                    showToast('success', t('deleteSuccess'));
                  } catch {
                    showToast('error', t('deleteError'));
                  } finally {
                    setDeleting(false);
                  }
                }}
                className="px-4 py-2 rounded-lg bg-red-700 text-white text-sm font-semibold hover:bg-red-800 disabled:opacity-60"
              >
                {deleting ? t('loading') : t('delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AcademicYearsView() {
  const { t } = useI18n();
  const { academicYears, createAcademicYear, setAcademicYearStatus, showToast } = useData();
  const [label, setLabel] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [examsPerYear, setExamsPerYear] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !startDate || !endDate || examsPerYear < 1 || examsPerYear > 12) {
      showToast('error', t('requiredFieldError'));
      return;
    }
    setSubmitting(true);
    try {
      await createAcademicYear({
        label: label.trim(),
        startDate,
        endDate,
        status: 'upcoming',
        examsPerYear,
      });
      setLabel('');
      setStartDate('');
      setEndDate('');
      setExamsPerYear(0);
      showToast('success', t('saveSuccess'));
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : t('saveError'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="bg-white border border-[#E2E8E5] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-xs text-[#334E49] mb-1">{t('academicYear')} *</label>
          <input type="text" placeholder="YYYY-YYYY" value={label} onChange={(e) => setLabel(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs text-[#334E49] mb-1">Start Date</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs text-[#334E49] mb-1">End Date</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs text-[#334E49] mb-1">{t('examOrder')}</label>
          <input type="number" min={0} max={12} value={examsPerYear} onChange={(e) => setExamsPerYear(Number(e.target.value))} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-mono-num" />
        </div>
        <button type="submit" disabled={submitting} className="px-4 py-2.5 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D] disabled:opacity-60">
          {submitting ? t('loading') : t('createAcademicYear')}
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {academicYears.map((y) => (
          <div key={y.id} className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold font-mono-num text-[#0B4F4A]">{y.label}</h3>
              <span className={`text-xs font-semibold ${y.status === 'active' ? 'text-[#16A34A]' : 'text-[#64748B]'}`}>
                {y.status}
              </span>
            </div>
            <div className="text-xs text-[#4B635E] font-mono-num">
              {y.startDate} → {y.endDate} · {y.examsPerYear} Exams
            </div>
            <div className="flex gap-2 pt-1">
              {y.status !== 'active' && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await setAcademicYearStatus(y.id, 'active');
                      showToast('success', t('saveSuccess'));
                    } catch {
                      showToast('error', t('saveError'));
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#0D5C53] text-white text-xs font-semibold"
                >
                  {t('activateYear')}
                </button>
              )}
              {y.status !== 'archived' && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await setAcademicYearStatus(y.id, 'archived');
                      showToast('success', t('saveSuccess'));
                    } catch {
                      showToast('error', t('saveError'));
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-medium"
                >
                  {t('archiveYear')}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NotificationsView() {
  const { t, isRtl } = useI18n();
  const { activeRole, notifications, createNotification, markNotificationRead, showToast } = useData();
  const [titleEn, setTitleEn] = useState('');
  const [titleUr, setTitleUr] = useState('');
  const [messageEn, setMessageEn] = useState('');
  const [targetRole, setTargetRole] = useState<'all' | 'teacher' | 'guardian'>('all');

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim() || !messageEn.trim()) {
      showToast('error', t('requiredFieldError'));
      return;
    }
    try {
      await createNotification({
        titleEn: titleEn.trim(),
        titleUr: titleUr.trim(),
        messageEn: messageEn.trim(),
        type: 'general',
        targetRole,
      });
      setTitleEn('');
      setTitleUr('');
      setMessageEn('');
      showToast('success', t('saveSuccess'));
    } catch {
      showToast('error', t('saveError'));
    }
  };

  return (
    <div className="space-y-6">
      {activeRole === 'admin' && (
        <form onSubmit={handleSend} className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#0B4F4A] flex items-center gap-2">
            <Bell className="w-4 h-4" />
            <span>{t('sendNotification')}</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input type="text" value={titleEn} onChange={(e) => setTitleEn(e.target.value)} placeholder="Title (English) *" className="border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
            <input type="text" dir="rtl" value={titleUr} onChange={(e) => setTitleUr(e.target.value)} placeholder="عنوان (اردو)" className="border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-urdu" />
            <select value={targetRole} onChange={(e) => setTargetRole(e.target.value as 'all' | 'teacher' | 'guardian')} className="border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm bg-white">
              <option value="all">All Roles</option>
              <option value="teacher">{t('roleTeacher')}</option>
              <option value="guardian">{t('roleGuardian')}</option>
            </select>
          </div>
          <div className="flex gap-3">
            <input type="text" value={messageEn} onChange={(e) => setMessageEn(e.target.value)} placeholder="Announcement Message *" className="flex-1 border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
            <button type="submit" className="px-5 py-2 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold">
              {t('submit')}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {notifications.map((n) => (
          <div key={n.id} className="bg-white border border-[#E2E8E5] rounded-xl p-4 flex items-start justify-between gap-4">
            <div>
              <div className="text-sm font-bold text-[#112A26]">
                {isRtl && n.titleUr ? n.titleUr : n.titleEn}
              </div>
              <p className="text-xs text-[#4B635E] mt-1">
                {isRtl && n.messageUr ? n.messageUr : n.messageEn}
              </p>
              <div className="text-[11px] text-[#64748B] mt-1">
                {n.type} · {n.targetRole}
              </div>
            </div>
            {!n.read && (
              <button
                type="button"
                onClick={() => markNotificationRead(n.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-medium shrink-0"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{t('markRead')}</span>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SettingsAndBackupsView() {
  const { t } = useI18n();
  const data = useData();
  const { settings, backups, auditLogs, updateSystemSettings, triggerBackup, showToast } = data;

  const [weeklyWeight, setWeeklyWeight] = useState(settings.weeklyWeight);
  const [midtermWeight, setMidtermWeight] = useState(settings.midtermWeight);
  const [finalWeight, setFinalWeight] = useState(settings.finalWeight);
  const [mcqNeg, setMcqNeg] = useState(settings.mcqNegativeMarking);
  const [mcqPenalty, setMcqPenalty] = useState(settings.mcqNegativePenalty);
  const [absenceThreshold, setAbsenceThreshold] = useState(settings.consecutiveAbsenceThreshold);
  const [examsPerYear, setExamsPerYear] = useState(settings.examsPerYear);
  const [autoBackup, setAutoBackup] = useState(settings.autoBackupEnabled);

  useEffect(() => {
    setWeeklyWeight(settings.weeklyWeight);
    setMidtermWeight(settings.midtermWeight);
    setFinalWeight(settings.finalWeight);
    setMcqNeg(settings.mcqNegativeMarking);
    setMcqPenalty(settings.mcqNegativePenalty);
    setAbsenceThreshold(settings.consecutiveAbsenceThreshold);
    setExamsPerYear(settings.examsPerYear);
    setAutoBackup(settings.autoBackupEnabled);
  }, [settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateSystemSettings({
        weeklyWeight,
        midtermWeight,
        finalWeight,
        mcqNegativeMarking: mcqNeg,
        mcqNegativePenalty: mcqPenalty,
        consecutiveAbsenceThreshold: absenceThreshold,
        examsPerYear,
        autoBackupEnabled: autoBackup,
      });
      showToast('success', t('saveSuccess'));
    } catch {
      showToast('error', t('saveError'));
    }
  };

  const handleDownloadJson = () => {
    const exportObj = {
      exportedAt: new Date().toISOString(),
      institution: 'Jamia Sayeda Fatima Uz Zahra Lil Banat',
      academicYears: data.academicYears,
      classes: data.classes,
      courses: data.courses,
      students: data.students,
      attendance: data.attendance,
      marks: data.marks,
      results: data.results,
      questionBank: data.questionBank,
    };
    const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Jamia_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSaveSettings} className="bg-white border border-[#E2E8E5] rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-bold text-[#0B4F4A]">{t('navSettings')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('weeklyWeight')}</label>
            <input type="number" min={0} max={100} value={weeklyWeight} onChange={(e) => setWeeklyWeight(Number(e.target.value))} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-mono-num" />
          </div>
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('midtermWeight')}</label>
            <input type="number" min={0} max={100} value={midtermWeight} onChange={(e) => setMidtermWeight(Number(e.target.value))} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-mono-num" />
          </div>
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('finalWeight')}</label>
            <input type="number" min={0} max={100} value={finalWeight} onChange={(e) => setFinalWeight(Number(e.target.value))} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-mono-num" />
          </div>
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('consecutiveAbsenceAlert')}</label>
            <input type="number" min={0} max={30} value={absenceThreshold} onChange={(e) => setAbsenceThreshold(Number(e.target.value))} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-mono-num" />
          </div>
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('examOrder')}</label>
            <input type="number" min={0} max={12} value={examsPerYear} onChange={(e) => setExamsPerYear(Number(e.target.value))} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-mono-num" />
          </div>
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('penaltyPerWrong')}</label>
            <input type="number" step="0.25" min={0} max={5} value={mcqPenalty} onChange={(e) => setMcqPenalty(Number(e.target.value))} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-mono-num" />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap gap-4 text-xs">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={mcqNeg} onChange={(e) => setMcqNeg(e.target.checked)} />
              <span>{t('negativeMarkingEnabled')}</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={autoBackup} onChange={(e) => setAutoBackup(e.target.checked)} />
              <span>Automated Daily Cloud Backup Policy</span>
            </label>
          </div>
          <button type="submit" className="px-5 py-2 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold">
            {t('save')}
          </button>
        </div>
      </form>

      {/* Backups */}
      <div className="bg-white border border-[#E2E8E5] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3 className="text-sm font-bold text-[#0B4F4A] flex items-center gap-2">
            <Database className="w-4 h-4" />
            <span>Backup & Data Recovery</span>
          </h3>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={async () => {
                try {
                  await triggerBackup();
                  showToast('success', t('saveSuccess'));
                } catch {
                  showToast('error', t('saveError'));
                }
              }}
              className="px-4 py-2 rounded-lg bg-[#0D5C53] text-white text-xs font-semibold"
            >
              {t('runManualBackup')}
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('downloadBackupJson')}</span>
            </button>
          </div>
        </div>

        <div className="divide-y divide-[#E2E8E5] text-xs">
          {backups.map((b) => (
            <div key={b.id} className="py-2.5 flex items-center justify-between gap-4">
              <div>
                <div className="font-mono-num font-semibold">{b.id}</div>
                <div className="text-[#4B635E]">{b.snapshotSummary}</div>
              </div>
              <span className="font-mono-num text-[#16A34A] font-semibold">{b.totalRecords} records ({b.status})</span>
            </div>
          ))}
        </div>
      </div>

      {/* Audit Trail */}
      <div className="bg-white border border-[#E2E8E5] rounded-xl p-6 space-y-3">
        <h3 className="text-sm font-bold text-[#0B4F4A] flex items-center gap-2">
          <Shield className="w-4 h-4" />
          <span>{t('auditTrail')}</span>
        </h3>
        <div className="divide-y divide-[#E2E8E5] text-xs">
          {auditLogs.map((log) => (
            <div key={log.id} className="py-2 flex items-center justify-between gap-4">
              <div>
                <span className="font-semibold">{log.action}</span> · <span className="text-[#4B635E]">{log.details}</span>
              </div>
              <span className="font-mono-num text-[#64748B]">{log.actorRole}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
