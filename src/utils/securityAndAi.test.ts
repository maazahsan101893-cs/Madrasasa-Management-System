import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CALCULATION_VERSION,
  calculateWeightedResult,
  chunkArray,
  gradePaperMcqSubmission,
  validateGeneratedPaperSchema,
  validateMarksBatch,
} from './academicLogic.ts';
import {
  ALLOWED_ANSWER_SHEET_MIMES,
  ALLOWED_IMAGE_MIMES,
  MAX_UPLOAD_BYTES,
  validateUploadFile,
} from '../services/aiClientService.ts';

test('chunkArray splits >10 IDs cleanly for Firestore in-queries', () => {
  const ids = Array.from({ length: 23 }, (_, i) => `cls_${i + 1}`);
  const chunks = chunkArray(ids, 10);
  assert.equal(chunks.length, 3);
  assert.equal(chunks[0].length, 10);
  assert.equal(chunks[1].length, 10);
  assert.equal(chunks[2].length, 3);
  assert.deepEqual(chunks.flat(), ids);
  assert.throws(() => chunkArray(ids, 0));
});

test('validateMarksBatch rejects blank graded marks, duplicates, and out-of-range scores', () => {
  const missingBlank = validateMarksBatch({
    totalMarks: 50,
    passingMarks: 20,
    entries: [{ studentId: 's1', obtainedMarks: null, entryStatus: 'present_graded' }],
  });
  assert.equal(missingBlank.valid, false);
  assert.match(missingBlank.errors[0], /Missing obtained marks/i);

  const explicitAbsent = validateMarksBatch({
    totalMarks: 50,
    passingMarks: 20,
    entries: [
      { studentId: 's1', obtainedMarks: null, entryStatus: 'absent' },
      { studentId: 's2', obtainedMarks: null, entryStatus: 'exempted' },
      { studentId: 's3', obtainedMarks: 42, entryStatus: 'present_graded' },
    ],
  });
  assert.equal(explicitAbsent.valid, true);

  const outOfRange = validateMarksBatch({
    totalMarks: 50,
    passingMarks: 20,
    entries: [{ studentId: 's1', obtainedMarks: 55, entryStatus: 'present_graded' }],
  });
  assert.equal(outOfRange.valid, false);

  const dup = validateMarksBatch({
    totalMarks: 50,
    passingMarks: 20,
    entries: [
      { studentId: 's1', obtainedMarks: 30 },
      { studentId: 's1', obtainedMarks: 32 },
    ],
  });
  assert.equal(dup.valid, false);
  assert.match(dup.errors[0], /Duplicate/i);
});

test('calculateWeightedResult flags missing components, non-100 weights, and empty totals', () => {
  const emptyRes = calculateWeightedResult({
    weeklyObtained: 0,
    weeklyTotal: 0,
    midtermObtained: 0,
    midtermTotal: 0,
    finalObtained: 0,
    finalTotal: 0,
    attendancePercentage: 90,
    settings: { weeklyWeight: 0, midtermWeight: 0, finalWeight: 0 },
  });
  assert.equal(emptyRes.passed, false);
  assert.equal(emptyRes.calculationVersion, CALCULATION_VERSION);
  assert.ok(emptyRes.warnings.some((w) => /all 0%/i.test(w)));

  const partialRes = calculateWeightedResult({
    weeklyObtained: 18,
    weeklyTotal: 20,
    midtermObtained: 0,
    midtermTotal: 0,
    finalObtained: 0,
    finalTotal: 0,
    attendancePercentage: 95,
    settings: { weeklyWeight: 20, midtermWeight: 30, finalWeight: 40 },
  });
  assert.equal(partialRes.weightedPercentage, 90);
  assert.ok(partialRes.warnings.some((w) => /Mid-term exam marks are missing/i.test(w)));
  assert.ok(partialRes.warnings.some((w) => /Final exam marks are missing/i.test(w)));
  assert.ok(partialRes.warnings.some((w) => /90% instead of 100%/i.test(w)));
});

