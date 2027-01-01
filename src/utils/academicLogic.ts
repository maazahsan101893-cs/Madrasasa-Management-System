import type {
  AttendanceRecord,
  CompiledResult,
  GeneratedPaper,
  MarkEntryStatus,
  PaperQuestion,
  QuestionType,
  DifficultyLevel,
  ReferenceStatus,
  Student,
  SyllabusItem,
  SystemSettings,
} from '../types';

export const CALCULATION_VERSION = 'v2.0';

export function chunkArray<T>(items: T[], chunkSize = 10): T[][] {
  if (chunkSize <= 0) throw new Error('chunkSize must be positive');
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    chunks.push(items.slice(i, i + chunkSize));
  }
  return chunks;
}

export function generateStudentId(yearLabel: string, existingCodes: string[]): string {
  const yearMatch = yearLabel.match(/\d{4}/);
  const yearPrefix = yearMatch ? yearMatch[0] : String(new Date().getFullYear());
  const prefix = `JSF-${yearPrefix}-`;

  let maxNum = 0;
  for (const code of existingCodes) {
    if (code.startsWith(prefix)) {
      const seq = Number.parseInt(code.slice(prefix.length), 10);
      if (Number.isFinite(seq) && seq > maxNum) {
        maxNum = seq;
      }
    }
  }
  const nextSeq = String(maxNum + 1).padStart(4, '0');
  return `${prefix}${nextSeq}`;
}

export function getNextRollNumber(
  classId: string,
  academicYearId: string,
  students: Pick<Student, 'classId' | 'academicYearId' | 'rollNumber'>[]
): number {
  let maxRoll = 0;
  for (const s of students) {
    if (s.classId === classId && s.academicYearId === academicYearId && s.rollNumber > maxRoll) {
      maxRoll = s.rollNumber;
    }
  }
  return maxRoll + 1;
}

export function calculateMonthlyAttendancePercentage(
  records: Pick<AttendanceRecord, 'status'>[]
): {
  presentDays: number;
  absentDays: number;
  leaveDays: number;
  applicableDays: number;
  percentage: number;
} {
  let presentDays = 0;
  let absentDays = 0;
  let leaveDays = 0;

  for (const r of records) {
    if (r.status === 'present') presentDays += 1;
    else if (r.status === 'absent') absentDays += 1;
    else if (r.status === 'leave') leaveDays += 1;
  }

  // Approved leave is not counted as an absence and does not penalize applicable days
  const applicableDays = presentDays + absentDays;
  const percentage =
    applicableDays === 0
      ? leaveDays > 0
        ? 100
        : 0
      : Math.round((presentDays / applicableDays) * 1000) / 10;

  return {
    presentDays,
    absentDays,
    leaveDays,
    applicableDays,
    percentage,
  };
}

export function detectConsecutiveAbsences(
  records: Pick<AttendanceRecord, 'studentId' | 'date' | 'status'>[],
  studentId: string,
  threshold = 0
): { triggered: boolean; streak: number; lastAbsentDates: string[] } {
  const studentRecords = records
    .filter((r) => r.studentId === studentId)
    .sort((a, b) => a.date.localeCompare(b.date));

  let currentStreak = 0;
  let streakDates: string[] = [];

  for (const rec of studentRecords) {
    if (rec.status === 'absent') {
      currentStreak += 1;
      streakDates.push(rec.date);
    } else if (rec.status === 'present' || rec.status === 'leave') {
      currentStreak = 0;
      streakDates = [];
    }
  }

  return {
    triggered: threshold > 0 && currentStreak >= threshold,
    streak: currentStreak,
    lastAbsentDates: streakDates,
  };
}

