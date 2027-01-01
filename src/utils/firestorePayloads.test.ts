import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSeedDataset } from '../data/seedData';
import {
  applyUserRoleAssignment,
  buildAcademicYearId,
  buildAuditLogPayload,
  buildStudentRegistrationPayload,
  buildTeacherRegistrationPayload,
  buildUserProfilePayload,
  canActorModifyUserRole,
  canRoleAccessPortalPath,
  clampInt,
  clampNumber,
  createEmptyDataset,
  getPortalHomePath,
  removeClassFromDataset,
  removeCourseFromDataset,
  removeStudentFromDataset,
  removeTeacherFromDataset,
  sanitizeUpdatePatch,
  stripUndefinedDeep,
  validateRegistrationPassword,
} from './firestorePayloads';

test('createEmptyDataset returns empty collections and zeroed settings', () => {
  const ds = createEmptyDataset('u_1');
  assert.equal(ds.students.length, 0);
  assert.equal(ds.teachers.length, 0);
  assert.equal(ds.academicYears.length, 0);
  assert.equal(ds.classes.length, 0);
  assert.equal(ds.settings.id, 'global');
  assert.equal(ds.settings.weeklyWeight, 0);
  assert.equal(ds.settings.midtermWeight, 0);
  assert.equal(ds.settings.finalWeight, 0);
  assert.equal(ds.settings.mcqNegativeMarking, false);
  assert.equal(ds.settings.mcqNegativePenalty, 0);
  assert.equal(ds.settings.consecutiveAbsenceThreshold, 0);
  assert.equal(ds.settings.examsPerYear, 0);
  assert.equal(ds.settings.autoBackupEnabled, false);
  assert.equal(ds.settings.updatedByUid, 'u_1');
});

test('removeStudentFromDataset removes student and dependent attendance, marks, and results', () => {
  const seed = createInitialSeedDataset();
  const next = removeStudentFromDataset(seed, 'std_ayesha');
  assert.equal(next.students.some((s) => s.id === 'std_ayesha'), false);
  assert.equal(next.attendance.some((a) => a.studentId === 'std_ayesha'), false);
  assert.equal(next.marks.some((m) => m.studentId === 'std_ayesha'), false);
  assert.equal(next.results.some((r) => r.studentId === 'std_ayesha'), false);
  assert.equal(next.students.some((s) => s.id === 'std_fatima'), true);
});

test('removeTeacherFromDataset removes teacher and unassigns them from classes and courses', () => {
  const seed = createInitialSeedDataset();
  const next = removeTeacherFromDataset(seed, 'tch_amna');
  assert.equal(next.teachers.some((t) => t.id === 'tch_amna'), false);
  assert.equal(next.classes.some((c) => c.teacherIds.includes('tch_amna')), false);
  assert.equal(next.courses.some((c) => c.teacherIds.includes('tch_amna')), false);
  assert.equal(next.teachers.some((t) => t.id === 'tch_hafsa'), true);
});

test('removeClassFromDataset removes class, cleans references, and deletes class-scoped records', () => {
  const seed = createInitialSeedDataset();
  const targetClassId = seed.classes[0].id;
  const targetStudents = seed.students.filter((s) => s.classId === targetClassId).map((s) => s.id);
  assert.ok(targetStudents.length > 0);

  const next = removeClassFromDataset(seed, targetClassId);
  assert.equal(next.classes.some((c) => c.id === targetClassId), false);
  assert.equal(next.courses.some((c) => c.classIds.includes(targetClassId)), false);
  assert.equal(next.teachers.some((t) => t.assignedClassIds.includes(targetClassId)), false);
  assert.equal(next.students.some((s) => s.classId === targetClassId), false);
  assert.equal(next.syllabus.some((s) => s.classId === targetClassId), false);
  assert.equal(next.attendance.some((a) => a.classId === targetClassId), false);
  assert.equal(next.weeklyTests.some((w) => w.classId === targetClassId), false);
  assert.equal(next.examinations.some((e) => e.classId === targetClassId), false);
  assert.equal(next.marks.some((m) => m.classId === targetClassId), false);
  assert.equal(next.results.some((r) => r.classId === targetClassId), false);
  assert.equal(next.questionBank.some((q) => q.classId === targetClassId), false);
  assert.equal(next.generatedPapers.some((p) => p.classId === targetClassId), false);
  assert.equal(next.answerSheets.some((s) => s.classId === targetClassId), false);
});

