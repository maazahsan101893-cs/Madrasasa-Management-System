import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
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

interface BankQuestionInput {
  id: string;
  questionEn: string;
  questionUr?: string;
  questionType: string;
  difficulty: string;
  marks: number;
  options?: string[];
  correctAnswer: string;
  explanation?: string;
}

interface GeneratePaperPayload {
  className: string;
  courseName: string;
  bookName: string;
  chapterTopic: string;
  totalMarks: number;
  durationMinutes: number;
  questionTypes: string[];
  difficulty: string;
  language: 'en' | 'ur';
  questionCount: number;
  bankQuestions: BankQuestionInput[];
}

interface CheckPaperPayload {
  fileBase64?: string;
  mimeType?: string;
  questionPrompt: string;
  expectedAnswer: string;
  markingScheme: string;
  maxMarks: number;
  language: 'en' | 'ur';
  manualText?: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'jamia-fatima-portal' });
  });

  app.post('/api/ai/generate-paper', async (req, res) => {
    try {
      const body = req.body as GeneratePaperPayload;
      if (!body.className || !body.courseName || !body.totalMarks || !body.questionCount) {
        res.status(400).json({ error: 'Missing required paper generation parameters.' });
        return;
      }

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

Primary Source — Saved Question Bank (${body.bankQuestions?.length || 0} available items):
${JSON.stringify(body.bankQuestions || [], null, 2)}

STRICT RULES:
1. Prioritize selecting questions from the Saved Question Bank first whenever they match the requested types, difficulty, and topic.
2. Only generate supplementary questions if the Question Bank does not have enough matching items to reach ${body.questionCount} questions or ${body.totalMarks} marks.
3. Never invent facts, Hadith citations, Quranic verse numbers, or juristic rulings. Stay strictly within the provided book and chapter/topic scope.
4. Avoid any duplicate or near-duplicate questions.
5. The sum of marks across all returned questions MUST equal EXACTLY ${body.totalMarks}.
6. Every question must include a clear model answer (correctAnswer) and brief marking rubric/explanation for the teacher's Answer Key PDF.
7. If language is Urdu, write questionText, options (if MCQ), correctAnswer, and explanation in clean, accurate Urdu script.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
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
      });

      const rawText = response.text;
      if (!rawText) {
        res.status(502).json({ error: 'Empty response received from Gemini API.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
        res.status(502).json({ error: 'AI returned a paper without questions. Please try again.' });
        return;
      }
      res.json(parsed);
    } catch (error) {
      console.error('AI Paper Generation Error:', error);
      const message = error instanceof Error ? error.message : 'Failed to generate question paper.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/check-paper', async (req, res) => {
    try {
      const body = req.body as CheckPaperPayload;
      if (!body.questionPrompt || !body.expectedAnswer || !body.maxMarks) {
        res.status(400).json({ error: 'Missing required question prompt, expected answer, or maxMarks.' });
        return;
      }
      if (!body.fileBase64 && !body.manualText) {
        res.status(400).json({ error: 'Please upload an answer sheet image/PDF or enter student text.' });
        return;
      }

      const ai = getGeminiClient();
      const responseLanguage = body.language === 'ur' ? 'Urdu' : 'English';

      const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];

      if (body.fileBase64 && body.mimeType) {
        const cleanBase64 = body.fileBase64.includes(',')
          ? body.fileBase64.split(',')[1]
          : body.fileBase64;
        parts.push({
          inlineData: {
            mimeType: body.mimeType,
            data: cleanBase64,
          },
        });
      }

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

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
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
      });

      const rawText = response.text;
      if (!rawText) {
        res.status(502).json({ error: 'Empty response received from Gemini API.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      const clampedMarks = Math.max(0, Math.min(body.maxMarks, Number(parsed.suggestedMarks ?? 0)));
      res.json({
        ...parsed,
        suggestedMarks: Math.round(clampedMarks * 10) / 10,
      });
    } catch (error) {
      console.error('AI Paper Checking Error:', error);
      const message = error instanceof Error ? error.message : 'Failed to analyze answer sheet.';
      res.status(500).json({ error: message });
    }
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