export function calculateSyllabusProgress(
  items: Pick<SyllabusItem, 'totalChapters' | 'completedChapters' | 'completed'>[]
): {
  totalChapters: number;
  completedChapters: number;
  remainingChapters: number;
  percentage: number;
} {
  if (items.length === 0) {
    return { totalChapters: 0, completedChapters: 0, remainingChapters: 0, percentage: 0 };
  }

  let totalChapters = 0;
  let completedChapters = 0;

  for (const item of items) {
    totalChapters += item.totalChapters;
    completedChapters += Math.min(item.completedChapters, item.totalChapters);
  }

  const remainingChapters = Math.max(0, totalChapters - completedChapters);
  const percentage = totalChapters === 0 ? 0 : Math.round((completedChapters / totalChapters) * 1000) / 10;

  return {
    totalChapters,
    completedChapters,
    remainingChapters,
    percentage,
  };
}

export function computeLetterGrade(percentage: number): string {
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B';
  if (percentage >= 60) return 'C';
  if (percentage >= 50) return 'D';
  return 'F';
}

export function validateMarksBatch(params: {
  totalMarks: number;
  passingMarks: number;
  entries: Array<{
    studentId: string;
    obtainedMarks: number | null | undefined;
    entryStatus?: MarkEntryStatus;
  }>;
}): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!Number.isFinite(params.totalMarks) || params.totalMarks <= 0) {
    errors.push('Total marks must be a positive number greater than 0.');
  }
  if (
    !Number.isFinite(params.passingMarks) ||
    params.passingMarks < 0 ||
    params.passingMarks > params.totalMarks
  ) {
    errors.push('Passing marks must be between 0 and total marks.');
  }

  const seen = new Set<string>();
  for (const entry of params.entries) {
    if (!entry.studentId.trim()) {
      errors.push('Missing studentId in marks entry.');
      continue;
    }
    if (seen.has(entry.studentId)) {
      errors.push(`Duplicate mark entry detected for student ${entry.studentId}.`);
    }
    seen.add(entry.studentId);

    const status = entry.entryStatus || 'present_graded';
    if (status === 'present_graded') {
      if (entry.obtainedMarks === null || entry.obtainedMarks === undefined) {
        errors.push(`Missing obtained marks for student ${entry.studentId}. Select absent/exempted/missing explicitly instead of leaving blank.`);
        continue;
      }
      if (!Number.isFinite(entry.obtainedMarks) || entry.obtainedMarks < 0 || entry.obtainedMarks > params.totalMarks) {
        errors.push(`Obtained marks for student ${entry.studentId} must be between 0 and ${params.totalMarks}.`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function calculateWeightedResult(params: {
  weeklyObtained: number;
  weeklyTotal: number;
  midtermObtained: number;
  midtermTotal: number;
  finalObtained: number;
  finalTotal: number;
  attendancePercentage: number;
  settings: Pick<SystemSettings, 'weeklyWeight' | 'midtermWeight' | 'finalWeight'>;
}): {
  weeklyPercentage: number;
  midtermPercentage: number;
  finalPercentage: number;
  weightedPercentage: number;
  totalObtained: number;
  totalMax: number;
  grade: string;
  passed: boolean;
  needsImprovement: boolean;
  warnings: string[];
  calculationVersion: string;
} {
  const warnings: string[] = [];
  if (params.weeklyTotal <= 0 && params.settings.weeklyWeight > 0) {
    warnings.push('Weekly test marks are missing; excluded from weighted calculation rather than treated as zero.');
  }
  if (params.midtermTotal <= 0 && params.settings.midtermWeight > 0) {
    warnings.push('Mid-term exam marks are missing; excluded from weighted calculation rather than treated as zero.');
  }
  if (params.finalTotal <= 0 && params.settings.finalWeight > 0) {
    warnings.push('Final exam marks are missing; excluded from weighted calculation rather than treated as zero.');
  }

  const totalConfiguredWeight =
    params.settings.weeklyWeight + params.settings.midtermWeight + params.settings.finalWeight;
  if (totalConfiguredWeight <= 0) {
    warnings.push('Result weightages are all 0%; configure Weekly, Mid-Term, and Final weights in System Settings.');
  } else if (Math.abs(totalConfiguredWeight - 100) > 0.01) {
    warnings.push(`Configured weightages sum to ${totalConfiguredWeight}% instead of 100%.`);
  }

  const weeklyPct = params.weeklyTotal > 0 ? (params.weeklyObtained / params.weeklyTotal) * 100 : 0;
  const midtermPct = params.midtermTotal > 0 ? (params.midtermObtained / params.midtermTotal) * 100 : 0;
  const finalPct = params.finalTotal > 0 ? (params.finalObtained / params.finalTotal) * 100 : 0;

  const weightSum =
    (params.weeklyTotal > 0 ? params.settings.weeklyWeight : 0) +
    (params.midtermTotal > 0 ? params.settings.midtermWeight : 0) +
    (params.finalTotal > 0 ? params.settings.finalWeight : 0);

  const rawWeighted =
    weightSum > 0
      ? ((params.weeklyTotal > 0 ? weeklyPct * params.settings.weeklyWeight : 0) +
          (params.midtermTotal > 0 ? midtermPct * params.settings.midtermWeight : 0) +
          (params.finalTotal > 0 ? finalPct * params.settings.finalWeight : 0)) /
        weightSum
      : 0;

  const weightedPercentage = Math.round(rawWeighted * 10) / 10;
  const totalObtained = Math.round((params.weeklyObtained + params.midtermObtained + params.finalObtained) * 10) / 10;
  const totalMax = params.weeklyTotal + params.midtermTotal + params.finalTotal;
  const grade = computeLetterGrade(weightedPercentage);
  const passed = totalMax > 0 && weightedPercentage >= 50;
  const needsImprovement = !passed || weightedPercentage < 60 || params.attendancePercentage < 75;

  return {
    weeklyPercentage: Math.round(weeklyPct * 10) / 10,
    midtermPercentage: Math.round(midtermPct * 10) / 10,
    finalPercentage: Math.round(finalPct * 10) / 10,
    weightedPercentage,
    totalObtained,
    totalMax: Math.max(0, totalMax),
    grade,
    passed,
    needsImprovement,
    warnings,
    calculationVersion: CALCULATION_VERSION,
  };
}

export function assignClassPositions<T extends Pick<CompiledResult, 'id' | 'classId' | 'weightedPercentage'>>(
  results: T[]
): Array<T & { classPosition: number }> {
  const byClass = new Map<string, T[]>();
  for (const r of results) {
    const arr = byClass.get(r.classId) || [];
    arr.push(r);
    byClass.set(r.classId, arr);
  }

  const ranked: Array<T & { classPosition: number }> = [];
  for (const classResults of byClass.values()) {
    const sorted = [...classResults].sort((a, b) => b.weightedPercentage - a.weightedPercentage);
    let currentRank = 1;
    for (let i = 0; i < sorted.length; i += 1) {
      if (i > 0 && sorted[i].weightedPercentage < sorted[i - 1].weightedPercentage) {
        currentRank = i + 1;
      }
      ranked.push({
        ...sorted[i],
        classPosition: currentRank,
      });
    }
  }
  return ranked;
}

export function gradeMcqSubmission(
  questions: Pick<PaperQuestion, 'id' | 'questionType' | 'marks' | 'correctAnswer'>[],
  studentAnswers: Record<string, string>,
  negativeMarking: boolean,
  penaltyPerWrong: number
): {
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  rawScore: number;
  finalScore: number;
  maxScore: number;
  breakdown: Array<{ questionId: string; isCorrect: boolean | null; marksAwarded: number }>;
} {
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;
  let rawScore = 0;
  let maxScore = 0;
  const breakdown: Array<{ questionId: string; isCorrect: boolean | null; marksAwarded: number }> = [];

  const safePenalty = negativeMarking && Number.isFinite(penaltyPerWrong) && penaltyPerWrong > 0 ? penaltyPerWrong : 0;

  for (const q of questions) {
    maxScore += q.marks;
    const given = (studentAnswers[q.id] ?? '').trim();
    if (!given) {
      unansweredCount += 1;
      breakdown.push({ questionId: q.id, isCorrect: null, marksAwarded: 0 });
      continue;
    }

    const isCorrect = given.toLowerCase() === q.correctAnswer.trim().toLowerCase();
    if (isCorrect) {
      correctCount += 1;
      rawScore += q.marks;
      breakdown.push({ questionId: q.id, isCorrect: true, marksAwarded: q.marks });
    } else {
      wrongCount += 1;
      rawScore -= safePenalty;
      breakdown.push({ questionId: q.id, isCorrect: false, marksAwarded: -safePenalty });
    }
  }

  const finalScore = Math.max(0, Math.round(rawScore * 100) / 100);
  return {
    correctCount,
    wrongCount,
    unansweredCount,
    rawScore: Math.round(rawScore * 100) / 100,
    finalScore,
    maxScore,
    breakdown,
  };
}

/**
 * Grades MCQ answers strictly against the selected GeneratedPaper's MCQ questions
 * instead of grading against the entire question bank.
 */
export function gradePaperMcqSubmission(
  paper: Pick<GeneratedPaper, 'questions'>,
  studentAnswers: Record<string, string>,
  negativeMarking: boolean,
  penaltyPerWrong: number
) {
  const paperMcqs = paper.questions.filter((q) => q.questionType === 'mcq');
  return gradeMcqSubmission(paperMcqs, studentAnswers, negativeMarking, penaltyPerWrong);
}

const VALID_QUESTION_TYPES = new Set<QuestionType>(['mcq', 'fill_blank', 'true_false', 'short', 'detailed']);
const VALID_DIFFICULTIES = new Set<DifficultyLevel>(['easy', 'medium', 'hard']);
const ISLAMIC_SCOPE_KEYWORDS =
  /\b(quran|qur'an|hadith|hadees|fiqh|tafsir|tafseer|aqeeda|aqidah|sunnah|ayah|ayat|surah|salah|zakat|sawm|hajj|wudu|fatwa|shariah|hanafi|masala)\b|قرآن|حدیث|فقہ|تفسیر|عقیدہ|سنت|آیت|سورۃ|نماز|زکوٰۃ|روزہ|حج|وضو|فتویٰ/i;

export interface PaperValidationReport {
  valid: boolean;
  totalMarksActual: number;
  questionCountActual: number;
  errors: string[];
  warnings: string[];
  duplicateIndices: number[];
  verificationPending: boolean;
  questions: Array<{
    sourceQuestionId?: string;
    sourceType: 'bank' | 'ai_generated' | 'manual';
    questionType: QuestionType;
    difficulty: DifficultyLevel;
    marks: number;
    questionText: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
    referenceStatus: ReferenceStatus;
  }>;
}

export function validateGeneratedPaperSchema(params: {
  rawQuestions: unknown;
  expectedTotalMarks: number;
  expectedQuestionCount: number;
  allowedQuestionTypes: string[];
  courseName?: string;
  bookName?: string;
}): PaperValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const duplicateIndices: number[] = [];

  if (!Array.isArray(params.rawQuestions) || params.rawQuestions.length === 0) {
    return {
      valid: false,
      totalMarksActual: 0,
      questionCountActual: 0,
      errors: ['Generated paper contains no questions.'],
      warnings: [],
      duplicateIndices: [],
      verificationPending: true,
      questions: [],
    };
  }

  const normalizedSeen = new Set<string>();
  const isReligiousContext = ISLAMIC_SCOPE_KEYWORDS.test(
    `${params.courseName || ''} ${params.bookName || ''}`
  );
  let verificationPending = false;
  let totalMarksActual = 0;

  const questions: PaperValidationReport['questions'] = params.rawQuestions.map((item, idx) => {
    const q = (typeof item === 'object' && item !== null ? item : {}) as Record<string, unknown>;
    const rawType = String(q.questionType || 'short').toLowerCase() as QuestionType;
    const questionType: QuestionType = VALID_QUESTION_TYPES.has(rawType) ? rawType : 'short';
    if (!VALID_QUESTION_TYPES.has(rawType)) {
      warnings.push(`Question ${idx + 1} had invalid questionType "${rawType}".`);
    } else if (params.allowedQuestionTypes.length > 0 && !params.allowedQuestionTypes.includes(questionType)) {
      warnings.push(`Question ${idx + 1} type "${questionType}" was not in requested types.`);
    }

    const rawDiff = String(q.difficulty || 'medium').toLowerCase() as DifficultyLevel;
    const difficulty: DifficultyLevel = VALID_DIFFICULTIES.has(rawDiff) ? rawDiff : 'medium';

    const marks = Number(q.marks);
    if (!Number.isFinite(marks) || marks <= 0) {
      errors.push(`Question ${idx + 1} has invalid marks value (${String(q.marks)}).`);
    } else {
      totalMarksActual += marks;
    }

    const questionText = String(q.questionText || '').trim();
    if (!questionText) {
      errors.push(`Question ${idx + 1} text is empty.`);
    }

    const normText = questionText
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
    if (normText && normalizedSeen.has(normText)) {
      duplicateIndices.push(idx);
      errors.push(`Question ${idx + 1} is a duplicate of an earlier question.`);
    } else if (normText) {
      normalizedSeen.add(normText);
    }

    const options = Array.isArray(q.options)
      ? q.options.map((opt) => String(opt || '').trim()).filter(Boolean).slice(0, 6)
      : [];
    const correctAnswer = String(q.correctAnswer || '').trim();
    if (!correctAnswer) {
      errors.push(`Question ${idx + 1} is missing a model/correct answer.`);
    }

    if (questionType === 'mcq') {
      if (options.length < 2) {
        errors.push(`MCQ question ${idx + 1} must provide at least 2 options.`);
      } else if (
        correctAnswer &&
        !options.some((opt) => opt.toLowerCase() === correctAnswer.toLowerCase())
      ) {
        warnings.push(
          `MCQ question ${idx + 1} correctAnswer "${correctAnswer}" does not match one of its options exactly.`
        );
      }
    }

    const sourceType: 'bank' | 'ai_generated' | 'manual' =
      q.sourceType === 'bank' ? 'bank' : q.sourceType === 'manual' ? 'manual' : 'ai_generated';

    const hasReligiousText = isReligiousContext || ISLAMIC_SCOPE_KEYWORDS.test(questionText);
    const referenceStatus: ReferenceStatus =
      sourceType === 'bank'
        ? 'bank_verified'
        : sourceType === 'manual'
        ? 'manual_teacher'
        : hasReligiousText
        ? 'needs_verification'
        : 'needs_verification';

    if (sourceType === 'ai_generated') {
      verificationPending = true;
      if (hasReligiousText) {
        warnings.push(
          `Question ${idx + 1} is AI-drafted Islamic studies content — teacher must verify citations and rulings before approval.`
        );
      }
    }

    return {
      sourceQuestionId:
        typeof q.sourceQuestionId === 'string' && q.sourceQuestionId.trim()
          ? q.sourceQuestionId.trim()
          : undefined,
      sourceType,
      questionType,
      difficulty,
      marks: Number.isFinite(marks) && marks > 0 ? Math.round(marks * 100) / 100 : 0,
      questionText,
      options,
      correctAnswer,
      explanation: typeof q.explanation === 'string' ? q.explanation.trim() : '',
      referenceStatus,
    };
  });

  totalMarksActual = Math.round(totalMarksActual * 100) / 100;

  if (questions.length !== params.expectedQuestionCount) {
    errors.push(
      `Expected ${params.expectedQuestionCount} questions, received ${questions.length}.`
    );
  }

  if (Math.abs(totalMarksActual - params.expectedTotalMarks) > 0.01) {
    errors.push(
      `Question marks sum to ${totalMarksActual}, which does not match requested totalMarks ${params.expectedTotalMarks}.`
    );
  }

  return {
    valid: errors.length === 0,
    totalMarksActual,
    questionCountActual: questions.length,
    errors,
    warnings,
    duplicateIndices,
    verificationPending,
    questions,
  };
}