test('removeCourseFromDataset removes course, cleans references, and deletes course-scoped records', () => {
  const seed = createInitialSeedDataset();
  const targetCourseId = seed.courses[0].id;

  const next = removeCourseFromDataset(seed, targetCourseId);
  assert.equal(next.courses.some((c) => c.id === targetCourseId), false);
  assert.equal(next.classes.some((c) => c.courseIds.includes(targetCourseId)), false);
  assert.equal(next.teachers.some((t) => t.assignedCourseIds.includes(targetCourseId)), false);
  assert.equal(next.syllabus.some((s) => s.courseId === targetCourseId), false);
  assert.equal(next.weeklyTests.some((w) => w.courseId === targetCourseId), false);
  assert.equal(next.examinations.some((e) => e.courseId === targetCourseId), false);
  assert.equal(next.marks.some((m) => m.courseId === targetCourseId), false);
  assert.equal(next.questionBank.some((q) => q.courseId === targetCourseId), false);
  assert.equal(next.generatedPapers.some((p) => p.courseId === targetCourseId), false);
  assert.equal(next.answerSheets.some((s) => s.courseId === targetCourseId), false);
});

test('sanitizeUpdatePatch strips immutable fields and undefined values', () => {
  const clean = sanitizeUpdatePatch(
    {
      id: 'std_ayesha',
      studentCode: 'JSF-2026-0001',
      name: 'Ayesha Bint Tariq',
      remarks: undefined,
      status: 'archived',
      createdAt: 'fake',
      updatedAt: 'fake',
    },
    ['id', 'studentCode', 'createdAt', 'updatedAt']
  );
  assert.deepEqual(clean, {
    name: 'Ayesha Bint Tariq',
    status: 'archived',
  });
});

test('buildAcademicYearId creates deterministic valid Firestore document IDs', () => {
  assert.equal(buildAcademicYearId('2027-2028'), 'ay_2027_2028');
  assert.equal(buildAcademicYearId('  2028 / 2029  '), 'ay_2028_2029');
  assert.match(buildAcademicYearId('2027-2028'), /^[a-zA-Z0-9_-]+$/);
});

test('clampInt and clampNumber enforce bounds for Firestore rules checks', () => {
  assert.equal(clampInt(6.7, 1, 12, 6), 7);
  assert.equal(clampInt(0, 1, 12, 6), 1);
  assert.equal(clampInt(99, 1, 12, 6), 12);
  assert.equal(clampInt(Number.NaN, 1, 12, 6), 6);
  assert.equal(clampNumber(120, 0, 100, 0), 100);
  assert.equal(clampNumber(-2, 0, 5, 0), 0);
  assert.equal(clampNumber(Number.NaN, 0, 100, 10), 10);
});

test('buildAuditLogPayload guarantees non-empty bounded fields for Firestore rules', () => {
  const payload = buildAuditLogPayload({
    id: 'aud_123_abc',
    action: '  ',
    entityType: '  ',
    entityId: '   ',
    actorUid: 'uid_123',
    actorRole: 'admin',
    details: 'x'.repeat(500),
  });
  assert.equal(payload.id, 'aud_123_abc');
  assert.equal(payload.action, 'SYSTEM_ACTION');
  assert.equal(payload.entityType, 'system');
  assert.equal(payload.entityId, 'global');
  assert.equal(payload.details.length, 300);
});

test('stripUndefinedDeep removes nested undefined properties from arrays and objects', () => {
  const cleaned = stripUndefinedDeep({
    title: 'Exam',
    optionalField: undefined,
    questions: [
      { id: 'q1', sourceQuestionId: undefined, marks: 5 },
      { id: 'q2', sourceQuestionId: 'qb_1', marks: 2 },
    ],
  });
  assert.deepEqual(cleaned, {
    title: 'Exam',
    questions: [
      { id: 'q1', marks: 5 },
      { id: 'q2', sourceQuestionId: 'qb_1', marks: 2 },
    ],
  });
});

test('buildUserProfilePayload enforces non-empty bounded profile fields for any Google user', () => {
  const regular = buildUserProfilePayload({
    uid: 'uid_abc123',
    displayName: '   ',
    email: 'teacher@example.com',
    isBootstrappedAdmin: false,
  });
  assert.equal(regular.role, 'pending');
  assert.equal(regular.status, 'active');
  assert.equal(regular.displayName, 'teacher@example.com');
  assert.equal(regular.email, 'teacher@example.com');

  const longName = buildUserProfilePayload({
    uid: 'uid_admin',
    displayName: 'A'.repeat(200),
    email: null,
    isBootstrappedAdmin: true,
  });
  assert.equal(longName.role, 'admin');
  assert.equal(longName.displayName.length, 120);
  assert.ok(longName.email.length > 0 && longName.email.length <= 160);
});

