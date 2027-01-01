export type Language = 'en' | 'ur';
export type UserRole = 'admin' | 'teacher' | 'student' | 'guardian' | 'pending';
export type RegistrationStatus = 'pending' | 'approved' | 'rejected';
export type AccountStatus = 'active' | 'inactive' | 'suspended';
export type EnrollmentStatus = 'active' | 'completed' | 'transferred' | 'withdrawn' | 'archived' | 'promoted';
export type EmploymentStatus = 'active' | 'inactive' | 'on_leave' | 'terminated';
export type AccountType = 'student' | 'teacher' | 'guardian' | 'admin';
export type AttendanceStatus = 'present' | 'absent' | 'leave';
export type StudentStatus = 'active' | 'archived' | 'graduated' | 'transferred' | 'withdrawn';
export type ExamType = 'monthly' | 'quarterly' | 'midterm' | 'pre_final' | 'final' | 'annual_6th';
export type ExamStatus = 'scheduled' | 'marks_entered' | 'submitted' | 'approved' | 'rejected';
export type MarkEntryStatus = 'present_graded' | 'absent' | 'exempted' | 'missing' | 'not_conducted' | 'cancelled';
export type ResultApprovalStatus =
  | 'draft'
  | 'calculated'
  | 'pending_approval'
  | 'approved'
  | 'published'
  | 'corrected'
  | 'pending'
  | 'rejected';
export type QuestionType = 'mcq' | 'fill_blank' | 'true_false' | 'short' | 'detailed';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type ReferenceStatus = 'bank_verified' | 'needs_verification' | 'manual_teacher';

