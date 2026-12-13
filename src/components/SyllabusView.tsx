import React, { useState } from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useData } from '../context/DataContext';
import { calculateSyllabusProgress } from '../utils/academicLogic';

export function SyllabusView() {
  const { t, isRtl } = useI18n();
  const {
    activeRole,
    activeYearId,
    classes,
    courses,
    syllabus,
    addSyllabusTopic,
    updateSyllabusProgress,
    showToast,
  } = useData();

  const yearClasses = classes.filter((c) => c.academicYearId === activeYearId);
  const [selectedClass, setSelectedClass] = useState('all');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [bookNameEn, setBookNameEn] = useState('');
  const [bookNameUr, setBookNameUr] = useState('');
  const [chapterNameEn, setChapterNameEn] = useState('');
  const [chapterNameUr, setChapterNameUr] = useState('');
  const [topicNameEn, setTopicNameEn] = useState('');
  const [topicNameUr, setTopicNameUr] = useState('');
  const [totalChapters, setTotalChapters] = useState(0);

  const canEdit = activeRole === 'admin' || activeRole === 'teacher';
  const filtered = syllabus.filter(
    (s) => s.academicYearId === activeYearId && (selectedClass === 'all' || s.classId === selectedClass)
  );
  const overall = calculateSyllabusProgress(filtered);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      selectedClass === 'all' ||
      !selectedCourse ||
      !bookNameEn.trim() ||
      !chapterNameEn.trim() ||
      !topicNameEn.trim() ||
      totalChapters < 1
    ) {
      showToast('error', t('requiredFieldError'));
      return;
    }
    try {
      await addSyllabusTopic({
        classId: selectedClass,
        courseId: selectedCourse,
        academicYearId: activeYearId,
        bookNameEn: bookNameEn.trim(),
        bookNameUr: bookNameUr.trim(),
        chapterNameEn: chapterNameEn.trim(),
        chapterNameUr: chapterNameUr.trim(),
        topicNameEn: topicNameEn.trim(),
        topicNameUr: topicNameUr.trim(),
        totalChapters,
        completedChapters: 0,
        completed: false,
      });
      setBookNameEn('');
      setBookNameUr('');
      setChapterNameEn('');
      setChapterNameUr('');
      setTopicNameEn('');
      setTopicNameUr('');
      setTotalChapters(0);
      showToast('success', t('saveSuccess'));
    } catch {
      showToast('error', t('saveError'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E2E8E5] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label className="text-xs font-medium text-[#334E49]">{t('selectClass')}:</label>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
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

        <div className="flex items-center gap-6 text-xs">
          <div>
            <span className="text-[#4B635E]">{t('completedChapters')}: </span>
            <strong className="font-mono-num text-[#0B4F4A]">{overall.completedChapters}/{overall.totalChapters}</strong>
          </div>
          <div>
            <span className="text-[#4B635E]">{t('remainingChapters')}: </span>
            <strong className="font-mono-num">{overall.remainingChapters}</strong>
          </div>
          <div>
            <span className="text-[#4B635E]">{t('completionPercent')}: </span>
            <strong className="font-mono-num text-[#16A34A]">{overall.percentage}%</strong>
          </div>
        </div>
      </div>

      {canEdit && (
        <form onSubmit={handleCreate} className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#0B4F4A]">{t('addSyllabusTopic')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('totalCourses')}</label>
              <select
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">-- {t('courseSubject')} --</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isRtl ? c.nameUr : c.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('bookNameEn')} *</label>
              <input
                type="text"
                value={bookNameEn}
                onChange={(e) => setBookNameEn(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('bookNameUr')}</label>
              <input
                type="text"
                dir="rtl"
                value={bookNameUr}
                onChange={(e) => setBookNameUr(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-urdu"
              />
            </div>
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('totalChapters')}</label>
              <input
                type="number"
                min={0}
                max={200}
                value={totalChapters}
                onChange={(e) => setTotalChapters(Number(e.target.value))}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('chapterNameEn')} *</label>
              <input
                type="text"
                value={chapterNameEn}
                onChange={(e) => setChapterNameEn(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('chapterNameUr')}</label>
              <input
                type="text"
                dir="rtl"
                value={chapterNameUr}
                onChange={(e) => setChapterNameUr(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-urdu"
              />
            </div>
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('topicNameEn')} *</label>
              <input
                type="text"
                value={topicNameEn}
                onChange={(e) => setTopicNameEn(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D]"
              >
                <Plus className="w-4 h-4" />
                <span>{t('save')}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white border border-[#E2E8E5] rounded-xl p-8 text-center text-xs text-[#4B635E]">
            {t('noRecords')}
          </div>
        ) : (
          filtered.map((item) => {
            const crs = courses.find((c) => c.id === item.courseId);
            const cls = classes.find((c) => c.id === item.classId);
            const pct = item.totalChapters > 0 ? Math.round((item.completedChapters / item.totalChapters) * 100) : 0;
            return (
              <div key={item.id} className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#4B635E]">
                      {isRtl ? cls?.nameUr : cls?.nameEn} · {isRtl ? crs?.nameUr : crs?.nameEn} · {isRtl && item.bookNameUr ? item.bookNameUr : item.bookNameEn}
                    </div>
                    <h3 className="font-bold text-[#112A26] mt-0.5">
                      {isRtl && item.chapterNameUr ? item.chapterNameUr : item.chapterNameEn}
                    </h3>
                    <p className="text-xs text-[#4B635E]">
                      {isRtl && item.topicNameUr ? item.topicNameUr : item.topicNameEn}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-mono-num text-sm font-bold text-[#0B4F4A]">{pct}%</span>
                    {canEdit && (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          max={item.totalChapters}
                          aria-label={t('completedChapters')}
                          value={item.completedChapters}
                          onChange={(e) => {
                            const val = Math.min(item.totalChapters, Math.max(0, Number(e.target.value)));
                            updateSyllabusProgress(item.id, val, val >= item.totalChapters);
                          }}
                          className="w-16 border border-[#CBD5E1] rounded-lg px-2 py-1 text-xs font-mono-num"
                        />
                        <button
                          type="button"
                          onClick={() => updateSyllabusProgress(item.id, item.totalChapters, true)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-medium hover:bg-[#F3F8F7]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                          <span>{t('markCompleted')}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="w-full h-2.5 bg-[#E2E8E5] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0D5C53] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="text-[11px] text-[#64748B] flex justify-between">
                  <span>
                    {t('completedChapters')}: <span className="font-mono-num">{item.completedChapters}</span> / <span className="font-mono-num">{item.totalChapters}</span>
                  </span>
                  <span>
                    {t('remainingChapters')}: <span className="font-mono-num">{item.totalChapters - item.completedChapters}</span>
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