test('canActorModifyUserRole blocks self-demotion or self-deactivation while allowing changes to others', () => {
  assert.equal(canActorModifyUserRole('u1', 'u1', 'teacher', 'active').allowed, false);
  assert.equal(canActorModifyUserRole('u1', 'u1', 'admin', 'inactive').allowed, false);
  assert.equal(canActorModifyUserRole('u1', 'u1', 'admin', 'active').allowed, true);
  assert.equal(canActorModifyUserRole('u1', 'u2', 'teacher', 'active').allowed, true);
  assert.equal(canActorModifyUserRole('u1', 'u2', 'guardian', 'inactive').allowed, true);
});

test('applyUserRoleAssignment updates target user role, status, and bounded access arrays', () => {
  const users = [
    buildUserProfilePayload({ uid: 'u1', displayName: 'Admin', email: 'a@jamia.org', isBootstrappedAdmin: true }),
    buildUserProfilePayload({ uid: 'u2', displayName: 'Pending User', email: 'p@jamia.org', isBootstrappedAdmin: false }),
  ];
  const updated = applyUserRoleAssignment(users, {
    uid: 'u2',
    role: 'teacher',
    status: 'active',
    assignedClassIds: ['cls_ula'],
    assignedCourseIds: ['crs_sarf', 'crs_nahw'],
    linkedStudentIds: [],
  });
  assert.equal(updated[0].role, 'admin');
  assert.equal(updated[1].role, 'teacher');
  assert.deepEqual(updated[1].assignedClassIds, ['cls_ula']);
  assert.deepEqual(updated[1].assignedCourseIds, ['crs_sarf', 'crs_nahw']);
});

test('buildStudentRegistrationPayload and buildTeacherRegistrationPayload always force pending status and bounded strings', () => {
  const sReg = buildStudentRegistrationPayload({
    uid: 'uid_student_1',
    fullName: '  Maryam Khan  ',
    fatherName: '  Tariq Khan ',
    dob: '2010-05-01',
    address: 'Street 1, Lahore',
    phone: '03001234567',
    guardianPhone: '03007654321',
    email: 'Maryam@Example.com',
    requestedClassId: 'Darja Ula',
    photoUrl: undefined,
    additionalInfo: 'Hifz completed',
  });
  assert.equal(sReg.id, 'uid_student_1');
  assert.equal(sReg.status, 'pending');
  assert.equal(sReg.email, 'maryam@example.com');
  assert.equal('photoUrl' in sReg, false);

  const tReg = buildTeacherRegistrationPayload({
    uid: 'uid_teacher_1',
    fullName: '  Ustadha Zainab  ',
    fatherName: 'Ahmed Ali',
    dob: '1992-01-12',
    address: 'Block B, Karachi',
    phone: '03111234567',
    email: 'Zainab@Example.com',
    qualifications: 'Shahadat-ul-Alamiyya',
    teachingExperience: '5 years',
    specialization: 'Fiqh & Hadith',
  });
  assert.equal(tReg.id, 'uid_teacher_1');
  assert.equal(tReg.status, 'pending');
  assert.equal(tReg.email, 'zainab@example.com');
});

test('validateRegistrationPassword enforces minimum length and confirmation match', () => {
  assert.deepEqual(validateRegistrationPassword('12345', '12345'), { valid: false, reason: 'short' });
  assert.deepEqual(validateRegistrationPassword('secret12', 'secret34'), { valid: false, reason: 'mismatch' });
  assert.deepEqual(validateRegistrationPassword('secret12', 'secret12'), { valid: true });
});

test('portal route guards isolate Student, Teacher, Admin, and pending users', () => {
  assert.equal(getPortalHomePath('admin'), '/admin/dashboard');
  assert.equal(getPortalHomePath('teacher'), '/teacher/dashboard');
  assert.equal(getPortalHomePath('student'), '/student/dashboard');
  assert.equal(getPortalHomePath('pending'), '/');

  assert.equal(canRoleAccessPortalPath('/student/register', null, null), true);
  assert.equal(canRoleAccessPortalPath('/teacher/login', null, null), true);
  assert.equal(canRoleAccessPortalPath('/admin/login', null, null), true);

  assert.equal(canRoleAccessPortalPath('/admin/dashboard', 'student', 'active'), false);
  assert.equal(canRoleAccessPortalPath('/teacher/dashboard', 'student', 'active'), false);
  assert.equal(canRoleAccessPortalPath('/student/dashboard', 'student', 'active'), true);
  assert.equal(canRoleAccessPortalPath('/student/dashboard', 'pending', 'active'), false);
  assert.equal(canRoleAccessPortalPath('/teacher/dashboard', 'teacher', 'active'), true);
  assert.equal(canRoleAccessPortalPath('/admin/dashboard', 'teacher', 'active'), false);
  assert.equal(canRoleAccessPortalPath('/admin/dashboard', 'admin', 'active'), true);
  assert.equal(canRoleAccessPortalPath('/admin/dashboard', 'admin', 'inactive'), false);
});

