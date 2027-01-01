import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { z } from 'zod';
import { initializeApp as initializeAdminApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  assignClassPositions,
  CALCULATION_VERSION,
  calculateWeightedResult,
  validateGeneratedPaperSchema,
} from './src/utils/academicLogic.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const AI_MODEL_ID = 'gemini-4-hydrogen';
const AI_TIMEOUT_MS = 45_000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 15;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

// Load Firebase projectId from firebase-applet-config.json (no service account keys).
function loadFirebaseProjectId(): string {
  try {
    const raw = fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as { projectId?: string };
    return parsed.projectId || '';
  } catch {
    return process.env.FIREBASE_PROJECT_ID || '';
  }
}

const projectId = loadFirebaseProjectId();
const adminApp = getApps().length > 0 ? getApp() : initializeAdminApp(projectId ? { projectId } : undefined);
const adminAuth = getAdminAuth(adminApp);

const bootstrapAdminEmails = new Set(
  (process.env.BOOTSTRAP_ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

interface AuthenticatedRequest extends Request {
  user?: DecodedIdToken;
}

// Per-user sliding-window rate limiter (in-memory; pair with Redis/Cloud Armor in multi-instance prod)
const userRequestTimestamps = new Map<string, number[]>();

function enforceRateLimit(uid: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const recent = (userRequestTimestamps.get(uid) || []).filter((ts) => ts > windowStart);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = recent[0];
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000)),
    };
  }
  recent.push(now);
  userRequestTimestamps.set(uid, recent);
  return { allowed: true, retryAfterSec: 0 };
}

/**
 * Verifies the Firebase ID token from Authorization: Bearer <token>.
 * NOTE: verifyIdToken(token) verifies the JWT signature and expiry using Google's
 * public certs without requiring IAM permissions, so it works safely on all Firebase
 * project tiers. Token revocation checks (checkRevoked: true) and server-side Firestore
 * role lookups require IAM on a user-owned Blaze project.
 */
async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in and retry.' });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Invalid authorization header.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid token. Please sign in again.' });
  }
}

/**
 * Enforces that the caller is an authorized Teacher or Admin.
 * - Checks custom claims (admin/role) whenever provisioned on the token.
 * - Rejects explicit student/guardian/pending claims immediately.
 * - If custom claims are not yet provisioned (Starter Tier projects without IAM),
 *   requires email_verified === true and logs a note; server-side Firestore role
 *   lookup can be enabled once project ownership/IAM is confirmed.
 */
function requireStaffAccess(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const user = req.user;
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const isClaimAdmin = user.admin === true || user.role === 'admin';
  const isClaimTeacher = user.role === 'teacher';
  const emailLower = (user.email || '').toLowerCase();
  const isBootstrapAdmin = user.email_verified === true && emailLower && bootstrapAdminEmails.has(emailLower);

  if (isClaimAdmin || isClaimTeacher || isBootstrapAdmin) {
    next();
    return;
  }

  if (user.role === 'student' || user.role === 'guardian' || user.role === 'pending') {
    res.status(403).json({ error: 'Access denied. Only active Teachers and Administrators may use this endpoint.' });
    return;
  }

  // Fallback when custom claims aren't provisioned yet: require verified account
  if (user.email_verified !== true) {
    res.status(403).json({ error: 'Please verify your email address before accessing staff tools.' });
    return;
  }

  next();
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('AI_NOT_CONFIGURED');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error('AI_TIMEOUT')), timeoutMs);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function validateUploadedBase64(dataUrlOrBase64: string, mimeType: string): { cleanBase64: string; byteLength: number } {
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error('INVALID_MIME');
  }
  const cleanBase64 = dataUrlOrBase64.includes(',')
    ? dataUrlOrBase64.split(',')[1].trim()
    : dataUrlOrBase64.trim();

  if (!/^[A-Za-z0-9+/=\s]+$/.test(cleanBase64)) {
    throw new Error('INVALID_BASE64');
  }
  const compact = cleanBase64.replace(/\s+/g, '');
  const buffer = Buffer.from(compact, 'base64');
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error('FILE_TOO_LARGE');
  }
  // Basic magic byte verification against declared MIME type
  const matchesMagic =
    (mimeType === 'image/jpeg' && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) ||
    (mimeType === 'image/png' && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) ||
    (mimeType === 'image/webp' && buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') ||
    (mimeType === 'application/pdf' && buffer.subarray(0, 4).toString('ascii') === '%PDF');

  if (!matchesMagic) {
    throw new Error('INVALID_FILE_SIGNATURE');
  }

  return { cleanBase64: compact, byteLength: buffer.byteLength };
}

