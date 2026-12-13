import React, { useState } from 'react';
import { CheckCircle2, FileUp, Sparkles } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useData } from '../context/DataContext';
import { gradeMcqSubmission } from '../utils/academicLogic';

export function PaperCheckingView() {
  const { lang, t, isRtl } = useI18n();
  const {
    activeYearId,
    classes,
    courses,
    students,
    questionBank,
    answerSheets,
    settings,
    saveAnswerSheet,
    finalizeAnswerSheetMarks,
    showToast,
  } = useData();

  const [mode, setMode] = useState<'written' | 'mcq'>('written');
  const yearClasses = classes.filter((c) => c.academicYearId === activeYearId);

  const [classId, setClassId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [studentId, setStudentId] = useState('');

  // Written AI-assisted checking state
  const [questionPrompt, setQuestionPrompt] = useState('');
  const [expectedAnswer, setExpectedAnswer] = useState('');
  const [markingScheme, setMarkingScheme] = useState('');
  const [maxMarks, setMaxMarks] = useState(0);
  const [fileBase64, setFileBase64] = useState('');
  const [fileMime, setFileMime] = useState('');
  const [fileName, setFileName] = useState('');
  const [manualText, setManualText] = useState('');

  const [checking, setChecking] = useState(false);
  const [extractedText, setExtractedText] = useState('');
  const [aiSuggestedMarks, setAiSuggestedMarks] = useState<number | null>(null);
  const [aiExplanation, setAiExplanation] = useState('');
  const [teacherFinalMarks, setTeacherFinalMarks] = useState<number>(0);
  const [teacherFeedback, setTeacherFeedback] = useState('');

  // MCQ checking state
  const mcqQuestions = questionBank.filter((q) => q.questionType === 'mcq');
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, string>>({});
  const [mcqResult, setMcqResult] = useState<ReturnType<typeof gradeMcqSubmission> | null>(null);

  const classStudents = students.filter(
    (s) => s.classId === classId && s.academicYearId === activeYearId && s.status === 'active'
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setFileMime(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFileBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRunAiCheck = async () => {
    if (!questionPrompt.trim() || maxMarks <= 0 || (!fileBase64 && !manualText.trim())) {
      showToast('error', t('requiredFieldError'));
      return;
    }
    setChecking(true);
    try {
      const resp = await fetch('/api/ai/check-paper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileBase64: fileBase64 || undefined,
          mimeType: fileMime || undefined,
          questionPrompt,
          expectedAnswer,
          markingScheme,
          maxMarks,
          language: lang,
          manualText: manualText.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'AI analysis failed.');
      }
      setExtractedText(data.extractedText || '');
      const suggested = Number(data.suggestedMarks ?? 0);
      setAiSuggestedMarks(suggested);
      setAiExplanation(data.explanation || '');
      setTeacherFinalMarks(suggested);
      showToast('success', 'AI advisory review ready for teacher verification.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : t('saveError'));
    } finally {
      setChecking(false);
    }
  };

  const handleFinalizeWritten = async () => {
    if (!classId || !courseId || !studentId || maxMarks <= 0) {
      showToast('error', t('requiredFieldError'));
      return;
    }
    const clamped = Math.max(0, Math.min(maxMarks, teacherFinalMarks));
    try {
      await saveAnswerSheet({
        studentId,
        classId,
        courseId,
        academicYearId: activeYearId,
        mode: 'written',
        fileName: fileName || 'manual_entry.txt',
        extractedText: extractedText.slice(0, 7900),
        aiSuggestedMarks: aiSuggestedMarks ?? clamped,
        maxMarks,
        aiExplanation: aiExplanation.slice(0, 1900),
        teacherFinalMarks: clamped,
        teacherFeedback: teacherFeedback.slice(0, 990),
        status: 'teacher_finalized',
      });
      showToast('success', t('saveSuccess'));
    } catch {
      showToast('error', t('saveError'));
    }
  };

  const handleRunMcqCheck = async () => {
    if (!classId || !courseId || !studentId) {
      showToast('error', t('requiredFieldError'));
      return;
    }
    const res = gradeMcqSubmission(
      mcqQuestions.map((q) => ({
        id: q.id,
        questionType: q.questionType,
        marks: q.marks,
        correctAnswer: q.correctAnswer,
      })),
      mcqAnswers,
      settings.mcqNegativeMarking,
      settings.mcqNegativePenalty
    );
    setMcqResult(res);
    try {
      await saveAnswerSheet({
        studentId,
        classId,
        courseId,
        academicYearId: activeYearId,
        mode: 'mcq',
        maxMarks: res.maxScore || 1,
        aiSuggestedMarks: res.finalScore,
        teacherFinalMarks: res.finalScore,
        aiExplanation: `Correct: ${res.correctCount}, Wrong: ${res.wrongCount}, Negative Marking: ${settings.mcqNegativeMarking}`,
        status: 'teacher_finalized',
      });
      showToast('success', t('saveSuccess'));
    } catch {
      showToast('error', t('saveError'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E2E8E5] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 bg-[#F1F5F4] p-1 rounded-lg">
          <button
            type="button"
            onClick={() => setMode('written')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold ${mode === 'written' ? 'bg-white text-[#0B4F4A] shadow-xs' : 'text-[#4B635E]'}`}
          >
            {t('writtenAiCheck')}
          </button>
          <button
            type="button"
            onClick={() => setMode('mcq')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold ${mode === 'mcq' ? 'bg-white text-[#0B4F4A] shadow-xs' : 'text-[#4B635E]'}`}
          >
            {t('mcqAutoCheck')}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value);
              setStudentId('');
            }}
            className="border border-[#CBD5E1] rounded-lg px-3 py-1.5 text-xs bg-white"
          >
            <option value="">-- {t('selectClass')} --</option>
            {yearClasses.map((c) => (
              <option key={c.id} value={c.id}>{isRtl ? c.nameUr : c.nameEn}</option>
            ))}
          </select>
          <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className="border border-[#CBD5E1] rounded-lg px-3 py-1.5 text-xs bg-white">
            <option value="">-- {t('courseSubject')} --</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>{isRtl ? c.nameUr : c.nameEn}</option>
            ))}
          </select>
          <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className="border border-[#CBD5E1] rounded-lg px-3 py-1.5 text-xs bg-white">
            <option value="">-- {t('studentName')} --</option>
            {classStudents.map((s) => (
              <option key={s.id} value={s.id}>{s.name} (#{s.rollNumber})</option>
            ))}
          </select>
        </div>
      </div>

      {mode === 'written' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E2E8E5] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-bold text-[#0B4F4A]">{t('uploadAnswerSheet')}</h2>

            <div className="border-2 border-dashed border-[#CBD5E1] rounded-xl p-4 text-center space-y-2">
              <FileUp className="w-6 h-6 mx-auto text-[#0D5C53]" />
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={handleFileChange}
                className="text-xs text-[#4B635E]"
              />
              {fileName && <div className="text-xs font-semibold text-[#0B4F4A]">{fileName}</div>}
              {fileBase64 && fileMime.startsWith('image/') && (
                <img src={fileBase64} alt="Uploaded sheet" className="max-h-48 mx-auto rounded-lg border border-[#E2E8E5] mt-2" />
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">Question Prompt</label>
              <input type="text" value={questionPrompt} onChange={(e) => setQuestionPrompt(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('expectedAnswer')}</label>
              <textarea rows={2} value={expectedAnswer} onChange={(e) => setExpectedAnswer(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-[#334E49] mb-1">{t('markingScheme')}</label>
                <input type="text" value={markingScheme} onChange={(e) => setMarkingScheme(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334E49] mb-1">{t('totalMarks')}</label>
                <input type="number" min={0} max={100} value={maxMarks} onChange={(e) => setMaxMarks(Number(e.target.value))} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm font-mono-num" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">Optional Written Answer Text (if testing without scan)</label>
              <textarea rows={2} value={manualText} onChange={(e) => setManualText(e.target.value)} className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm" placeholder="Paste or type student's handwritten response..." />
            </div>

            <button
              type="button"
              disabled={checking}
              onClick={handleRunAiCheck}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D] disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              <span>{checking ? t('checkingPaper') : t('runAiOcrCheck')}</span>
            </button>
          </div>

          <div className="bg-white border border-[#E2E8E5] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-bold text-[#0B4F4A]">{t('finalizeTeacherMarks')}</h2>

            <div>
              <label className="block text-xs font-medium text-[#334E49] mb-1">{t('extractedText')}</label>
              <textarea
                rows={4}
                value={extractedText}
                onChange={(e) => setExtractedText(e.target.value)}
                className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div className="bg-[#F9F8F4] border border-[#E2E8E5] rounded-lg p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="font-semibold text-[#334E49]">{t('aiSuggestedMarks')}:</span>
                <span className="font-mono-num font-bold text-[#0B4F4A]">
                  {aiSuggestedMarks !== null ? `${aiSuggestedMarks} / ${maxMarks}` : '-'}
                </span>
              </div>
              {aiExplanation && (
                <p className="text-[#4B635E] leading-relaxed">
                  <strong>{t('aiExplanation')}:</strong> {aiExplanation}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-xs font-medium text-[#334E49] mb-1">{t('teacherFinalMarks')}</label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={maxMarks}
                  value={teacherFinalMarks}
                  onChange={(e) => setTeacherFinalMarks(Number(e.target.value))}
                  className="w-full border border-[#0D5C53] rounded-lg px-3 py-2 text-sm font-mono-num font-bold"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#334E49] mb-1">{t('teacherFeedback')}</label>
                <input
                  type="text"
                  value={teacherFeedback}
                  onChange={(e) => setTeacherFeedback(e.target.value)}
                  className="w-full border border-[#CBD5E1] rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleFinalizeWritten}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B4F4A] text-white text-sm font-semibold hover:bg-[#083B37]"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{t('finalizeTeacherMarks')}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8E5] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#0B4F4A]">{t('mcqAutoCheck')}</h2>
              <p className="text-xs text-[#4B635E]">
                {settings.mcqNegativeMarking
                  ? `${t('negativeMarkingEnabled')} (-${settings.mcqNegativePenalty})`
                  : 'Standard Positive Scoring (No negative marking)'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunMcqCheck}
              className="px-4 py-2 rounded-lg bg-[#0D5C53] text-white text-xs font-semibold hover:bg-[#09433D]"
            >
              {t('mcqAutoCheck')}
            </button>
          </div>

          {mcqQuestions.length === 0 ? (
            <p className="text-xs text-[#4B635E]">{t('noRecords')}</p>
          ) : (
            <div className="space-y-3">
              {mcqQuestions.map((q, i) => (
                <div key={q.id} className="border border-[#E2E8E5] rounded-lg p-4 space-y-2">
                  <div className="text-sm font-semibold">
                    Q{i + 1}. {isRtl && q.questionUr ? q.questionUr : q.questionEn} ({q.marks} {t('marks')})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(q.options || []).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setMcqAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
                          mcqAnswers[q.id] === opt
                            ? 'bg-[#0D5C53] text-white border-[#0D5C53]'
                            : 'bg-white text-[#334E49] border-[#CBD5E1]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {mcqResult && (
            <div className="bg-[#EEF6F5] border border-[#0D5C53] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 text-sm">
              <div>
                <strong>Score:</strong> <span className="font-mono-num font-bold">{mcqResult.finalScore} / {mcqResult.maxScore}</span>
              </div>
              <div className="text-xs text-[#334E49] font-mono-num">
                Correct: {mcqResult.correctCount} · Wrong: {mcqResult.wrongCount} · Unanswered: {mcqResult.unansweredCount}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Checked Answer Sheets Log */}
      {answerSheets.length > 0 && (
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#112A26]">Teacher-Finalized Paper Records</h3>
          <div className="divide-y divide-[#E2E8E5] text-xs">
            {answerSheets.map((s) => {
              const st = students.find((x) => x.id === s.studentId);
              return (
                <div key={s.id} className="py-2.5 flex items-center justify-between gap-4">
                  <div>
                    <span className="font-semibold text-[#112A26]">{st?.name || s.studentId}</span> · {s.mode.toUpperCase()} · {s.status}
                  </div>
                  <div className="font-mono-num font-bold text-[#0B4F4A]">
                    {s.teacherFinalMarks ?? s.aiSuggestedMarks ?? 0} / {s.maxMarks}
                  </div>
                </div>
              );
            })}
          </div>
          {answerSheets.some((a) => a.status === 'ai_reviewed') && (
            <button
              type="button"
              onClick={() => {
                const target = answerSheets.find((a) => a.status === 'ai_reviewed');
                if (target) finalizeAnswerSheetMarks(target.id, target.aiSuggestedMarks || 0, 'Verified');
              }}
              className="text-xs text-[#0D5C53] underline"
            >
              Approve Pending Sheet
            </button>
          )}
        </div>
      )}
    </div>
  );
}