export const MAX_LEN = {
  id: 128,
  name: 120,
  email: 160,
  phone: 40,
  address: 300,
  remarks: 500,
  title: 160,
  topic: 200,
  question: 1200,
  extractedText: 8000,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  accountType?: AccountType;
  teacherId?: string;
  studentId?: string;
  registrationStatus?: RegistrationStatus;
  accountStatus?: AccountStatus;
  emailVerified?: boolean;
  rejectionRemarks?: string;
  assignedClassIds: string[];
  assignedCourseIds: string[];
  linkedStudentIds: string[];
  preferredLanguage?: Language;
  status: 'active' | 'inactive';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentRegistration {
  id: string;
  uid: string;
  fullName: string;
  fatherName: string;
  dob: string;
  address: string;
  phone: string;
  guardianPhone: string;
  email: string;
  photoUrl?: string;
  requestedClassId: string;
  additionalInfo?: string;
  status: RegistrationStatus;
  reviewedByUid?: string;
  reviewedAt?: string;
  rejectionRemarks?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeacherRegistration {
  id: string;
  uid: string;
  fullName: string;
  fatherName: string;
  dob: string;
  address: string;
  phone: string;
  email: string;
  photoUrl?: string;
  qualifications: string;
  teachingExperience: string;
  specialization: string;
  additionalInfo?: string;
  status: RegistrationStatus;
  reviewedByUid?: string;
  reviewedAt?: string;
  rejectionRemarks?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AcademicYear {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
  status: 'active' | 'archived' | 'upcoming';
  examsPerYear: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MadrassaClass {
  id: string;
  nameEn: string;
  nameUr: string;
  section?: string;
  academicYearId: string;
  teacherIds: string[];
  courseIds: string[];
  capacity?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Course {
  id: string;
  code: string;
  nameEn: string;
  nameUr: string;
  bookEn?: string;
  bookUr?: string;
  totalChapters: number;
  classIds: string[];
  teacherIds: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Teacher {
  id: string;
  uid: string;
  name: string;
  email?: string;
  phone?: string;
  qualification?: string;
  assignedClassIds: string[];
  assignedCourseIds: string[];
  status: 'active' | 'inactive';
  employmentStatus?: EmploymentStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Guardian {
  id: string;
  uid: string;
  name: string;
  phone?: string;
  relation?: string;
  linkedStudentIds: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Student {
  id: string;
  studentCode: string;
  rollNumber: number;
  name: string;
  guardianName: string;
  dob?: string;
  address?: string;
  phone?: string;
  guardianPhone?: string;
  photoUrl?: string;
  classId: string;
  academicYearId: string;
  admissionDate: string;
  studentUid?: string;
  guardianUid?: string;
  remarks?: string;
  status: StudentStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Enrollment {
  id: string;
  studentId: string;
  classId: string;
  academicYearId: string;
  rollNumber: number;
  status: EnrollmentStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SyllabusItem {
  id: string;
  classId: string;
  courseId: string;
  academicYearId: string;
  teacherUid?: string;
  bookNameEn: string;
  bookNameUr?: string;
  chapterNameEn: string;
  chapterNameUr?: string;
  topicNameEn: string;
  topicNameUr?: string;
  totalChapters: number;
  completedChapters: number;
  completed: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  classId: string;
  academicYearId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  markedByUid: string;
  remarks?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WeeklyTest {
  id: string;
  titleEn: string;
  titleUr?: string;
  testDate: string;
  classId: string;
  courseId: string;
  academicYearId: string;
  topicEn?: string;
  topicUr?: string;
  totalMarks: number;
  passingMarks: number;
  teacherUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Examination {
  id: string;
  nameEn: string;
  nameUr?: string;
  examType: ExamType;
  examOrder: number;
  examDate: string;
  classId: string;
  courseId: string;
  academicYearId: string;
  dateSheetNotes?: string;
  totalMarks: number;
  passingMarks: number;
  status: ExamStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MarkEntry {
  id: string;
  assessmentType: 'weekly' | 'exam';
  assessmentId: string;
  studentId: string;
  classId: string;
  courseId: string;
  academicYearId: string;
  obtainedMarks: number;
  totalMarks: number;
  passingMarks: number;
  percentage: number;
  passed: boolean;
  entryStatus?: MarkEntryStatus;
  enteredByUid: string;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  teacherRemarks?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CompiledResult {
  id: string;
  studentId: string;
  classId: string;
  academicYearId: string;
  weeklyPercentage?: number;
  midtermPercentage?: number;
  finalPercentage?: number;
  weightedPercentage: number;
  totalObtained: number;
  totalMax: number;
  grade: string;
  passed: boolean;
  classPosition: number;
  needsImprovement: boolean;
  attendancePercentage: number;
  teacherRemarks?: string;
  approvalStatus: ResultApprovalStatus;
  approvedByUid?: string;
  publishedByUid?: string;
  publishedAt?: string;
  calculationVersion?: string;
  correctionReason?: string;
  completenessWarnings?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReportCardRecord {
  id: string;
  resultId: string;
  studentId: string;
  classId: string;
  academicYearId: string;
  language: Language;
  approvalStatus: 'pending' | 'approved' | 'published';
  generatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuestionBankItem {
  id: string;
  questionEn?: string;
  questionUr?: string;
  classId: string;
  courseId: string;
  bookName?: string;
  chapterName?: string;
  topicName?: string;
  questionType: QuestionType;
  difficulty: DifficultyLevel;
  marks: number;
  options?: string[];
  correctAnswer: string;
  explanation?: string;
  teacherUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PaperQuestion {
  id: string;
  sourceQuestionId?: string;
  sourceType: 'bank' | 'ai_generated' | 'manual';
  questionType: QuestionType;
  difficulty: DifficultyLevel;
  marks: number;
  questionText: string;
  options?: string[];
  correctAnswer: string;
  explanation?: string;
  referenceStatus?: ReferenceStatus;
}

export interface GeneratedPaper {
  id: string;
  titleEn: string;
  titleUr?: string;
  classId: string;
  courseId: string;
  academicYearId: string;
  bookName?: string;
  chapterTopic?: string;
  language: Language;
  durationMinutes: number;
  totalMarks: number;
  difficulty?: DifficultyLevel | 'mixed';
  questions: PaperQuestion[];
  teacherUid: string;
  approvedByTeacher: boolean;
  aiModel?: string;
  verificationPending?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AnswerSheet {
  id: string;
  paperId?: string;
  studentId: string;
  classId: string;
  courseId: string;
  academicYearId: string;
  mode: 'mcq' | 'written';
  fileName?: string;
  storageUrl?: string;
  fileHash?: string;
  extractedText?: string;
  aiSuggestedMarks?: number;
  maxMarks: number;
  aiExplanation?: string;
  aiModel?: string;
  markingSchemeVersion?: string;
  teacherFinalMarks?: number;
  teacherFeedback?: string;
  reviewedByUid?: string;
  reviewedAt?: string;
  revisionCount?: number;
  status: 'uploaded' | 'ai_reviewed' | 'teacher_finalized';
  teacherUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationItem {
  id: string;
  titleEn: string;
  titleUr?: string;
  messageEn: string;
  messageUr?: string;
  type: 'attendance_alert' | 'result_published' | 'exam_notice' | 'registration_alert' | 'general';
  targetRole: 'all' | 'admin' | 'teacher' | 'student' | 'guardian';
  targetUid?: string;
  studentId?: string;
  read: boolean;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  actorUid: string;
  actorRole: 'admin' | 'teacher' | 'student' | 'guardian';
  details: string;
  previousValue?: string;
  newValue?: string;
  reason?: string;
  correlationId?: string;
  createdAt?: unknown;
}

export interface SystemSettings {
  id: string;
  weeklyWeight: number;
  midtermWeight: number;
  finalWeight: number;
  mcqNegativeMarking: boolean;
  mcqNegativePenalty: number;
  consecutiveAbsenceThreshold: number;
  examsPerYear: number;
  autoBackupEnabled: boolean;
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BackupSnapshot {
  id: string;
  academicYearId: string;
  triggeredByUid: string;
  totalRecords: number;
  snapshotSummary: string;
  status: 'pending' | 'completed' | 'failed' | 'verified';
  checksum?: string;
  backupType?: 'metadata_snapshot' | 'client_json_export' | 'gcs_export';
  createdAt?: unknown;
}