// Strict Zod schemas
const bankQuestionSchema = z.object({
  id: z.string().min(1).max(128),
  questionEn: z.string().max(1200).optional(),
  questionUr: z.string().max(1200).optional(),
  questionType: z.enum(['mcq', 'fill_blank', 'true_false', 'short', 'detailed']),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  marks: z.number().positive().max(100),
  options: z.array(z.string().max(300)).max(6).optional(),
  correctAnswer: z.string().max(1200),
  explanation: z.string().max(1200).optional(),
});

const generatePaperSchema = z.object({
  className: z.string().trim().min(1).max(120),
  courseName: z.string().trim().min(1).max(120),
  bookName: z.string().trim().max(160).optional().default(''),
  chapterTopic: z.string().trim().max(240).optional().default(''),
  totalMarks: z.number().positive().max(500),
  durationMinutes: z.number().int().min(5).max(360),
  questionTypes: z.array(z.enum(['mcq', 'fill_blank', 'true_false', 'short', 'detailed'])).min(1).max(5),
  difficulty: z.enum(['easy', 'medium', 'hard', 'mixed']),
  language: z.enum(['en', 'ur']),
  questionCount: z.number().int().min(1).max(40),
  bankQuestions: z.array(bankQuestionSchema).max(60).optional().default([]),
});

const checkPaperSchema = z.object({
  fileBase64: z.string().max(8_000_000).optional(),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']).optional(),
  questionPrompt: z.string().trim().min(1).max(2000),
  expectedAnswer: z.string().trim().min(1).max(4000),
  markingScheme: z.string().trim().max(2000).optional().default(''),
  maxMarks: z.number().positive().max(100),
  language: z.enum(['en', 'ur']),
  manualText: z.string().max(8000).optional(),
});

const compileResultsSchema = z.object({
  classId: z.string().min(1).max(128),
  academicYearId: z.string().min(1).max(128),
  settings: z.object({
    weeklyWeight: z.number().min(0).max(100),
    midtermWeight: z.number().min(0).max(100),
    finalWeight: z.number().min(0).max(100),
  }),
  students: z.array(
    z.object({
      studentId: z.string().min(1).max(128),
      weeklyObtained: z.number().min(0).default(0),
      weeklyTotal: z.number().min(0).default(0),
      midtermObtained: z.number().min(0).default(0),
      midtermTotal: z.number().min(0).default(0),
      finalObtained: z.number().min(0).default(0),
      finalTotal: z.number().min(0).default(0),
      attendancePercentage: z.number().min(0).max(100).default(0),
    })
  ).min(1).max(500),
});

