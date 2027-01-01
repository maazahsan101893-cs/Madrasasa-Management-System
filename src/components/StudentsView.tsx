import React, { useEffect, useMemo, useState } from 'react';
import { Archive, Eye, Plus, RotateCcw, Search, Trash2, User } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useData } from '../context/DataContext';
import { calculateMonthlyAttendancePercentage } from '../utils/academicLogic';
import type { Student } from '../types';

export function StudentsView() {
  const { t, isRtl } = useI18n();
  const {
    activeRole,
    activeYearId,
    students,
    classes,
    attendance,
    results,
    admitStudent,
    updateStudent,
    deleteStudent,
    showToast,
  } = useData();

  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [selectedProfile, setSelectedProfile] = useState<Student | null>(null);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [name, setName] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [dob, setDob] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [classId, setClassId] = useState('');
  const [admissionDate, setAdmissionDate] = useState('');
  const [remarks, setRemarks] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const yearClasses = classes.filter((c) => c.academicYearId === activeYearId);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (s.academicYearId !== activeYearId) return false;
      if (classFilter !== 'all' && s.classId !== classFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        String(s.rollNumber).includes(q) ||
        s.guardianName.toLowerCase().includes(q)
      );
    });
  }, [students, activeYearId, classFilter, search]);

  const resetForm = () => {
    setName('');
    setGuardianName('');
    setDob('');
    setAddress('');
    setPhone('');
    setGuardianPhone('');
    setClassId('');
    setAdmissionDate('');
    setRemarks('');
    setPhotoFile(null);
    setPhotoPreview('');
    setEditingStudent(null);
  };

  const openEdit = (st: Student) => {
    setEditingStudent(st);
    setName(st.name);
    setGuardianName(st.guardianName);
    setDob(st.dob || '');
    setAddress(st.address || '');
    setPhone(st.phone || '');
    setGuardianPhone(st.guardianPhone || '');
    setClassId(st.classId);
    setAdmissionDate(st.admissionDate);
    setRemarks(st.remarks || '');
    setPhotoPreview(st.photoUrl || '');
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !guardianName.trim() || !classId || !admissionDate || (!editingStudent && !activeYearId)) {
      showToast('error', t('requiredFieldError'));
      return;
    }

    setSubmitting(true);
    try {
      if (editingStudent) {
        await updateStudent(editingStudent.id, {
          name: name.trim(),
          guardianName: guardianName.trim(),
          dob,
          address,
          phone,
          guardianPhone,
          classId,
          admissionDate,
          remarks,
        });
      } else {
        await admitStudent({
          name: name.trim(),
          guardianName: guardianName.trim(),
          dob,
          address,
          phone,
          guardianPhone,
          classId,
          academicYearId: activeYearId,
          admissionDate,
          remarks,
          photoUrl: '',
          photoFile,
        });
      }
      showToast('success', t('saveSuccess'));
      setShowForm(false);
      resetForm();
    } catch {
      showToast('error', t('saveError'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E2E8E5] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className={`w-4 h-4 text-[#64748B] absolute top-3 ${isRtl ? 'right-3' : 'left-3'}`} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchPlaceholder')}
              aria-label={t('searchPlaceholder')}
              className={`w-full border border-[#CBD5E1] rounded-lg py-2 text-sm ${isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'}`}
            />
          </div>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            aria-label={t('selectClass')}
            className="border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="all">{t('allClasses')}</option>
            {yearClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {isRtl ? c.nameUr : c.nameEn}
              </option>
            ))}
          </select>
        </div>

        {activeRole === 'admin' && (
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm((prev) => !prev);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D] whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{t('newAdmission')}</span>
          </button>
        )}
      </div>

      {/* Admission / Edit Form */}
      {showForm && activeRole === 'admin' && (
        <form onSubmit={handleSubmit} className="bg-white border border-[#0D5C53] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8E5] pb-3">
            <h2 className="text-base font-bold text-[#0B4F4A]">
              {editingStudent ? `${t('edit')} — ${editingStudent.studentCode}` : t('newAdmission')}
            </h2>
            <button type="button" onClick={() => setShowForm(false)} className="text-xs text-[#4B635E] hover:underline">
              {t('cancel')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('studentName')} *</label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('guardianName')} *</label>
              <input
                required
                type="text"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('dob')}</label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('selectClass')} *</label>
              <select
                required
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm bg-white"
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
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('admissionDate')} *</label>
              <input
                required
                type="date"
                value={admissionDate}
                onChange={(e) => setAdmissionDate(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('guardianPhone')}</label>
              <input
                type="tel"
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('phone')}</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('address')}</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('remarks')}</label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('studentPhoto')}</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setPhotoFile(file);
                  if (file) setPhotoPreview(URL.createObjectURL(file));
                }}
                className="w-full text-xs text-[#4B635E]"
              />
              {photoPreview && (
                <img src={photoPreview} alt="Preview" className="mt-2 w-12 h-12 rounded-lg object-cover border border-[#E2E8E5]" />
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-sm font-medium"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D] disabled:opacity-60"
            >
              {submitting ? t('loading') : t('save')}
            </button>
          </div>
        </form>
      )}

      {/* Students Table */}
      <div className="bg-white border border-[#E2E8E5] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F3F7F6] border-b border-[#E2E8E5] text-xs text-[#334E49]">
              <tr>
                <th className="px-4 py-3 text-start">{t('studentId')}</th>
                <th className="px-4 py-3 text-start">{t('rollNumber')}</th>
                <th className="px-4 py-3 text-start">{t('studentName')}</th>
                <th className="px-4 py-3 text-start">{t('guardianName')}</th>
                <th className="px-4 py-3 text-start">{t('selectClass')}</th>
                <th className="px-4 py-3 text-start">{t('status')}</th>
                <th className="px-4 py-3 text-end">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8E5]">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-[#4B635E]">
                    {t('noRecords')}
                  </td>
                </tr>
              ) : (
                filteredStudents.map((st) => {
                  const cls = classes.find((c) => c.id === st.classId);
                  return (
                    <tr key={st.id} className="hover:bg-[#F9F8F4]">
                      <td className="px-4 py-3 font-mono-num text-xs font-semibold text-[#0B4F4A]">{st.studentCode}</td>
                      <td className="px-4 py-3 font-mono-num">{st.rollNumber}</td>
                      <td className="px-4 py-3 font-semibold">{st.name}</td>
                      <td className="px-4 py-3 text-[#4B635E]">{st.guardianName}</td>
                      <td className="px-4 py-3">{isRtl ? cls?.nameUr : cls?.nameEn}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-semibold ${st.status === 'active' ? 'text-[#16A34A]' : 'text-[#64748B]'}`}>
                          {st.status === 'active' || st.status === 'archived' || st.status === 'graduated'
                            ? t(st.status)
                            : st.status.charAt(0).toUpperCase() + st.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-end">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedProfile(st)}
                            className="text-xs font-medium text-[#0D5C53] hover:underline inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{t('viewProfile')}</span>
                          </button>
                          {activeRole === 'admin' && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEdit(st)}
                                className="text-xs font-medium text-[#334E49] hover:underline"
                              >
                                {t('edit')}
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await updateStudent(st.id, {
                                      status: st.status === 'active' ? 'archived' : 'active',
                                    });
                                    showToast('success', t('saveSuccess'));
                                  } catch {
                                    showToast('error', t('saveError'));
                                  }
                                }}
                                className="text-xs font-medium text-amber-700 hover:underline inline-flex items-center gap-1"
                              >
                                {st.status === 'active' ? <Archive className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
                                <span>{st.status === 'active' ? t('archive') : t('reactivate')}</span>
                              </button>
                              <button
                                type="button"
                                aria-label={`${t('delete')} ${st.name}`}
                                onClick={() => setConfirmDeleteTarget(st)}
                                className="text-xs font-medium text-red-700 hover:underline inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>{t('delete')}</span>
                              </button>
                            </>
                          )}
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

      {/* Student Profile Modal */}
      {selectedProfile && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8E5] rounded-2xl max-w-xl w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E8E5] pb-3">
              <div className="flex items-center gap-3">
                {selectedProfile.photoUrl ? (
                  <img src={selectedProfile.photoUrl} alt={selectedProfile.name} className="w-12 h-12 rounded-xl object-cover border border-[#E2E8E5]" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-[#EEF6F5] flex items-center justify-center text-[#0D5C53]">
                    <User className="w-6 h-6" />
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-bold text-[#0B4F4A]">{selectedProfile.name}</h3>
                  <p className="text-xs text-[#4B635E]">
                    <span className="font-mono-num">{selectedProfile.studentCode}</span> · {t('rollNumber')} <span className="font-mono-num">{selectedProfile.rollNumber}</span>
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setSelectedProfile(null)} className="text-xs font-semibold text-[#4B635E]">
                {t('close')}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><strong>{t('guardianName')}:</strong> {selectedProfile.guardianName}</div>
              <div><strong>{t('guardianPhone')}:</strong> {selectedProfile.guardianPhone || '-'}</div>
              <div><strong>{t('dob')}:</strong> {selectedProfile.dob || '-'}</div>
              <div><strong>{t('admissionDate')}:</strong> {selectedProfile.admissionDate}</div>
              <div className="col-span-2"><strong>{t('address')}:</strong> {selectedProfile.address || '-'}</div>
              <div className="col-span-2"><strong>{t('remarks')}:</strong> {selectedProfile.remarks || '-'}</div>
            </div>

            <div className="border-t border-[#E2E8E5] pt-3 grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#F9F8F4] p-3 rounded-lg border border-[#E2E8E5]">
                <div className="text-[#4B635E]">{t('monthlyAttendancePct')}</div>
                <div className="text-lg font-bold font-mono-num text-[#0B4F4A]">
                  {calculateMonthlyAttendancePercentage(attendance.filter((a) => a.studentId === selectedProfile.id)).percentage}%
                </div>
              </div>
              <div className="bg-[#F9F8F4] p-3 rounded-lg border border-[#E2E8E5]">
                <div className="text-[#4B635E]">{t('navResults')}</div>
                <div className="text-lg font-bold font-mono-num text-[#0B4F4A]">
                  {(() => {
                    const res = results.find((r) => r.studentId === selectedProfile.id);
                    return res ? `${res.weightedPercentage}% (${res.grade})` : '-';
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-student-dialog-title"
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E2E8E5] rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 id="delete-student-dialog-title" className="text-base font-bold text-[#112A26]">
              {t('delete')} — {confirmDeleteTarget.name}
            </h3>
            <p className="text-sm text-[#4B635E]">
              {t('confirmDeleteStudent')} ({confirmDeleteTarget.studentCode})
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteTarget(null)}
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
                    await deleteStudent(confirmDeleteTarget.id);
                    if (selectedProfile?.id === confirmDeleteTarget.id) setSelectedProfile(null);
                    if (editingStudent?.id === confirmDeleteTarget.id) {
                      setShowForm(false);
                      resetForm();
                    }
                    setConfirmDeleteTarget(null);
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
