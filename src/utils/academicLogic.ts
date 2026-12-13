import type {
  AttendanceRecord,
  CompiledResult,
  PaperQuestion,
  Student,
  SyllabusItem,
  SystemSettings,
} from '../types';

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
  threshold = 3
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
    } else if (rec.status === 'present') {
      currentStreak = 0;
      streakDates = [];
    }
    // Approved leave pauses/does not count as absence; preserve non-penalizing rule by resetting absent streak
    else if (rec.status === 'leave') {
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
} {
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
  const totalMax = Math.max(1, params.weeklyTotal + params.midtermTotal + params.finalTotal);
  const grade = computeLetterGrade(weightedPercentage);
  const passed = weightedPercentage >= 50;
  const needsImprovement = !passed || weightedPercentage < 60 || params.attendancePercentage < 75;

  return {
    weeklyPercentage: Math.round(weeklyPct * 10) / 10,
    midtermPercentage: Math.round(midtermPct * 10) / 10,
    finalPercentage: Math.round(finalPct * 10) / 10,
    weightedPercentage,
    totalObtained,
    totalMax,
    grade,
    passed,
    needsImprovement,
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
      const deduction = negativeMarking ? penaltyPerWrong : 0;
      rawScore -= deduction;
      breakdown.push({ questionId: q.id, isCorrect: false, marksAwarded: -deduction });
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
