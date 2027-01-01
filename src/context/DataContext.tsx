import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import type { AppDataset } from '../data/seedData';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  registerWithEmailPassword,
  sendVerificationEmailToUser,
  signInWithEmailPassword,
  signInWithGooglePopup,
  signOutFirebase,
  storage,
  testConnection,
} from '../lib/firebase';
import type {
  AcademicYear,
  AnswerSheet,
  AttendanceRecord,
  AttendanceStatus,
  AuditLog,
  BackupSnapshot,
  CompiledResult,
  Course,
  Examination,
  GeneratedPaper,
  MadrassaClass,
  MarkEntry,
  MarkEntryStatus,
  NotificationItem,
  QuestionBankItem,
  Student,
  StudentRegistration,
  SyllabusItem,
  SystemSettings,
  Teacher,
  TeacherRegistration,
  UserProfile,
  UserRole,
  WeeklyTest,
} from '../types';
import {
  assignClassPositions,
  calculateMonthlyAttendancePercentage,
  calculateWeightedResult,
  chunkArray,
  detectConsecutiveAbsences,
  generateStudentId,
  getNextRollNumber,
  validateMarksBatch,
} from '../utils/academicLogic';
import {
  applyUserRoleAssignment,
  buildAcademicYearId,
  buildAuditLogPayload,
  buildStudentRegistrationPayload,
  buildTeacherRegistrationPayload,
  buildUserProfilePayload,
  canActorModifyUserRole,
  clampInt,
  clampNumber,
  createEmptyDataset,
  removeClassFromDataset,
  removeCourseFromDataset,
  removeStudentFromDataset,
  removeTeacherFromDataset,
  sanitizeUpdatePatch,
  stripUndefinedDeep,
  validateRegistrationPassword,
} from '../utils/firestorePayloads';

const BOOTSTRAPPED_ADMIN_EMAIL = 'maaz.ahsan0017@gmail.com';

interface DataContextValue extends AppDataset {
  authReady: boolean;
  authError: string | null;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  isSandbox: boolean;
  sandboxRole: Exclude<UserRole, 'pending'>;
  activeRole: UserRole;
  activeYearId: string;
  loadingData: boolean;
  connectionOnline: boolean;
  toast: { type: 'success' | 'error'; message: string } | null;
  clearToast: () => void;
  showToast: (type: 'success' | 'error', message: string) => void;
  setActiveYearId: (id: string) => void;
  enterSandbox: (role: Exclude<UserRole, 'pending'>) => void;
  exitSandbox: () => void;
  signInGoogle: () => Promise<void>;
  signInEmailPassword: (email: string, password: string) => Promise<UserProfile | null>;
  registerStudent: (input: {
    fullName: string;
    fatherName: string;
    dob: string;
    address: string;
    phone: string;
    guardianPhone: string;
    email: string;
    password: string;
    confirmPassword: string;
    requestedClassId: string;
    photoFile?: File | null;
    additionalInfo?: string;
  }) => Promise<StudentRegistration>;
  registerTeacher: (input: {
    fullName: string;
    fatherName: string;
    dob: string;
    address: string;
    phone: string;
    email: string;
    password: string;
    confirmPassword: string;
    qualifications: string;
    teachingExperience: string;
    specialization: string;
    photoFile?: File | null;
    additionalInfo?: string;
  }) => Promise<TeacherRegistration>;
  signOut: () => Promise<void>;
  refreshLiveData: () => Promise<void>;
  refreshUserProfile: () => Promise<void>;
  refreshUsers: () => Promise<void>;
  seedInitialFirestore: () => Promise<void>;
  studentRegistrations: StudentRegistration[];
  teacherRegistrations: TeacherRegistration[];
  myStudentRegistration: StudentRegistration | null;
  myTeacherRegistration: TeacherRegistration | null;
  approveStudentRegistration: (uid: string, classId: string, academicYearId: string) => Promise<void>;
  rejectStudentRegistration: (uid: string, remarks: string) => Promise<void>;
  approveTeacherRegistration: (uid: string, assignedClassIds: string[], assignedCourseIds: string[]) => Promise<void>;
  rejectTeacherRegistration: (uid: string, remarks: string) => Promise<void>;

  // Core CRUD & Workflow Actions
  admitStudent: (input: Omit<Student, 'id' | 'studentCode' | 'rollNumber' | 'status'> & { photoFile?: File | null }) => Promise<Student>;
  updateStudent: (id: string, patch: Partial<Student>) => Promise<void>;
  deleteStudent: (id: string) => Promise<void>;
  createClass: (input: Omit<MadrassaClass, 'id'>) => Promise<void>;
  updateClass: (id: string, patch: Partial<MadrassaClass>) => Promise<void>;
  deleteClass: (id: string) => Promise<void>;
  createCourse: (input: Omit<Course, 'id'>) => Promise<void>;
  updateCourse: (id: string, patch: Partial<Course>) => Promise<void>;
  deleteCourse: (id: string) => Promise<void>;
  addSyllabusTopic: (input: Omit<SyllabusItem, 'id'>) => Promise<void>;
  updateSyllabusProgress: (id: string, completedChapters: number, completed: boolean) => Promise<void>;
  saveDailyAttendance: (params: {
    classId: string;
    date: string;
    entries: Array<{ studentId: string; status: AttendanceStatus; remarks?: string }>;
  }) => Promise<void>;
  createWeeklyTest: (input: Omit<WeeklyTest, 'id' | 'teacherUid'>) => Promise<void>;
  createExamination: (input: Omit<Examination, 'id'>) => Promise<void>;
  saveMarksBatch: (params: {
    assessmentType: 'weekly' | 'exam';
    assessmentId: string;
    classId: string;
    courseId: string;
    totalMarks: number;
    passingMarks: number;
    entries: Array<{
      studentId: string;
      obtainedMarks: number;
      entryStatus?: MarkEntryStatus;
      teacherRemarks?: string;
    }>;
    submitToAdmin: boolean;
  }) => Promise<void>;
  compileClassResults: (classId: string) => Promise<void>;
  reviewResultApproval: (resultId: string, approvalStatus: 'approved' | 'rejected') => Promise<void>;
  addQuestionBankItem: (input: Omit<QuestionBankItem, 'id' | 'teacherUid'>) => Promise<void>;
  saveGeneratedPaper: (paper: Omit<GeneratedPaper, 'id' | 'teacherUid'>) => Promise<GeneratedPaper>;
  togglePaperApproval: (paperId: string, approved: boolean) => Promise<void>;
  saveAnswerSheet: (sheet: Omit<AnswerSheet, 'id' | 'teacherUid'>) => Promise<void>;
  finalizeAnswerSheetMarks: (sheetId: string, finalMarks: number, feedback: string) => Promise<void>;
  createTeacherRecord: (input: Omit<Teacher, 'id'>) => Promise<void>;
  deleteTeacherRecord: (id: string) => Promise<void>;
  deleteUserProfile: (uid: string) => Promise<void>;
  assignUserRole: (
    uid: string,
    role: UserRole,
    assignedClassIds: string[],
    assignedCourseIds: string[],
    linkedStudentIds: string[],
    status?: 'active' | 'inactive'
  ) => Promise<void>;
  createAcademicYear: (input: Omit<AcademicYear, 'id'>) => Promise<void>;
  setAcademicYearStatus: (yearId: string, status: AcademicYear['status']) => Promise<void>;
  updateSystemSettings: (patch: Partial<SystemSettings>) => Promise<void>;
  triggerBackup: () => Promise<BackupSnapshot>;
  createNotification: (input: Omit<NotificationItem, 'id' | 'read' | 'createdByUid'>) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  allUsers: UserProfile[];
}

const DataContext = createContext<DataContextValue | null>(null);

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

