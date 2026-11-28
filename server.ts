import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  AiServiceError,
  type ServerLanguageCode,
  type TutorRequestParams,
  generateQuizRecommendations,
  generateStructuredLesson,
  generateStructuredQuiz,
  generateTutorReply,
  interpretVoiceIntent,
  isGeminiConfigured,
  streamTutorReply,
  synthesizeSpeechAudio,
  transcribeAudioBuffer,
  transformLessonExplanation,
} from './server/geminiService.ts';

import {
  SUPPORTED_LANGUAGE_CODES,
  isSupportedLanguageCode,
} from './shared/languages.ts';
import { requireFirebaseAuth } from './server/authMiddleware.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/webm;codecs=opus',
  'audio/ogg',
  'audio/ogg;codecs=opus',
  'audio/mp4',
  'audio/wav',
  'audio/mpeg',
]);

function parseLanguage(val: unknown): ServerLanguageCode {
  if (isSupportedLanguageCode(val)) {
    return val;
  }
  return 'en';
}

function parseOptionalLanguage(val: unknown): ServerLanguageCode | null {
  if (isSupportedLanguageCode(val)) {
    return val;
  }
  return null;
}

function sendError(res: Response, err: unknown) {
  if (err instanceof AiServiceError) {
    if (typeof err.retryAfterSeconds === 'number' && err.retryAfterSeconds > 0) {
      res.setHeader('Retry-After', String(err.retryAfterSeconds));
    }
    return res.status(err.status).json({
      error: err.message,
      code: err.code,
      ...(typeof err.retryAfterSeconds === 'number'
        ? { retryAfterSeconds: err.retryAfterSeconds }
        : {}),
      ...(err.quotaScope ? { quotaScope: err.quotaScope } : {}),
    });
  }
  return res.status(500).json({
    error: 'An unexpected server error occurred. Please try again.',
    code: 'SERVER_ERROR',
  });
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '12mb' }));

  // Lightweight sliding-window per-IP rate limiter for AI POST endpoints
  const RATE_LIMIT_WINDOW_MS = 60_000;
  const RATE_LIMIT_MAX_REQUESTS = 120;
  const rateBuckets = new Map<string, number[]>();

  const aiRateLimiter = (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'POST') return next();
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const windowStart = now - RATE_LIMIT_WINDOW_MS;
    const timestamps = (rateBuckets.get(clientIp) ?? []).filter((ts) => ts > windowStart);

    if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
      const oldest = timestamps[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
        code: 'RATE_LIMIT',
        retryAfterSeconds: retryAfterSec,
      });
    }

    timestamps.push(now);
    rateBuckets.set(clientIp, timestamps);
    // Keep memory bounded if many unique IPs hit the server
    if (rateBuckets.size > 2000) {
      for (const [ip, list] of rateBuckets.entries()) {
        if (list.every((ts) => ts <= windowStart)) {
          rateBuckets.delete(ip);
        }
      }
    }
    return next();
  };

  app.use('/api/ai', aiRateLimiter);

  const buildHealthPayload = () => ({
    ok: true,
    configured: isGeminiConfigured(),
    authRequired: true,
    demoModeSupported: true,
    supportedLanguages: SUPPORTED_LANGUAGE_CODES,
  });

  // 1. Health / Configuration status (never exposes secrets)
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json(buildHealthPayload());
  });

  app.get('/api/ai/status', (_req: Request, res: Response) => {
    res.json(buildHealthPayload());
  });

  const parseTutorRequestBody = (
    body: Record<string, unknown> | undefined
  ): { params?: TutorRequestParams; error?: string } => {
    const {
      prompt,
      language,
      conversationStyle,
      targetLearningLanguage,
      subject,
      learnerName,
      gradeLevel,
      lessonContext,
      learningGoals,
      interests,
      history,
    } = body ?? {};

    if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 4000) {
      return { error: 'Please provide a valid message (1-4000 characters).' };
    }

    const safeHistory = Array.isArray(history)
      ? history
          .filter(
            (m): m is { role: 'user' | 'assistant'; text: string } =>
              Boolean(m) &&
              (m.role === 'user' || m.role === 'assistant') &&
              typeof m.text === 'string' &&
              m.text.trim().length > 0 &&
              m.text.length <= 4000
          )
          .slice(-20)
      : [];

    const safeStyle = conversationStyle === 'thanglish' ? 'thanglish' : 'auto';
    const safeGoals = Array.isArray(learningGoals)
      ? learningGoals
          .filter((g): g is string => typeof g === 'string' && g.trim().length > 0)
          .map((g) => g.trim().slice(0, 80))
          .slice(0, 10)
      : undefined;
    const safeInterests = Array.isArray(interests)
      ? interests
          .filter((i): i is string => typeof i === 'string' && i.trim().length > 0)
          .map((i) => i.trim().slice(0, 60))
          .slice(0, 12)
      : undefined;

    return {
      params: {
        prompt: prompt.trim(),
        language: parseLanguage(language),
        conversationStyle: safeStyle,
        targetLearningLanguage: parseOptionalLanguage(targetLearningLanguage),
        subject: typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 80) : undefined,
        learnerName:
          typeof learnerName === 'string' && learnerName.trim()
            ? learnerName.trim().slice(0, 80)
            : undefined,
        gradeLevel: typeof gradeLevel === 'string' ? gradeLevel.slice(0, 80) : undefined,
        lessonContext: typeof lessonContext === 'string' ? lessonContext.slice(0, 500) : undefined,
        learningGoals: safeGoals,
        interests: safeInterests,
        history: safeHistory,
      },
    };
  };

  // 2. Conversational AI Assistant & Tutor (requires valid Firebase ID token)
  app.post('/api/ai/tutor', requireFirebaseAuth, async (req: Request, res: Response) => {
    try {
      const parsed = parseTutorRequestBody(req.body as Record<string, unknown> | undefined);
      if (!parsed.params) {
        return res.status(400).json({ error: parsed.error, code: 'BAD_REQUEST' });
      }
      const result = await generateTutorReply(parsed.params);
      return res.json(result);
    } catch (err) {
      return sendError(res, err);
    }
  });

  // 2b. Streaming Conversational AI Assistant & Tutor (SSE, requires valid Firebase ID token)
  app.post('/api/ai/tutor/stream', requireFirebaseAuth, async (req: Request, res: Response) => {
    const parsed = parseTutorRequestBody(req.body as Record<string, unknown> | undefined);
    if (!parsed.params) {
      return res.status(400).json({ error: parsed.error, code: 'BAD_REQUEST' });
    }

    req.socket?.setNoDelay?.(true);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const abortController = new AbortController();
    let closed = false;
    req.on('close', () => {
      closed = true;
      abortController.abort();
    });

    const writeEvent = (event: string, payload: unknown) => {
      if (closed || res.writableEnded) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const result = await streamTutorReply(
        parsed.params,
        {
          onMeta: (meta) => writeEvent('meta', meta),
          onChunk: (text) => writeEvent('chunk', { text }),
        },
        abortController.signal
      );
      writeEvent('done', result);
    } catch (err) {
      if (!closed) {
        const errorPayload =
          err instanceof AiServiceError
            ? { error: err.message, code: err.code, status: err.status }
            : {
                error: 'An unexpected server error occurred. Please try again.',
                code: 'SERVER_ERROR',
                status: 500,
              };
        writeEvent('error', errorPayload);
      }
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // 3. Dynamic Structured Lesson Generation
  app.post('/api/ai/lesson', requireFirebaseAuth, async (req: Request, res: Response) => {
    try {
      const { topic, subject, language, difficulty, gradeLevel } = req.body ?? {};
      if (typeof topic !== 'string' || !topic.trim() || topic.length > 200) {
        return res.status(400).json({ error: 'Please provide a valid lesson topic.', code: 'BAD_REQUEST' });
      }
      const safeDifficulty =
        difficulty === 'Beginner' || difficulty === 'Intermediate' || difficulty === 'Advanced'
          ? difficulty
          : 'Beginner';

      const lesson = await generateStructuredLesson({
        topic: topic.trim(),
        subject: typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 80) : 'Science',
        language: parseLanguage(language),
        difficulty: safeDifficulty,
        gradeLevel: typeof gradeLevel === 'string' ? gradeLevel.slice(0, 80) : undefined,
      });

      return res.json({ lesson });
    } catch (err) {
      return sendError(res, err);
    }
  });

  // 4. Lesson Transformation (Simplify / Explain Differently / Examples / Summarize)
  app.post('/api/ai/lesson/transform', requireFirebaseAuth, async (req: Request, res: Response) => {
    try {
      const { lessonTitle, subject, currentContent, action, language } = req.body ?? {};
      const validActions = new Set(['simplify', 'explain-differently', 'more-examples', 'summarize']);
      if (
        typeof lessonTitle !== 'string' ||
        !lessonTitle.trim() ||
        typeof action !== 'string' ||
        !validActions.has(action)
      ) {
        return res.status(400).json({ error: 'Invalid lesson action request.', code: 'BAD_REQUEST' });
      }

      const result = await transformLessonExplanation({
        lessonTitle: lessonTitle.trim().slice(0, 200),
        subject: typeof subject === 'string' ? subject.slice(0, 80) : 'Science',
        currentContent: typeof currentContent === 'string' ? currentContent.slice(0, 3000) : '',
        action: action as 'simplify' | 'explain-differently' | 'more-examples' | 'summarize',
        language: parseLanguage(language),
      });

      return res.json(result);
    } catch (err) {
      return sendError(res, err);
    }
  });

  // 5. Dynamic AI Quiz Generation
  app.post('/api/ai/quiz', requireFirebaseAuth, async (req: Request, res: Response) => {
    try {
      const { topic, subject, difficulty, language, questionCount, lessonSummary } = req.body ?? {};
      if (typeof topic !== 'string' || !topic.trim() || topic.length > 200) {
        return res.status(400).json({ error: 'Please specify a valid quiz topic.', code: 'BAD_REQUEST' });
      }
      const safeDifficulty =
        difficulty === 'Beginner' || difficulty === 'Intermediate' || difficulty === 'Advanced'
          ? difficulty
          : 'Beginner';

      const quiz = await generateStructuredQuiz({
        topic: topic.trim(),
        subject: typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 80) : 'Science',
        difficulty: safeDifficulty,
        language: parseLanguage(language),
        questionCount: typeof questionCount === 'number' ? questionCount : 4,
        lessonSummary: typeof lessonSummary === 'string' ? lessonSummary.slice(0, 1200) : undefined,
      });

      return res.json({ quiz });
    } catch (err) {
      return sendError(res, err);
    }
  });

  // 6. Personalized Quiz Performance Recommendation
  app.post('/api/ai/quiz/recommendation', requireFirebaseAuth, async (req: Request, res: Response) => {
    try {
      const { topic, subject, score, total, missedPrompts, language } = req.body ?? {};
      if (typeof topic !== 'string' || typeof score !== 'number' || typeof total !== 'number') {
        return res.status(400).json({ error: 'Invalid quiz score payload.', code: 'BAD_REQUEST' });
      }
      const safeMissed = Array.isArray(missedPrompts)
        ? missedPrompts.filter((p): p is string => typeof p === 'string').slice(0, 6)
        : [];

      const result = await generateQuizRecommendations({
        topic: topic.slice(0, 200),
        subject: typeof subject === 'string' ? subject.slice(0, 80) : 'Science',
        score,
        total,
        missedPrompts: safeMissed,
        language: parseLanguage(language),
      });

      return res.json(result);
    } catch (err) {
      return sendError(res, err);
    }
  });

  // 7. Voice & Natural Language Command Intent Interpretation
  app.post('/api/ai/intent', requireFirebaseAuth, async (req: Request, res: Response) => {
    try {
      const { transcript, currentPage, language, availableLessonTitles, recentContext } = req.body ?? {};
      if (typeof transcript !== 'string' || !transcript.trim() || transcript.length > 1000) {
        return res.status(400).json({ error: 'Invalid voice transcript.', code: 'BAD_REQUEST' });
      }
      const titles = Array.isArray(availableLessonTitles)
        ? availableLessonTitles.filter((t): t is string => typeof t === 'string').slice(0, 30)
        : [];

      const intent = await interpretVoiceIntent({
        transcript: transcript.trim(),
        currentPage: typeof currentPage === 'string' ? currentPage.slice(0, 40) : 'dashboard',
        language: parseLanguage(language),
        availableLessonTitles: titles,
        recentContext: typeof recentContext === 'string' ? recentContext.slice(0, 600) : undefined,
      });

      return res.json({ intent });
    } catch (err) {
      return sendError(res, err);
    }
  });

  // 8. Audio Transcription Fallback (Gemini 3.5 Transcribe)
  app.post('/api/ai/transcribe', requireFirebaseAuth, async (req: Request, res: Response) => {
    try {
      const { base64Audio, mimeType, language } = req.body ?? {};
      if (
        typeof base64Audio !== 'string' ||
        !base64Audio ||
        base64Audio.length > 10_000_000 ||
        typeof mimeType !== 'string'
      ) {
        return res.status(400).json({ error: 'Invalid audio recording payload.', code: 'BAD_REQUEST' });
      }
      const normalizedMime = mimeType.toLowerCase().trim();
      if (!ALLOWED_AUDIO_MIMES.has(normalizedMime)) {
        return res.status(400).json({ error: 'Unsupported audio recording format.', code: 'BAD_REQUEST' });
      }

      const cleanMime = normalizedMime.split(';')[0];
      const result = await transcribeAudioBuffer({
        base64Audio,
        mimeType: cleanMime,
        language: parseLanguage(language),
      });

      return res.json(result);
    } catch (err) {
      return sendError(res, err);
    }
  });

  // 9. Multilingual AI Text-to-Speech (Gemini 3.8 Flash Lite TTS)
  app.post('/api/ai/tts', requireFirebaseAuth, async (req: Request, res: Response) => {
    const abortController = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    });

    try {
      const { text, language } = req.body ?? {};
      if (typeof text !== 'string' || !text.trim() || text.length > 4000) {
        return res.status(400).json({ error: 'Please provide valid text for speech synthesis.', code: 'BAD_REQUEST' });
      }

      const rawReqId = req.header('x-request-id') || '';
      const safeRequestId = rawReqId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || undefined;
      const parsedLang = parseLanguage(language);
      const trimmedText = text.trim();

      console.info('[Speak2Learn TTS Request]', {
        requestId: safeRequestId ?? 'tts-adhoc',
        authenticated: true,
        language: parsedLang,
        textChars: trimmedText.length,
      });

      const result = await synthesizeSpeechAudio({
        text: trimmedText,
        language: parsedLang,
        requestId: safeRequestId,
        signal: abortController.signal,
      });

      if (res.writableEnded) return;
      res.setHeader('X-TTS-Duration-Ms', String(result.durationMs));
      res.setHeader('X-TTS-Model', result.model);
      res.setHeader('X-TTS-Tier', result.tierUsed);
      res.setHeader('X-TTS-Attempts', String(result.tiersAttempted));
      res.setHeader('X-TTS-Mime', result.mimeType);
      res.setHeader('X-TTS-Bytes', String(result.byteLength));
      return res.json(result);
    } catch (err) {
      if (res.writableEnded) return;
      return sendError(res, err);
    }
  });

  // Return clean JSON 404 for unknown API paths instead of falling through to SPA HTML
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({
      error: 'API endpoint not found.',
      code: 'NOT_FOUND',
    });
  });

  // Safe JSON error handler (prevents Express default HTML stack trace leaks on malformed JSON or oversized payloads)
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      return next(err);
    }
    const errObj = err as { type?: string; status?: number };
    if (errObj?.type === 'entity.too.large' || errObj?.status === 413) {
      return res.status(413).json({
        error: 'Request payload is too large.',
        code: 'PAYLOAD_TOO_LARGE',
      });
    }
    if (err instanceof SyntaxError || errObj?.type === 'entity.parse.failed' || errObj?.status === 400) {
      return res.status(400).json({
        error: 'Invalid JSON request body.',
        code: 'BAD_REQUEST',
      });
    }
    if (req.path.startsWith('/api/')) {
      return res.status(500).json({
        error: 'An unexpected server error occurred. Please try again.',
        code: 'SERVER_ERROR',
      });
    }
    return next(err);
  });

  // Mount Vite middleware in development or serve production build
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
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

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Speak2Learn server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
