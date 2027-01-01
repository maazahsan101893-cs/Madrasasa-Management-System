import React, { useState } from 'react';
import { Check, Eye, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useData } from '../context/DataContext';
import type { StudentRegistration, TeacherRegistration } from '../types';

function formatRegDate(value: unknown): string {
  if (!value) return '-';
  if (typeof value === 'string') return value.slice(0, 10);
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    const dt = (value as { toDate: () => Date }).toDate();
    return dt.toISOString().slice(0, 10);
  }
  return '-';
}

export function AdminRegistrationsView() {
  const { t, isRtl } = useI18n();
  const {
    studentRegistrations,
    teacherRegistrations,
    academicYears,
    classes,
    courses,
    activeYearId,
    approveStudentRegistration,
    rejectStudentRegistration,
    approveTeacherRegistration,
    rejectTeacherRegistration,
    showToast,
  } = useData();

  const [tab, setTab] = useState<'students' | 'teachers'>('students');
  const [selectedStudent, setSelectedStudent] = useState<StudentRegistration | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherRegistration | null>(null);
  const [approvalYearId, setApprovalYearId] = useState<string>(activeYearId || academicYears[0]?.id || '');
  const [approvalClassId, setApprovalClassId] = useState<string>(classes[0]?.id || '');
  const [teacherClassIds, setTeacherClassIds] = useState<string[]>([]);
  const [teacherCourseIds, setTeacherCourseIds] = useState<string[]>([]);
  const [rejectRemarks, setRejectRemarks] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [busy, setBusy] = useState(false);

  const pendingStudentCount = studentRegistrations.filter((r) => r.status === 'pending').length;
  const pendingTeacherCount = teacherRegistrations.filter((r) => r.status === 'pending').length;

  const resolveRequestedClassLabel = (requestedClassId: string): string => {
    const match = classes.find((c) => c.id === requestedClassId);
    if (match) return isRtl ? match.nameUr : match.nameEn;
    return requestedClassId;
  };

  const openStudentDetails = (reg: StudentRegistration) => {
    setSelectedStudent(reg);
    setSelectedTeacher(null);
    setApprovalYearId(activeYearId || academicYears[0]?.id || '');
    const matchedClass = classes.find((c) => c.id === reg.requestedClassId);
    setApprovalClassId(matchedClass?.id || classes[0]?.id || '');
    setRejectRemarks('');
    setShowRejectBox(false);
  };

  const openTeacherDetails = (reg: TeacherRegistration) => {
    setSelectedTeacher(reg);
    setSelectedStudent(null);
    setTeacherClassIds([]);
    setTeacherCourseIds([]);
    setRejectRemarks('');
    setShowRejectBox(false);
  };

  const handleApproveStudent = async () => {
    if (!selectedStudent) return;
    if (!approvalYearId || !approvalClassId) {
      showToast(
        'error',
        isRtl
          ? 'منظوری سے پہلے براہِ کرم تعلیمی سال اور درجہ منتخب کریں۔'
          : 'Please create and select an Academic Year and Class before approving.'
      );
      return;
    }
    setBusy(true);
    try {
      await approveStudentRegistration(selectedStudent.uid, approvalClassId, approvalYearId);
      showToast('success', t('saveSuccess'));
      setSelectedStudent(null);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : t('saveError'));
    } finally {
      setBusy(false);
    }
  };

  const handleRejectStudent = async () => {
    if (!selectedStudent) return;
    if (!rejectRemarks.trim()) {
      showToast('error', t('requiredFieldError'));
      return;
    }
    setBusy(true);
    try {
      await rejectStudentRegistration(selectedStudent.uid, rejectRemarks);
      showToast('success', t('saveSuccess'));
      setSelectedStudent(null);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : t('saveError'));
    } finally {
      setBusy(false);
    }
  };

  const handleApproveTeacher = async () => {
    if (!selectedTeacher) return;
    setBusy(true);
    try {
      await approveTeacherRegistration(selectedTeacher.uid, teacherClassIds, teacherCourseIds);
      showToast('success', t('saveSuccess'));
      setSelectedTeacher(null);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : t('saveError'));
    } finally {
      setBusy(false);
    }
  };

  const handleRejectTeacher = async () => {
    if (!selectedTeacher) return;
    if (!rejectRemarks.trim()) {
      showToast('error', t('requiredFieldError'));
      return;
    }
    setBusy(true);
    try {
      await rejectTeacherRegistration(selectedTeacher.uid, rejectRemarks);
      showToast('success', t('saveSuccess'));
      setSelectedTeacher(null);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : t('saveError'));
    } finally {
      setBusy(false);
    }
  };

  const toggleId = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 bg-white border border-[#E2E8E5] rounded-xl p-1">
          <button
            type="button"
            onClick={() => setTab('students')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              tab === 'students' ? 'bg-[#0D5C53] text-white' : 'text-[#4B635E] hover:bg-[#F1F5F4]'
            }`}
          >
            {t('pendingStudentRegs')} ({pendingStudentCount})
          </button>
          <button
            type="button"
            onClick={() => setTab('teachers')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              tab === 'teachers' ? 'bg-[#0D5C53] text-white' : 'text-[#4B635E] hover:bg-[#F1F5F4]'
            }`}
          >
            {t('pendingTeacherRegs')} ({pendingTeacherCount})
          </button>
        </div>
      </div>

      {/* Students Table */}
      {tab === 'students' && (
        <div className="bg-white border border-[#E2E8E5] rounded-xl overflow-x-auto">
          {studentRegistrations.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#4B635E]">{t('noPendingRegistrations')}</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-[#F9F8F4] border-b border-[#E2E8E5] text-xs text-[#4B635E]">
                <tr>
                  <th className="text-start px-4 py-3 font-semibold">{t('applicantName')}</th>
                  <th className="text-start px-4 py-3 font-semibold">{t('emailAddress')}</th>
                  <th className="text-start px-4 py-3 font-semibold">{t('phone')}</th>
                  <th className="text-start px-4 py-3 font-semibold">{t('registrationDate')}</th>
                  <th className="text-start px-4 py-3 font-semibold">{t('requestedClass')}</th>
                  <th className="text-start px-4 py-3 font-semibold">{t('status')}</th>
                  <th className="text-end px-4 py-3 font-semibold">{t('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E5]">
                {studentRegistrations.map((reg) => (
                  <tr key={reg.uid} className="hover:bg-[#F9F8F4]/60">
                    <td className="px-4 py-3 font-semibold text-[#112A26]">{reg.fullName}</td>
                    <td className="px-4 py-3 text-[#4B635E]">{reg.email}</td>
                    <td className="px-4 py-3 font-mono-num text-[#4B635E]">{reg.phone}</td>
                    <td className="px-4 py-3 font-mono-num text-[#4B635E]">{formatRegDate(reg.createdAt)}</td>
                    <td className="px-4 py-3 text-[#112A26]">{resolveRequestedClassLabel(reg.requestedClassId)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-semibold uppercase ${
                          reg.status === 'approved'
                            ? 'text-emerald-700'
                            : reg.status === 'rejected'
                            ? 'text-red-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {reg.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-end">
                      <button
                        type="button"
                        onClick={() => openStudentDetails(reg)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0B4F4A] hover:bg-[#EEF6F5]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{t('viewDetails')}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Teachers Table */}
      {tab === 'teachers' && (
        <div className="bg-white border border-[#E2E8E5] rounded-xl overflow-x-auto">
          {teacherRegistrations.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#4B635E]">{t('noPendingRegistrations')}</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-[#F9F8F4] border-b border-[#E2E8E5] text-xs text-[#4B635E]">
                <tr>
                  <th className="text-start px-4 py-3 font-semibold">{t('applicantName')}</th>
                  <th className="text-start px-4 py-3 font-semibold">{t('emailAddress')}</th>
                  <th className="text-start px-4 py-3 font-semibold">{t('phone')}</th>
                  <th className="text-start px-4 py-3 font-semibold">{t('registrationDate')}</th>
                  <th className="text-start px-4 py-3 font-semibold">{t('qualifications')}</th>
                  <th className="text-start px-4 py-3 font-semibold">{t('status')}</th>
                  <th className="text-end px-4 py-3 font-semibold">{t('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E5]">
                {teacherRegistrations.map((reg) => (
                  <tr key={reg.uid} className="hover:bg-[#F9F8F4]/60">
                    <td className="px-4 py-3 font-semibold text-[#112A26]">{reg.fullName}</td>
                    <td className="px-4 py-3 text-[#4B635E]">{reg.email}</td>
                    <td className="px-4 py-3 font-mono-num text-[#4B635E]">{reg.phone}</td>
                    <td className="px-4 py-3 font-mono-num text-[#4B635E]">{formatRegDate(reg.createdAt)}</td>
                    <td className="px-4 py-3 text-[#112A26]">{reg.qualifications}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-semibold uppercase ${
                          reg.status === 'approved'
                            ? 'text-emerald-700'
                            : reg.status === 'rejected'
                            ? 'text-red-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {reg.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-end">
                      <button
                        type="button"
                        onClick={() => openTeacherDetails(reg)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0B4F4A] hover:bg-[#EEF6F5]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{t('viewDetails')}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Student Detail & Review Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E2E8E5] max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#E2E8E5] pb-3">
              <h3 className="text-lg font-bold text-[#0B4F4A]">{t('approveStudentTitle')}</h3>
              <button type="button" onClick={() => setSelectedStudent(null)} className="p-1 text-[#4B635E]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedStudent.photoUrl && (
              <img
                src={selectedStudent.photoUrl}
                alt={selectedStudent.fullName}
                className="w-20 h-20 rounded-xl object-cover border border-[#E2E8E5]"
              />
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div><dt className="text-[#64748B]">{t('fullName')}</dt><dd className="font-semibold">{selectedStudent.fullName}</dd></div>
              <div><dt className="text-[#64748B]">{t('fatherName')}</dt><dd className="font-semibold">{selectedStudent.fatherName}</dd></div>
              <div><dt className="text-[#64748B]">{t('dob')}</dt><dd className="font-mono-num">{selectedStudent.dob}</dd></div>
              <div><dt className="text-[#64748B]">{t('requestedClass')}</dt><dd className="font-semibold">{resolveRequestedClassLabel(selectedStudent.requestedClassId)}</dd></div>
              <div><dt className="text-[#64748B]">{t('phone')}</dt><dd className="font-mono-num">{selectedStudent.phone}</dd></div>
              <div><dt className="text-[#64748B]">{t('guardianPhone')}</dt><dd className="font-mono-num">{selectedStudent.guardianPhone}</dd></div>
              <div className="sm:col-span-2"><dt className="text-[#64748B]">{t('emailAddress')}</dt><dd>{selectedStudent.email}</dd></div>
              <div className="sm:col-span-2"><dt className="text-[#64748B]">{t('address')}</dt><dd>{selectedStudent.address}</dd></div>
              {selectedStudent.additionalInfo && (
                <div className="sm:col-span-2"><dt className="text-[#64748B]">{t('additionalInfo')}</dt><dd>{selectedStudent.additionalInfo}</dd></div>
              )}
              {selectedStudent.rejectionRemarks && (
                <div className="sm:col-span-2"><dt className="text-red-700">{t('rejectionRemarksLabel')}</dt><dd className="text-red-800">{selectedStudent.rejectionRemarks}</dd></div>
              )}
            </dl>

            {selectedStudent.status === 'pending' && (
              <div className="space-y-4 border-t border-[#E2E8E5] pt-4">
                {!showRejectBox ? (
                  <>
                    <p className="text-xs text-[#4B635E]">{t('assignAcademicYearAndClass')}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <select
                        value={approvalYearId}
                        onChange={(e) => setApprovalYearId(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm bg-white"
                      >
                        <option value="">{t('academicYear')}</option>
                        {academicYears.map((y) => (
                          <option key={y.id} value={y.id}>{y.label}</option>
                        ))}
                      </select>
                      <select
                        value={approvalClassId}
                        onChange={(e) => setApprovalClassId(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm bg-white"
                      >
                        <option value="">{t('selectClass')}</option>
                        {classes.map((c) => (
                          <option key={c.id} value={c.id}>{isRtl ? c.nameUr : c.nameEn}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleApproveStudent}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D] disabled:opacity-60"
                      >
                        <Check className="w-4 h-4" />
                        <span>{t('approve')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setShowRejectBox(true)}
                        className="px-4 py-2 rounded-lg border border-red-300 text-red-700 text-sm font-semibold hover:bg-red-50"
                      >
                        {t('reject')}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-3">
                    <textarea
                      rows={3}
                      value={rejectRemarks}
                      onChange={(e) => setRejectRemarks(e.target.value)}
                      placeholder={t('rejectionRemarksPlaceholder')}
                      className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
                    />
                    <div className="flex gap-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleRejectStudent}
                        className="px-4 py-2 rounded-lg bg-red-700 text-white text-sm font-semibold hover:bg-red-800 disabled:opacity-60"
                      >
                        {t('rejectWithRemarks')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowRejectBox(false)}
                        className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-sm text-[#334E49]"
                      >
                        {t('cancel')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Teacher Detail & Review Modal */}
      {selectedTeacher && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E2E8E5] max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#E2E8E5] pb-3">
              <h3 className="text-lg font-bold text-[#0B4F4A]">{t('approveTeacherTitle')}</h3>
              <button type="button" onClick={() => setSelectedTeacher(null)} className="p-1 text-[#4B635E]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedTeacher.photoUrl && (
              <img
                src={selectedTeacher.photoUrl}
                alt={selectedTeacher.fullName}
                className="w-20 h-20 rounded-xl object-cover border border-[#E2E8E5]"
              />
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div><dt className="text-[#64748B]">{t('fullName')}</dt><dd className="font-semibold">{selectedTeacher.fullName}</dd></div>
              <div><dt className="text-[#64748B]">{t('fatherName')}</dt><dd className="font-semibold">{selectedTeacher.fatherName}</dd></div>
              <div><dt className="text-[#64748B]">{t('dob')}</dt><dd className="font-mono-num">{selectedTeacher.dob}</dd></div>
              <div><dt className="text-[#64748B]">{t('phone')}</dt><dd className="font-mono-num">{selectedTeacher.phone}</dd></div>
              <div><dt className="text-[#64748B]">{t('qualifications')}</dt><dd className="font-semibold">{selectedTeacher.qualifications}</dd></div>
              <div><dt className="text-[#64748B]">{t('teachingExperience')}</dt><dd>{selectedTeacher.teachingExperience}</dd></div>
              <div className="sm:col-span-2"><dt className="text-[#64748B]">{t('specializationSubjects')}</dt><dd>{selectedTeacher.specialization}</dd></div>
              <div className="sm:col-span-2"><dt className="text-[#64748B]">{t('emailAddress')}</dt><dd>{selectedTeacher.email}</dd></div>
              <div className="sm:col-span-2"><dt className="text-[#64748B]">{t('address')}</dt><dd>{selectedTeacher.address}</dd></div>
              {selectedTeacher.additionalInfo && (
                <div className="sm:col-span-2"><dt className="text-[#64748B]">{t('additionalInfo')}</dt><dd>{selectedTeacher.additionalInfo}</dd></div>
              )}
              {selectedTeacher.rejectionRemarks && (
                <div className="sm:col-span-2"><dt className="text-red-700">{t('rejectionRemarksLabel')}</dt><dd className="text-red-800">{selectedTeacher.rejectionRemarks}</dd></div>
              )}
            </dl>

            {selectedTeacher.status === 'pending' && (
              <div className="space-y-4 border-t border-[#E2E8E5] pt-4">
                {!showRejectBox ? (
                  <>
                    <p className="text-xs text-[#4B635E]">{t('assignClassesAndCoursesTeacher')}</p>
                    {classes.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-semibold text-[#334E49]">{t('assignedClasses')}</div>
                        <div className="flex flex-wrap gap-2">
                          {classes.map((c) => (
                            <label key={c.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#CBD5E1] text-xs cursor-pointer">
                              <input
                                type="checkbox"
                                checked={teacherClassIds.includes(c.id)}
                                onChange={() => setTeacherClassIds((prev) => toggleId(prev, c.id))}
                              />
                              <span>{isRtl ? c.nameUr : c.nameEn}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                    {courses.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-semibold text-[#334E49]">{t('assignedCourses')}</div>
                        <div className="flex flex-wrap gap-2">
                          {courses.map((c) => (
                            <label key={c.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#CBD5E1] text-xs cursor-pointer">
                              <input
                                type="checkbox"
                                checked={teacherCourseIds.includes(c.id)}
                                onChange={() => setTeacherCourseIds((prev) => toggleId(prev, c.id))}
                              />
                              <span>{isRtl ? c.nameUr : c.nameEn}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleApproveTeacher}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D] disabled:opacity-60"
                      >
                        <Check className="w-4 h-4" />
                        <span>{t('approve')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setShowRejectBox(true)}
                        className="px-4 py-2 rounded-lg border border-red-300 text-red-700 text-sm font-semibold hover:bg-red-50"
                      >
                        {t('reject')}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-3">
                    <textarea
                      rows={3}
                      value={rejectRemarks}
                      onChange={(e) => setRejectRemarks(e.target.value)}
                      placeholder={t('rejectionRemarksPlaceholder')}
                      className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
                    />
                    <div className="flex gap-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleRejectTeacher}
                        className="px-4 py-2 rounded-lg bg-red-700 text-white text-sm font-semibold hover:bg-red-800 disabled:opacity-60"
                      >
                        {t('rejectWithRemarks')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowRejectBox(false)}
                        className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-sm text-[#334E49]"
                      >
                        {t('cancel')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
