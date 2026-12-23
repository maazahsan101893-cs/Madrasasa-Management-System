import type { AppDataset } from '../data/seedData';
import type { UserProfile, UserRole } from '../types';

export function createEmptyDataset(actorUid = ''): AppDataset {
  return {
    academicYears: [],
    classes: [],
    courses: [],
    teachers: [],
    students: [],
    syllabus: [],
    attendance: [],
    weeklyTests: [],
    examinations: [],
    marks: [],
    results: [],
    questionBank: [],
    generatedPapers: [],
    answerSheets: [],
    notifications: [],
    auditLogs: [],
    settings: {
      id: 'global',
      weeklyWeight: 0,
      midtermWeight: 0,
      finalWeight: 0,
      mcqNegativeMarking: false,
      mcqNegativePenalty: 0,
      consecutiveAbsenceThreshold: 0,
      examsPerYear: 0,
      autoBackupEnabled: false,
      updatedByUid: actorUid,
    },
    backups: [],
  };
}

export function removeStudentFromDataset(dataset: AppDataset, studentId: string): AppDataset {
  return {
    ...dataset,
    students: dataset.students.filter((s) => s.id !== studentId),
    attendance: dataset.attendance.filter((a) => a.studentId !== studentId),
    marks: dataset.marks.filter((m) => m.studentId !== studentId),
    results: dataset.results.filter((r) => r.studentId !== studentId),
    answerSheets: dataset.answerSheets.filter((s) => s.studentId !== studentId),
  };
}

export function removeTeacherFromDataset(dataset: AppDataset, teacherId: string): AppDataset {
  return {
    ...dataset,
    teachers: dataset.teachers.filter((t) => t.id !== teacherId),
    classes: dataset.classes.map((c) =>
      c.teacherIds.includes(teacherId)
        ? { ...c, teacherIds: c.teacherIds.filter((id) => id !== teacherId) }
        : c
    ),
    courses: dataset.courses.map((c) =>
      c.teacherIds.includes(teacherId)
        ? { ...c, teacherIds: c.teacherIds.filter((id) => id !== teacherId) }
        : c
    ),
  };
}

export function removeClassFromDataset(dataset: AppDataset, classId: string): AppDataset {
  const deletedStudentIds = new Set(
    dataset.students.filter((s) => s.classId === classId).map((s) => s.id)
  );
  return {
    ...dataset,
    classes: dataset.classes.filter((c) => c.id !== classId),
    courses: dataset.courses.map((c) =>
      c.classIds.includes(classId)
        ? { ...c, classIds: c.classIds.filter((id) => id !== classId) }
        : c
    ),
    teachers: dataset.teachers.map((t) =>
      t.assignedClassIds.includes(classId)
        ? { ...t, assignedClassIds: t.assignedClassIds.filter((id) => id !== classId) }
        : t
    ),
    students: dataset.students.filter((s) => s.classId !== classId),
    syllabus: dataset.syllabus.filter((s) => s.classId !== classId),
    attendance: dataset.attendance.filter(
      (a) => a.classId !== classId && !deletedStudentIds.has(a.studentId)
    ),
    weeklyTests: dataset.weeklyTests.filter((w) => w.classId !== classId),
    examinations: dataset.examinations.filter((e) => e.classId !== classId),
    marks: dataset.marks.filter(
      (m) => m.classId !== classId && !deletedStudentIds.has(m.studentId)
    ),
    results: dataset.results.filter(
      (r) => r.classId !== classId && !deletedStudentIds.has(r.studentId)
    ),
    questionBank: dataset.questionBank.filter((q) => q.classId !== classId),
    generatedPapers: dataset.generatedPapers.filter((p) => p.classId !== classId),
    answerSheets: dataset.answerSheets.filter(
      (s) => s.classId !== classId && !deletedStudentIds.has(s.studentId)
    ),
    notifications: dataset.notifications.filter(
      (n) => !n.studentId || !deletedStudentIds.has(n.studentId)
    ),
  };
}

