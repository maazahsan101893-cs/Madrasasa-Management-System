import React, { useEffect, useState } from 'react';
import { Bell, Check, Database, Download, Plus, RefreshCw, Search, Shield, Trash2, UserCheck } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useData } from '../context/DataContext';
import type { Course, MadrassaClass, Student, Teacher, UserProfile, UserRole } from '../types';

function roleBadgeClasses(role: UserRole): string {
  switch (role) {
    case 'admin':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'teacher':
      return 'bg-teal-50 text-teal-800 border-teal-200';
    case 'guardian':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
}

interface UserRoleRowProps {
  user: UserProfile;
  isSelf: boolean;
  classes: MadrassaClass[];
  courses: Course[];
  students: Student[];
  onSave: (
    uid: string,
    role: UserRole,
    assignedClassIds: string[],
    assignedCourseIds: string[],
    linkedStudentIds: string[],
    status: 'active' | 'inactive'
  ) => Promise<void>;
  onRequestDelete: (user: UserProfile) => void;
}

function UserRoleRow({
  user,
  isSelf,
  classes,
  courses,
  students,
  onSave,
  onRequestDelete,
}: UserRoleRowProps) {
  const { t, isRtl } = useI18n();
  const [draftRole, setDraftRole] = useState<UserRole>(user.role);
  const [draftStatus, setDraftStatus] = useState<'active' | 'inactive'>(user.status || 'active');
  const [draftClasses, setDraftClasses] = useState<string[]>(user.assignedClassIds || []);
  const [draftCourses, setDraftCourses] = useState<string[]>(user.assignedCourseIds || []);
  const [draftStudents, setDraftStudents] = useState<string[]>(user.linkedStudentIds || []);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraftRole(user.role);
    setDraftStatus(user.status || 'active');
    setDraftClasses(user.assignedClassIds || []);
    setDraftCourses(user.assignedCourseIds || []);
    setDraftStudents(user.linkedStudentIds || []);
  }, [user]);

  const roleLabel = (role: UserRole): string => {
    switch (role) {
      case 'admin':
        return t('roleAdmin');
      case 'teacher':
        return t('roleTeacher');
      case 'guardian':
        return t('roleGuardian');
      default:
        return t('rolePending');
    }
  };

  const toggleId = (list: string[], id: string): string[] =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(
        user.uid,
        draftRole,
        draftRole === 'teacher' ? draftClasses : [],
        draftRole === 'teacher' ? draftCourses : [],
        draftRole === 'guardian' ? draftStudents : [],
        draftStatus
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 border border-[#E2E8E5] rounded-xl bg-[#FCFDFC] space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-sm text-[#112A26]">{user.displayName}</span>
            <span className={`px-2 py-0.5 text-[11px] font-semibold rounded border ${roleBadgeClasses(user.role)}`}>
              {roleLabel(user.role)}
            </span>
            {user.status === 'inactive' && (
              <span className="px-2 py-0.5 text-[11px] font-semibold rounded border bg-red-50 text-red-700 border-red-200">
                {t('inactive')}
              </span>
            )}
          </div>
          <div className="text-xs text-[#4B635E]">{user.email}</div>
          <div className="text-[11px] text-[#64748B] font-mono-num">{user.uid}</div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs text-[#4B635E] flex flex-col gap-1">
            <span>{t('userRoleLabel')}</span>
            <select
              aria-label={`${t('userRoleLabel')} ${user.displayName}`}
              disabled={isSelf || saving}
              value={draftRole}
              onChange={(e) => setDraftRole(e.target.value as UserRole)}
              className="border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 text-xs bg-white text-[#112A26] disabled:bg-[#F1F5F4] disabled:text-[#64748B]"
            >
              <option value="pending">{t('rolePending')}</option>
              <option value="admin">{t('roleAdmin')}</option>
              <option value="teacher">{t('roleTeacher')}</option>
              <option value="guardian">{t('roleGuardian')}</option>
            </select>
          </label>

          <label className="text-xs text-[#4B635E] flex flex-col gap-1">
            <span>{t('accountStatus')}</span>
            <select
              aria-label={`${t('accountStatus')} ${user.displayName}`}
              disabled={isSelf || saving}
              value={draftStatus}
              onChange={(e) => setDraftStatus(e.target.value as 'active' | 'inactive')}
              className="border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 text-xs bg-white text-[#112A26] disabled:bg-[#F1F5F4] disabled:text-[#64748B]"
            >
              <option value="active">{t('active')}</option>
              <option value="inactive">{t('inactive')}</option>
            </select>
          </label>

          <div className="flex items-center gap-2 pt-4">
            <button
              type="button"
              disabled={isSelf || saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0D5C53] text-white text-xs font-semibold hover:bg-[#09433D] disabled:opacity-50"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>{saving ? t('loading') : t('assignRole')}</span>
            </button>

            {!isSelf && (
              <button
                type="button"
                aria-label={`${t('delete')} ${user.displayName}`}
                onClick={() => onRequestDelete(user)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t('delete')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {isSelf && (
        <p className="text-[11px] text-[#64748B]">{t('cannotDemoteSelf')}</p>
      )}

      {draftRole === 'teacher' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[#E2E8E5]">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#334E49]">{t('assignedClasses')}</div>
            <div className="flex flex-wrap gap-1.5">
              {classes.length === 0 ? (
                <span className="text-xs text-[#64748B]">{t('noRecords')}</span>
              ) : (
                classes.map((cls) => (
                  <label
                    key={cls.id}
                    className="inline-flex items-center gap-1.5 border border-[#CBD5E1] bg-white rounded px-2 py-1 text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={draftClasses.includes(cls.id)}
                      onChange={() => setDraftClasses((prev) => toggleId(prev, cls.id))}
                    />
                    <span>{isRtl ? cls.nameUr : cls.nameEn}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#334E49]">{t('assignedCourses')}</div>
            <div className="flex flex-wrap gap-1.5">
              {courses.length === 0 ? (
                <span className="text-xs text-[#64748B]">{t('noRecords')}</span>
              ) : (
                courses.map((crs) => (
                  <label
                    key={crs.id}
                    className="inline-flex items-center gap-1.5 border border-[#CBD5E1] bg-white rounded px-2 py-1 text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={draftCourses.includes(crs.id)}
                      onChange={() => setDraftCourses((prev) => toggleId(prev, crs.id))}
                    />
                    <span>{isRtl ? crs.nameUr : crs.nameEn}</span>
                  </label>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {draftRole === 'guardian' && (
        <div className="space-y-1.5 pt-2 border-t border-[#E2E8E5]">
          <div className="text-xs font-semibold text-[#334E49]">{t('linkedStudents')}</div>
          <div className="flex flex-wrap gap-1.5">
            {students.length === 0 ? (
              <span className="text-xs text-[#64748B]">{t('noRecords')}</span>
            ) : (
              students.map((st) => (
                <label
                  key={st.id}
                  className="inline-flex items-center gap-1.5 border border-[#CBD5E1] bg-white rounded px-2 py-1 text-xs cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={draftStudents.includes(st.id)}
                    onChange={() => setDraftStudents((prev) => toggleId(prev, st.id))}
                  />
                  <span>
                    {st.name} ({st.studentCode})
                  </span>
                </label>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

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
    refreshUsers,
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

  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [refreshingUsers, setRefreshingUsers] = useState(false);

  const currentActorUid = isSandbox ? 'demo_admin' : firebaseUser?.uid || '';

  const filteredUsers = allUsers.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const q = userSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      u.displayName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.uid.toLowerCase().includes(q);
    return matchesRole && matchesQuery;
  });

  const pendingCount = allUsers.filter((u) => u.role === 'pending').length;

  const handleRefreshUsers = async () => {
    setRefreshingUsers(true);
    try {
      await refreshUsers();
    } catch {
      showToast('error', t('saveError'));
    } finally {
      setRefreshingUsers(false);
    }
  };

  const handleSaveUserRole = async (
    uid: string,
    role: UserRole,
    assignedClassIds: string[],
    assignedCourseIds: string[],
    linkedStudentIds: string[],
    status: 'active' | 'inactive'
  ) => {
    try {
      await assignUserRole(uid, role, assignedClassIds, assignedCourseIds, linkedStudentIds, status);
      showToast('success', t('saveSuccess'));
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : t('saveError'));
    }
  };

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
      <section className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-[#0B4F4A]">{t('userAccountsTitle')}</h2>
              {pendingCount > 0 && (
                <span className="px-2 py-0.5 text-xs font-semibold rounded border bg-amber-50 text-amber-800 border-amber-200 font-mono-num">
                  {pendingCount} {t('rolePending')}
                </span>
              )}
            </div>
            <p className="text-xs text-[#4B635E] mt-1">{t('userAccountsSubtitle')}</p>
          </div>

          {!isSandbox && (
            <button
              type="button"
              disabled={refreshingUsers}
              onClick={handleRefreshUsers}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#112A26] hover:bg-[#F1F5F4] disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingUsers ? 'animate-spin' : ''}`} />
              <span>{t('refreshUsers')}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="search"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder={t('searchPlaceholder')}
              aria-label={t('searchPlaceholder')}
              className="w-full border border-[#CBD5E1] rounded-lg ps-9 pe-3 py-1.5 text-xs bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'pending', 'admin', 'teacher', 'guardian'] as const).map((filterKey) => {
              const label =
                filterKey === 'all'
                  ? t('allRoles')
                  : filterKey === 'pending'
                  ? t('rolePending')
                  : filterKey === 'admin'
                  ? t('roleAdmin')
                  : filterKey === 'teacher'
                  ? t('roleTeacher')
                  : t('roleGuardian');
              return (
                <button
                  key={filterKey}
                  type="button"
                  onClick={() => setRoleFilter(filterKey)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    roleFilter === filterKey
                      ? 'bg-[#0D5C53] text-white border-[#0D5C53]'
                      : 'bg-white text-[#334E49] border-[#CBD5E1] hover:bg-[#F3F8F7]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          {filteredUsers.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#4B635E] border border-dashed border-[#CBD5E1] rounded-xl">
              {t('noRecords')}
            </div>
          ) : (
            filteredUsers.map((u) => (
              <UserRoleRow
                key={u.uid}
                user={u}
                isSelf={u.uid === currentActorUid}
                classes={classes}
                courses={courses}
                students={students}
                onSave={handleSaveUserRole}
                onRequestDelete={setConfirmDeleteUser}
              />
            ))
          )}
        </div>
      </section>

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

  const handleDownloadJson = async () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      institution: 'Jamia Sayeda Fatima Uz Zahra Lil Banat',
      exportType: 'client_json_export',
      academicYears: data.academicYears,
      classes: data.classes,
      courses: data.courses,
      students: data.students,
      attendance: data.attendance,
      marks: data.marks,
      results: data.results,
      questionBank: data.questionBank,
    };
    const jsonString = JSON.stringify(payload, null, 2);
    let sha256 = '';
    try {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(jsonString));
      sha256 = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      sha256 = '';
    }
    const finalContent = JSON.stringify({ ...payload, sha256Checksum: sha256 || undefined }, null, 2);
    const blob = new Blob([finalContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Jamia_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('success', sha256 ? `JSON export downloaded (SHA-256: ${sha256.slice(0, 12)}…)` : 'JSON export downloaded.');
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

        <p className="text-xs text-[#4B635E] bg-[#F9F8F4] border border-[#E2E8E5] rounded-lg px-3 py-2">
          Note: Recording a snapshot logs current record counts in Firestore (<span className="font-mono-num">metadata_snapshot</span>). Use <strong>{t('downloadBackupJson')}</strong> to download a full JSON copy with a SHA-256 checksum. Automated scheduled exports to Cloud Storage require a user-owned Blaze Firebase project.
        </p>

        <div className="divide-y divide-[#E2E8E5] text-xs">
          {backups.map((b) => (
            <div key={b.id} className="py-2.5 flex items-center justify-between gap-4">
              <div>
                <div className="font-mono-num font-semibold">{b.id}</div>
                <div className="text-[#4B635E]">{b.snapshotSummary}</div>
              </div>
              <span className="font-mono-num text-[#0D5C53] font-semibold">
                {b.totalRecords} records ({b.backupType || 'metadata_snapshot'} · {b.status})
              </span>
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
