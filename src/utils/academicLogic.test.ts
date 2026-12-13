import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignClassPositions,
  calculateMonthlyAttendancePercentage,
  calculateSyllabusProgress,
  calculateWeightedResult,
  detectConsecutiveAbsences,
  generateStudentId,
  getNextRollNumber,
  gradeMcqSubmission,
} from './academicLogic';

test('generateStudentId creates sequential codes per academic year', () => {
  assert.equal(generateStudentId('2026-2027', []), 'JSF-2026-0001');
  assert.equal(
    generateStudentId('2026-2027', ['JSF-2026-0001', 'JSF-2026-0004', 'JSF-2025-0010']),
    'JSF-2026-0005'
  );
});

test('getNextRollNumber increments per class and academic year', () => {
  const students = [
    { classId: 'c1', academicYearId: 'y1', rollNumber: 1 },
    { classId: 'c1', academicYearId: 'y1', rollNumber: 3 },
    { classId: 'c2', academicYearId: 'y1', rollNumber: 9 },
  ];
  assert.equal(getNextRollNumber('c1', 'y1', students), 4);
  assert.equal(getNextRollNumber('c3', 'y1', students), 1);
});

test('calculateMonthlyAttendancePercentage excludes approved leave from absences', () => {
  const result = calculateMonthlyAttendancePercentage([
    { status: 'present' },
    { status: 'present' },
    { status: 'present' },
    { status: 'absent' },
    { status: 'leave' },
    { status: 'leave' },
  ]);
  assert.equal(result.presentDays, 3);
  assert.equal(result.absentDays, 1);
  assert.equal(result.leaveDays, 2);
  assert.equal(result.applicableDays, 4);
  assert.equal(result.percentage, 75);
});

test('detectConsecutiveAbsences alerts on 3 consecutive absent days and resets on present or leave', () => {
  const records = [
    { studentId: 's1', date: '2026-10-01', status: 'present' as const },
    { studentId: 's1', date: '2026-10-02', status: 'absent' as const },
    { studentId: 's1', date: '2026-10-03', status: 'absent' as const },
    { studentId: 's1', date: '2026-10-04', status: 'absent' as const },
  ];
  const alert = detectConsecutiveAbsences(records, 's1', 3);
  assert.equal(alert.triggered, true);
  assert.equal(alert.streak, 3);

  const brokenByLeave = detectConsecutiveAbsences(
    [...records, { studentId: 's1', date: '2026-10-05', status: 'leave' }],
    's1',
    3
  );
  assert.equal(brokenByLeave.triggered, false);

  const disabledThreshold = detectConsecutiveAbsences(records, 's1', 0);
  assert.equal(disabledThreshold.triggered, false);
});

test('calculateSyllabusProgress sums chapters accurately', () => {
  const progress = calculateSyllabusProgress([
    { totalChapters: 10, completedChapters: 7, completed: false },
    { totalChapters: 10, completedChapters: 10, completed: true },
  ]);
  assert.equal(progress.totalChapters, 20);
  assert.equal(progress.completedChapters, 17);
  assert.equal(progress.remainingChapters, 3);
  assert.equal(progress.percentage, 85);
});

test('calculateWeightedResult respects admin-configured weightage and flags improvement', () => {
  const res = calculateWeightedResult({
    weeklyObtained: 18,
    weeklyTotal: 20, // 90%
    midtermObtained: 40,
    midtermTotal: 50, // 80%
    finalObtained: 70,
    finalTotal: 100, // 70%
    attendancePercentage: 92,
    settings: { weeklyWeight: 20, midtermWeight: 30, finalWeight: 50 },
  });
  // (90*0.2) + (80*0.3) + (70*0.5) = 18 + 24 + 35 = 77%
  assert.equal(res.weightedPercentage, 77);
  assert.equal(res.grade, 'B');
  assert.equal(res.passed, true);
  assert.equal(res.needsImprovement, false);

  const lowAttendance = calculateWeightedResult({
    weeklyObtained: 18,
    weeklyTotal: 20,
    midtermObtained: 40,
    midtermTotal: 50,
    finalObtained: 70,
    finalTotal: 100,
    attendancePercentage: 65,
    settings: { weeklyWeight: 20, midtermWeight: 30, finalWeight: 50 },
  });
  assert.equal(lowAttendance.needsImprovement, true);
});

test('assignClassPositions handles ties per class', () => {
  const ranked = assignClassPositions([
    { id: 'r1', classId: 'c1', weightedPercentage: 88 },
    { id: 'r2', classId: 'c1', weightedPercentage: 94 },
    { id: 'r3', classId: 'c1', weightedPercentage: 88 },
    { id: 'r4', classId: 'c2', weightedPercentage: 76 },
  ]);
  const r2 = ranked.find((r) => r.id === 'r2')!;
  const r1 = ranked.find((r) => r.id === 'r1')!;
  const r3 = ranked.find((r) => r.id === 'r3')!;
  const r4 = ranked.find((r) => r.id === 'r4')!;
  assert.equal(r2.classPosition, 1);
  assert.equal(r1.classPosition, 2);
  assert.equal(r3.classPosition, 2);
  assert.equal(r4.classPosition, 1);
});

test('gradeMcqSubmission supports optional negative marking', () => {
  const qs = [
    { id: 'q1', questionType: 'mcq' as const, marks: 2, correctAnswer: 'A' },
    { id: 'q2', questionType: 'mcq' as const, marks: 2, correctAnswer: 'B' },
    { id: 'q3', questionType: 'mcq' as const, marks: 2, correctAnswer: 'C' },
  ];
  const answers = { q1: 'A', q2: 'D', q3: '' };
  const noNeg = gradeMcqSubmission(qs, answers, false, 0.5);
  assert.equal(noNeg.finalScore, 2);

  const withNeg = gradeMcqSubmission(qs, answers, true, 0.5);
  assert.equal(withNeg.finalScore, 1.5);
});