export function removeCourseFromDataset(dataset: AppDataset, courseId: string): AppDataset {
  return {
    ...dataset,
    courses: dataset.courses.filter((c) => c.id !== courseId),
    classes: dataset.classes.map((c) =>
      c.courseIds.includes(courseId)
        ? { ...c, courseIds: c.courseIds.filter((id) => id !== courseId) }
        : c
    ),
    teachers: dataset.teachers.map((t) =>
      t.assignedCourseIds.includes(courseId)
        ? { ...t, assignedCourseIds: t.assignedCourseIds.filter((id) => id !== courseId) }
        : t
    ),
    syllabus: dataset.syllabus.filter((s) => s.courseId !== courseId),
    weeklyTests: dataset.weeklyTests.filter((w) => w.courseId !== courseId),
    examinations: dataset.examinations.filter((e) => e.courseId !== courseId),
    marks: dataset.marks.filter((m) => m.courseId !== courseId),
    questionBank: dataset.questionBank.filter((q) => q.courseId !== courseId),
    generatedPapers: dataset.generatedPapers.filter((p) => p.courseId !== courseId),
    answerSheets: dataset.answerSheets.filter((s) => s.courseId !== courseId),
  };
}

export function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  const rounded = Math.round(value);
  return Math.min(max, Math.max(min, rounded));
}

export function clampNumber(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function buildAuditLogPayload(params: {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  actorUid: string;
  actorRole: 'admin' | 'teacher' | 'guardian';
  details: string;
}): {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  actorUid: string;
  actorRole: 'admin' | 'teacher' | 'guardian';
  details: string;
} {
  const safeId = params.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || `aud_${Date.now()}`;
  const safeAction = params.action.trim().slice(0, 120) || 'SYSTEM_ACTION';
  const safeEntityType = params.entityType.trim().slice(0, 80) || 'system';
  const safeEntityId = params.entityId.trim().slice(0, 128) || 'global';
  const safeDetails = params.details.trim().slice(0, 300) || safeAction;
  return {
    id: safeId,
    action: safeAction,
    entityType: safeEntityType,
    entityId: safeEntityId,
    actorUid: params.actorUid,
    actorRole: params.actorRole,
    details: safeDetails,
  };
}

export function buildAcademicYearId(label: string): string {
  const slug = label
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const base = slug ? `ay_${slug}` : `ay_${Date.now()}`;
  return base.slice(0, 128);
}

export function sanitizeUpdatePatch<T extends Record<string, unknown>>(
  patch: Partial<T>,
  immutableKeys: string[] = ['id', 'createdAt', 'updatedAt']
): Record<string, unknown> {
  const blocked = new Set(immutableKeys);
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    if (blocked.has(key)) continue;
    if (value === undefined) continue;
    clean[key] = value;
  }
  return clean;
}

export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export function buildUserProfilePayload(params: {
  uid: string;
  displayName?: string | null;
  email?: string | null;
  isBootstrappedAdmin: boolean;
}): UserProfile {
  const trimmedEmail = (params.email || '').trim();
  const safeEmail =
    (trimmedEmail || `${params.uid}@google.user`).slice(0, 160) ||
    `${params.uid}@google.user`.slice(0, 160);
  const trimmedName = (params.displayName || '').trim();
  const safeDisplayName = (trimmedName || trimmedEmail || 'Jamia Member').slice(0, 120);

  return {
    uid: params.uid.slice(0, 128),
    displayName: safeDisplayName,
    email: safeEmail,
    role: params.isBootstrappedAdmin ? 'admin' : 'pending',
    assignedClassIds: [],
    assignedCourseIds: [],
    linkedStudentIds: [],
    preferredLanguage: 'en',
    status: 'active',
  };
}

export function canActorModifyUserRole(
  actorUid: string | undefined | null,
  targetUid: string,
  nextRole: UserRole,
  nextStatus: 'active' | 'inactive'
): { allowed: boolean; reason?: string } {
  if (actorUid && actorUid === targetUid && (nextRole !== 'admin' || nextStatus !== 'active')) {
    return {
      allowed: false,
      reason: 'You cannot remove your own Admin role or deactivate your own account.',
    };
  }
  return { allowed: true };
}

export function applyUserRoleAssignment(
  users: UserProfile[],
  params: {
    uid: string;
    role: UserRole;
    status: 'active' | 'inactive';
    assignedClassIds: string[];
    assignedCourseIds: string[];
    linkedStudentIds: string[];
  }
): UserProfile[] {
  const boundedClasses = params.assignedClassIds.slice(0, 30);
  const boundedCourses = params.assignedCourseIds.slice(0, 40);
  const boundedStudents = params.linkedStudentIds.slice(0, 20);
  return users.map((u) =>
    u.uid === params.uid
      ? {
          ...u,
          role: params.role,
          status: params.status,
          assignedClassIds: boundedClasses,
          assignedCourseIds: boundedCourses,
          linkedStudentIds: boundedStudents,
        }
      : u
  );
}
