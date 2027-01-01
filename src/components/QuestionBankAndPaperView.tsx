import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle, Download, FileKey, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useData } from '../context/DataContext';
import { exportExamPaperPdf } from '../utils/pdfGenerator';
import { postAuthenticatedJson } from '../services/aiClientService';
import type { DifficultyLevel, GeneratedPaper, Language, PaperQuestion, QuestionType, ReferenceStatus } from '../types';

export function QuestionBankView() {
  const { t, isRtl } = useI18n();
  const { activeYearId, classes, courses, questionBank, addQuestionBankItem, showToast } = useData();

  const yearClasses = classes.filter((c) => c.academicYearId === activeYearId);
  const [filterClass, setFilterClass] = useState('all');
  const [filterCourse, setFilterCourse] = useState('all');
  const [filterDiff, setFilterDiff] = useState('all');
  const [filterTopic, setFilterTopic] = useState('');

  const [classId, setClassId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [bookName, setBookName] = useState('');
  const [chapterName, setChapterName] = useState('');
  const [topicName, setTopicName] = useState('');
  const [questionType, setQuestionType] = useState<QuestionType>('short');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [marks, setMarks] = useState(0);
  const [questionEn, setQuestionEn] = useState('');
  const [questionUr, setQuestionUr] = useState('');
  const [optionsText, setOptionsText] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [explanation, setExplanation] = useState('');

  const filteredQuestions = useMemo(() => {
    const tq = filterTopic.trim().toLowerCase();
    return questionBank.filter((q) => {
      if (filterClass !== 'all' && q.classId !== filterClass) return false;
      if (filterCourse !== 'all' && q.courseId !== filterCourse) return false;
      if (filterDiff !== 'all' && q.difficulty !== filterDiff) return false;
      if (tq) {
        const hay = `${q.bookName || ''} ${q.chapterName || ''} ${q.topicName || ''} ${q.questionEn || ''} ${q.questionUr || ''}`.toLowerCase();
        if (!hay.includes(tq)) return false;
      }
      return true;
    });
  }, [questionBank, filterClass, filterCourse, filterDiff, filterTopic]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classId || !courseId || marks <= 0 || (!questionEn.trim() && !questionUr.trim()) || !correctAnswer.trim()) {
      showToast('error', t('requiredFieldError'));
      return;
    }
    const opts =
      questionType === 'mcq'
        ? optionsText
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean)
            .slice(0, 6)
        : [];

    try {
      await addQuestionBankItem({
        classId,
        courseId,
        bookName: bookName.trim(),
        chapterName: chapterName.trim(),
        topicName: topicName.trim(),
        questionType,
        difficulty,
        marks,
        questionEn: questionEn.trim(),
        questionUr: questionUr.trim(),
        options: opts,
        correctAnswer: correctAnswer.trim(),
        explanation: explanation.trim(),
      });
      setMarks(0);
      setQuestionEn('');
      setQuestionUr('');
      setOptionsText('');
      setCorrectAnswer('');
      setExplanation('');
      showToast('success', t('saveSuccess'));
    } catch {
      showToast('error', t('saveError'));
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-bold text-[#0B4F4A]">{t('addQuestion')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('selectClass')}</label>
            <select value={classId} onChange={(e) => setClassId(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm bg-white">
              <option value="">-- {t('selectClass')} --</option>
              {yearClasses.map((c) => (
                <option key={c.id} value={c.id}>{isRtl ? c.nameUr : c.nameEn}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('courseSubject')}</label>
            <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm bg-white">
              <option value="">-- {t('courseSubject')} --</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{isRtl ? c.nameUr : c.nameEn}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('questionType')}</label>
            <select value={questionType} onChange={(e) => setQuestionType(e.target.value as QuestionType)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm bg-white">
              <option value="mcq">{t('mcq')}</option>
              <option value="fill_blank">{t('fill_blank')}</option>
              <option value="true_false">{t('true_false')}</option>
              <option value="short">{t('short')}</option>
              <option value="detailed">{t('detailed')}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('difficulty')} / {t('marks')}</label>
            <div className="flex gap-2">
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)} className="w-2/3 border border-[#CBD5E1] rounded-lg px-2 py-2 text-sm bg-white">
                <option value="easy">{t('easy')}</option>
                <option value="medium">{t('medium')}</option>
                <option value="hard">{t('hard')}</option>
              </select>
              <input type="number" min={0} max={100} value={marks} onChange={(e) => setMarks(Number(e.target.value))} className="w-1/3 border border-[#CBD5E1] rounded-lg px-2 py-2 text-sm font-mono-num" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('bookName')}</label>
            <input type="text" value={bookName} onChange={(e) => setBookName(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('chapterName')}</label>
            <input type="text" value={chapterName} onChange={(e) => setChapterName(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-[#334E49] mb-1">{t('topicName')}</label>
            <input type="text" value={topicName} onChange={(e) => setTopicName(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-[#334E49] mb-1">{t('questionTextEn')}</label>
            <textarea rows={2} value={questionEn} onChange={(e) => setQuestionEn(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-[#334E49] mb-1">{t('questionTextUr')}</label>
            <textarea rows={2} dir="rtl" value={questionUr} onChange={(e) => setQuestionUr(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-urdu" />
          </div>
          {questionType === 'mcq' && (
            <div className="sm:col-span-4">
              <label className="block text-xs text-[#334E49] mb-1">Options (comma-separated)</label>
              <input type="text" value={optionsText} onChange={(e) => setOptionsText(e.target.value)} placeholder="Option A, Option B, Option C, Option D" className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
            </div>
          )}
          <div className="sm:col-span-2">
            <label className="block text-xs text-[#334E49] mb-1">{t('correctAnswer')} *</label>
            <input type="text" value={correctAnswer} onChange={(e) => setCorrectAnswer(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-[#334E49] mb-1">{t('explanation')}</label>
            <input type="text" value={explanation} onChange={(e) => setExplanation(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D]">
            <Plus className="w-4 h-4" />
            <span>{t('addQuestion')}</span>
          </button>
        </div>
      </form>

      {/* Filters & Question List */}
      <div className="bg-white border border-[#E2E8E5] rounded-xl p-4 flex flex-wrap gap-3">
        <select value={filterClass} onChange={(e) => setFilterClass(e.target.value)} className="border border-[#CBD5E1] rounded-lg px-3 py-2 text-xs bg-white">
          <option value="all">{t('allClasses')}</option>
          {yearClasses.map((c) => (
            <option key={c.id} value={c.id}>{isRtl ? c.nameUr : c.nameEn}</option>
          ))}
        </select>
        <select value={filterCourse} onChange={(e) => setFilterCourse(e.target.value)} className="border border-[#CBD5E1] rounded-lg px-3 py-2 text-xs bg-white">
          <option value="all">{t('courseSubject')}</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>{isRtl ? c.nameUr : c.nameEn}</option>
          ))}
        </select>
        <select value={filterDiff} onChange={(e) => setFilterDiff(e.target.value)} className="border border-[#CBD5E1] rounded-lg px-3 py-2 text-xs bg-white">
          <option value="all">{t('difficulty')}</option>
          <option value="easy">{t('easy')}</option>
          <option value="medium">{t('medium')}</option>
          <option value="hard">{t('hard')}</option>
        </select>
        <input
          type="text"
          value={filterTopic}
          onChange={(e) => setFilterTopic(e.target.value)}
          placeholder={`${t('bookName')} / ${t('chapterName')} / ${t('topicName')}`}
          className="flex-1 min-w-[200px] border border-[#CBD5E1] rounded-lg px-3 py-2 text-xs"
        />
      </div>

      <div className="space-y-3">
        {filteredQuestions.map((q) => (
          <div key={q.id} className="bg-white border border-[#E2E8E5] rounded-xl p-4 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B635E]">
              <span>
                {t(q.questionType)} · {t(q.difficulty)} · {q.bookName || '-'} / {q.topicName || '-'}
              </span>
              <span className="font-mono-num font-bold text-[#0B4F4A]">{q.marks} {t('marks')}</span>
            </div>
            {q.questionEn && <p className="text-sm font-medium text-[#112A26]">{q.questionEn}</p>}
            {q.questionUr && <p className="text-sm font-urdu text-[#112A26]" dir="rtl">{q.questionUr}</p>}
            <div className="text-xs text-[#0D5C53]">
              <strong>{t('correctAnswer')}:</strong> {q.correctAnswer}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PaperGeneratorView() {
  const { lang, t, isRtl } = useI18n();
  const {
    activeYearId,
    classes,
    courses,
    questionBank,
    generatedPapers,
    saveGeneratedPaper,
    togglePaperApproval,
    showToast,
  } = useData();

  const yearClasses = classes.filter((c) => c.academicYearId === activeYearId);
  const [classId, setClassId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [bookName, setBookName] = useState('');
  const [chapterTopic, setChapterTopic] = useState('');
  const [totalMarks, setTotalMarks] = useState(0);
  const [durationMinutes, setDurationMinutes] = useState(0);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard' | 'mixed'>('medium');
  const [paperLang, setPaperLang] = useState<Language>(lang);
  const [questionCount, setQuestionCount] = useState(0);
  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>([]);

  const [generating, setGenerating] = useState(false);
  const [draftPaper, setDraftPaper] = useState<Omit<GeneratedPaper, 'id' | 'teacherUid'> | null>(null);
  const [savedPaperId, setSavedPaperId] = useState<string | null>(null);
  const [validationReport, setValidationReport] = useState<{
    valid: boolean;
    errors: string[];
    warnings: string[];
    duplicateIndices: number[];
  } | null>(null);

  const liveDraftErrors = useMemo(() => {
    if (!draftPaper) return [];
    const errs: string[] = [];
    const seen = new Set<string>();
    if (draftPaper.questions.length === 0) {
      errs.push('Paper must contain at least one question.');
    }
    draftPaper.questions.forEach((q, idx) => {
      if (!q.questionText.trim()) errs.push(`Q${idx + 1} text is empty.`);
      if (!Number.isFinite(q.marks) || q.marks <= 0) errs.push(`Q${idx + 1} marks must be greater than 0.`);
      if (!q.correctAnswer.trim()) errs.push(`Q${idx + 1} is missing a correct answer.`);
      if (q.questionType === 'mcq' && (!q.options || q.options.length < 2)) {
        errs.push(`MCQ Q${idx + 1} requires at least 2 options.`);
      }
      const norm = q.questionText.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
      if (norm && seen.has(norm)) errs.push(`Q${idx + 1} is a duplicate question.`);
      if (norm) seen.add(norm);
    });
    return errs;
  }, [draftPaper]);

  const toggleType = (type: QuestionType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((x) => x !== type) : [...prev, type]
    );
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !classId ||
      !courseId ||
      totalMarks <= 0 ||
      durationMinutes < 5 ||
      questionCount <= 0 ||
      selectedTypes.length === 0
    ) {
      showToast('error', t('requiredFieldError'));
      return;
    }
    const cls = classes.find((c) => c.id === classId);
    const crs = courses.find((c) => c.id === courseId);
    const matchingBank = questionBank.filter(
      (q) => q.courseId === courseId || q.classId === classId
    );

    setGenerating(true);
    setSavedPaperId(null);
    setValidationReport(null);
    try {
      const data = await postAuthenticatedJson<{
        paperTitle?: string;
        instructions?: string;
        totalMarks?: number;
        questions?: Array<Record<string, unknown>>;
        aiModel?: string;
        verificationPending?: boolean;
        validationReport?: {
          valid: boolean;
          errors: string[];
          warnings: string[];
          duplicateIndices: number[];
        };
      }>('/api/ai/generate-paper', {
        className: cls?.nameEn || classId,
        courseName: crs?.nameEn || courseId,
        bookName,
        chapterTopic,
        totalMarks,
        durationMinutes,
        questionTypes: selectedTypes,
        difficulty,
        language: paperLang,
        questionCount,
        bankQuestions: matchingBank,
      });

      const qs: PaperQuestion[] = (data.questions || []).map((q, i) => ({
        id: `pq_${Date.now()}_${i}`,
        sourceQuestionId: typeof q.sourceQuestionId === 'string' ? q.sourceQuestionId : undefined,
        sourceType: q.sourceType === 'bank' ? 'bank' : q.sourceType === 'manual' ? 'manual' : 'ai_generated',
        questionType: (q.questionType as QuestionType) || 'short',
        difficulty: (q.difficulty as DifficultyLevel) || 'medium',
        marks: Number(q.marks) || 0,
        questionText: String(q.questionText || ''),
        options: Array.isArray(q.options) ? q.options.map(String) : [],
        correctAnswer: String(q.correctAnswer || ''),
        explanation: typeof q.explanation === 'string' ? q.explanation : '',
        referenceStatus:
          q.referenceStatus === 'bank_verified' ||
          q.referenceStatus === 'needs_verification' ||
          q.referenceStatus === 'manual_teacher'
            ? (q.referenceStatus as ReferenceStatus)
            : q.sourceType === 'bank'
            ? 'bank_verified'
            : 'needs_verification',
      }));

      setValidationReport(data.validationReport || null);
      setDraftPaper({
        titleEn: String(data.paperTitle || `${crs?.nameEn} Examination`),
        titleUr: paperLang === 'ur' ? String(data.paperTitle || crs?.nameUr) : crs?.nameUr,
        classId,
        courseId,
        academicYearId: activeYearId,
        bookName,
        chapterTopic,
        language: paperLang,
        durationMinutes,
        totalMarks: qs.reduce((acc, q) => acc + q.marks, 0) || totalMarks,
        difficulty,
        questions: qs,
        approvedByTeacher: false,
        aiModel: data.aiModel,
        verificationPending: Boolean(data.verificationPending),
      });
      if (data.validationReport && !data.validationReport.valid) {
        showToast('error', 'AI draft has validation issues. Review and fix before approving.');
      } else {
        showToast('success', 'AI draft ready. Verify all citations before approval.');
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : t('saveError'));
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveAndApprove = async (approve: boolean) => {
    if (!draftPaper) return;
    if (approve && liveDraftErrors.length > 0) {
      showToast('error', liveDraftErrors[0]);
      return;
    }
    const computedTotal = draftPaper.questions.reduce((acc, q) => acc + q.marks, 0);
    const saved = await saveGeneratedPaper({
      ...draftPaper,
      totalMarks: computedTotal,
      approvedByTeacher: approve,
      verificationPending: approve ? false : draftPaper.verificationPending,
    });
    setSavedPaperId(saved.id);
    setDraftPaper((prev) => (prev ? { ...prev, approvedByTeacher: approve, verificationPending: approve ? false : prev.verificationPending } : null));
    showToast('success', approve ? t('paperApproved') : t('saveSuccess'));
  };

  const activeCls = classes.find((c) => c.id === (draftPaper?.classId || classId));
  const activeCrs = courses.find((c) => c.id === (draftPaper?.courseId || courseId));

  return (
    <div className="space-y-6">
      <form onSubmit={handleGenerate} className="bg-white border border-[#E2E8E5] rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-base font-bold text-[#0B4F4A]">
          <Sparkles className="w-5 h-5" />
          <span>{t('generatePaperAI')}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('selectClass')}</label>
            <select value={classId} onChange={(e) => setClassId(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm bg-white">
              <option value="">-- {t('selectClass')} --</option>
              {yearClasses.map((c) => (
                <option key={c.id} value={c.id}>{isRtl ? c.nameUr : c.nameEn}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('courseSubject')}</label>
            <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm bg-white">
              <option value="">-- {t('courseSubject')} --</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{isRtl ? c.nameUr : c.nameEn}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('bookName')}</label>
            <input type="text" value={bookName} onChange={(e) => setBookName(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('chapterName')} / {t('topicName')}</label>
            <input type="text" value={chapterTopic} onChange={(e) => setChapterTopic(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('totalMarks')}</label>
            <input type="number" min={0} max={500} value={totalMarks} onChange={(e) => setTotalMarks(Number(e.target.value))} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-mono-num" />
          </div>
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('paperDuration')}</label>
            <input type="number" min={0} max={240} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-mono-num" />
          </div>
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('questionCount')}</label>
            <input type="number" min={0} max={40} value={questionCount} onChange={(e) => setQuestionCount(Number(e.target.value))} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-mono-num" />
          </div>
          <div>
            <label className="block text-xs text-[#334E49] mb-1">{t('difficulty')} / {t('paperLanguage')}</label>
            <div className="flex gap-2">
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard' | 'mixed')} className="w-1/2 border border-[#CBD5E1] rounded-lg px-2 py-2 text-sm bg-white">
                <option value="easy">{t('easy')}</option>
                <option value="medium">{t('medium')}</option>
                <option value="hard">{t('hard')}</option>
                <option value="mixed">{t('mixed')}</option>
              </select>
              <select value={paperLang} onChange={(e) => setPaperLang(e.target.value as Language)} className="w-1/2 border border-[#CBD5E1] rounded-lg px-2 py-2 text-sm bg-white">
                <option value="en">English</option>
                <option value="ur">اردو</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap gap-2">
            {(['mcq', 'fill_blank', 'true_false', 'short', 'detailed'] as QuestionType[]).map((qt) => (
              <button
                key={qt}
                type="button"
                onClick={() => toggleType(qt)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  selectedTypes.includes(qt)
                    ? 'bg-[#0D5C53] text-white border-[#0D5C53]'
                    : 'bg-white text-[#334E49] border-[#CBD5E1]'
                }`}
              >
                {t(qt)}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={generating}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D] disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            <span>{generating ? t('generatingPaper') : t('generatePaperAI')}</span>
          </button>
        </div>
      </form>

      {/* Editable Generated Paper Draft */}
      {draftPaper && (
        <div className="bg-white border border-[#0D5C53] rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8E5] pb-4">
            <div>
              <h3 className="text-base font-bold text-[#0B4F4A]">{draftPaper.titleEn}</h3>
              <p className="text-xs text-[#4B635E]">
                {t('totalMarks')}: <strong className="font-mono-num">{draftPaper.questions.reduce((a, b) => a + b.marks, 0)}</strong> ·{' '}
                {draftPaper.durationMinutes} min · {draftPaper.approvedByTeacher ? t('paperApproved') : 'Draft'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleSaveAndApprove(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#0D5C53] text-[#0D5C53] text-xs font-semibold hover:bg-[#EEF6F5]"
              >
                <span>Save Draft</span>
              </button>
              <button
                type="button"
                disabled={liveDraftErrors.length > 0}
                onClick={() => handleSaveAndApprove(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0D5C53] text-white text-xs font-semibold hover:bg-[#09433D] disabled:opacity-50"
              >
                <CheckCircle className="w-4 h-4" />
                <span>{t('approvePaper')}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  exportExamPaperPdf({
                    paper: { ...draftPaper, id: savedPaperId || 'draft', teacherUid: 'teacher' },
                    className: (draftPaper.language === 'ur' ? activeCls?.nameUr : activeCls?.nameEn) || '',
                    courseName: (draftPaper.language === 'ur' ? activeCrs?.nameUr : activeCrs?.nameEn) || '',
                    includeAnswerKey: false,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold hover:bg-[#F1F5F4]"
              >
                <Download className="w-4 h-4" />
                <span>{t('downloadPaperPdf')}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  exportExamPaperPdf({
                    paper: { ...draftPaper, id: savedPaperId || 'draft', teacherUid: 'teacher' },
                    className: (draftPaper.language === 'ur' ? activeCls?.nameUr : activeCls?.nameEn) || '',
                    courseName: (draftPaper.language === 'ur' ? activeCrs?.nameUr : activeCrs?.nameEn) || '',
                    includeAnswerKey: true,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold hover:bg-amber-100"
              >
                <FileKey className="w-4 h-4" />
                <span>{t('downloadAnswerKeyPdf')}</span>
              </button>
            </div>
          </div>

          {(liveDraftErrors.length > 0 || (validationReport && validationReport.warnings.length > 0)) && (
            <div className="space-y-2">
              {liveDraftErrors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-900 space-y-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Validation Errors (fix before approval):</span>
                  </div>
                  <ul className="list-disc ps-5 space-y-0.5">
                    {liveDraftErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}
              {validationReport && validationReport.warnings.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900 space-y-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Review Warnings ({validationReport.warnings.length}):</span>
                  </div>
                  <ul className="list-disc ps-5 space-y-0.5">
                    {validationReport.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="space-y-4">
            {draftPaper.questions.map((q, idx) => (
              <div key={q.id} className="border border-[#E2E8E5] rounded-lg p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B635E]">
                  <span className="inline-flex flex-wrap items-center gap-2">
                    <span>
                      Q{idx + 1} · {t(q.questionType)} · {q.sourceType === 'bank' ? 'Question Bank' : 'AI Drafted'}
                    </span>
                    {q.referenceStatus === 'needs_verification' && (
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold text-[11px]">
                        Needs Reference Verification
                      </span>
                    )}
                    {q.referenceStatus === 'bank_verified' && (
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-semibold text-[11px]">
                        Bank Verified
                      </span>
                    )}
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={q.marks}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setDraftPaper((prev) =>
                          prev
                            ? {
                                ...prev,
                                questions: prev.questions.map((item) =>
                                  item.id === q.id ? { ...item, marks: val } : item
                                ),
                              }
                            : null
                        );
                      }}
                      className="w-14 border border-[#CBD5E1] rounded px-1.5 py-0.5 text-xs font-mono-num text-end"
                    />
                    <button
                      type="button"
                      aria-label={`${t('swapQuestion')} Q${idx + 1}`}
                      onClick={() =>
                        setDraftPaper((prev) =>
                          prev
                            ? { ...prev, questions: prev.questions.filter((item) => item.id !== q.id) }
                            : null
                        )
                      }
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <textarea
                  rows={2}
                  dir={draftPaper.language === 'ur' ? 'rtl' : 'ltr'}
                  value={q.questionText}
                  onChange={(e) => {
                    const txt = e.target.value;
                    setDraftPaper((prev) =>
                      prev
                        ? {
                            ...prev,
                            questions: prev.questions.map((item) =>
                              item.id === q.id ? { ...item, questionText: txt } : item
                            ),
                          }
                        : null
                    );
                  }}
                  className={`w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm ${draftPaper.language === 'ur' ? 'font-urdu' : ''}`}
                />
                {q.options && q.options.length > 0 && (
                  <div className="text-xs text-[#4B635E]">
                    Options: {q.options.join(' | ')}
                  </div>
                )}
                <div className="text-xs text-[#0D5C53]">
                  <strong>{t('correctAnswer')}:</strong> {q.correctAnswer}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Saved Papers Archive */}
      {generatedPapers.length > 0 && (
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#112A26]">Saved Question Papers</h3>
          <div className="divide-y divide-[#E2E8E5]">
            {generatedPapers.map((pap) => {
              const cls = classes.find((c) => c.id === pap.classId);
              const crs = courses.find((c) => c.id === pap.courseId);
              return (
                <div key={pap.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                  <div>
                    <div className="font-semibold">{pap.titleEn}</div>
                    <div className="text-xs text-[#4B635E]">
                      {cls?.nameEn} · {crs?.nameEn} · {pap.totalMarks} {t('marks')} · {pap.approvedByTeacher ? t('paperApproved') : 'Draft'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!pap.approvedByTeacher && (
                      <button
                        type="button"
                        onClick={() => togglePaperApproval(pap.id, true)}
                        className="px-3 py-1.5 rounded-lg bg-[#0D5C53] text-white text-xs font-semibold"
                      >
                        {t('approvePaper')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        exportExamPaperPdf({
                          paper: pap,
                          className: cls?.nameEn || '',
                          courseName: crs?.nameEn || '',
                          includeAnswerKey: false,
                        })
                      }
                      className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-medium"
                    >
                      Paper PDF
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        exportExamPaperPdf({
                          paper: pap,
                          className: cls?.nameEn || '',
                          courseName: crs?.nameEn || '',
                          includeAnswerKey: true,
                        })
                      }
                      className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-medium"
                    >
                      Key PDF
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