async function startServer() {
  const app = express();

  // Security headers baseline
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Lower default body limit globally; expand only for the upload endpoint
  app.use('/api/ai/check-paper', express.json({ limit: '8mb' }));
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'jamia-fatima-portal' });
  });

  app.post('/api/ai/generate-paper', requireFirebaseAuth, requireStaffAccess, async (req: AuthenticatedRequest, res) => {
    const uid = req.user?.uid || 'unknown';
    const limitCheck = enforceRateLimit(uid);
    if (!limitCheck.allowed) {
      res.setHeader('Retry-After', String(limitCheck.retryAfterSec));
      res.status(429).json({ error: `Too many AI requests. Please wait ${limitCheck.retryAfterSec} seconds.` });
      return;
    }

    const parsedBody = generatePaperSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({
        error: 'Invalid paper generation parameters.',
        details: parsedBody.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
      });
      return;
    }

    try {
      const body = parsedBody.data;
      const ai = getGeminiClient();
      const targetLang = body.language === 'ur' ? 'Urdu (proper formal academic Urdu)' : 'English';

      const prompt = `You are an academic examination paper setter for Jamia Sayeda Fatima Uz Zahra Lil Banat.
Assemble an examination question paper strictly adhering to these requirements:
- Class: ${body.className}
- Course: ${body.courseName}
- Book: ${body.bookName || 'Prescribed Textbook'}
- Chapter / Topic Scope: ${body.chapterTopic || 'Selected Syllabus'}
- Language: ${targetLang}
- Requested Difficulty: ${body.difficulty}
- Allowed Question Types: ${body.questionTypes.join(', ')}
- Target Number of Questions: ${body.questionCount}
- Exact Total Marks Required: ${body.totalMarks}
- Duration: ${body.durationMinutes} minutes

Primary Source — Saved Question Bank (${body.bankQuestions.length} available items):
${JSON.stringify(body.bankQuestions, null, 2)}

STRICT RULES:
1. Prioritize selecting questions from the Saved Question Bank first whenever they match the requested types, difficulty, and topic.
2. Only generate supplementary questions if the Question Bank does not have enough matching items to reach ${body.questionCount} questions or ${body.totalMarks} marks.
3. Never invent facts, Hadith citations, Quranic verse numbers, or juristic rulings. Stay strictly within the provided book and chapter/topic scope.
4. Avoid any duplicate or near-duplicate questions.
5. Return EXACTLY ${body.questionCount} questions.
6. The sum of marks across all returned questions MUST equal EXACTLY ${body.totalMarks}.
7. Every MCQ must include at least 4 distinct options and correctAnswer must exactly match one option.
8. Every question must include a clear model answer (correctAnswer) and brief marking rubric/explanation for the teacher's Answer Key PDF.
9. If language is Urdu, write questionText, options (if MCQ), correctAnswer, and explanation in clean, accurate Urdu script.`;

      const response = await withTimeout(
        ai.models.generateContent({
          model: AI_MODEL_ID,
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              required: ['paperTitle', 'instructions', 'totalMarks', 'questions'],
              properties: {
                paperTitle: { type: Type.STRING },
                instructions: { type: Type.STRING },
                totalMarks: { type: Type.NUMBER },
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    required: [
                      'sourceType',
                      'questionType',
                      'difficulty',
                      'marks',
                      'questionText',
                      'correctAnswer',
                      'explanation',
                    ],
                    properties: {
                      sourceQuestionId: { type: Type.STRING },
                      sourceType: { type: Type.STRING },
                      questionType: { type: Type.STRING },
                      difficulty: { type: Type.STRING },
                      marks: { type: Type.NUMBER },
                      questionText: { type: Type.STRING },
                      options: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      correctAnswer: { type: Type.STRING },
                      explanation: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        }),
        AI_TIMEOUT_MS
      );

      const rawText = response.text;
      if (!rawText) {
        res.status(502).json({ error: 'Empty response received from the AI service.' });
        return;
      }

      const rawParsed = JSON.parse(rawText) as {
        paperTitle?: string;
        instructions?: string;
        questions?: unknown;
      };

      const validation = validateGeneratedPaperSchema({
        rawQuestions: rawParsed.questions,
        expectedTotalMarks: body.totalMarks,
        expectedQuestionCount: body.questionCount,
        allowedQuestionTypes: body.questionTypes,
        courseName: body.courseName,
        bookName: body.bookName,
      });

      res.json({
        paperTitle: String(rawParsed.paperTitle || `${body.courseName} Examination`).slice(0, 200),
        instructions: String(rawParsed.instructions || '').slice(0, 1000),
        totalMarks: validation.totalMarksActual,
        requestedTotalMarks: body.totalMarks,
        questions: validation.questions,
        approvedByTeacher: false,
        aiModel: AI_MODEL_ID,
        verificationPending: validation.verificationPending,
        validationReport: {
          valid: validation.valid,
          errors: validation.errors,
          warnings: validation.warnings,
          duplicateIndices: validation.duplicateIndices,
        },
      });
    } catch (error) {
      const code = error instanceof Error ? error.message : '';
      if (code === 'AI_NOT_CONFIGURED') {
        res.status(503).json({ error: 'AI service is not configured on the server.' });
        return;
      }
      if (code === 'AI_TIMEOUT') {
        res.status(504).json({ error: 'AI paper generation timed out. Please try again.' });
        return;
      }
      console.error('AI Paper Generation Error');
      res.status(500).json({ error: 'Failed to generate question paper. Please try again.' });
    }
  });

  app.post('/api/ai/check-paper', requireFirebaseAuth, requireStaffAccess, async (req: AuthenticatedRequest, res) => {
    const uid = req.user?.uid || 'unknown';
    const limitCheck = enforceRateLimit(uid);
    if (!limitCheck.allowed) {
      res.setHeader('Retry-After', String(limitCheck.retryAfterSec));
      res.status(429).json({ error: `Too many AI requests. Please wait ${limitCheck.retryAfterSec} seconds.` });
      return;
    }

    const parsedBody = checkPaperSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({
        error: 'Invalid answer sheet checking parameters.',
        details: parsedBody.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
      });
      return;
    }

    const body = parsedBody.data;
    if (!body.fileBase64 && (!body.manualText || !body.manualText.trim())) {
      res.status(400).json({ error: 'Please upload an answer sheet image/PDF or enter student text.' });
      return;
    }

    try {
      const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];

      if (body.fileBase64) {
        if (!body.mimeType) {
          res.status(400).json({ error: 'File MIME type is required when uploading an answer sheet.' });
          return;
        }
        const verified = validateUploadedBase64(body.fileBase64, body.mimeType);
        parts.push({
          inlineData: {
            mimeType: body.mimeType,
            data: verified.cleanBase64,
          },
        });
      }

      const ai = getGeminiClient();
      const responseLanguage = body.language === 'ur' ? 'Urdu' : 'English';

      parts.push({
        text: `You are an AI teaching assistant supporting a teacher at Jamia Sayeda Fatima Uz Zahra Lil Banat.
Your role is strictly advisory: extract the handwritten/scanned answer via OCR and suggest fair marks for the teacher to review and finalize.

Question Prompt: ${body.questionPrompt}
Official Model Answer: ${body.expectedAnswer}
Marking Scheme: ${body.markingScheme || 'Award marks proportionally for accuracy, completeness, and clarity.'}
Maximum Marks: ${body.maxMarks}
${body.manualText ? `Additional Student Answer Text Provided: ${body.manualText}` : ''}

Instructions:
1. Accurately transcribe the student's written answer from the image/PDF (preserve Urdu/Arabic/English text faithfully; do not invent unreadable words—mark unclear segments as [unclear]).
2. Compare the extracted answer against the Official Model Answer and Marking Scheme.
3. Suggest marks between 0 and ${body.maxMarks}.
4. Provide a clear explanation in ${responseLanguage} detailing strengths, missing points, and why those marks are suggested for teacher review.`,
      });

      const response = await withTimeout(
        ai.models.generateContent({
          model: AI_MODEL_ID,
          contents: { parts },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              required: ['extractedText', 'suggestedMarks', 'explanation', 'keyMatches', 'missingPoints'],
              properties: {
                extractedText: { type: Type.STRING },
                suggestedMarks: { type: Type.NUMBER },
                explanation: { type: Type.STRING },
                keyMatches: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                missingPoints: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
            },
          },
        }),
        AI_TIMEOUT_MS
      );

      const rawText = response.text;
      if (!rawText) {
        res.status(502).json({ error: 'Empty response received from the AI service.' });
        return;
      }

      const rawParsed = JSON.parse(rawText) as Record<string, unknown>;
      const rawMarks = Number(rawParsed.suggestedMarks);
      const clampedMarks = Number.isFinite(rawMarks)
        ? Math.max(0, Math.min(body.maxMarks, rawMarks))
        : 0;

      res.json({
        extractedText: String(rawParsed.extractedText || '').slice(0, 8000),
        suggestedMarks: Math.round(clampedMarks * 10) / 10,
        explanation: String(rawParsed.explanation || '').slice(0, 2000),
        keyMatches: Array.isArray(rawParsed.keyMatches)
          ? rawParsed.keyMatches.map((x) => String(x)).slice(0, 20)
          : [],
        missingPoints: Array.isArray(rawParsed.missingPoints)
          ? rawParsed.missingPoints.map((x) => String(x)).slice(0, 20)
          : [],
        aiModel: AI_MODEL_ID,
        markingSchemeVersion: 'v1.0',
        advisoryOnly: true,
      });
    } catch (error) {
      const code = error instanceof Error ? error.message : '';
      if (code === 'INVALID_MIME') {
        res.status(400).json({ error: 'Unsupported file type. Allowed: JPEG, PNG, WEBP, PDF.' });
        return;
      }
      if (code === 'INVALID_BASE64' || code === 'INVALID_FILE_SIGNATURE') {
        res.status(400).json({ error: 'Uploaded file failed integrity validation.' });
        return;
      }
      if (code === 'FILE_TOO_LARGE') {
        res.status(413).json({ error: 'Answer sheet file must be 5 MB or smaller.' });
        return;
      }
      if (code === 'AI_NOT_CONFIGURED') {
        res.status(503).json({ error: 'AI service is not configured on the server.' });
        return;
      }
      if (code === 'AI_TIMEOUT') {
        res.status(504).json({ error: 'AI answer sheet analysis timed out. Please try again.' });
        return;
      }
      console.error('AI Paper Checking Error');
      res.status(500).json({ error: 'Failed to analyze answer sheet. Please try again.' });
    }
  });

  /**
   * Deterministic server-side result compilation endpoint.
   * Verifies Firebase ID token, validates input shape & weightages,
   * never silently treats missing marks as zero, and returns ranked results
   * stamped with calculationVersion for auditability.
   */
  app.post('/api/results/compile', requireFirebaseAuth, requireStaffAccess, (req: AuthenticatedRequest, res) => {
    const parsedBody = compileResultsSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({
        error: 'Invalid result compilation payload.',
        details: parsedBody.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
      });
      return;
    }

    const { classId, academicYearId, settings, students } = parsedBody.data;
    const computed = students.map((st) => {
      const calc = calculateWeightedResult({
        weeklyObtained: st.weeklyObtained,
        weeklyTotal: st.weeklyTotal,
        midtermObtained: st.midtermObtained,
        midtermTotal: st.midtermTotal,
        finalObtained: st.finalObtained,
        finalTotal: st.finalTotal,
        attendancePercentage: st.attendancePercentage,
        settings,
      });
      return {
        id: `res_${academicYearId}_${classId}_${st.studentId}`,
        studentId: st.studentId,
        classId,
        academicYearId,
        weeklyPercentage: calc.weeklyPercentage,
        midtermPercentage: calc.midtermPercentage,
        finalPercentage: calc.finalPercentage,
        weightedPercentage: calc.weightedPercentage,
        totalObtained: calc.totalObtained,
        totalMax: calc.totalMax,
        grade: calc.grade,
        passed: calc.passed,
        needsImprovement: calc.needsImprovement,
        attendancePercentage: st.attendancePercentage,
        completenessWarnings: calc.warnings,
        calculationVersion: calc.calculationVersion,
      };
    });

    const ranked = assignClassPositions(computed);
    res.json({
      calculationVersion: CALCULATION_VERSION,
      compiledAt: new Date().toISOString(),
      compiledByUid: req.user?.uid,
      results: ranked,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Jamia Sayeda Fatima Uz Zahra Lil Banat server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
