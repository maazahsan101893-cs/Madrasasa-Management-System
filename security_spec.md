# Security Specification & Payload-First Security TDD

## 1. Data Invariants
1. **Default-Deny Safety Net**: Every unspecified path in Firestore is denied (`allow read, write: if false`).
2. **Role Integrity & No Self-Escalation**: Users creating `/users/{uid}` cannot assign themselves `admin` or `teacher` roles; only `pending` or `guardian` (without arbitrary linkedStudentIds) is permitted on self-signup, unless authenticated as the bootstrapped Admin (`maaz.ahsan0017@gmail.com`, `email_verified == true`) or listed in `/admins/{uid}`.
3. **Class-Scoped Teacher Access**: A Teacher (`role == 'teacher'`) can only read students, syllabus, attendance, marks, and question bank items belonging to their `assignedClassIds` / `assignedCourseIds`.
4. **Guardian Isolation & Result Approval Gate**: A Guardian (`role == 'guardian'`) can only read students where `request.auth.uid == resource.data.guardianUid` and can NEVER read `results` or `reportCards` where `resource.data.approvalStatus != 'approved'`.
5. **Immutable Audit Trail**: `auditLogs` are append-only (`allow update, delete: if false`) with `actorUid == request.auth.uid` and `createdAt == request.time`.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps on Firestore writes are strictly validated against `request.time`.
7. **ID & Payload Bounds**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every string/array field enforces strict `.size()` caps.

## 2. The "Dirty Dozen" Malicious Payloads (All Must Yield `PERMISSION_DENIED`)
1. **Self-Admin Escalation**: Unprivileged user creates `/users/{uid}` with `{ role: "admin" }`.
2. **Email Spoofing Without Verification**: Request claims `email == "maaz.ahsan0017@gmail.com"` with `email_verified == false`.
3. **Ghost Shadow Field Injection**: Authenticated user updates `/students/{id}` with extra undocumented key `{ isVerified: true }`.
4. **Cross-Class Teacher Snooping**: Teacher assigned only to `class_1` queries `/students` in `class_2`.
5. **Unapproved Result Leak**: Guardian reads `/results/{id}` where `approvalStatus == "pending"`.
6. **Cross-Guardian Student Snooping**: Guardian A reads `/students/{studentB}` where `guardianUid != auth.uid`.
7. **Attendance Duplicate / Backdated Spoof**: User writes `/attendance/{id}` with forged `createdAt` in the past (`!= request.time`) or `markedByUid != request.auth.uid`.
8. **Teacher Self-Approving Exam Result**: Teacher updates `/results/{id}` setting `approvalStatus: "approved"`.
9. **Audit Log Tampering**: Non-admin or admin attempts `delete` or `update` on `/auditLogs/{logId}`.
10. **ID Poisoning / DoW**: Write document with 500-char ID or 1MB `remarks` string exceeding `maxLength`.
11. **Unbounded Array Injection**: Write `/classes/{id}` with `teacherIds` array exceeding 20 elements.
12. **Blanket List Scraping**: Unauthenticated or guardian user lists `/users` or `/systemSettings` or `/backups`.