test('gradePaperMcqSubmission scores only MCQs belonging to the selected paper', () => {
  const paper = {
    questions: [
      {
        id: 'pq1',
        sourceType: 'bank' as const,
        questionType: 'mcq' as const,
        difficulty: 'easy' as const,
        marks: 2,
        questionText: 'How many obligatory prayers are there daily?',
        options: ['3', '4', '5', '6'],
        correctAnswer: '5',
      },
      {
        id: 'pq2',
        sourceType: 'bank' as const,
        questionType: 'mcq' as const,
        difficulty: 'medium' as const,
        marks: 2,
        questionText: 'Which Surah is known as Ummul Kitab?',
        options: ['Al-Fatihah', 'Al-Baqarah', 'Yaseen', 'Al-Ikhlas'],
        correctAnswer: 'Al-Fatihah',
      },
      {
        id: 'pq3',
        sourceType: 'manual' as const,
        questionType: 'short' as const,
        difficulty: 'medium' as const,
        marks: 5,
        questionText: 'Explain the importance of Niyyah.',
        correctAnswer: 'Actions are judged by intentions.',
      },
    ],
  };

  // Extra unrelated question bank answer must be ignored
  const res = gradePaperMcqSubmission(
    paper,
    { pq1: '5', pq2: 'Yaseen', unrelated_bank_q99: 'foo' },
    true,
    0.5
  );
  assert.equal(res.maxScore, 4);
  assert.equal(res.correctCount, 1);
  assert.equal(res.wrongCount, 1);
  assert.equal(res.unansweredCount, 0);
  assert.equal(res.finalScore, 1.5);
});

test('validateGeneratedPaperSchema detects mismatches, duplicates, bad MCQs, and Islamic content review flags', () => {
  const report = validateGeneratedPaperSchema({
    expectedTotalMarks: 10,
    expectedQuestionCount: 3,
    allowedQuestionTypes: ['mcq', 'short'],
    courseName: 'Hadith Studies',
    bookName: 'Mishkat',
    rawQuestions: [
      {
        sourceType: 'ai_generated',
        questionType: 'mcq',
        difficulty: 'easy',
        marks: 2,
        questionText: 'Who narrated the Hadith about intentions?',
        options: ['OnlyOne'],
        correctAnswer: 'Umar ibn al-Khattab',
      },
      {
        sourceType: 'ai_generated',
        questionType: 'short',
        difficulty: 'medium',
        marks: 4,
        questionText: 'Explain the ruling of Wudu in Hanafi Fiqh.',
        correctAnswer: 'Four obligatory acts.',
      },
      {
        sourceType: 'ai_generated',
        questionType: 'short',
        difficulty: 'medium',
        marks: 4,
        questionText: 'Explain the ruling of Wudu in Hanafi Fiqh!',
        correctAnswer: 'Four obligatory acts.',
      },
      {
        sourceType: 'bank',
        questionType: 'short',
        difficulty: 'easy',
        marks: 2,
        questionText: 'Define Sunnah.',
        correctAnswer: 'Prophetic tradition.',
      },
    ],
  });

  assert.equal(report.valid, false);
  assert.equal(report.verificationPending, true);
  assert.equal(report.duplicateIndices.length, 1);
  assert.ok(report.errors.some((e) => /at least 2 options/i.test(e)));
  assert.ok(report.errors.some((e) => /Expected 3 questions/i.test(e)));
  assert.ok(report.errors.some((e) => /sum to 12/i.test(e)));
  assert.ok(report.warnings.some((w) => /Islamic studies content/i.test(w)));
  assert.equal(report.questions[1].referenceStatus, 'needs_verification');
  assert.equal(report.questions[3].referenceStatus, 'bank_verified');
});

test('validateUploadFile enforces MIME allowlists, non-empty content, and 5MB cap', () => {
  const validPdf = { type: 'application/pdf', size: 1024 } as File;
  assert.equal(validateUploadFile(validPdf, ALLOWED_ANSWER_SHEET_MIMES).valid, true);
  assert.equal(validateUploadFile(validPdf, ALLOWED_IMAGE_MIMES).valid, false);

  const validImg = { type: 'image/webp', size: 2048 } as File;
  assert.equal(validateUploadFile(validImg, ALLOWED_IMAGE_MIMES).valid, true);

  const tooBig = { type: 'image/png', size: MAX_UPLOAD_BYTES + 1 } as File;
  assert.equal(validateUploadFile(tooBig, ALLOWED_ANSWER_SHEET_MIMES).valid, false);

  const empty = { type: 'image/jpeg', size: 0 } as File;
  assert.equal(validateUploadFile(empty, ALLOWED_ANSWER_SHEET_MIMES).valid, false);
});
