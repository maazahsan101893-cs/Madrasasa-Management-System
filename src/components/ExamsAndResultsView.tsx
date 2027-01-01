import React, { useMemo, useState } from 'react';
import { Award, CheckCircle, Download, Plus, ShieldCheck } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useData } from '../context/DataContext';
import { exportReportCardPdf } from '../utils/pdfGenerator';
import { validateMarksBatch } from '../utils/academicLogic';
import type { ExamType, MarkEntryStatus } from '../types';

export function WeeklyTestsView() {
  const { t, isRtl } = useI18n();
  const {
    activeRole,
    activeYearId,
    classes,
    courses,
    students,
    weeklyTests,
    marks,
    createWeeklyTest,
    saveMarksBatch,
    showToast,
  } = useData();

  const yearClasses = classes.filter((c) => c.academicYearId === activeYearId);
  const canEdit = activeRole === 'admin' || activeRole === 'teacher';

  const [titleEn, setTitleEn] = useState('');
  const [titleUr, setTitleUr] = useState('');
  const [classId, setClassId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [testDate, setTestDate] = useState('');
  const [totalMarks, setTotalMarks] = useState(0);
  const [passingMarks, setPassingMarks] = useState(0);

  const [activeTestId, setActiveTestId] = useState('');
  const [scoreInputs, setScoreInputs] = useState<Record<string, number | ''>>({});
  const [statusInputs, setStatusInputs] = useState<Record<string, MarkEntryStatus>>({});

  const selectedTest = weeklyTests.find((w) => w.id === activeTestId) || weeklyTests[0];
  const testStudents = students.filter(
    (s) => s.classId === (selectedTest?.classId || classId) && s.academicYearId === activeYearId && s.status === 'active'
  );

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim() || !classId || !courseId || !testDate || totalMarks <= 0) {
      showToast('error', t('requiredFieldError'));
      return;
    }
    try {
      await createWeeklyTest({
        titleEn: titleEn.trim(),
        titleUr: titleUr.trim(),
        testDate,
        classId,
        courseId,
        academicYearId: activeYearId,
        topicEn: titleEn.trim(),
        totalMarks,
        passingMarks,
      });
      setTitleEn('');
      setTitleUr('');
      setClassId('');
      setCourseId('');
      setTestDate('');
      setTotalMarks(0);
      setPassingMarks(0);
      showToast('success', t('saveSuccess'));
    } catch {
      showToast('error', t('saveError'));
    }
  };

  const handleSaveMarks = async () => {
    if (!selectedTest) return;
    const prepared = testStudents.map((st) => {
      const existing = marks.find((m) => m.assessmentId === selectedTest.id && m.studentId === st.id);
      const entryStatus: MarkEntryStatus = statusInputs[st.id] ?? existing?.entryStatus ?? 'present_graded';
      const draftVal = scoreInputs[st.id];
      const rawMarks =
        entryStatus !== 'present_graded'
          ? null
          : draftVal !== undefined
          ? draftVal === ''
            ? null
            : draftVal
          : existing
          ? existing.obtainedMarks
          : null;
      return { studentId: st.id, obtainedMarks: rawMarks, entryStatus };
    });

    const validation = validateMarksBatch({
      totalMarks: selectedTest.totalMarks,
      passingMarks: selectedTest.passingMarks,
      entries: prepared,
    });
    if (!validation.valid) {
      showToast('error', validation.errors[0]);
      return;
    }

    await saveMarksBatch({
      assessmentType: 'weekly',
      assessmentId: selectedTest.id,
      classId: selectedTest.classId,
      courseId: selectedTest.courseId,
      totalMarks: selectedTest.totalMarks,
      passingMarks: selectedTest.passingMarks,
      submitToAdmin: true,
      entries: prepared.map((p) => ({
        studentId: p.studentId,
        obtainedMarks: p.obtainedMarks ?? 0,
        entryStatus: p.entryStatus,
      })),
    });
    showToast('success', t('saveSuccess'));
  };

  return (
    <div className="space-y-6">
      {canEdit && (
        <form onSubmit={handleCreateTest} className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#0B4F4A]">{t('createWeeklyTest')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
            <div className="lg:col-span-2">
              <label className="block text-xs text-[#334E49] mb-1">{t('testTitleEn')} *</label>
              <input
                type="text"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('selectClass')}</label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">-- {t('selectClass')} --</option>
                {yearClasses.map((c) => (
                  <option key={c.id} value={c.id}>{isRtl ? c.nameUr : c.nameEn}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('courseSubject')}</label>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">-- {t('courseSubject')} --</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{isRtl ? c.nameUr : c.nameEn}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('totalMarks')}</label>
              <input
                type="number"
                min={0}
                value={totalMarks}
                onChange={(e) => setTotalMarks(Number(e.target.value))}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-mono-num"
              />
            </div>
            <button
              type="submit"
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D]"
            >
              <Plus className="w-4 h-4" />
              <span>{t('save')}</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('testTitleUr')}</label>
              <input
                type="text"
                dir="rtl"
                value={titleUr}
                onChange={(e) => setTitleUr(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-urdu"
              />
            </div>
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('testDate')}</label>
              <input
                type="date"
                value={testDate}
                onChange={(e) => setTestDate(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('passingMarks')}</label>
              <input
                type="number"
                min={0}
                max={totalMarks}
                value={passingMarks}
                onChange={(e) => setPassingMarks(Number(e.target.value))}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-mono-num"
              />
            </div>
          </div>
        </form>
      )}

      {/* Test selector & marks table */}
      <div className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <label className="text-xs font-medium text-[#334E49]">{t('navWeeklyTests')}:</label>
            <select
              value={selectedTest?.id || ''}
              onChange={(e) => setActiveTestId(e.target.value)}
              className="border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm bg-white"
            >
              {weeklyTests.length === 0 && <option value="">-</option>}
              {weeklyTests.map((w) => (
                <option key={w.id} value={w.id}>
                  {isRtl && w.titleUr ? w.titleUr : w.titleEn} ({w.testDate})
                </option>
              ))}
            </select>
          </div>
          {canEdit && selectedTest && (
            <button
              type="button"
              onClick={handleSaveMarks}
              className="px-4 py-2 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D]"
            >
              {t('save')}
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F3F7F6] border-b border-[#E2E8E5] text-xs text-[#334E49]">
              <tr>
                <th className="px-4 py-3 text-start">{t('studentName')}</th>
                <th className="px-4 py-3 text-end">{t('obtainedMarks')}</th>
                <th className="px-4 py-3 text-end">{t('totalMarks')}</th>
                <th className="px-4 py-3 text-end">{t('percentage')}</th>
                <th className="px-4 py-3 text-end">{t('status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8E5]">
              {testStudents.map((st) => {
                const existing = marks.find((m) => m.assessmentId === selectedTest?.id && m.studentId === st.id);
                const entryStatus: MarkEntryStatus = statusInputs[st.id] ?? existing?.entryStatus ?? 'present_graded';
                const draftVal = scoreInputs[st.id];
                const displayVal =
                  entryStatus !== 'present_graded'
                    ? ''
                    : draftVal !== undefined
                    ? draftVal
                    : existing?.obtainedMarks ?? '';
                const numericVal = typeof displayVal === 'number' ? displayVal : null;
                const tot = selectedTest?.totalMarks ?? 0;
                const passMark = selectedTest?.passingMarks ?? 0;
                const pct = numericVal !== null && tot > 0 ? Math.round((numericVal / tot) * 1000) / 10 : null;
                const passed = numericVal !== null ? numericVal >= passMark : null;
                return (
                  <tr key={st.id}>
                    <td className="px-4 py-3 font-semibold">{st.name}</td>
                    <td className="px-4 py-3 text-end">
                      {canEdit ? (
                        <div className="inline-flex items-center gap-2">
                          <select
                            aria-label={`${t('status')} ${st.name}`}
                            value={entryStatus}
                            onChange={(e) =>
                              setStatusInputs((prev) => ({
                                ...prev,
                                [st.id]: e.target.value as MarkEntryStatus,
                              }))
                            }
                            className="border border-[#CBD5E1] rounded-lg px-2 py-1 text-xs bg-white"
                          >
                            <option value="present_graded">Graded</option>
                            <option value="absent">Absent</option>
                            <option value="exempted">Exempted</option>
                            <option value="missing">Missing</option>
                          </select>
                          <input
                            type="number"
                            min={0}
                            max={tot}
                            disabled={entryStatus !== 'present_graded'}
                            placeholder="—"
                            aria-label={`${t('obtainedMarks')} ${st.name}`}
                            value={displayVal}
                            onChange={(e) =>
                              setScoreInputs((prev) => ({
                                ...prev,
                                [st.id]: e.target.value === '' ? '' : Number(e.target.value),
                              }))
                            }
                            className="w-20 border border-[#CBD5E1] rounded-lg px-2 py-1 text-end font-mono-num disabled:bg-[#F1F5F4]"
                          />
                        </div>
                      ) : (
                        <span className="font-mono-num">
                          {entryStatus !== 'present_graded' ? entryStatus : displayVal === '' ? '—' : displayVal}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-end font-mono-num">{tot}</td>
                    <td className="px-4 py-3 text-end font-mono-num">{pct !== null ? `${pct}%` : '—'}</td>
                    <td className="px-4 py-3 text-end">
                      {entryStatus !== 'present_graded' ? (
                        <span className="text-xs font-semibold text-amber-700 capitalize">{entryStatus}</span>
                      ) : passed === null ? (
                        <span className="text-xs text-[#64748B]">Not entered</span>
                      ) : (
                        <span className={`text-xs font-semibold ${passed ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
                          {passed ? t('pass') : t('fail')}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function ExaminationsView() {
  const { t, isRtl } = useI18n();
  const {
    activeRole,
    activeYearId,
    classes,
    courses,
    students,
    examinations,
    marks,
    settings,
    createExamination,
    saveMarksBatch,
    showToast,
  } = useData();

  const yearClasses = classes.filter((c) => c.academicYearId === activeYearId);
  const yearExams = examinations.filter((e) => e.academicYearId === activeYearId);

  const [nameEn, setNameEn] = useState('');
  const [nameUr, setNameUr] = useState('');
  const [examType, setExamType] = useState<ExamType>('midterm');
  const [examOrder, setExamOrder] = useState(0);
  const [classId, setClassId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [examDate, setExamDate] = useState('');
  const [dateSheetNotes, setDateSheetNotes] = useState('');
  const [totalMarks, setTotalMarks] = useState(0);
  const [passingMarks, setPassingMarks] = useState(0);

  const [selectedExamId, setSelectedExamId] = useState('');
  const [markDrafts, setMarkDrafts] = useState<Record<string, number | ''>>({});
  const [markStatuses, setMarkStatuses] = useState<Record<string, MarkEntryStatus>>({});

  const activeExam = yearExams.find((e) => e.id === selectedExamId) || yearExams[0];
  const examStudents = students.filter(
    (s) => s.classId === (activeExam?.classId || classId) && s.academicYearId === activeYearId && s.status === 'active'
  );

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() || !classId || !courseId || !examDate || examOrder < 1 || totalMarks <= 0) {
      showToast('error', t('requiredFieldError'));
      return;
    }
    try {
      await createExamination({
        nameEn: nameEn.trim(),
        nameUr: nameUr.trim(),
        examType,
        examOrder,
        examDate,
        classId,
        courseId,
        academicYearId: activeYearId,
        dateSheetNotes,
        totalMarks,
        passingMarks,
        status: 'scheduled',
      });
      setNameEn('');
      setNameUr('');
      setExamOrder(0);
      setClassId('');
      setCourseId('');
      setExamDate('');
      setDateSheetNotes('');
      setTotalMarks(0);
      setPassingMarks(0);
      showToast('success', t('saveSuccess'));
    } catch {
      showToast('error', t('saveError'));
    }
  };

  const handleSaveExamMarks = async (submitToAdmin: boolean) => {
    if (!activeExam) return;
    const prepared = examStudents.map((st) => {
      const existing = marks.find((m) => m.assessmentId === activeExam.id && m.studentId === st.id);
      const entryStatus: MarkEntryStatus = markStatuses[st.id] ?? existing?.entryStatus ?? 'present_graded';
      const draftVal = markDrafts[st.id];
      const rawMarks =
        entryStatus !== 'present_graded'
          ? null
          : draftVal !== undefined
          ? draftVal === ''
            ? null
            : draftVal
          : existing
          ? existing.obtainedMarks
          : null;
      return { studentId: st.id, obtainedMarks: rawMarks, entryStatus };
    });

    const validation = validateMarksBatch({
      totalMarks: activeExam.totalMarks,
      passingMarks: activeExam.passingMarks,
      entries: prepared,
    });
    if (!validation.valid) {
      showToast('error', validation.errors[0]);
      return;
    }

    await saveMarksBatch({
      assessmentType: 'exam',
      assessmentId: activeExam.id,
      classId: activeExam.classId,
      courseId: activeExam.courseId,
      totalMarks: activeExam.totalMarks,
      passingMarks: activeExam.passingMarks,
      submitToAdmin,
      entries: prepared.map((p) => ({
        studentId: p.studentId,
        obtainedMarks: p.obtainedMarks ?? 0,
        entryStatus: p.entryStatus,
      })),
    });
    showToast('success', t('saveSuccess'));
  };

  return (
    <div className="space-y-6">
      <div className="text-xs text-[#4B635E] bg-white border border-[#E2E8E5] rounded-xl px-4 py-3 flex items-center justify-between">
        <span>{t('examOrder')}: <strong className="font-mono-num text-[#0B4F4A]">{settings.examsPerYear}</strong> / {t('academicYear')}</span>
        <span className="font-mono-num">{yearExams.length} {t('navExaminations')}</span>
      </div>

      {activeRole === 'admin' && (
        <form onSubmit={handleSchedule} className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#0B4F4A]">{t('createExamination')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('examNameEn')} *</label>
              <input
                type="text"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('examNameUr')}</label>
              <input
                type="text"
                dir="rtl"
                value={nameUr}
                onChange={(e) => setNameUr(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-urdu"
              />
            </div>
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('examType')}</label>
              <select
                value={examType}
                onChange={(e) => setExamType(e.target.value as ExamType)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="monthly">1. Monthly</option>
                <option value="quarterly">2. Quarterly (Seh Mahi)</option>
                <option value="midterm">3. Mid-Term (Shashmahi)</option>
                <option value="pre_final">4. Pre-Final</option>
                <option value="final">5. Final Exam</option>
                <option value="annual_6th">6. Annual Board Cycle</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('examOrder')}</label>
              <input
                type="number"
                min={0}
                max={settings.examsPerYear > 0 ? settings.examsPerYear : 12}
                value={examOrder}
                onChange={(e) => setExamOrder(Number(e.target.value))}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('selectClass')}</label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">-- {t('selectClass')} --</option>
                {yearClasses.map((c) => (
                  <option key={c.id} value={c.id}>{isRtl ? c.nameUr : c.nameEn}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('courseSubject')}</label>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">-- {t('courseSubject')} --</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{isRtl ? c.nameUr : c.nameEn}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('examDate')}</label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#334E49] mb-1">{t('totalMarks')} / {t('passingMarks')}</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(Number(e.target.value))}
                  className="w-1/2 border border-[#CBD5E1] rounded-lg px-2 py-2 text-sm font-mono-num"
                />
                <input
                  type="number"
                  value={passingMarks}
                  onChange={(e) => setPassingMarks(Number(e.target.value))}
                  className="w-1/2 border border-[#CBD5E1] rounded-lg px-2 py-2 text-sm font-mono-num"
                />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 items-center justify-between">
            <input
              type="text"
              value={dateSheetNotes}
              onChange={(e) => setDateSheetNotes(e.target.value)}
              placeholder={t('dateSheetNotes')}
              className="flex-1 min-w-[240px] border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D]"
            >
              <Plus className="w-4 h-4" />
              <span>{t('createExamination')}</span>
            </button>
          </div>
        </form>
      )}

      {/* Date Sheet Table */}
      <div className="bg-white border border-[#E2E8E5] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F3F7F6] border-b border-[#E2E8E5] text-xs text-[#334E49]">
              <tr>
                <th className="px-4 py-3 text-start">#</th>
                <th className="px-4 py-3 text-start">{t('examNameEn')}</th>
                <th className="px-4 py-3 text-start">{t('selectClass')}</th>
                <th className="px-4 py-3 text-start">{t('courseSubject')}</th>
                <th className="px-4 py-3 text-start">{t('examDate')}</th>
                <th className="px-4 py-3 text-end">{t('totalMarks')}</th>
                <th className="px-4 py-3 text-end">{t('status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8E5]">
              {yearExams.map((ex) => {
                const cls = classes.find((c) => c.id === ex.classId);
                const crs = courses.find((c) => c.id === ex.courseId);
                return (
                  <tr
                    key={ex.id}
                    onClick={() => setSelectedExamId(ex.id)}
                    className={`cursor-pointer hover:bg-[#F9F8F4] ${activeExam?.id === ex.id ? 'bg-[#EEF6F5]' : ''}`}
                  >
                    <td className="px-4 py-3 font-mono-num">{ex.examOrder}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold">{isRtl && ex.nameUr ? ex.nameUr : ex.nameEn}</div>
                      {ex.dateSheetNotes && <div className="text-[11px] text-[#4B635E]">{ex.dateSheetNotes}</div>}
                    </td>
                    <td className="px-4 py-3">{isRtl ? cls?.nameUr : cls?.nameEn}</td>
                    <td className="px-4 py-3">{isRtl ? crs?.nameUr : crs?.nameEn}</td>
                    <td className="px-4 py-3 font-mono-num">{ex.examDate}</td>
                    <td className="px-4 py-3 text-end font-mono-num">{ex.totalMarks}</td>
                    <td className="px-4 py-3 text-end text-xs font-semibold text-[#0B4F4A]">{ex.status}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Marks Entry for Selected Exam (Admin & Teacher only) */}
      {(activeRole === 'admin' || activeRole === 'teacher') && activeExam && (
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h3 className="text-sm font-bold text-[#0B4F4A]">
              {t('enterMarks')}: {isRtl && activeExam.nameUr ? activeExam.nameUr : activeExam.nameEn}
            </h3>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleSaveExamMarks(false)}
                className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold hover:bg-[#F1F5F4]"
              >
                {t('save')}
              </button>
              <button
                type="button"
                onClick={() => handleSaveExamMarks(true)}
                className="px-4 py-2 rounded-lg bg-[#0D5C53] text-white text-xs font-semibold hover:bg-[#09433D]"
              >
                {t('submitMarksToAdmin')}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F3F7F6] border-b border-[#E2E8E5] text-xs text-[#334E49]">
                <tr>
                  <th className="px-4 py-2.5 text-start">{t('rollNumber')}</th>
                  <th className="px-4 py-2.5 text-start">{t('studentName')}</th>
                  <th className="px-4 py-2.5 text-end">{t('obtainedMarks')}</th>
                  <th className="px-4 py-2.5 text-end">{t('totalMarks')}</th>
                  <th className="px-4 py-2.5 text-end">{t('percentage')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E5]">
                {examStudents.map((st) => {
                  const existing = marks.find((m) => m.assessmentId === activeExam.id && m.studentId === st.id);
                  const entryStatus: MarkEntryStatus = markStatuses[st.id] ?? existing?.entryStatus ?? 'present_graded';
                  const draftVal = markDrafts[st.id];
                  const displayVal =
                    entryStatus !== 'present_graded'
                      ? ''
                      : draftVal !== undefined
                      ? draftVal
                      : existing?.obtainedMarks ?? '';
                  const numericVal = typeof displayVal === 'number' ? displayVal : null;
                  const pct =
                    numericVal !== null && activeExam.totalMarks > 0
                      ? Math.round((numericVal / activeExam.totalMarks) * 1000) / 10
                      : null;
                  return (
                    <tr key={st.id}>
                      <td className="px-4 py-2.5 font-mono-num">{st.rollNumber}</td>
                      <td className="px-4 py-2.5 font-semibold">{st.name}</td>
                      <td className="px-4 py-2.5 text-end">
                        <div className="inline-flex items-center gap-2">
                          <select
                            aria-label={`${t('status')} ${st.name}`}
                            value={entryStatus}
                            onChange={(e) =>
                              setMarkStatuses((prev) => ({
                                ...prev,
                                [st.id]: e.target.value as MarkEntryStatus,
                              }))
                            }
                            className="border border-[#CBD5E1] rounded-lg px-2 py-1 text-xs bg-white"
                          >
                            <option value="present_graded">Graded</option>
                            <option value="absent">Absent</option>
                            <option value="exempted">Exempted</option>
                            <option value="missing">Missing</option>
                            <option value="not_conducted">Not Conducted</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                          <input
                            type="number"
                            min={0}
                            max={activeExam.totalMarks}
                            disabled={entryStatus !== 'present_graded'}
                            placeholder="—"
                            aria-label={`${t('obtainedMarks')} ${st.name}`}
                            value={displayVal}
                            onChange={(e) =>
                              setMarkDrafts((prev) => ({
                                ...prev,
                                [st.id]: e.target.value === '' ? '' : Number(e.target.value),
                              }))
                            }
                            className="w-20 border border-[#CBD5E1] rounded-lg px-2 py-1 text-end font-mono-num disabled:bg-[#F1F5F4]"
                          />
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-end font-mono-num">{activeExam.totalMarks}</td>
                      <td className="px-4 py-2.5 text-end font-mono-num">
                        {entryStatus !== 'present_graded' ? entryStatus : pct !== null ? `${pct}%` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function ResultsView() {
  const { lang, t, isRtl } = useI18n();
  const {
    activeRole,
    activeYearId,
    academicYears,
    classes,
    courses,
    students,
    marks,
    results,
    settings,
    compileClassResults,
    reviewResultApproval,
    showToast,
  } = useData();

  const yearClasses = classes.filter((c) => c.academicYearId === activeYearId);
  const [classId, setClassId] = useState('');
  const [compiling, setCompiling] = useState(false);

  const visibleResults = useMemo(() => {
    return results
      .filter((r) => {
        if (r.academicYearId !== activeYearId || !classId || r.classId !== classId) return false;
        const isPubliclyVisible = r.approvalStatus === 'approved' || r.approvalStatus === 'published';
        if ((activeRole === 'guardian' || activeRole === 'student') && !isPubliclyVisible) return false;
        return true;
      })
      .sort((a, b) => a.classPosition - b.classPosition);
  }, [results, activeYearId, classId, activeRole]);

  const activeYearLabel = academicYears.find((y) => y.id === activeYearId)?.label || '';
  const activeClass = classes.find((c) => c.id === classId);

  const handleCompile = async () => {
    if (!classId) {
      showToast('error', t('requiredFieldError'));
      return;
    }
    setCompiling(true);
    try {
      await compileClassResults(classId);
      showToast('success', t('saveSuccess'));
    } catch {
      showToast('error', t('saveError'));
    } finally {
      setCompiling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E2E8E5] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            aria-label={t('selectClass')}
            className="border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="">-- {t('selectClass')} --</option>
            {yearClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {isRtl ? c.nameUr : c.nameEn}
              </option>
            ))}
          </select>
          <div className="text-xs text-[#4B635E]">
            {t('weeklyWeight')}: <strong className="font-mono-num">{settings.weeklyWeight}%</strong> ·{' '}
            {t('midtermWeight')}: <strong className="font-mono-num">{settings.midtermWeight}%</strong> ·{' '}
            {t('finalWeight')}: <strong className="font-mono-num">{settings.finalWeight}%</strong>
          </div>
        </div>

        {(activeRole === 'admin' || activeRole === 'teacher') && (
          <button
            type="button"
            disabled={compiling}
            onClick={handleCompile}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D] disabled:opacity-60"
          >
            <Award className="w-4 h-4" />
            <span>{compiling ? t('loading') : t('compileResults')}</span>
          </button>
        )}
      </div>

      {/* Merit List & Report Cards */}
      <div className="bg-white border border-[#E2E8E5] rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-[#E2E8E5] flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#0B4F4A]">{t('meritList')}</h2>
          <span className="text-xs text-[#64748B] font-mono-num">{visibleResults.length}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F3F7F6] border-b border-[#E2E8E5] text-xs text-[#334E49]">
              <tr>
                <th className="px-4 py-3 text-start">{t('classPosition')}</th>
                <th className="px-4 py-3 text-start">{t('studentName')}</th>
                <th className="px-4 py-3 text-end">{t('percentage')}</th>
                <th className="px-4 py-3 text-end">{t('grade')}</th>
                <th className="px-4 py-3 text-end">{t('monthlyAttendancePct')}</th>
                <th className="px-4 py-3 text-start">{t('status')}</th>
                <th className="px-4 py-3 text-end">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8E5]">
              {visibleResults.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-[#4B635E]">
                    {t('noRecords')}
                  </td>
                </tr>
              ) : (
                visibleResults.map((res) => {
                  const st = students.find((s) => s.id === res.studentId);
                  if (!st) return null;
                  return (
                    <tr key={res.id} className="hover:bg-[#F9F8F4]">
                      <td className="px-4 py-3 font-mono-num font-bold text-[#0B4F4A]">#{res.classPosition}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{st.name}</div>
                        <div className="text-[11px] text-[#64748B]">
                          {st.studentCode} · {res.needsImprovement ? (
                            <span className="text-amber-700 font-semibold">{t('needsImprovement')}</span>
                          ) : (
                            <span className="text-[#16A34A]">{t('goodStanding')}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-end font-mono-num font-bold">{res.weightedPercentage}%</td>
                      <td className="px-4 py-3 text-end font-mono-num font-semibold">{res.grade}</td>
                      <td className="px-4 py-3 text-end font-mono-num">{res.attendancePercentage}%</td>
                      <td className="px-4 py-3 text-xs font-semibold">
                        <div className="space-y-0.5">
                          {res.approvalStatus === 'approved' || res.approvalStatus === 'published' ? (
                            <span className="text-[#16A34A] inline-flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>{res.approvalStatus === 'published' ? 'Published' : t('approved')}</span>
                            </span>
                          ) : (
                            <span className="text-amber-700 capitalize">
                              {res.approvalStatus === 'pending' || res.approvalStatus === 'pending_approval'
                                ? t('pendingStatus')
                                : res.approvalStatus === 'rejected'
                                ? t('rejected')
                                : res.approvalStatus.replace('_', ' ')}
                            </span>
                          )}
                          {res.completenessWarnings && res.completenessWarnings.length > 0 && (
                            <div
                              className="text-[10px] font-normal text-amber-800 max-w-[180px] truncate"
                              title={res.completenessWarnings.join(' ')}
                            >
                              {res.completenessWarnings[0]}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-end">
                        <div className="inline-flex items-center gap-2">
                          {activeRole === 'admin' &&
                            res.approvalStatus !== 'approved' &&
                            res.approvalStatus !== 'published' && (
                              <button
                                type="button"
                                onClick={() => reviewResultApproval(res.id, 'approved')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0D5C53] text-white text-xs font-semibold hover:bg-[#09433D]"
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                                <span>{t('approve')}</span>
                              </button>
                            )}
                          {((activeRole !== 'guardian' && activeRole !== 'student') ||
                            res.approvalStatus === 'approved' ||
                            res.approvalStatus === 'published') && (
                            <button
                              type="button"
                              onClick={async () => {
                                const courseMarks = courses.map((course) => {
                                  const scoped = marks.filter(
                                    (m) =>
                                      m.studentId === st.id &&
                                      m.courseId === course.id &&
                                      m.academicYearId === activeYearId &&
                                      m.assessmentType === 'exam'
                                  );
                                  const preferred =
                                    scoped.find((m) => m.status === 'approved') || scoped[scoped.length - 1];
                                  return { course, mark: preferred };
                                });
                                await exportReportCardPdf({
                                  student: st,
                                  className: (isRtl ? activeClass?.nameUr : activeClass?.nameEn) || '',
                                  yearLabel: activeYearLabel,
                                  result: res,
                                  courseMarks,
                                  language: lang,
                                });
                                showToast('success', t('downloadReportCard'));
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#CBD5E1] text-xs font-medium hover:bg-[#F1F5F4]"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>PDF</span>
                            </button>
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
    </div>
  );
}
