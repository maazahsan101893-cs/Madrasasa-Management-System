import React, { useState } from 'react';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useData } from '../context/DataContext';
import type { Course, MadrassaClass } from '../types';

export function AcademicsView() {
  const { t, isRtl } = useI18n();
  const {
    activeRole,
    activeYearId,
    classes,
    courses,
    teachers,
    students,
    createClass,
    deleteClass,
    createCourse,
    deleteCourse,
    showToast,
  } = useData();

  const [clsNameEn, setClsNameEn] = useState('');
  const [clsNameUr, setClsNameUr] = useState('');
  const [clsSection, setClsSection] = useState('');
  const [clsCapacity, setClsCapacity] = useState(0);

  const [crsCode, setCrsCode] = useState('');
  const [crsNameEn, setCrsNameEn] = useState('');
  const [crsNameUr, setCrsNameUr] = useState('');
  const [crsBookEn, setCrsBookEn] = useState('');
  const [crsBookUr, setCrsBookUr] = useState('');
  const [crsChapters, setCrsChapters] = useState(0);

  const [confirmDeleteClassTarget, setConfirmDeleteClassTarget] = useState<MadrassaClass | null>(null);
  const [confirmDeleteCourseTarget, setConfirmDeleteCourseTarget] = useState<Course | null>(null);
  const [deleting, setDeleting] = useState(false);

  const yearClasses = classes.filter((c) => c.academicYearId === activeYearId);

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clsNameEn.trim() || !clsNameUr.trim() || !activeYearId) {
      showToast('error', t('requiredFieldError'));
      return;
    }
    try {
      await createClass({
        nameEn: clsNameEn.trim(),
        nameUr: clsNameUr.trim(),
        section: clsSection.trim(),
        academicYearId: activeYearId,
        teacherIds: teachers.slice(0, 1).map((tch) => tch.id),
        courseIds: courses.map((crs) => crs.id),
        capacity: clsCapacity > 0 ? clsCapacity : undefined,
      });
      setClsNameEn('');
      setClsNameUr('');
      setClsSection('');
      setClsCapacity(0);
      showToast('success', t('saveSuccess'));
    } catch {
      showToast('error', t('saveError'));
    }
  };

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!crsCode.trim() || !crsNameEn.trim() || !crsNameUr.trim() || crsChapters < 1) {
      showToast('error', t('requiredFieldError'));
      return;
    }
    try {
      await createCourse({
        code: crsCode.trim().toUpperCase(),
        nameEn: crsNameEn.trim(),
        nameUr: crsNameUr.trim(),
        bookEn: crsBookEn.trim(),
        bookUr: crsBookUr.trim(),
        totalChapters: crsChapters,
        classIds: yearClasses.map((c) => c.id),
        teacherIds: teachers.slice(0, 1).map((tch) => tch.id),
      });
      setCrsCode('');
      setCrsNameEn('');
      setCrsNameUr('');
      setCrsBookEn('');
      setCrsBookUr('');
      setCrsChapters(0);
      showToast('success', t('saveSuccess'));
    } catch {
      showToast('error', t('saveError'));
    }
  };

  return (
    <div className="space-y-8">
      {/* Classes Section */}
      <section className="space-y-4">
        <h2 className="text-base font-bold text-[#0B4F4A] flex items-center gap-2">
          <BookOpen className="w-4 h-4" />
          <span>{t('totalClasses')}</span>
        </h2>

        {activeRole === 'admin' && (
          <form onSubmit={handleAddClass} className="bg-white border border-[#E2E8E5] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('classNameEn')} *</label>
              <input
                type="text"
                value={clsNameEn}
                onChange={(e) => setClsNameEn(e.target.value)}
                placeholder="Darja Salisa"
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('classNameUr')} *</label>
              <input
                type="text"
                dir="rtl"
                value={clsNameUr}
                onChange={(e) => setClsNameUr(e.target.value)}
                placeholder="درجہ ثالثہ"
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-urdu"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('section')}</label>
              <input
                type="text"
                value={clsSection}
                onChange={(e) => setClsSection(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('capacity')}</label>
              <input
                type="number"
                min={0}
                max={200}
                value={clsCapacity}
                onChange={(e) => setClsCapacity(Number(e.target.value))}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-mono-num"
              />
            </div>
            <button
              type="submit"
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D]"
            >
              <Plus className="w-4 h-4" />
              <span>{t('createClass')}</span>
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {yearClasses.map((cls) => {
            const count = students.filter((s) => s.classId === cls.id && s.status === 'active').length;
            return (
              <div key={cls.id} className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-[#112A26]">{isRtl ? cls.nameUr : cls.nameEn}</h3>
                  <span className="text-xs font-mono-num text-[#0D5C53] font-semibold">
                    {count}/{cls.capacity ?? 0}
                  </span>
                </div>
                <div className="text-xs text-[#4B635E]">
                  {isRtl ? cls.nameEn : cls.nameUr} · {t('section')} {cls.section || '-'}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-[#64748B]">
                    {cls.courseIds.length} {t('totalCourses')} · {cls.teacherIds.length} {t('totalTeachers')}
                  </span>
                  {activeRole === 'admin' && (
                    <button
                      type="button"
                      aria-label={`${t('delete')} ${isRtl ? cls.nameUr : cls.nameEn}`}
                      onClick={() => setConfirmDeleteClassTarget(cls)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 text-red-700 hover:bg-red-50 text-xs font-medium shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('delete')}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {yearClasses.length === 0 && (
            <div className="md:col-span-2 lg:col-span-3 bg-white border border-[#E2E8E5] rounded-xl p-8 text-center text-sm text-[#64748B]">
              {t('noRecords')}
            </div>
          )}
        </div>
      </section>

      {/* Courses Section */}
      <section className="space-y-4">
        <h2 className="text-base font-bold text-[#0B4F4A]">{t('totalCourses')}</h2>

        {activeRole === 'admin' && (
          <form onSubmit={handleAddCourse} className="bg-white border border-[#E2E8E5] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('courseCode')} *</label>
              <input
                type="text"
                value={crsCode}
                onChange={(e) => setCrsCode(e.target.value)}
                placeholder="HDT-106"
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('courseNameEn')} *</label>
              <input
                type="text"
                value={crsNameEn}
                onChange={(e) => setCrsNameEn(e.target.value)}
                placeholder="Hadith"
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('courseNameUr')} *</label>
              <input
                type="text"
                dir="rtl"
                value={crsNameUr}
                onChange={(e) => setCrsNameUr(e.target.value)}
                placeholder="حدیثِ نبوی"
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-urdu"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('bookNameEn')}</label>
              <input
                type="text"
                value={crsBookEn}
                onChange={(e) => setCrsBookEn(e.target.value)}
                placeholder="Riyad-us-Saliheen"
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('totalChapters')}</label>
              <input
                type="number"
                min={0}
                max={200}
                value={crsChapters}
                onChange={(e) => setCrsChapters(Number(e.target.value))}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-mono-num"
              />
            </div>
            <button
              type="submit"
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D]"
            >
              <Plus className="w-4 h-4" />
              <span>{t('createCourse')}</span>
            </button>
          </form>
        )}

        <div className="bg-white border border-[#E2E8E5] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F3F7F6] border-b border-[#E2E8E5] text-xs text-[#334E49]">
                <tr>
                  <th className="px-4 py-3 text-start">{t('courseCode')}</th>
                  <th className="px-4 py-3 text-start">{t('courseNameEn')}</th>
                  <th className="px-4 py-3 text-start">{t('courseNameUr')}</th>
                  <th className="px-4 py-3 text-start">{t('bookName')}</th>
                  <th className="px-4 py-3 text-end">{t('totalChapters')}</th>
                  {activeRole === 'admin' && <th className="px-4 py-3 text-end">{t('actions')}</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E5]">
                {courses.map((crs) => (
                  <tr key={crs.id} className="hover:bg-[#F9F8F4]">
                    <td className="px-4 py-3 font-mono-num text-xs font-semibold text-[#0B4F4A]">{crs.code}</td>
                    <td className="px-4 py-3 font-semibold">{crs.nameEn}</td>
                    <td className="px-4 py-3 font-urdu">{crs.nameUr}</td>
                    <td className="px-4 py-3 text-[#4B635E]">
                      {isRtl && crs.bookUr ? crs.bookUr : crs.bookEn || '-'}
                    </td>
                    <td className="px-4 py-3 text-end font-mono-num">{crs.totalChapters}</td>
                    {activeRole === 'admin' && (
                      <td className="px-4 py-3 text-end">
                        <button
                          type="button"
                          aria-label={`${t('delete')} ${isRtl ? crs.nameUr : crs.nameEn}`}
                          onClick={() => setConfirmDeleteCourseTarget(crs)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 text-red-700 hover:bg-red-50 text-xs font-medium"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{t('delete')}</span>
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
                {courses.length === 0 && (
                  <tr>
                    <td colSpan={activeRole === 'admin' ? 6 : 5} className="px-4 py-8 text-center text-[#64748B]">
                      {t('noRecords')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Delete Class Confirmation Modal */}
      {confirmDeleteClassTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-class-dialog-title"
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E2E8E5] rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 id="delete-class-dialog-title" className="text-base font-bold text-[#112A26]">
              {t('delete')} — {isRtl ? confirmDeleteClassTarget.nameUr : confirmDeleteClassTarget.nameEn}
            </h3>
            <p className="text-sm text-[#4B635E]">
              {t('confirmDeleteClass')}
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteClassTarget(null)}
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
                    await deleteClass(confirmDeleteClassTarget.id);
                    setConfirmDeleteClassTarget(null);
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

      {/* Delete Course Confirmation Modal */}
      {confirmDeleteCourseTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-course-dialog-title"
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E2E8E5] rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 id="delete-course-dialog-title" className="text-base font-bold text-[#112A26]">
              {t('delete')} — {isRtl ? confirmDeleteCourseTarget.nameUr : confirmDeleteCourseTarget.nameEn}
            </h3>
            <p className="text-sm text-[#4B635E]">
              {t('confirmDeleteCourse')} ({confirmDeleteCourseTarget.code})
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteCourseTarget(null)}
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
                    await deleteCourse(confirmDeleteCourseTarget.id);
                    setConfirmDeleteCourseTarget(null);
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