function normalizeUserProfile(raw: UserProfile): UserProfile {
  return {
    ...raw,
    assignedClassIds: Array.isArray(raw.assignedClassIds) ? raw.assignedClassIds : [],
    assignedCourseIds: Array.isArray(raw.assignedCourseIds) ? raw.assignedCourseIds : [],
    linkedStudentIds: Array.isArray(raw.linkedStudentIds) ? raw.linkedStudentIds : [],
    preferredLanguage: raw.preferredLanguage === 'ur' ? 'ur' : 'en',
    status: raw.status === 'inactive' ? 'inactive' : 'active',
  };
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [seedState, setSeedState] = useState<AppDataset>(() => createEmptyDataset('demo_admin'));
  const [sandboxUsers, setSandboxUsers] = useState<UserProfile[]>([]);
  const [liveState, setLiveState] = useState<AppDataset>(() => createEmptyDataset());
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [studentRegistrations, setStudentRegistrations] = useState<StudentRegistration[]>([]);
  const [teacherRegistrations, setTeacherRegistrations] = useState<TeacherRegistration[]>([]);
  const [myStudentRegistration, setMyStudentRegistration] = useState<StudentRegistration | null>(null);
  const [myTeacherRegistration, setMyTeacherRegistration] = useState<TeacherRegistration | null>(null);
  const registeringRef = useRef(false);

  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isSandbox, setIsSandbox] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('autostart') === '1' || params.get('demo') !== null;
    }
    return false;
  });
  const [sandboxRole, setSandboxRole] = useState<Exclude<UserRole, 'pending'>>(() => {
    if (typeof window !== 'undefined') {
      const role = new URLSearchParams(window.location.search).get('demo');
      if (role === 'teacher' || role === 'guardian' || role === 'admin') return role;
    }
    return 'admin';
  });

  const [activeYearId, setActiveYearId] = useState<string>(() =>
    isSandbox
      ? seedState.academicYears.find((y) => y.status === 'active')?.id ||
        seedState.academicYears[0]?.id ||
        ''
      : ''
  );
  const isSandboxRef = useRef(isSandbox);
  useEffect(() => {
    isSandboxRef.current = isSandbox;
  }, [isSandbox]);
  const [loadingData, setLoadingData] = useState(false);
  const [connectionOnline, setConnectionOnline] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Startup Firestore connectivity verification
  useEffect(() => {
    testConnection().then((res) => setConnectionOnline(res.online));
  }, []);

  const currentDataset = isSandbox ? seedState : liveState;
  const activeRole: UserRole = isSandbox
    ? sandboxRole
    : userProfile?.role || 'pending';

  const currentActorUid = isSandbox
    ? sandboxRole === 'admin'
      ? 'demo_admin'
      : sandboxRole === 'teacher'
      ? 'demo_teacher'
      : 'demo_guardian'
    : firebaseUser?.uid || 'anonymous';

  const appendAudit = useCallback(
    async (action: string, entityType: string, entityId: string, details: string) => {
      const logId = makeId('aud');
      const isBootstrappedEmail =
        firebaseUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
        firebaseUser?.emailVerified;
      const role: 'admin' | 'teacher' | 'student' | 'guardian' =
        activeRole === 'admin' || isBootstrappedEmail
          ? 'admin'
          : activeRole === 'teacher'
          ? 'teacher'
          : activeRole === 'student'
          ? 'student'
          : 'guardian';

      if (isSandbox) {
        const sandboxPayload = buildAuditLogPayload({
          id: logId,
          action,
          entityType,
          entityId,
          actorUid: currentActorUid,
          actorRole: role,
          details,
        });
        setSeedState((prev) => ({
          ...prev,
          auditLogs: [sandboxPayload, ...prev.auditLogs],
        }));
        return;
      }
      if (!firebaseUser) return;
      const payload = buildAuditLogPayload({
        id: logId,
        action,
        entityType,
        entityId,
        actorUid: firebaseUser.uid,
        actorRole: role,
        details,
      });
      try {
        await setDoc(doc(db, 'auditLogs', payload.id), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        setLiveState((prev) => ({
          ...prev,
          auditLogs: [payload, ...prev.auditLogs],
        }));
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `auditLogs/${payload.id}`);
      }
    },
    [activeRole, currentActorUid, firebaseUser, isSandbox]
  );

  const loadLiveFirestore = useCallback(async (profile: UserProfile) => {
    if (profile.role === 'pending' || profile.status !== 'active') return;
    setLoadingData(true);
    try {
      const isAdmin = profile.role === 'admin';
      const isTeacher = profile.role === 'teacher';
      const isStudent = profile.role === 'student';
      const isGuardian = profile.role === 'guardian';
      const isStudentSide = isStudent || isGuardian;

      const fetchSafe = async <T,>(path: string, qRef = query(collection(db, path), limit(150))): Promise<T[]> => {
        try {
          const snap = await getDocs(qRef);
          return snap.docs.map((d) => d.data() as T);
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, path);
        }
      };

      const fetchChunked = async <T extends { id: string }>(
        path: string,
        field: string,
        ids: string[],
        perChunkLimit: number,
        extraConstraints: ReturnType<typeof where>[] = []
      ): Promise<T[]> => {
        const unique = Array.from(new Set(ids.filter(Boolean)));
        if (unique.length === 0) return [];
        const chunks = chunkArray(unique, 10);
        const merged = new Map<string, T>();
        for (const chunk of chunks) {
          const rows = await fetchSafe<T>(
            path,
            query(collection(db, path), where(field, 'in', chunk), ...extraConstraints, limit(perChunkLimit))
          );
          for (const row of rows) merged.set(row.id, row);
        }
        return Array.from(merged.values());
      };

      const academicYears = await fetchSafe<AcademicYear>('academicYears');
      const courses = isTeacher
        ? await fetchChunked<Course>('courses', 'id', profile.assignedCourseIds, 50)
        : await fetchSafe<Course>('courses');

      const classes = isTeacher
        ? await fetchChunked<MadrassaClass>('classes', 'id', profile.assignedClassIds, 50)
        : await fetchSafe<MadrassaClass>('classes');

      let students: Student[] = [];
      if (isAdmin) {
        students = await fetchSafe<Student>('students');
      } else if (isTeacher && profile.assignedClassIds.length > 0) {
        students = await fetchChunked<Student>('students', 'classId', profile.assignedClassIds, 150);
      } else if (isStudentSide) {
        const byUid = isStudent
          ? await fetchSafe<Student>(
              'students',
              query(collection(db, 'students'), where('studentUid', '==', profile.uid), limit(10))
            )
          : await fetchSafe<Student>(
              'students',
              query(collection(db, 'students'), where('guardianUid', '==', profile.uid), limit(20))
            );
        const byLinkedIds = await fetchChunked<Student>('students', 'id', profile.linkedStudentIds, 20);
        const merged = new Map<string, Student>();
        for (const st of [...byUid, ...byLinkedIds]) {
          merged.set(st.id, st);
        }
        students = Array.from(merged.values());
      }

      const teachers = isAdmin
        ? await fetchSafe<Teacher>('teachers')
        : isTeacher
        ? await fetchSafe<Teacher>('teachers', query(collection(db, 'teachers'), where('uid', '==', profile.uid), limit(10)))
        : [];

      const syllabus = isTeacher
        ? await fetchChunked<SyllabusItem>('syllabus', 'classId', profile.assignedClassIds, 150)
        : await fetchSafe<SyllabusItem>('syllabus');

      let attendance: AttendanceRecord[] = [];
      if (isAdmin) {
        attendance = await fetchSafe<AttendanceRecord>('attendance', query(collection(db, 'attendance'), limit(200)));
      } else if (isTeacher && profile.assignedClassIds.length > 0) {
        attendance = await fetchChunked<AttendanceRecord>('attendance', 'classId', profile.assignedClassIds, 200);
      } else if (isStudentSide && profile.linkedStudentIds.length > 0) {
        attendance = await fetchChunked<AttendanceRecord>('attendance', 'studentId', profile.linkedStudentIds, 200);
      }

      const weeklyTests = isTeacher
        ? await fetchChunked<WeeklyTest>('weeklyTests', 'classId', profile.assignedClassIds, 100)
        : await fetchSafe<WeeklyTest>('weeklyTests');

      const examinations = isTeacher
        ? await fetchChunked<Examination>('examinations', 'classId', profile.assignedClassIds, 100)
        : await fetchSafe<Examination>('examinations');

      let marks: MarkEntry[] = [];
      if (isAdmin) {
        marks = await fetchSafe<MarkEntry>('marks', query(collection(db, 'marks'), limit(200)));
      } else if (isTeacher && profile.assignedClassIds.length > 0) {
        marks = await fetchChunked<MarkEntry>('marks', 'classId', profile.assignedClassIds, 200);
      } else if (isStudentSide && profile.linkedStudentIds.length > 0) {
        const weeklyMarks = await fetchChunked<MarkEntry>('marks', 'studentId', profile.linkedStudentIds, 100, [
          where('assessmentType', '==', 'weekly'),
        ]);
        const approvedMarks = await fetchChunked<MarkEntry>('marks', 'studentId', profile.linkedStudentIds, 100, [
          where('status', '==', 'approved'),
        ]);
        const mergedMarks = new Map<string, MarkEntry>();
        for (const m of [...weeklyMarks, ...approvedMarks]) mergedMarks.set(m.id, m);
        marks = Array.from(mergedMarks.values());
      }

      let results: CompiledResult[] = [];
      if (isAdmin) {
        results = await fetchSafe<CompiledResult>('results');
      } else if (isTeacher && profile.assignedClassIds.length > 0) {
        results = await fetchChunked<CompiledResult>('results', 'classId', profile.assignedClassIds, 150);
      } else if (isStudentSide && profile.linkedStudentIds.length > 0) {
        results = await fetchChunked<CompiledResult>('results', 'studentId', profile.linkedStudentIds, 50, [
          where('approvalStatus', 'in', ['approved', 'published']),
        ]);
      }

      const questionBank = isAdmin
        ? await fetchSafe<QuestionBankItem>('questionBank')
        : isTeacher && profile.assignedCourseIds.length > 0
        ? await fetchChunked<QuestionBankItem>('questionBank', 'courseId', profile.assignedCourseIds, 150)
        : [];

      const generatedPapers = isAdmin
        ? await fetchSafe<GeneratedPaper>('generatedPapers')
        : isTeacher && profile.assignedCourseIds.length > 0
        ? await fetchChunked<GeneratedPaper>('generatedPapers', 'courseId', profile.assignedCourseIds, 100)
        : [];

      const answerSheets = isAdmin
        ? await fetchSafe<AnswerSheet>('answerSheets')
        : isTeacher && profile.assignedClassIds.length > 0
        ? await fetchChunked<AnswerSheet>('answerSheets', 'classId', profile.assignedClassIds, 100)
        : [];

      const notifications = isAdmin
        ? await fetchSafe<NotificationItem>('notifications')
        : await (async () => {
            const byRole = await fetchSafe<NotificationItem>(
              'notifications',
              query(collection(db, 'notifications'), where('targetRole', 'in', ['all', profile.role]), limit(60))
            );
            const byUid = await fetchSafe<NotificationItem>(
              'notifications',
              query(collection(db, 'notifications'), where('targetUid', '==', profile.uid), limit(40))
            );
            const merged = new Map<string, NotificationItem>();
            for (const n of [...byRole, ...byUid]) merged.set(n.id, n);
            return Array.from(merged.values());
          })();

      const auditLogs = isAdmin ? await fetchSafe<AuditLog>('auditLogs', query(collection(db, 'auditLogs'), limit(100))) : [];
      const backups = isAdmin ? await fetchSafe<BackupSnapshot>('backups', query(collection(db, 'backups'), limit(30))) : [];
      const usersList = isAdmin ? (await fetchSafe<UserProfile>('users')).map(normalizeUserProfile) : [];
      if (isAdmin) {
        const sRegs = await fetchSafe<StudentRegistration>('studentRegistrations', query(collection(db, 'studentRegistrations'), limit(100)));
        const tRegs = await fetchSafe<TeacherRegistration>('teacherRegistrations', query(collection(db, 'teacherRegistrations'), limit(100)));
        setStudentRegistrations(sRegs);
        setTeacherRegistrations(tRegs);
      }

      let settings: SystemSettings = createEmptyDataset(profile.uid).settings;
      if (isAdmin || isTeacher) {
        try {
          const settingsSnap = await getDoc(doc(db, 'systemSettings', 'global'));
          if (settingsSnap.exists()) {
            settings = settingsSnap.data() as SystemSettings;
          }
        } catch {
          // Use default if not initialized yet
        }
      }

      const activeYr = academicYears.find((y) => y.status === 'active') || academicYears[0];
      setActiveYearId(activeYr?.id || '');

      setAllUsers(usersList);
      setLiveState({
        academicYears,
        classes,
        courses,
        teachers,
        students,
        syllabus,
        attendance,
        weeklyTests,
        examinations,
        marks,
        results,
        questionBank,
        generatedPapers,
        answerSheets,
        notifications,
        auditLogs,
        settings,
        backups,
      });
    } finally {
      setLoadingData(false);
    }
  }, []);

  // Auth readiness gate
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError(null);
      if (!user) {
        setUserProfile(null);
        setLiveState(createEmptyDataset());
        setAllUsers([]);
        setStudentRegistrations([]);
        setTeacherRegistrations([]);
        setMyStudentRegistration(null);
        setMyTeacherRegistration(null);
        if (!isSandboxRef.current) {
          setActiveYearId('');
        }
        setAuthReady(true);
        return;
      }

      isSandboxRef.current = false;
      setIsSandbox(false);
      if (registeringRef.current) {
        setAuthReady(true);
        return;
      }
      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);
        const isBootstrappedAdmin =
          user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
          user.emailVerified;

        if (snap.exists()) {
          let existingProfile = normalizeUserProfile(snap.data() as UserProfile);
          if (isBootstrappedAdmin && (existingProfile.role !== 'admin' || existingProfile.status !== 'active')) {
            await updateDoc(userRef, {
              role: 'admin',
              status: 'active',
              updatedAt: serverTimestamp(),
            });
            existingProfile = { ...existingProfile, role: 'admin', status: 'active' };
          }
          if (isBootstrappedAdmin) {
            const adminMarkerRef = doc(db, 'admins', user.uid);
            const adminMarkerSnap = await getDoc(adminMarkerRef);
            if (!adminMarkerSnap.exists()) {
              await setDoc(adminMarkerRef, {
                uid: user.uid,
                email: (user.email || BOOTSTRAPPED_ADMIN_EMAIL).slice(0, 160),
                grantedAt: serverTimestamp(),
              });
            }
          }
          setUserProfile(existingProfile);
          await loadLiveFirestore(existingProfile);
        } else {
          const newProfile = buildUserProfilePayload({
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
            isBootstrappedAdmin,
          });
          await setDoc(userRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          if (isBootstrappedAdmin) {
            await setDoc(doc(db, 'admins', user.uid), {
              uid: user.uid,
              email: newProfile.email,
              grantedAt: serverTimestamp(),
            });
          }
          setUserProfile(newProfile);
          await loadLiveFirestore(newProfile);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to load or register your user profile.';
        console.error('Auth profile initialization failed:', err);
        setAuthError(message);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, [loadLiveFirestore]);

  // Live listener for pending or inactive signed-in user so approval transitions automatically
  useEffect(() => {
    if (
      isSandbox ||
      !firebaseUser ||
      (userProfile && userProfile.role !== 'pending' && userProfile.status === 'active')
    ) {
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'users', firebaseUser.uid),
      (snap) => {
        if (!snap.exists()) return;
        const nextProfile = normalizeUserProfile(snap.data() as UserProfile);
        setUserProfile(nextProfile);
        if (nextProfile.role !== 'pending' && nextProfile.status === 'active') {
          void loadLiveFirestore(nextProfile);
        }
      },
      (err) => {
        console.error('User profile listener error:', err);
      }
    );
    return unsub;
  }, [firebaseUser, isSandbox, loadLiveFirestore, userProfile]);

  // Live listener for Admin so newly signed-in users and pending registrations appear immediately
  useEffect(() => {
    if (
      isSandbox ||
      !firebaseUser ||
      userProfile?.role !== 'admin' ||
      userProfile?.status !== 'active'
    ) {
      return;
    }
    const unsubUsers = onSnapshot(
      query(collection(db, 'users'), limit(150)),
      (snap) => {
        setAllUsers(snap.docs.map((d) => normalizeUserProfile(d.data() as UserProfile)));
      },
      (err) => {
        console.error('Users list listener error:', err);
      }
    );
    const unsubStudentRegs = onSnapshot(
      query(collection(db, 'studentRegistrations'), limit(100)),
      (snap) => {
        setStudentRegistrations(snap.docs.map((d) => d.data() as StudentRegistration));
      },
      (err) => {
        console.error('Student registrations listener error:', err);
      }
    );
    const unsubTeacherRegs = onSnapshot(
      query(collection(db, 'teacherRegistrations'), limit(100)),
      (snap) => {
        setTeacherRegistrations(snap.docs.map((d) => d.data() as TeacherRegistration));
      },
      (err) => {
        console.error('Teacher registrations listener error:', err);
      }
    );
    return () => {
      unsubUsers();
      unsubStudentRegs();
      unsubTeacherRegs();
    };
  }, [firebaseUser, isSandbox, userProfile?.role, userProfile?.status]);

  // Live listener for a signed-in applicant's own registration status
  useEffect(() => {
    if (isSandbox || !firebaseUser) return;
    if (userProfile?.role === 'admin') return;
    const unsubS = onSnapshot(
      doc(db, 'studentRegistrations', firebaseUser.uid),
      (snap) => {
        setMyStudentRegistration(snap.exists() ? (snap.data() as StudentRegistration) : null);
      },
      () => {}
    );
    const unsubT = onSnapshot(
      doc(db, 'teacherRegistrations', firebaseUser.uid),
      (snap) => {
        setMyTeacherRegistration(snap.exists() ? (snap.data() as TeacherRegistration) : null);
      },
      () => {}
    );
    return () => {
      unsubS();
      unsubT();
    };
  }, [firebaseUser, isSandbox, userProfile?.role]);

  const refreshLiveData = useCallback(async () => {
    if (userProfile && !isSandbox) {
      await loadLiveFirestore(userProfile);
    }
  }, [isSandbox, loadLiveFirestore, userProfile]);

  const refreshUserProfile = useCallback(async () => {
    if (!firebaseUser || isSandbox) return;
    setAuthError(null);
    try {
      const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
      if (snap.exists()) {
        const nextProfile = normalizeUserProfile(snap.data() as UserProfile);
        setUserProfile(nextProfile);
        if (nextProfile.role !== 'pending' && nextProfile.status === 'active') {
          await loadLiveFirestore(nextProfile);
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to refresh approval status.';
      setAuthError(message);
    }
  }, [firebaseUser, isSandbox, loadLiveFirestore]);

  const refreshUsers = useCallback(async () => {
    if (isSandbox || !firebaseUser || userProfile?.role !== 'admin') return;
    try {
      const snap = await getDocs(query(collection(db, 'users'), limit(150)));
      setAllUsers(snap.docs.map((d) => normalizeUserProfile(d.data() as UserProfile)));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'users');
    }
  }, [firebaseUser, isSandbox, userProfile?.role]);

  const enterSandbox = (role: Exclude<UserRole, 'pending'>) => {
    isSandboxRef.current = true;
    setSandboxRole(role);
    setActiveYearId(
      seedState.academicYears.find((y) => y.status === 'active')?.id ||
        seedState.academicYears[0]?.id ||
        ''
    );
    setIsSandbox(true);
  };

  const exitSandbox = () => {
    isSandboxRef.current = false;
    setIsSandbox(false);
    const activeYr = liveState.academicYears.find((y) => y.status === 'active') || liveState.academicYears[0];
    setActiveYearId(activeYr?.id || '');
  };

  const signInGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthError(message);
      throw err;
    }
  };

  const signOut = async () => {
    setIsSandbox(false);
    setAuthError(null);
    setActiveYearId('');
    await signOutFirebase();
  };

  const signInEmailPassword = async (email: string, password: string): Promise<UserProfile | null> => {
    setAuthError(null);
    try {
      const cred = await signInWithEmailPassword(email, password);
      const snap = await getDoc(doc(db, 'users', cred.user.uid));
      if (snap.exists()) {
        const profile = normalizeUserProfile(snap.data() as UserProfile);
        setUserProfile(profile);
        await loadLiveFirestore(profile);
        return profile;
      }
      return null;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Email/password sign-in failed.';
      setAuthError(message);
      throw err;
    }
  };

  const registerStudent: DataContextValue['registerStudent'] = async (input) => {
    const pwCheck = validateRegistrationPassword(input.password, input.confirmPassword);
    if (!pwCheck.valid) {
      throw new Error(
        pwCheck.reason === 'short'
          ? 'Password must be at least 6 characters long.'
          : 'Passwords do not match.'
      );
    }
    setAuthError(null);
    registeringRef.current = true;
    try {
      const cred = await registerWithEmailPassword(input.email, input.password, input.fullName);
      const uid = cred.user.uid;
      try {
        await sendVerificationEmailToUser(cred.user);
      } catch (emailErr) {
        console.warn('Student verification email could not be sent:', emailErr);
        showToast('error', 'Account saved, but verification email could not be sent. Use Resend on the status screen.');
      }

      let photoUrl: string | undefined;
      if (input.photoFile) {
        try {
          const safeName = input.photoFile.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
          const photoRef = ref(storage, `registrations/students/${uid}/${safeName}`);
          await uploadBytes(photoRef, input.photoFile);
          photoUrl = await getDownloadURL(photoRef);
        } catch (uploadErr) {
          console.warn('Student registration photo upload skipped:', uploadErr);
        }
      }

      const profile: UserProfile = {
        uid,
        displayName: input.fullName.trim().slice(0, 120),
        email: input.email.trim().toLowerCase().slice(0, 160),
        role: 'pending',
        accountType: 'student',
        registrationStatus: 'pending',
        assignedClassIds: [],
        assignedCourseIds: [],
        linkedStudentIds: [],
        preferredLanguage: 'en',
        status: 'active',
      };
      await setDoc(doc(db, 'users', uid), {
        ...profile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const registration = buildStudentRegistrationPayload({
        uid,
        fullName: input.fullName,
        fatherName: input.fatherName,
        dob: input.dob,
        address: input.address,
        phone: input.phone,
        guardianPhone: input.guardianPhone,
        email: input.email,
        requestedClassId: input.requestedClassId,
        photoUrl,
        additionalInfo: input.additionalInfo,
      });
      await setDoc(doc(db, 'studentRegistrations', uid), {
        ...registration,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      try {
        await setDoc(doc(db, 'notifications', `ntf_reg_${uid}`), {
          id: `ntf_reg_${uid}`,
          titleEn: 'New Student Registration',
          titleUr: 'طالبہ کی نئی رجسٹریشن',
          messageEn: `${registration.fullName} submitted a student registration request for ${registration.requestedClassId}.`,
          messageUr: `${registration.fullName} نے ${registration.requestedClassId} کے لیے داخلے کی درخواست جمع کرائی ہے۔`,
          type: 'registration_alert',
          targetRole: 'admin',
          read: false,
          createdByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (ntfErr) {
        console.warn('Registration admin notification skipped:', ntfErr);
      }

      setUserProfile(profile);
      setMyStudentRegistration(registration);
      return registration;
    } finally {
      registeringRef.current = false;
    }
  };

  const registerTeacher: DataContextValue['registerTeacher'] = async (input) => {
    const pwCheck = validateRegistrationPassword(input.password, input.confirmPassword);
    if (!pwCheck.valid) {
      throw new Error(
        pwCheck.reason === 'short'
          ? 'Password must be at least 6 characters long.'
          : 'Passwords do not match.'
      );
    }
    setAuthError(null);
    registeringRef.current = true;
    try {
      const cred = await registerWithEmailPassword(input.email, input.password, input.fullName);
      const uid = cred.user.uid;
      try {
        await sendVerificationEmailToUser(cred.user);
      } catch (emailErr) {
        console.warn('Teacher verification email could not be sent:', emailErr);
        showToast('error', 'Account saved, but verification email could not be sent. Use Resend on the status screen.');
      }

      let photoUrl: string | undefined;
      if (input.photoFile) {
        try {
          const safeName = input.photoFile.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
          const photoRef = ref(storage, `registrations/teachers/${uid}/${safeName}`);
          await uploadBytes(photoRef, input.photoFile);
          photoUrl = await getDownloadURL(photoRef);
        } catch (uploadErr) {
          console.warn('Teacher registration photo upload skipped:', uploadErr);
        }
      }

      const profile: UserProfile = {
        uid,
        displayName: input.fullName.trim().slice(0, 120),
        email: input.email.trim().toLowerCase().slice(0, 160),
        role: 'pending',
        accountType: 'teacher',
        registrationStatus: 'pending',
        assignedClassIds: [],
        assignedCourseIds: [],
        linkedStudentIds: [],
        preferredLanguage: 'en',
        status: 'active',
      };
      await setDoc(doc(db, 'users', uid), {
        ...profile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const registration = buildTeacherRegistrationPayload({
        uid,
        fullName: input.fullName,
        fatherName: input.fatherName,
        dob: input.dob,
        address: input.address,
        phone: input.phone,
        email: input.email,
        qualifications: input.qualifications,
        teachingExperience: input.teachingExperience,
        specialization: input.specialization,
        photoUrl,
        additionalInfo: input.additionalInfo,
      });
      await setDoc(doc(db, 'teacherRegistrations', uid), {
        ...registration,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      try {
        await setDoc(doc(db, 'notifications', `ntf_reg_${uid}`), {
          id: `ntf_reg_${uid}`,
          titleEn: 'New Teacher Registration',
          titleUr: 'معلمہ کی نئی رجسٹریشن',
          messageEn: `${registration.fullName} submitted a teacher registration request (${registration.qualifications}).`,
          messageUr: `${registration.fullName} نے معلمہ کی رجسٹریشن کی درخواست جمع کرائی ہے (${registration.qualifications})۔`,
          type: 'registration_alert',
          targetRole: 'admin',
          read: false,
          createdByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (ntfErr) {
        console.warn('Registration admin notification skipped:', ntfErr);
      }

      setUserProfile(profile);
      setMyTeacherRegistration(registration);
      return registration;
    } finally {
      registeringRef.current = false;
    }
  };

  const approveStudentRegistration = async (uid: string, classId: string, academicYearId: string) => {
    if (!firebaseUser || activeRole !== 'admin') {
      throw new Error('Only authorized administrators can approve registrations.');
    }
    const reg = studentRegistrations.find((r) => r.uid === uid);
    if (!reg) throw new Error('Student registration record not found.');
    if (reg.status !== 'pending') {
      throw new Error('This registration has already been reviewed.');
    }
    if (!classId || !academicYearId) {
      throw new Error('Please select an Academic Year and Class before approving.');
    }

    const yearObj = liveState.academicYears.find((y) => y.id === academicYearId);
    const studentCode = generateStudentId(
      yearObj?.label || new Date().getFullYear().toString(),
      liveState.students.map((s) => s.studentCode)
    );
    const rollNumber = clampInt(
      getNextRollNumber(classId, academicYearId, liveState.students),
      1,
      99999,
      1
    );
    const studentId = makeId('std');
    const enrollmentId = makeId('enr');
    const reviewedAt = new Date().toISOString();
    const admissionDate = reviewedAt.slice(0, 10);

    const newStudent: Student = stripUndefinedDeep({
      id: studentId,
      studentCode,
      rollNumber,
      name: reg.fullName.trim().slice(0, 120),
      guardianName: reg.fatherName.trim().slice(0, 120),
      dob: reg.dob.slice(0, 20),
      address: reg.address.slice(0, 300),
      phone: reg.phone.slice(0, 40),
      guardianPhone: reg.guardianPhone.slice(0, 40),
      photoUrl: reg.photoUrl ? reg.photoUrl.slice(0, 590) : undefined,
      classId,
      academicYearId,
      admissionDate,
      studentUid: uid,
      remarks: reg.additionalInfo ? reg.additionalInfo.slice(0, 500) : undefined,
      status: 'active',
    });

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'students', studentId), {
        ...newStudent,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'enrollments', enrollmentId), {
        id: enrollmentId,
        studentId,
        classId,
        academicYearId,
        rollNumber,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'studentRegistrations', uid), {
        status: 'approved',
        reviewedByUid: firebaseUser.uid,
        reviewedAt,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', uid), {
        role: 'student',
        accountType: 'student',
        studentId,
        linkedStudentIds: [studentId],
        registrationStatus: 'approved',
        status: 'active',
        updatedAt: serverTimestamp(),
      });
      const ntfId = makeId('ntf');
      batch.set(doc(db, 'notifications', ntfId), {
        id: ntfId,
        titleEn: 'Student Registration Approved',
        titleUr: 'طالبہ کی رجسٹریشن منظور ہو گئی',
        messageEn: `Congratulations! Your student account (${studentCode}) has been approved. You can now access the Student Portal.`,
        messageUr: `مبارک ہو! آپ کا طالبہ اکاؤنٹ (${studentCode}) منظور کر لیا گیا ہے۔ اب آپ اسٹوڈنٹ پورٹل استعمال کر سکتی ہیں۔`,
        type: 'general',
        targetRole: 'student',
        targetUid: uid,
        studentId,
        read: false,
        createdByUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      setLiveState((prev) => ({ ...prev, students: [newStudent, ...prev.students] }));
      await appendAudit(
        'STUDENT_REGISTRATION_APPROVED',
        'studentRegistrations',
        uid,
        `Approved student ${reg.fullName} as ${studentCode}`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `studentRegistrations/${uid}`);
    }
  };

  const rejectStudentRegistration = async (uid: string, remarks: string) => {
    if (!firebaseUser || activeRole !== 'admin') {
      throw new Error('Only authorized administrators can reject registrations.');
    }
    const reg = studentRegistrations.find((r) => r.uid === uid);
    if (!reg) throw new Error('Student registration record not found.');
    if (reg.status !== 'pending') {
      throw new Error('This registration has already been reviewed.');
    }
    const safeRemarks = remarks.trim().slice(0, 500) || 'Application did not meet admission criteria.';
    const reviewedAt = new Date().toISOString();

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'studentRegistrations', uid), {
        status: 'rejected',
        reviewedByUid: firebaseUser.uid,
        reviewedAt,
        rejectionRemarks: safeRemarks,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', uid), {
        role: 'pending',
        registrationStatus: 'rejected',
        rejectionRemarks: safeRemarks,
        updatedAt: serverTimestamp(),
      });
      const ntfId = makeId('ntf');
      batch.set(doc(db, 'notifications', ntfId), {
        id: ntfId,
        titleEn: 'Student Registration Update',
        titleUr: 'طالبہ کی رجسٹریشن سے متعلق اطلاع',
        messageEn: `Your student registration was not approved. Remarks: ${safeRemarks}`,
        messageUr: `آپ کی طالبہ رجسٹریشن منظور نہیں کی جا سکی۔ وجہ: ${safeRemarks}`,
        type: 'general',
        targetRole: 'student',
        targetUid: uid,
        read: false,
        createdByUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      await appendAudit(
        'STUDENT_REGISTRATION_REJECTED',
        'studentRegistrations',
        uid,
        `Rejected student ${reg.fullName}: ${safeRemarks}`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `studentRegistrations/${uid}`);
    }
  };

  const approveTeacherRegistration = async (
    uid: string,
    assignedClassIds: string[],
    assignedCourseIds: string[]
  ) => {
    if (!firebaseUser || activeRole !== 'admin') {
      throw new Error('Only authorized administrators can approve registrations.');
    }
    const reg = teacherRegistrations.find((r) => r.uid === uid);
    if (!reg) throw new Error('Teacher registration record not found.');
    if (reg.status !== 'pending') {
      throw new Error('This registration has already been reviewed.');
    }

    const boundedClasses = assignedClassIds.slice(0, 20);
    const boundedCourses = assignedCourseIds.slice(0, 30);
    const teacherId = makeId('tch');
    const reviewedAt = new Date().toISOString();

    const newTeacher: Teacher = stripUndefinedDeep({
      id: teacherId,
      uid,
      name: reg.fullName.trim().slice(0, 120),
      email: reg.email.trim().slice(0, 160),
      phone: reg.phone.trim().slice(0, 40),
      qualification: reg.qualifications.trim().slice(0, 160),
      assignedClassIds: boundedClasses,
      assignedCourseIds: boundedCourses,
      status: 'active',
    });

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'teachers', teacherId), {
        ...newTeacher,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'teacherRegistrations', uid), {
        status: 'approved',
        reviewedByUid: firebaseUser.uid,
        reviewedAt,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', uid), {
        role: 'teacher',
        accountType: 'teacher',
        teacherId,
        assignedClassIds: boundedClasses,
        assignedCourseIds: boundedCourses,
        registrationStatus: 'approved',
        status: 'active',
        updatedAt: serverTimestamp(),
      });
      for (const clsId of boundedClasses) {
        const cls = liveState.classes.find((c) => c.id === clsId);
        if (cls && !cls.teacherIds.includes(teacherId)) {
          batch.update(doc(db, 'classes', clsId), {
            teacherIds: [...cls.teacherIds, teacherId].slice(0, 20),
            updatedAt: serverTimestamp(),
          });
        }
      }
      for (const crsId of boundedCourses) {
        const crs = liveState.courses.find((c) => c.id === crsId);
        if (crs && !crs.teacherIds.includes(teacherId)) {
          batch.update(doc(db, 'courses', crsId), {
            teacherIds: [...crs.teacherIds, teacherId].slice(0, 20),
            updatedAt: serverTimestamp(),
          });
        }
      }
      const ntfId = makeId('ntf');
      batch.set(doc(db, 'notifications', ntfId), {
        id: ntfId,
        titleEn: 'Teacher Registration Approved',
        titleUr: 'معلمہ کی رجسٹریشن منظور ہو گئی',
        messageEn: 'Your teacher account has been approved by the Administrator. You can now access the Teacher Portal.',
        messageUr: 'مہتممہ نے آپ کا معلمہ اکاؤنٹ منظور کر لیا ہے۔ اب آپ ٹیچر پورٹل استعمال کر سکتی ہیں۔',
        type: 'general',
        targetRole: 'teacher',
        targetUid: uid,
        read: false,
        createdByUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      setLiveState((prev) => ({
        ...prev,
        teachers: [newTeacher, ...prev.teachers],
        classes: prev.classes.map((c) =>
          boundedClasses.includes(c.id) && !c.teacherIds.includes(teacherId)
            ? { ...c, teacherIds: [...c.teacherIds, teacherId].slice(0, 20) }
            : c
        ),
        courses: prev.courses.map((c) =>
          boundedCourses.includes(c.id) && !c.teacherIds.includes(teacherId)
            ? { ...c, teacherIds: [...c.teacherIds, teacherId].slice(0, 20) }
            : c
        ),
      }));
      await appendAudit(
        'TEACHER_REGISTRATION_APPROVED',
        'teacherRegistrations',
        uid,
        `Approved teacher ${reg.fullName} with ${boundedClasses.length} classes and ${boundedCourses.length} courses`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `teacherRegistrations/${uid}`);
    }
  };

  const rejectTeacherRegistration = async (uid: string, remarks: string) => {
    if (!firebaseUser || activeRole !== 'admin') {
      throw new Error('Only authorized administrators can reject registrations.');
    }
    const reg = teacherRegistrations.find((r) => r.uid === uid);
    if (!reg) throw new Error('Teacher registration record not found.');
    if (reg.status !== 'pending') {
      throw new Error('This registration has already been reviewed.');
    }
    const safeRemarks = remarks.trim().slice(0, 500) || 'Application was not approved at this time.';
    const reviewedAt = new Date().toISOString();

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'teacherRegistrations', uid), {
        status: 'rejected',
        reviewedByUid: firebaseUser.uid,
        reviewedAt,
        rejectionRemarks: safeRemarks,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', uid), {
        role: 'pending',
        registrationStatus: 'rejected',
        rejectionRemarks: safeRemarks,
        updatedAt: serverTimestamp(),
      });
      const ntfId = makeId('ntf');
      batch.set(doc(db, 'notifications', ntfId), {
        id: ntfId,
        titleEn: 'Teacher Registration Update',
        titleUr: 'معلمہ کی رجسٹریشن سے متعلق اطلاع',
        messageEn: `Your teacher registration was not approved. Remarks: ${safeRemarks}`,
        messageUr: `آپ کی معلمہ رجسٹریشن منظور نہیں کی جا سکی۔ وجہ: ${safeRemarks}`,
        type: 'general',
        targetRole: 'teacher',
        targetUid: uid,
        read: false,
        createdByUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      await appendAudit(
        'TEACHER_REGISTRATION_REJECTED',
        'teacherRegistrations',
        uid,
        `Rejected teacher ${reg.fullName}: ${safeRemarks}`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `teacherRegistrations/${uid}`);
    }
  };

  const seedInitialFirestore = async () => {
    // Zero-default-records policy: never auto-insert demo students, teachers, classes, or courses.
    if (!firebaseUser || activeRole !== 'admin') return;
    const settingsSnap = await getDoc(doc(db, 'systemSettings', 'global'));
    if (!settingsSnap.exists()) {
      const zeroSettings = createEmptyDataset(firebaseUser.uid).settings;
      await setDoc(doc(db, 'systemSettings', 'global'), {
        ...zeroSettings,
        updatedByUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  };

  const admitStudent: DataContextValue['admitStudent'] = async (input) => {
    const yearObj = currentDataset.academicYears.find((y) => y.id === input.academicYearId);
    const studentCode = generateStudentId(
      yearObj?.label || '2026-2027',
      currentDataset.students.map((s) => s.studentCode)
    );
    const rollNumber = clampInt(
      getNextRollNumber(input.classId, input.academicYearId, currentDataset.students),
      1,
      99999,
      1
    );
    const id = makeId('std');

    let photoUrl = input.photoUrl || '';
    if (!isSandbox && input.photoFile && firebaseUser) {
      const photoRef = ref(storage, `students/${id}/${input.photoFile.name}`);
      await uploadBytes(photoRef, input.photoFile);
      photoUrl = await getDownloadURL(photoRef);
    }

    const { photoFile: _ignored, ...rest } = input;
    const student: Student = stripUndefinedDeep({
      ...rest,
      id,
      studentCode,
      rollNumber,
      name: rest.name.trim().slice(0, 120),
      guardianName: rest.guardianName.trim().slice(0, 120),
      dob: rest.dob ? rest.dob.slice(0, 20) : undefined,
      address: rest.address ? rest.address.slice(0, 300) : undefined,
      phone: rest.phone ? rest.phone.slice(0, 40) : undefined,
      guardianPhone: rest.guardianPhone ? rest.guardianPhone.slice(0, 40) : undefined,
      remarks: rest.remarks ? rest.remarks.slice(0, 500) : undefined,
      admissionDate: rest.admissionDate.slice(0, 20),
      photoUrl: photoUrl.slice(0, 590),
      status: 'active',
    });

    if (isSandbox) {
      setSeedState((prev) => ({ ...prev, students: [student, ...prev.students] }));
    } else {
      try {
        await setDoc(doc(db, 'students', id), {
          ...student,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const enrollmentId = makeId('enr');
        await setDoc(doc(db, 'enrollments', enrollmentId), {
          id: enrollmentId,
          studentId: id,
          classId: student.classId,
          academicYearId: student.academicYearId,
          rollNumber,
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setLiveState((prev) => ({ ...prev, students: [student, ...prev.students] }));
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `students/${id}`);
      }
    }
    await appendAudit('STUDENT_ADMITTED', 'students', id, `Admitted ${student.name} (${student.studentCode})`);
    return student;
  };

  const updateStudent = async (id: string, patch: Partial<Student>) => {
    const cleanPatch = sanitizeUpdatePatch(patch, ['id', 'studentCode', 'createdAt', 'updatedAt']);
    if (Object.keys(cleanPatch).length === 0) return;

    if (typeof cleanPatch.name === 'string') cleanPatch.name = cleanPatch.name.trim().slice(0, 120);
    if (typeof cleanPatch.guardianName === 'string') cleanPatch.guardianName = cleanPatch.guardianName.trim().slice(0, 120);
    if (typeof cleanPatch.dob === 'string') cleanPatch.dob = cleanPatch.dob.slice(0, 20);
    if (typeof cleanPatch.address === 'string') cleanPatch.address = cleanPatch.address.slice(0, 300);
    if (typeof cleanPatch.phone === 'string') cleanPatch.phone = cleanPatch.phone.slice(0, 40);
    if (typeof cleanPatch.guardianPhone === 'string') cleanPatch.guardianPhone = cleanPatch.guardianPhone.slice(0, 40);
    if (typeof cleanPatch.remarks === 'string') cleanPatch.remarks = cleanPatch.remarks.slice(0, 500);
    if (typeof cleanPatch.admissionDate === 'string') cleanPatch.admissionDate = cleanPatch.admissionDate.slice(0, 20);
    if (typeof cleanPatch.photoUrl === 'string') cleanPatch.photoUrl = cleanPatch.photoUrl.slice(0, 590);

    if (isSandbox) {
      setSeedState((prev) => ({
        ...prev,
        students: prev.students.map((s) => (s.id === id ? { ...s, ...cleanPatch } : s)),
      }));
    } else {
      const existing = liveState.students.find((s) => s.id === id);
      if (!existing) {
        throw new Error('Student record not found in database.');
      }
      if (cleanPatch.rollNumber !== undefined) {
        cleanPatch.rollNumber = clampInt(Number(cleanPatch.rollNumber), 1, 99999, existing.rollNumber);
      }
      const merged = { ...existing, ...cleanPatch } as Student;
      try {
        await updateDoc(doc(db, 'students', id), {
          ...cleanPatch,
          updatedAt: serverTimestamp(),
        });
        setLiveState((prev) => ({
          ...prev,
          students: prev.students.map((s) => (s.id === id ? merged : s)),
        }));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `students/${id}`);
      }
    }
    await appendAudit('STUDENT_UPDATED', 'students', id, `Updated student ${id}`);
  };

  const deleteStudent = async (id: string) => {
    if (isSandbox) {
      setSeedState((prev) => removeStudentFromDataset(prev, id));
    } else {
      try {
        const enrollmentSnap = await getDocs(
          query(collection(db, 'enrollments'), where('studentId', '==', id), limit(50))
        );
        const batch = writeBatch(db);
        batch.delete(doc(db, 'students', id));
        for (const enrDoc of enrollmentSnap.docs) {
          batch.delete(enrDoc.ref);
        }
        for (const a of liveState.attendance.filter((x) => x.studentId === id)) {
          batch.delete(doc(db, 'attendance', a.id));
        }
        for (const m of liveState.marks.filter((x) => x.studentId === id)) {
          batch.delete(doc(db, 'marks', m.id));
        }
        for (const r of liveState.results.filter((x) => x.studentId === id)) {
          batch.delete(doc(db, 'results', r.id));
        }
        for (const s of liveState.answerSheets.filter((x) => x.studentId === id)) {
          batch.delete(doc(db, 'answerSheets', s.id));
        }
        await batch.commit();
        setLiveState((prev) => removeStudentFromDataset(prev, id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `students/${id}`);
      }
    }
    await appendAudit('STUDENT_DELETED', 'students', id, `Deleted student ${id}`);
  };

  const createClass = async (input: Omit<MadrassaClass, 'id'>) => {
    const id = makeId('cls');
    const item: MadrassaClass = stripUndefinedDeep({
      ...input,
      id,
      capacity: input.capacity !== undefined && input.capacity > 0 ? clampInt(input.capacity, 1, 500, 1) : undefined,
    });
    if (isSandbox) {
      setSeedState((prev) => ({ ...prev, classes: [...prev.classes, item] }));
    } else {
      try {
        await setDoc(doc(db, 'classes', id), {
          ...item,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setLiveState((prev) => ({ ...prev, classes: [...prev.classes, item] }));
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `classes/${id}`);
      }
    }
    await appendAudit('CLASS_CREATED', 'classes', id, `Created class ${item.nameEn}`);
  };

  const updateClass = async (id: string, patch: Partial<MadrassaClass>) => {
    const cleanPatch = sanitizeUpdatePatch(patch, ['id', 'createdAt', 'updatedAt']);
    if (Object.keys(cleanPatch).length === 0) return;

    if (isSandbox) {
      setSeedState((prev) => ({
        ...prev,
        classes: prev.classes.map((c) => (c.id === id ? { ...c, ...cleanPatch } : c)),
      }));
    } else {
      const existing = liveState.classes.find((c) => c.id === id);
      if (!existing) return;
      if (cleanPatch.capacity !== undefined) {
        const capNum = Number(cleanPatch.capacity);
        if (Number.isFinite(capNum) && capNum > 0) {
          cleanPatch.capacity = clampInt(capNum, 1, 500, 1);
        } else {
          delete cleanPatch.capacity;
        }
      }
      const merged = { ...existing, ...cleanPatch } as MadrassaClass;
      try {
        await updateDoc(doc(db, 'classes', id), { ...cleanPatch, updatedAt: serverTimestamp() });
        setLiveState((prev) => ({
          ...prev,
          classes: prev.classes.map((c) => (c.id === id ? merged : c)),
        }));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `classes/${id}`);
      }
    }
  };

  const commitBatchQueue = async (ops: Array<(batch: ReturnType<typeof writeBatch>) => void>) => {
    for (let i = 0; i < ops.length; i += 400) {
      const batch = writeBatch(db);
      for (const apply of ops.slice(i, i + 400)) {
        apply(batch);
      }
      await batch.commit();
    }
  };

  const deleteClass = async (id: string) => {
    if (activeRole !== 'admin') {
      throw new Error('Only Admin can delete classes.');
    }
    if (isSandbox) {
      setSeedState((prev) => removeClassFromDataset(prev, id));
    } else {
      try {
        const deletedStudentIds = new Set(
          liveState.students.filter((s) => s.classId === id).map((s) => s.id)
        );
        const enrollmentSnap = await getDocs(
          query(collection(db, 'enrollments'), where('classId', '==', id), limit(200))
        );
        const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
        ops.push((b) => b.delete(doc(db, 'classes', id)));
        for (const enrDoc of enrollmentSnap.docs) {
          ops.push((b) => b.delete(enrDoc.ref));
        }
        for (const s of liveState.students.filter((x) => x.classId === id)) {
          ops.push((b) => b.delete(doc(db, 'students', s.id)));
        }
        for (const syl of liveState.syllabus.filter((x) => x.classId === id)) {
          ops.push((b) => b.delete(doc(db, 'syllabus', syl.id)));
        }
        for (const a of liveState.attendance.filter((x) => x.classId === id || deletedStudentIds.has(x.studentId))) {
          ops.push((b) => b.delete(doc(db, 'attendance', a.id)));
        }
        for (const wt of liveState.weeklyTests.filter((x) => x.classId === id)) {
          ops.push((b) => b.delete(doc(db, 'weeklyTests', wt.id)));
        }
        for (const ex of liveState.examinations.filter((x) => x.classId === id)) {
          ops.push((b) => b.delete(doc(db, 'examinations', ex.id)));
        }
        for (const m of liveState.marks.filter((x) => x.classId === id || deletedStudentIds.has(x.studentId))) {
          ops.push((b) => b.delete(doc(db, 'marks', m.id)));
        }
        for (const r of liveState.results.filter((x) => x.classId === id || deletedStudentIds.has(x.studentId))) {
          ops.push((b) => b.delete(doc(db, 'results', r.id)));
        }
        for (const q of liveState.questionBank.filter((x) => x.classId === id)) {
          ops.push((b) => b.delete(doc(db, 'questionBank', q.id)));
        }
        for (const p of liveState.generatedPapers.filter((x) => x.classId === id)) {
          ops.push((b) => b.delete(doc(db, 'generatedPapers', p.id)));
        }
        for (const sht of liveState.answerSheets.filter((x) => x.classId === id || deletedStudentIds.has(x.studentId))) {
          ops.push((b) => b.delete(doc(db, 'answerSheets', sht.id)));
        }
        for (const crs of liveState.courses) {
          if (crs.classIds.includes(id)) {
            ops.push((b) =>
              b.update(doc(db, 'courses', crs.id), {
                classIds: crs.classIds.filter((cid) => cid !== id).slice(0, 20),
                updatedAt: serverTimestamp(),
              })
            );
          }
        }
        for (const tch of liveState.teachers) {
          if (tch.assignedClassIds.includes(id)) {
            ops.push((b) =>
              b.update(doc(db, 'teachers', tch.id), {
                assignedClassIds: tch.assignedClassIds.filter((cid) => cid !== id).slice(0, 20),
                updatedAt: serverTimestamp(),
              })
            );
          }
        }
        const updatedUsers: UserProfile[] = [];
        for (const usr of allUsers) {
          const hasClass = usr.assignedClassIds.includes(id);
          const hasLinkedStudent = usr.linkedStudentIds.some((sid) => deletedStudentIds.has(sid));
          if (hasClass || hasLinkedStudent) {
            const nextClassIds = usr.assignedClassIds.filter((cid) => cid !== id).slice(0, 30);
            const nextLinkedIds = usr.linkedStudentIds.filter((sid) => !deletedStudentIds.has(sid)).slice(0, 20);
            ops.push((b) =>
              b.update(doc(db, 'users', usr.uid), {
                assignedClassIds: nextClassIds,
                linkedStudentIds: nextLinkedIds,
                updatedAt: serverTimestamp(),
              })
            );
            updatedUsers.push({
              ...usr,
              assignedClassIds: nextClassIds,
              linkedStudentIds: nextLinkedIds,
            });
          } else {
            updatedUsers.push(usr);
          }
        }
        await commitBatchQueue(ops);
        setAllUsers(updatedUsers);
        setLiveState((prev) => removeClassFromDataset(prev, id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `classes/${id}`);
      }
    }
    await appendAudit('CLASS_DELETED', 'classes', id, `Deleted class ${id}`);
  };

  const createCourse = async (input: Omit<Course, 'id'>) => {
    const id = makeId('crs');
    const item: Course = stripUndefinedDeep({
      ...input,
      id,
      totalChapters: clampInt(input.totalChapters, 1, 200, 12),
    });
    if (isSandbox) {
      setSeedState((prev) => ({ ...prev, courses: [...prev.courses, item] }));
    } else {
      try {
        await setDoc(doc(db, 'courses', id), {
          ...item,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setLiveState((prev) => ({ ...prev, courses: [...prev.courses, item] }));
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `courses/${id}`);
      }
    }
    await appendAudit('COURSE_CREATED', 'courses', id, `Created course ${item.nameEn}`);
  };

  const updateCourse = async (id: string, patch: Partial<Course>) => {
    const cleanPatch = sanitizeUpdatePatch(patch, ['id', 'createdAt', 'updatedAt']);
    if (Object.keys(cleanPatch).length === 0) return;

    if (isSandbox) {
      setSeedState((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => (c.id === id ? { ...c, ...cleanPatch } : c)),
      }));
    } else {
      const existing = liveState.courses.find((c) => c.id === id);
      if (!existing) return;
      if (cleanPatch.totalChapters !== undefined) {
        cleanPatch.totalChapters = clampInt(Number(cleanPatch.totalChapters), 1, 200, existing.totalChapters);
      }
      const merged = { ...existing, ...cleanPatch } as Course;
      try {
        await updateDoc(doc(db, 'courses', id), { ...cleanPatch, updatedAt: serverTimestamp() });
        setLiveState((prev) => ({
          ...prev,
          courses: prev.courses.map((c) => (c.id === id ? merged : c)),
        }));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `courses/${id}`);
      }
    }
  };

  const deleteCourse = async (id: string) => {
    if (activeRole !== 'admin') {
      throw new Error('Only Admin can delete courses.');
    }
    if (isSandbox) {
      setSeedState((prev) => removeCourseFromDataset(prev, id));
    } else {
      try {
        const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
        ops.push((b) => b.delete(doc(db, 'courses', id)));
        for (const syl of liveState.syllabus.filter((x) => x.courseId === id)) {
          ops.push((b) => b.delete(doc(db, 'syllabus', syl.id)));
        }
        for (const wt of liveState.weeklyTests.filter((x) => x.courseId === id)) {
          ops.push((b) => b.delete(doc(db, 'weeklyTests', wt.id)));
        }
        for (const ex of liveState.examinations.filter((x) => x.courseId === id)) {
          ops.push((b) => b.delete(doc(db, 'examinations', ex.id)));
        }
        for (const m of liveState.marks.filter((x) => x.courseId === id)) {
          ops.push((b) => b.delete(doc(db, 'marks', m.id)));
        }
        for (const q of liveState.questionBank.filter((x) => x.courseId === id)) {
          ops.push((b) => b.delete(doc(db, 'questionBank', q.id)));
        }
        for (const p of liveState.generatedPapers.filter((x) => x.courseId === id)) {
          ops.push((b) => b.delete(doc(db, 'generatedPapers', p.id)));
        }
        for (const sht of liveState.answerSheets.filter((x) => x.courseId === id)) {
          ops.push((b) => b.delete(doc(db, 'answerSheets', sht.id)));
        }
        for (const cls of liveState.classes) {
          if (cls.courseIds.includes(id)) {
            ops.push((b) =>
              b.update(doc(db, 'classes', cls.id), {
                courseIds: cls.courseIds.filter((cid) => cid !== id).slice(0, 30),
                updatedAt: serverTimestamp(),
              })
            );
          }
        }
        for (const tch of liveState.teachers) {
          if (tch.assignedCourseIds.includes(id)) {
            ops.push((b) =>
              b.update(doc(db, 'teachers', tch.id), {
                assignedCourseIds: tch.assignedCourseIds.filter((cid) => cid !== id).slice(0, 30),
                updatedAt: serverTimestamp(),
              })
            );
          }
        }
        const updatedUsers: UserProfile[] = [];
        for (const usr of allUsers) {
          if (usr.assignedCourseIds.includes(id)) {
            const nextCourseIds = usr.assignedCourseIds.filter((cid) => cid !== id).slice(0, 40);
            ops.push((b) =>
              b.update(doc(db, 'users', usr.uid), {
                assignedCourseIds: nextCourseIds,
                updatedAt: serverTimestamp(),
              })
            );
            updatedUsers.push({
              ...usr,
              assignedCourseIds: nextCourseIds,
            });
          } else {
            updatedUsers.push(usr);
          }
        }
        await commitBatchQueue(ops);
        setAllUsers(updatedUsers);
        setLiveState((prev) => removeCourseFromDataset(prev, id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `courses/${id}`);
      }
    }
    await appendAudit('COURSE_DELETED', 'courses', id, `Deleted course ${id}`);
  };

  const addSyllabusTopic = async (input: Omit<SyllabusItem, 'id'>) => {
    const id = makeId('syl');
    const item: SyllabusItem = { ...input, id, teacherUid: currentActorUid };
    if (isSandbox) {
      setSeedState((prev) => ({ ...prev, syllabus: [...prev.syllabus, item] }));
    } else {
      try {
        await setDoc(doc(db, 'syllabus', id), {
          ...item,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setLiveState((prev) => ({ ...prev, syllabus: [...prev.syllabus, item] }));
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `syllabus/${id}`);
      }
    }
  };

  const updateSyllabusProgress = async (id: string, completedChapters: number, completed: boolean) => {
    if (isSandbox) {
      setSeedState((prev) => ({
        ...prev,
        syllabus: prev.syllabus.map((s) =>
          s.id === id ? { ...s, completedChapters: Math.min(completedChapters, s.totalChapters), completed } : s
        ),
      }));
    } else {
      const existing = liveState.syllabus.find((s) => s.id === id);
      if (!existing) return;
      const clamped = Math.min(Math.max(0, completedChapters), existing.totalChapters);
      try {
        await updateDoc(doc(db, 'syllabus', id), {
          completedChapters: clamped,
          completed,
          updatedAt: serverTimestamp(),
        });
        setLiveState((prev) => ({
          ...prev,
          syllabus: prev.syllabus.map((s) => (s.id === id ? { ...s, completedChapters: clamped, completed } : s)),
        }));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `syllabus/${id}`);
      }
    }
  };

  const saveDailyAttendance: DataContextValue['saveDailyAttendance'] = async ({ classId, date, entries }) => {
    const upserted: AttendanceRecord[] = entries.map((e) => ({
      // Deterministic ID prevents duplicate attendance records for the same student and date
      id: `${activeYearId}_${classId}_${date}_${e.studentId}`,
      studentId: e.studentId,
      classId,
      academicYearId: activeYearId,
      date,
      status: e.status,
      markedByUid: currentActorUid,
      remarks: e.remarks || '',
    }));

    const existingMap = new Map(currentDataset.attendance.map((a) => [a.id, a]));
    for (const rec of upserted) existingMap.set(rec.id, rec);
    const mergedAttendance = Array.from(existingMap.values());

    // Check consecutive absence threshold (disabled when 0) and create Admin alert if triggered
    const threshold = currentDataset.settings.consecutiveAbsenceThreshold;
    const newAlerts: NotificationItem[] = [];
    if (threshold > 0) {
      for (const rec of upserted) {
        if (rec.status === 'absent') {
          const check = detectConsecutiveAbsences(mergedAttendance, rec.studentId, threshold);
          if (check.triggered) {
            const st = currentDataset.students.find((s) => s.id === rec.studentId);
            if (st) {
              newAlerts.push({
                id: makeId('ntf'),
                titleEn: `${threshold}-Day Consecutive Absence Alert: ${st.name}`,
                titleUr: `${threshold} دن مسلسل غیر حاضری کی تنبیہ: ${st.name}`,
                messageEn: `${st.name} (${st.studentCode}) has ${check.streak} consecutive absences ending ${date}.`,
                messageUr: `${st.name} (${st.studentCode}) مسلسل ${check.streak} دن (${date} تک) غیر حاضر رہیں۔`,
                type: 'attendance_alert',
                targetRole: 'admin',
                studentId: st.id,
                read: false,
                createdByUid: currentActorUid,
              });
            }
          }
        }
      }
    }

    if (isSandbox) {
      setSeedState((prev) => ({
        ...prev,
        attendance: mergedAttendance,
        notifications: [...newAlerts, ...prev.notifications],
      }));
    } else {
      try {
        const batch = writeBatch(db);
        for (const rec of upserted) {
          const refDoc = doc(db, 'attendance', rec.id);
          const alreadyExists = currentDataset.attendance.some((a) => a.id === rec.id);
          if (alreadyExists) {
            batch.update(refDoc, {
              status: rec.status,
              remarks: rec.remarks || '',
              markedByUid: rec.markedByUid,
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.set(refDoc, {
              ...rec,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }
        for (const alert of newAlerts) {
          batch.set(doc(db, 'notifications', alert.id), {
            ...alert,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        setLiveState((prev) => ({
          ...prev,
          attendance: mergedAttendance,
          notifications: [...newAlerts, ...prev.notifications],
        }));
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'attendance');
      }
    }
    await appendAudit('ATTENDANCE_SAVED', 'attendance', `${classId}_${date}`, `Marked attendance for ${entries.length} students on ${date}`);
  };

  const createWeeklyTest = async (input: Omit<WeeklyTest, 'id' | 'teacherUid'>) => {
    const id = makeId('wt');
    const item: WeeklyTest = { ...input, id, teacherUid: currentActorUid };
    if (isSandbox) {
      setSeedState((prev) => ({ ...prev, weeklyTests: [item, ...prev.weeklyTests] }));
    } else {
      try {
        await setDoc(doc(db, 'weeklyTests', id), {
          ...item,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setLiveState((prev) => ({ ...prev, weeklyTests: [item, ...prev.weeklyTests] }));
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `weeklyTests/${id}`);
      }
    }
  };

  const createExamination = async (input: Omit<Examination, 'id'>) => {
    const id = makeId('exm');
    const item: Examination = stripUndefinedDeep({
      ...input,
      id,
      examOrder: clampInt(input.examOrder, 1, 12, 1),
    });
    if (isSandbox) {
      setSeedState((prev) => ({ ...prev, examinations: [item, ...prev.examinations] }));
    } else {
      try {
        await setDoc(doc(db, 'examinations', id), {
          ...item,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setLiveState((prev) => ({ ...prev, examinations: [item, ...prev.examinations] }));
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `examinations/${id}`);
      }
    }
    await appendAudit('EXAM_CREATED', 'examinations', id, `Scheduled exam ${item.nameEn}`);
  };

  const saveMarksBatch: DataContextValue['saveMarksBatch'] = async ({
    assessmentType,
    assessmentId,
    classId,
    courseId,
    totalMarks,
    passingMarks,
    entries,
    submitToAdmin,
  }) => {
    const validation = validateMarksBatch({
      totalMarks,
      passingMarks,
      entries: entries.map((e) => ({
        studentId: e.studentId,
        obtainedMarks: e.entryStatus && e.entryStatus !== 'present_graded' ? null : e.obtainedMarks,
        entryStatus: e.entryStatus,
      })),
    });
    if (!validation.valid) {
      throw new Error(validation.errors[0]);
    }

    const status = submitToAdmin ? 'submitted' : 'draft';
    const nextMarks: MarkEntry[] = entries.map((e) => {
      const entryStatus: MarkEntryStatus = e.entryStatus || 'present_graded';
      const clamped =
        entryStatus === 'present_graded' ? Math.max(0, Math.min(totalMarks, e.obtainedMarks)) : 0;
      const pct =
        entryStatus === 'present_graded' && totalMarks > 0
          ? Math.round((clamped / totalMarks) * 1000) / 10
          : 0;
      return {
        id: `mrk_${assessmentType}_${assessmentId}_${e.studentId}`,
        assessmentType,
        assessmentId,
        studentId: e.studentId,
        classId,
        courseId,
        academicYearId: activeYearId,
        obtainedMarks: clamped,
        totalMarks,
        passingMarks,
        percentage: pct,
        passed: entryStatus === 'present_graded' ? clamped >= passingMarks : false,
        entryStatus,
        enteredByUid: currentActorUid,
        status,
        teacherRemarks: e.teacherRemarks || '',
      };
    });

    const markMap = new Map(currentDataset.marks.map((m) => [m.id, m]));
    for (const m of nextMarks) markMap.set(m.id, m);
    const mergedMarks = Array.from(markMap.values());

    if (isSandbox) {
      setSeedState((prev) => ({
        ...prev,
        marks: mergedMarks,
        examinations:
          assessmentType === 'exam'
            ? prev.examinations.map((ex) =>
                ex.id === assessmentId ? { ...ex, status: submitToAdmin ? 'submitted' : 'marks_entered' } : ex
              )
            : prev.examinations,
      }));
    } else {
      try {
        const batch = writeBatch(db);
        for (const m of nextMarks) {
          const exists = currentDataset.marks.some((prev) => prev.id === m.id);
          const refDoc = doc(db, 'marks', m.id);
          if (exists) {
            batch.update(refDoc, {
              obtainedMarks: m.obtainedMarks,
              percentage: m.percentage,
              passed: m.passed,
              entryStatus: m.entryStatus,
              status: m.status,
              teacherRemarks: m.teacherRemarks || '',
              enteredByUid: m.enteredByUid,
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.set(refDoc, { ...m, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
          }
        }
        if (assessmentType === 'exam') {
          batch.update(doc(db, 'examinations', assessmentId), {
            status: submitToAdmin ? 'submitted' : 'marks_entered',
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        setLiveState((prev) => ({
          ...prev,
          marks: mergedMarks,
          examinations:
            assessmentType === 'exam'
              ? prev.examinations.map((ex) =>
                  ex.id === assessmentId ? { ...ex, status: submitToAdmin ? 'submitted' : 'marks_entered' } : ex
                )
              : prev.examinations,
        }));
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'marks');
      }
    }
    await appendAudit('MARKS_SAVED', 'marks', assessmentId, `Saved ${nextMarks.length} marks (${status})`);
  };

  const compileClassResults = async (classId: string) => {
    const classStudents = currentDataset.students.filter(
      (s) => s.classId === classId && s.academicYearId === activeYearId && s.status === 'active'
    );
    const exams = currentDataset.examinations.filter((e) => e.academicYearId === activeYearId);

    const draftResults: CompiledResult[] = classStudents.map((st) => {
      const stMarks = currentDataset.marks.filter(
        (m) =>
          m.studentId === st.id &&
          m.academicYearId === activeYearId &&
          (!m.entryStatus || m.entryStatus === 'present_graded')
      );
      const weeklyMarks = stMarks.filter((m) => m.assessmentType === 'weekly');
      const examMarks = stMarks.filter((m) => m.assessmentType === 'exam');

      const midtermIds = new Set(exams.filter((e) => e.examType === 'midterm' || e.examType === 'quarterly').map((e) => e.id));
      const finalIds = new Set(exams.filter((e) => e.examType === 'final' || e.examType === 'annual_6th').map((e) => e.id));

      const midtermMarks = examMarks.filter((m) => midtermIds.has(m.assessmentId));
      const finalMarks = examMarks.filter((m) => finalIds.has(m.assessmentId));

      const sumObs = (arr: MarkEntry[]) => arr.reduce((acc, m) => acc + m.obtainedMarks, 0);
      const sumTot = (arr: MarkEntry[]) => arr.reduce((acc, m) => acc + m.totalMarks, 0);

      const attStats = calculateMonthlyAttendancePercentage(
        currentDataset.attendance.filter((a) => a.studentId === st.id && a.academicYearId === activeYearId)
      );

      const calc = calculateWeightedResult({
        weeklyObtained: sumObs(weeklyMarks),
        weeklyTotal: sumTot(weeklyMarks),
        midtermObtained: sumObs(midtermMarks),
        midtermTotal: sumTot(midtermMarks),
        finalObtained: sumObs(finalMarks),
        finalTotal: sumTot(finalMarks),
        attendancePercentage: attStats.percentage,
        settings: currentDataset.settings,
      });

      const existingRes = currentDataset.results.find(
        (r) => r.studentId === st.id && r.academicYearId === activeYearId
      );

      return {
        id: existingRes?.id || `res_${st.id}_${activeYearId}`,
        studentId: st.id,
        classId,
        academicYearId: activeYearId,
        weeklyPercentage: calc.weeklyPercentage,
        midtermPercentage: calc.midtermPercentage,
        finalPercentage: calc.finalPercentage,
        weightedPercentage: calc.weightedPercentage,
        totalObtained: calc.totalObtained,
        totalMax: calc.totalMax,
        grade: calc.grade,
        passed: calc.passed,
        classPosition: 1,
        needsImprovement: calc.needsImprovement,
        attendancePercentage: attStats.percentage,
        teacherRemarks: existingRes?.teacherRemarks || (calc.needsImprovement ? 'Extra tutoring recommended.' : 'Good academic progress.'),
        approvalStatus:
          existingRes?.approvalStatus === 'approved' || existingRes?.approvalStatus === 'published'
            ? existingRes.approvalStatus
            : 'pending',
        calculationVersion: calc.calculationVersion,
        completenessWarnings: calc.warnings.slice(0, 10),
      };
    });

    const ranked = assignClassPositions(draftResults);
    const resMap = new Map(currentDataset.results.map((r) => [r.id, r]));
    for (const r of ranked) resMap.set(r.id, r);
    const mergedResults = Array.from(resMap.values());

    if (isSandbox) {
      setSeedState((prev) => ({ ...prev, results: mergedResults }));
    } else {
      try {
        const batch = writeBatch(db);
        for (const r of ranked) {
          const prevRes = currentDataset.results.find((prev) => prev.id === r.id);
          const refDoc = doc(db, 'results', r.id);
          if (prevRes) {
            if (
              activeRole === 'teacher' &&
              (prevRes.approvalStatus === 'approved' || prevRes.approvalStatus === 'published')
            ) {
              continue;
            }
            batch.update(refDoc, {
              weeklyPercentage: r.weeklyPercentage,
              midtermPercentage: r.midtermPercentage,
              finalPercentage: r.finalPercentage,
              weightedPercentage: r.weightedPercentage,
              totalObtained: r.totalObtained,
              totalMax: r.totalMax,
              grade: r.grade,
              passed: r.passed,
              classPosition: clampInt(r.classPosition, 1, 9999, 1),
              needsImprovement: r.needsImprovement,
              attendancePercentage: r.attendancePercentage,
              teacherRemarks: r.teacherRemarks || '',
              calculationVersion: r.calculationVersion,
              completenessWarnings: (r.completenessWarnings || []).slice(0, 10),
              ...(activeRole === 'admin' ? { approvalStatus: r.approvalStatus } : {}),
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.set(refDoc, {
              ...stripUndefinedDeep(r),
              classPosition: clampInt(r.classPosition, 1, 9999, 1),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }
        await batch.commit();
        setLiveState((prev) => ({ ...prev, results: mergedResults }));
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'results');
      }
    }
    await appendAudit('RESULTS_COMPILED', 'results', classId, `Compiled ${ranked.length} student results for class ${classId}`);
  };

  const reviewResultApproval = async (resultId: string, approvalStatus: 'approved' | 'rejected') => {
    if (isSandbox) {
      setSeedState((prev) => ({
        ...prev,
        results: prev.results.map((r) =>
          r.id === resultId ? { ...r, approvalStatus, approvedByUid: currentActorUid } : r
        ),
      }));
    } else {
      try {
        await updateDoc(doc(db, 'results', resultId), {
          approvalStatus,
          approvedByUid: currentActorUid,
          updatedAt: serverTimestamp(),
        });
        setLiveState((prev) => ({
          ...prev,
          results: prev.results.map((r) =>
            r.id === resultId ? { ...r, approvalStatus, approvedByUid: currentActorUid } : r
          ),
        }));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `results/${resultId}`);
      }
    }
    await appendAudit('RESULT_APPROVAL', 'results', resultId, `Result ${resultId} marked ${approvalStatus}`);
  };

  const addQuestionBankItem = async (input: Omit<QuestionBankItem, 'id' | 'teacherUid'>) => {
    const id = makeId('qb');
    const item: QuestionBankItem = stripUndefinedDeep({ ...input, id, teacherUid: currentActorUid });
    if (isSandbox) {
      setSeedState((prev) => ({ ...prev, questionBank: [item, ...prev.questionBank] }));
    } else {
      try {
        await setDoc(doc(db, 'questionBank', id), {
          ...item,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setLiveState((prev) => ({ ...prev, questionBank: [item, ...prev.questionBank] }));
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `questionBank/${id}`);
      }
    }
  };

  const saveGeneratedPaper = async (paperInput: Omit<GeneratedPaper, 'id' | 'teacherUid'>) => {
    const id = makeId('pap');
    const paper: GeneratedPaper = stripUndefinedDeep({
      ...paperInput,
      id,
      durationMinutes: clampInt(paperInput.durationMinutes, 5, 360, 60),
      teacherUid: currentActorUid,
    });
    if (isSandbox) {
      setSeedState((prev) => ({ ...prev, generatedPapers: [paper, ...prev.generatedPapers] }));
    } else {
      try {
        await setDoc(doc(db, 'generatedPapers', id), {
          ...paper,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setLiveState((prev) => ({ ...prev, generatedPapers: [paper, ...prev.generatedPapers] }));
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `generatedPapers/${id}`);
      }
    }
    await appendAudit('PAPER_SAVED', 'generatedPapers', id, `Saved exam paper ${paper.titleEn}`);
    return paper;
  };

  const togglePaperApproval = async (paperId: string, approved: boolean) => {
    if (isSandbox) {
      setSeedState((prev) => ({
        ...prev,
        generatedPapers: prev.generatedPapers.map((p) =>
          p.id === paperId ? { ...p, approvedByTeacher: approved } : p
        ),
      }));
    } else {
      try {
        await updateDoc(doc(db, 'generatedPapers', paperId), {
          approvedByTeacher: approved,
          updatedAt: serverTimestamp(),
        });
        setLiveState((prev) => ({
          ...prev,
          generatedPapers: prev.generatedPapers.map((p) =>
            p.id === paperId ? { ...p, approvedByTeacher: approved } : p
          ),
        }));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `generatedPapers/${paperId}`);
      }
    }
  };

  const saveAnswerSheet = async (sheetInput: Omit<AnswerSheet, 'id' | 'teacherUid'>) => {
    const id = makeId('sht');
    const sheet: AnswerSheet = stripUndefinedDeep({ ...sheetInput, id, teacherUid: currentActorUid });
    if (isSandbox) {
      setSeedState((prev) => ({ ...prev, answerSheets: [sheet, ...prev.answerSheets] }));
    } else {
      try {
        await setDoc(doc(db, 'answerSheets', id), {
          ...sheet,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setLiveState((prev) => ({ ...prev, answerSheets: [sheet, ...prev.answerSheets] }));
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `answerSheets/${id}`);
      }
    }
    await appendAudit('ANSWERSHEET_CHECKED', 'answerSheets', id, `Recorded answer sheet for student ${sheet.studentId}`);
  };

  const finalizeAnswerSheetMarks = async (sheetId: string, finalMarks: number, feedback: string) => {
    if (isSandbox) {
      setSeedState((prev) => ({
        ...prev,
        answerSheets: prev.answerSheets.map((s) =>
          s.id === sheetId
            ? { ...s, teacherFinalMarks: finalMarks, teacherFeedback: feedback, status: 'teacher_finalized' }
            : s
        ),
      }));
    } else {
      try {
        await updateDoc(doc(db, 'answerSheets', sheetId), {
          teacherFinalMarks: finalMarks,
          teacherFeedback: feedback,
          status: 'teacher_finalized',
          updatedAt: serverTimestamp(),
        });
        setLiveState((prev) => ({
          ...prev,
          answerSheets: prev.answerSheets.map((s) =>
            s.id === sheetId
              ? { ...s, teacherFinalMarks: finalMarks, teacherFeedback: feedback, status: 'teacher_finalized' }
              : s
          ),
        }));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `answerSheets/${sheetId}`);
      }
    }
    await appendAudit('TEACHER_FINALIZED_SHEET', 'answerSheets', sheetId, `Teacher finalized marks: ${finalMarks}`);
  };

  const createTeacherRecord = async (input: Omit<Teacher, 'id'>) => {
    const id = makeId('tch');
    const teacher: Teacher = stripUndefinedDeep({
      ...input,
      id,
      name: input.name.trim().slice(0, 120),
      email: input.email ? input.email.trim().slice(0, 160) : undefined,
      phone: input.phone ? input.phone.trim().slice(0, 40) : undefined,
      qualification: input.qualification ? input.qualification.trim().slice(0, 160) : undefined,
      assignedClassIds: input.assignedClassIds.slice(0, 20),
      assignedCourseIds: input.assignedCourseIds.slice(0, 30),
    });
    if (isSandbox) {
      setSeedState((prev) => ({ ...prev, teachers: [teacher, ...prev.teachers] }));
    } else {
      try {
        await setDoc(doc(db, 'teachers', id), {
          ...teacher,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setLiveState((prev) => ({ ...prev, teachers: [teacher, ...prev.teachers] }));
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `teachers/${id}`);
      }
    }
    await appendAudit('TEACHER_CREATED', 'teachers', id, `Added teacher ${teacher.name}`);
  };

  const deleteTeacherRecord = async (id: string) => {
    if (isSandbox) {
      setSeedState((prev) => removeTeacherFromDataset(prev, id));
    } else {
      try {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'teachers', id));
        for (const cls of liveState.classes) {
          if (cls.teacherIds.includes(id)) {
            batch.update(doc(db, 'classes', cls.id), {
              teacherIds: cls.teacherIds.filter((tid) => tid !== id),
              updatedAt: serverTimestamp(),
            });
          }
        }
        for (const crs of liveState.courses) {
          if (crs.teacherIds.includes(id)) {
            batch.update(doc(db, 'courses', crs.id), {
              teacherIds: crs.teacherIds.filter((tid) => tid !== id),
              updatedAt: serverTimestamp(),
            });
          }
        }
        await batch.commit();
        setLiveState((prev) => removeTeacherFromDataset(prev, id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `teachers/${id}`);
      }
    }
    await appendAudit('TEACHER_DELETED', 'teachers', id, `Deleted teacher ${id}`);
  };

  const deleteUserProfile = async (uid: string) => {
    if (uid === currentActorUid) {
      throw new Error('You cannot delete your own active account.');
    }
    if (isSandbox) {
      setSandboxUsers((prev) => prev.filter((u) => u.uid !== uid));
      await appendAudit('USER_DELETED', 'users', uid, `Deleted demo user ${uid}`);
      return;
    }
    if (!firebaseUser) return;
    try {
      const target = allUsers.find((u) => u.uid === uid);
      await deleteDoc(doc(db, 'users', uid));
      if (target?.role === 'admin') {
        try {
          await deleteDoc(doc(db, 'admins', uid));
        } catch {
          // Ignore if admin marker doc does not exist
        }
      }
      setAllUsers((prev) => prev.filter((u) => u.uid !== uid));
      await appendAudit('USER_DELETED', 'users', uid, `Deleted user profile ${uid}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
    }
  };

  const assignUserRole: DataContextValue['assignUserRole'] = async (
    uid,
    role,
    assignedClassIds,
    assignedCourseIds,
    linkedStudentIds,
    status = 'active'
  ) => {
    const guard = canActorModifyUserRole(currentActorUid, uid, role, status);
    if (!guard.allowed) {
      throw new Error(guard.reason || 'Role change not permitted.');
    }
    const boundedClasses = assignedClassIds.slice(0, 30);
    const boundedCourses = assignedCourseIds.slice(0, 40);
    const boundedStudents = linkedStudentIds.slice(0, 20);

    if (isSandbox) {
      setSandboxUsers((prev) =>
        applyUserRoleAssignment(prev, {
          uid,
          role,
          status,
          assignedClassIds: boundedClasses,
          assignedCourseIds: boundedCourses,
          linkedStudentIds: boundedStudents,
        })
      );
      await appendAudit('USER_ROLE_ASSIGNED', 'users', uid, `Assigned role=${role}, status=${status}`);
      return;
    }

    try {
      await updateDoc(doc(db, 'users', uid), {
        role,
        status,
        assignedClassIds: boundedClasses,
        assignedCourseIds: boundedCourses,
        linkedStudentIds: boundedStudents,
        updatedAt: serverTimestamp(),
      });
      if (role === 'admin') {
        const target = allUsers.find((u) => u.uid === uid);
        await setDoc(doc(db, 'admins', uid), {
          uid,
          email: (target?.email || firebaseUser?.email || BOOTSTRAPPED_ADMIN_EMAIL).slice(0, 160),
          grantedAt: serverTimestamp(),
        });
      } else if (uid !== firebaseUser?.uid) {
        try {
          await deleteDoc(doc(db, 'admins', uid));
        } catch {
          // Ignore if no admin marker document existed
        }
      }
      setAllUsers((prev) =>
        applyUserRoleAssignment(prev, {
          uid,
          role,
          status,
          assignedClassIds: boundedClasses,
          assignedCourseIds: boundedCourses,
          linkedStudentIds: boundedStudents,
        })
      );
      await appendAudit('USER_ROLE_ASSIGNED', 'users', uid, `Assigned role=${role}, status=${status}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const createAcademicYear = async (input: Omit<AcademicYear, 'id'>) => {
    const id = buildAcademicYearId(input.label);
    const item: AcademicYear = {
      ...input,
      id,
      label: input.label.trim().slice(0, 40),
      examsPerYear: clampInt(input.examsPerYear, 1, 12, 6),
    };
    if (isSandbox) {
      if (seedState.academicYears.some((y) => y.id === id)) {
        throw new Error(`Academic year ${item.label} already exists.`);
      }
      setSeedState((prev) => ({ ...prev, academicYears: [item, ...prev.academicYears] }));
    } else {
      const yearRef = doc(db, 'academicYears', id);
      let existsOnServer = liveState.academicYears.some((y) => y.id === id);
      if (!existsOnServer) {
        try {
          const existingSnap = await getDoc(yearRef);
          existsOnServer = existingSnap.exists();
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `academicYears/${id}`);
        }
      }
      if (existsOnServer) {
        throw new Error(`Academic year ${item.label} already exists.`);
      }
      try {
        await setDoc(yearRef, {
          ...item,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setLiveState((prev) => ({ ...prev, academicYears: [item, ...prev.academicYears] }));
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `academicYears/${id}`);
      }
    }
    await appendAudit('ACADEMIC_YEAR_CREATED', 'academicYears', id, `Created academic year ${item.label}`);
  };

  const setAcademicYearStatus = async (yearId: string, status: AcademicYear['status']) => {
    if (isSandbox) {
      setSeedState((prev) => ({
        ...prev,
        academicYears: prev.academicYears.map((y) => {
          if (y.id === yearId) return { ...y, status };
          if (status === 'active' && y.status === 'active') return { ...y, status: 'archived' };
          return y;
        }),
      }));
      if (status === 'active') setActiveYearId(yearId);
    } else {
      try {
        const batch = writeBatch(db);
        for (const y of liveState.academicYears) {
          if (y.id === yearId) {
            batch.update(doc(db, 'academicYears', y.id), { status, updatedAt: serverTimestamp() });
          } else if (status === 'active' && y.status === 'active') {
            batch.update(doc(db, 'academicYears', y.id), { status: 'archived', updatedAt: serverTimestamp() });
          }
        }
        await batch.commit();
        setLiveState((prev) => ({
          ...prev,
          academicYears: prev.academicYears.map((y) => {
            if (y.id === yearId) return { ...y, status };
            if (status === 'active' && y.status === 'active') return { ...y, status: 'archived' };
            return y;
          }),
        }));
        if (status === 'active') setActiveYearId(yearId);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `academicYears/${yearId}`);
      }
    }
  };

  const updateSystemSettings = async (patch: Partial<SystemSettings>) => {
    const updated: SystemSettings = {
      ...currentDataset.settings,
      ...patch,
      id: 'global',
      weeklyWeight: clampNumber(
        patch.weeklyWeight ?? currentDataset.settings.weeklyWeight,
        0,
        100,
        0
      ),
      midtermWeight: clampNumber(
        patch.midtermWeight ?? currentDataset.settings.midtermWeight,
        0,
        100,
        0
      ),
      finalWeight: clampNumber(
        patch.finalWeight ?? currentDataset.settings.finalWeight,
        0,
        100,
        0
      ),
      mcqNegativePenalty: clampNumber(
        patch.mcqNegativePenalty ?? currentDataset.settings.mcqNegativePenalty,
        0,
        5,
        0
      ),
      consecutiveAbsenceThreshold: clampInt(
        patch.consecutiveAbsenceThreshold ?? currentDataset.settings.consecutiveAbsenceThreshold,
        0,
        30,
        0
      ),
      examsPerYear: clampInt(
        patch.examsPerYear ?? currentDataset.settings.examsPerYear,
        0,
        12,
        0
      ),
      updatedByUid: currentActorUid,
    };
    if (isSandbox) {
      setSeedState((prev) => ({ ...prev, settings: updated }));
    } else {
      const settingsRef = doc(db, 'systemSettings', 'global');
      try {
        const existingSnap = await getDoc(settingsRef);
        if (existingSnap.exists()) {
          await updateDoc(settingsRef, {
            weeklyWeight: updated.weeklyWeight,
            midtermWeight: updated.midtermWeight,
            finalWeight: updated.finalWeight,
            mcqNegativeMarking: updated.mcqNegativeMarking,
            mcqNegativePenalty: updated.mcqNegativePenalty,
            consecutiveAbsenceThreshold: updated.consecutiveAbsenceThreshold,
            examsPerYear: updated.examsPerYear,
            autoBackupEnabled: updated.autoBackupEnabled,
            updatedByUid: currentActorUid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(settingsRef, {
            ...updated,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setLiveState((prev) => ({ ...prev, settings: updated }));
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'systemSettings/global');
      }
    }
    await appendAudit('SETTINGS_UPDATED', 'systemSettings', 'global', 'Updated grading weights / thresholds');
  };

  const triggerBackup = async (): Promise<BackupSnapshot> => {
    const id = makeId('bkp');
    const totalRecords =
      currentDataset.students.length +
      currentDataset.teachers.length +
      currentDataset.classes.length +
      currentDataset.courses.length +
      currentDataset.attendance.length +
      currentDataset.marks.length +
      currentDataset.results.length +
      currentDataset.questionBank.length;

    const snap: BackupSnapshot = {
      id,
      academicYearId: activeYearId,
      triggeredByUid: currentActorUid,
      totalRecords,
      snapshotSummary: `Metadata count only (not a GCS backup) — Students: ${currentDataset.students.length}, Attendance: ${currentDataset.attendance.length}, Marks: ${currentDataset.marks.length}, Results: ${currentDataset.results.length}, Question Bank: ${currentDataset.questionBank.length}`,
      status: 'completed',
      backupType: 'metadata_snapshot',
    };

    if (isSandbox) {
      setSeedState((prev) => ({ ...prev, backups: [snap, ...prev.backups] }));
    } else {
      try {
        await setDoc(doc(db, 'backups', id), {
          ...snap,
          createdAt: serverTimestamp(),
        });
        setLiveState((prev) => ({ ...prev, backups: [snap, ...prev.backups] }));
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `backups/${id}`);
      }
    }
    await appendAudit('BACKUP_CREATED', 'backups', id, `Recorded metadata snapshot (${totalRecords} records)`);
    return snap;
  };

  const createNotification = async (input: Omit<NotificationItem, 'id' | 'read' | 'createdByUid'>) => {
    const id = makeId('ntf');
    const item: NotificationItem = {
      ...input,
      id,
      read: false,
      createdByUid: currentActorUid,
    };
    if (isSandbox) {
      setSeedState((prev) => ({ ...prev, notifications: [item, ...prev.notifications] }));
    } else {
      try {
        await setDoc(doc(db, 'notifications', id), {
          ...item,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setLiveState((prev) => ({ ...prev, notifications: [item, ...prev.notifications] }));
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `notifications/${id}`);
      }
    }
  };

  const markNotificationRead = async (id: string) => {
    if (isSandbox) {
      setSeedState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
    } else {
      try {
        await updateDoc(doc(db, 'notifications', id), { read: true, updatedAt: serverTimestamp() });
        setLiveState((prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        }));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `notifications/${id}`);
      }
    }
  };

  return (
    <DataContext.Provider
      value={{
        ...currentDataset,
        authReady,
        authError,
        firebaseUser,
        userProfile,
        isSandbox,
        sandboxRole,
        activeRole,
        activeYearId,
        loadingData,
        connectionOnline,
        toast,
        clearToast,
        showToast,
        setActiveYearId,
        enterSandbox,
        exitSandbox,
        signInGoogle,
        signInEmailPassword,
        registerStudent,
        registerTeacher,
        signOut,
        refreshLiveData,
        refreshUserProfile,
        refreshUsers,
        seedInitialFirestore,
        studentRegistrations: isSandbox ? [] : studentRegistrations,
        teacherRegistrations: isSandbox ? [] : teacherRegistrations,
        myStudentRegistration: isSandbox ? null : myStudentRegistration,
        myTeacherRegistration: isSandbox ? null : myTeacherRegistration,
        approveStudentRegistration,
        rejectStudentRegistration,
        approveTeacherRegistration,
        rejectTeacherRegistration,
        admitStudent,
        updateStudent,
        deleteStudent,
        createClass,
        updateClass,
        deleteClass,
        createCourse,
        updateCourse,
        deleteCourse,
        addSyllabusTopic,
        updateSyllabusProgress,
        saveDailyAttendance,
        createWeeklyTest,
        createExamination,
        saveMarksBatch,
        compileClassResults,
        reviewResultApproval,
        addQuestionBankItem,
        saveGeneratedPaper,
        togglePaperApproval,
        saveAnswerSheet,
        finalizeAnswerSheetMarks,
        createTeacherRecord,
        deleteTeacherRecord,
        deleteUserProfile,
        assignUserRole,
        createAcademicYear,
        setAcademicYearStatus,
        updateSystemSettings,
        triggerBackup,
        createNotification,
        markNotificationRead,
        allUsers: isSandbox ? sandboxUsers : allUsers,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
