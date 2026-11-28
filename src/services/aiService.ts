import { SUPPORTED_LANGUAGE_CODES } from '../data/languages';
import {
  ConversationStyle,
  DifficultyLevel,
  LanguageCode,
  Lesson,
  LessonVoiceAction,
  PageId,
  Quiz,
  SubjectCategory,
  VoiceCommandAction,
} from '../types';
import { auth } from './firebase';

export class ClientAiError extends Error {
  code: string;
  status: number;
  retryAfterSeconds?: number;
  quotaScope?: string;

  constructor(
    message: string,
    code = 'AI_ERROR',
    status = 500,
    options?: { retryAfterSeconds?: number; quotaScope?: string }
  ) {
    super(message);
    this.code = code;
    this.status = status;
    this.retryAfterSeconds = options?.retryAfterSeconds;
    this.quotaScope = options?.quotaScope;
  }
}

const DEFAULT_TIMEOUT_MS = 38_000;

async function getAuthHeaders(forceRefresh = false): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const token = await currentUser.getIdToken(forceRefresh);
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Let the backend return 401 cleanly if token retrieval fails
    }
  }
  return headers;
}

async function postJsonWithStatus<T>(
  url: string,
  body: Record<string, unknown>,
  signal?: AbortSignal,
  requestId?: string,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<{ data: T; status: number }> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

  const forwardAbort = () => controller.abort();
  signal?.addEventListener('abort', forwardAbort);

  const executeFetch = async (forceRefresh: boolean) => {
    const headers = await getAuthHeaders(forceRefresh);
    if (requestId) {
      headers['X-Request-Id'] = requestId;
    }
    return fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  };

  try {
    let res = await executeFetch(false);

    // If token expired, refresh once and retry before surfacing 401
    if (res.status === 401 && auth.currentUser) {
      res = await executeFetch(true);
    }

    let data: Record<string, unknown> = {};
    try {
      data = (await res.json()) as Record<string, unknown>;
    } catch {
      // Non-JSON response
    }

    if (!res.ok) {
      const message =
        typeof data.error === 'string'
          ? data.error
          : res.status === 401
          ? 'Your sign-in session expired. Please sign in with Google again.'
          : 'The AI service could not complete this request. Please try again.';
      const code =
        typeof data.code === 'string'
          ? data.code
          : res.status === 401
          ? 'UNAUTHORIZED'
          : 'UPSTREAM_ERROR';
      const headerRetryAfter = res.headers?.get?.('retry-after');
      const parsedHeaderRetry =
        headerRetryAfter && /^\d+$/.test(headerRetryAfter.trim())
          ? Number(headerRetryAfter.trim())
          : undefined;
      const retryAfterSeconds =
        typeof data.retryAfterSeconds === 'number' && data.retryAfterSeconds > 0
          ? data.retryAfterSeconds
          : parsedHeaderRetry;
      const quotaScope = typeof data.quotaScope === 'string' ? data.quotaScope : undefined;
      throw new ClientAiError(message, code, res.status, {
        retryAfterSeconds,
        quotaScope,
      });
    }

    return { data: data as T, status: res.status };
  } catch (err) {
    if (err instanceof ClientAiError) throw err;
    const isAbort =
      (err instanceof DOMException && err.name === 'AbortError') ||
      (typeof err === 'object' && err !== null && (err as { name?: unknown }).name === 'AbortError');
    if (isAbort) {
      throw new ClientAiError(
        signal?.aborted
          ? 'Request was cancelled.'
          : 'The AI request took too long. Please try again.',
        signal?.aborted ? 'CANCELLED' : 'TIMEOUT',
        408
      );
    }
    throw new ClientAiError(
      'Unable to connect to the Speak2Learn server. Please check your internet connection.',
      'NETWORK_ERROR',
      0
    );
  } finally {
    window.clearTimeout(timeout);
    signal?.removeEventListener('abort', forwardAbort);
  }
}

async function postJson<T>(
  url: string,
  body: Record<string, unknown>,
  signal?: AbortSignal,
  requestId?: string,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<T> {
  const { data } = await postJsonWithStatus<T>(url, body, signal, requestId, timeoutMs);
  return data;
}

export interface AiStatusResponse {
  configured: boolean;
  authRequired?: boolean;
  supportedLanguages: LanguageCode[];
}

export interface GeneratedLessonResponse {
  lesson: {
    title: string;
    subject: SubjectCategory;
    topic: string;
    difficulty: DifficultyLevel;
    estimatedMinutes: number;
    objectives: string[];
    summary: string;
    beginnerExplanation: string;
    detailedExplanation: string[];
    stepByStep: string[];
    realWorldExampleTitle: string;
    realWorldExample: string;
    keyPoints: string[];
    keyTerms: { term: string; definition: string }[];
    practiceQuestions: string[];
    followUpSuggestions: string[];
  };
}

export const aiService = {
  async checkStatus(): Promise<AiStatusResponse> {
    try {
      const res = await fetch('/api/ai/status');
      if (!res.ok) return { configured: false, supportedLanguages: SUPPORTED_LANGUAGE_CODES };
      return (await res.json()) as AiStatusResponse;
    } catch {
      return { configured: false, supportedLanguages: SUPPORTED_LANGUAGE_CODES };
    }
  },

  async askTutor(params: {
    prompt: string;
    language: LanguageCode;
    conversationStyle?: ConversationStyle;
    targetLearningLanguage?: LanguageCode | null;
    subject: SubjectCategory;
    learnerName?: string;
    gradeLevel?: string;
    lessonContext?: string;
    learningGoals?: string[];
    interests?: string[];
    history: { role: 'user' | 'assistant'; text: string }[];
    signal?: AbortSignal;
  }): Promise<{
    reply: string;
    responseLanguage: LanguageCode;
    responseStyle: ConversationStyle;
    detectedTargetLanguage?: LanguageCode | null;
    switchedLanguage?: LanguageCode | null;
  }> {
    const data = await postJson<{
      reply?: string;
      responseLanguage?: LanguageCode;
      responseStyle?: ConversationStyle;
      detectedTargetLanguage?: LanguageCode | null;
      switchedLanguage?: LanguageCode | null;
    }>(
      '/api/ai/tutor',
      {
        prompt: params.prompt,
        language: params.language,
        conversationStyle: params.conversationStyle ?? 'auto',
        targetLearningLanguage: params.targetLearningLanguage ?? undefined,
        subject: params.subject,
        learnerName: params.learnerName,
        gradeLevel: params.gradeLevel,
        lessonContext: params.lessonContext,
        learningGoals: params.learningGoals,
        interests: params.interests,
        history: params.history,
      },
      params.signal
    );

    const reply = typeof data?.reply === 'string' ? data.reply.trim() : '';
    if (!reply) {
      throw new ClientAiError(
        'The AI assistant returned an empty response. Please try again.',
        'EMPTY_RESPONSE',
        502
      );
    }

    return {
      reply,
      responseLanguage: data?.responseLanguage ?? params.language,
      responseStyle: data?.responseStyle === 'thanglish' ? 'thanglish' : 'auto',
      detectedTargetLanguage: data?.detectedTargetLanguage ?? null,
      switchedLanguage: data?.switchedLanguage ?? null,
    };
  },

  async askTutorStream(
    params: {
      prompt: string;
      language: LanguageCode;
      conversationStyle?: ConversationStyle;
      targetLearningLanguage?: LanguageCode | null;
      subject: SubjectCategory;
      learnerName?: string;
      gradeLevel?: string;
      lessonContext?: string;
      learningGoals?: string[];
      interests?: string[];
      history: { role: 'user' | 'assistant'; text: string }[];
      requestId?: string;
      signal?: AbortSignal;
    },
    handlers: {
      onMeta?: (meta: {
        responseLanguage: LanguageCode;
        responseStyle: ConversationStyle;
        detectedTargetLanguage?: LanguageCode | null;
        switchedLanguage?: LanguageCode | null;
      }) => void;
      onChunk: (deltaText: string) => void;
    }
  ): Promise<{
    reply: string;
    responseLanguage: LanguageCode;
    responseStyle: ConversationStyle;
    detectedTargetLanguage?: LanguageCode | null;
    switchedLanguage?: LanguageCode | null;
  }> {
    const controller = new AbortController();
    let timedOut = false;
    let timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, DEFAULT_TIMEOUT_MS);

    const resetInactivityTimeout = () => {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, DEFAULT_TIMEOUT_MS);
    };

    const forwardAbort = () => controller.abort();
    params.signal?.addEventListener('abort', forwardAbort);

    const requestBody = JSON.stringify({
      prompt: params.prompt,
      language: params.language,
      conversationStyle: params.conversationStyle ?? 'auto',
      targetLearningLanguage: params.targetLearningLanguage ?? undefined,
      subject: params.subject,
      learnerName: params.learnerName,
      gradeLevel: params.gradeLevel,
      lessonContext: params.lessonContext,
      learningGoals: params.learningGoals,
      interests: params.interests,
      history: params.history,
    });

    const executeFetch = async (forceRefresh: boolean) => {
      const headers = await getAuthHeaders(forceRefresh);
      if (params.requestId) {
        headers['X-Request-Id'] = params.requestId;
      }
      return fetch('/api/ai/tutor/stream', {
        method: 'POST',
        headers: { ...headers, Accept: 'text/event-stream' },
        body: requestBody,
        signal: controller.signal,
      });
    };

    try {
      let res = await executeFetch(false);
      if (res.status === 401 && auth.currentUser) {
        res = await executeFetch(true);
      }

      if (!res.ok) {
        let errData: Record<string, unknown> = {};
        try {
          errData = (await res.json()) as Record<string, unknown>;
        } catch {
          // Non-JSON error body
        }
        const message =
          typeof errData.error === 'string'
            ? errData.error
            : res.status === 401
            ? 'Your sign-in session expired. Please sign in with Google again.'
            : 'The AI service could not complete this request. Please try again.';
        const code =
          typeof errData.code === 'string'
            ? errData.code
            : res.status === 401
            ? 'UNAUTHORIZED'
            : 'UPSTREAM_ERROR';
        const retryAfterSeconds =
          typeof errData.retryAfterSeconds === 'number' ? errData.retryAfterSeconds : undefined;
        const quotaScope = typeof errData.quotaScope === 'string' ? errData.quotaScope : undefined;
        throw new ClientAiError(message, code, res.status, {
          retryAfterSeconds,
          quotaScope,
        });
      }

      if (!res.body) {
        // Fallback for environments without ReadableStream support
        return await this.askTutor(params);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = '';
      let accumulated = '';
      let finalMeta: {
        responseLanguage: LanguageCode;
        responseStyle: ConversationStyle;
        detectedTargetLanguage?: LanguageCode | null;
        switchedLanguage?: LanguageCode | null;
      } = {
        responseLanguage: params.language,
        responseStyle: params.conversationStyle === 'thanglish' ? 'thanglish' : 'auto',
        detectedTargetLanguage: params.targetLearningLanguage ?? null,
        switchedLanguage: null,
      };
      const streamState: {
        doneResult: {
          reply: string;
          responseLanguage: LanguageCode;
          responseStyle: ConversationStyle;
          detectedTargetLanguage?: LanguageCode | null;
          switchedLanguage?: LanguageCode | null;
        } | null;
      } = { doneResult: null };

      const processEventBlock = (rawBlock: string) => {
        const lines = rawBlock.split(/\r?\n/);
        let eventName = 'message';
        const dataLines: string[] = [];
        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).trim());
          }
        }
        if (dataLines.length === 0) return;

        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(dataLines.join('\n')) as Record<string, unknown>;
        } catch {
          return;
        }

        if (eventName === 'meta') {
          finalMeta = {
            responseLanguage: (parsed.responseLanguage as LanguageCode) ?? params.language,
            responseStyle: parsed.responseStyle === 'thanglish' ? 'thanglish' : 'auto',
            detectedTargetLanguage: (parsed.detectedTargetLanguage as LanguageCode | null) ?? null,
            switchedLanguage: (parsed.switchedLanguage as LanguageCode | null) ?? null,
          };
          handlers.onMeta?.(finalMeta);
        } else if (eventName === 'chunk') {
          const text = typeof parsed.text === 'string' ? parsed.text : '';
          if (text) {
            accumulated += text;
            handlers.onChunk(text);
          }
        } else if (eventName === 'done') {
          const reply =
            typeof parsed.reply === 'string' && parsed.reply.trim()
              ? parsed.reply.trim()
              : accumulated.trim();
          streamState.doneResult = {
            reply,
            responseLanguage: (parsed.responseLanguage as LanguageCode) ?? finalMeta.responseLanguage,
            responseStyle: parsed.responseStyle === 'thanglish' ? 'thanglish' : finalMeta.responseStyle,
            detectedTargetLanguage:
              (parsed.detectedTargetLanguage as LanguageCode | null) ?? finalMeta.detectedTargetLanguage,
            switchedLanguage:
              (parsed.switchedLanguage as LanguageCode | null) ?? finalMeta.switchedLanguage,
          };
        } else if (eventName === 'error') {
          const msg =
            typeof parsed.error === 'string'
              ? parsed.error
              : 'The AI assistant encountered an error. Please try again.';
          const code = typeof parsed.code === 'string' ? parsed.code : 'UPSTREAM_ERROR';
          const status = typeof parsed.status === 'number' ? parsed.status : 502;
          throw new ClientAiError(msg, code, status);
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        resetInactivityTimeout();
        sseBuffer += decoder.decode(value, { stream: true });

        let boundaryIdx = sseBuffer.indexOf('\n\n');
        while (boundaryIdx !== -1) {
          const block = sseBuffer.slice(0, boundaryIdx).trim();
          sseBuffer = sseBuffer.slice(boundaryIdx + 2);
          if (block) {
            processEventBlock(block);
          }
          boundaryIdx = sseBuffer.indexOf('\n\n');
        }
      }

      if (sseBuffer.trim()) {
        processEventBlock(sseBuffer.trim());
      }

      const finalReply = (streamState.doneResult?.reply ?? accumulated).trim();
      if (!finalReply) {
        throw new ClientAiError(
          'The AI assistant returned an empty response. Please try again.',
          'EMPTY_RESPONSE',
          502
        );
      }

      return (
        streamState.doneResult ?? {
          reply: finalReply,
          ...finalMeta,
        }
      );
    } catch (err) {
      if (err instanceof ClientAiError) throw err;
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new ClientAiError(
          params.signal?.aborted && !timedOut
            ? 'Request was cancelled.'
            : 'The AI request took too long. Please try again.',
          params.signal?.aborted && !timedOut ? 'CANCELLED' : 'TIMEOUT',
          408
        );
      }
      throw new ClientAiError(
        'Unable to connect to the Speak2Learn server. Please check your internet connection.',
        'NETWORK_ERROR',
        0
      );
    } finally {
      window.clearTimeout(timeoutId);
      params.signal?.removeEventListener('abort', forwardAbort);
    }
  },

  async generateLesson(params: {
    topic: string;
    subject: SubjectCategory;
    language: LanguageCode;
    difficulty?: DifficultyLevel;
    gradeLevel?: string;
    existingLessonId?: string;
    signal?: AbortSignal;
  }): Promise<Lesson> {
    const data = await postJson<GeneratedLessonResponse>(
      '/api/ai/lesson',
      {
        topic: params.topic,
        subject: params.subject,
        language: params.language,
        difficulty: params.difficulty ?? 'Beginner',
        gradeLevel: params.gradeLevel,
      },
      params.signal
    );

    const g = data.lesson;
    const validSubjects: SubjectCategory[] = [
      'Mathematics',
      'Science',
      'Physics',
      'Chemistry',
      'Biology',
      'Computer Science',
      'English',
      'General Knowledge',
    ];
    const subject: SubjectCategory = validSubjects.includes(g.subject)
      ? g.subject
      : params.subject;

    const id =
      params.existingLessonId ||
      `ai-${params.topic
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'topic'}-${Date.now()}`;

    return {
      id,
      title: g.title,
      subject,
      topic: g.topic,
      difficulty: g.difficulty,
      estimatedMinutes: g.estimatedMinutes,
      objectives: g.objectives,
      quizId: `ai-quiz-${id}`,
      isAiGenerated: true,
      content: {
        [params.language]: {
          title: g.title,
          summary: g.summary,
          beginnerExplanation: g.beginnerExplanation,
          explanation: g.detailedExplanation,
          stepByStep: g.stepByStep,
          realWorldExampleTitle: g.realWorldExampleTitle,
          realWorldExample: g.realWorldExample,
          keyPoints: g.keyPoints,
          keyTerms: g.keyTerms,
          practiceQuestions: g.practiceQuestions,
          followUpSuggestions: g.followUpSuggestions,
        },
      },
    };
  },

  async transformLesson(params: {
    lessonTitle: string;
    subject: SubjectCategory;
    currentContent: string;
    action: Exclude<LessonVoiceAction, 'read-aloud'>;
    language: LanguageCode;
    signal?: AbortSignal;
  }): Promise<{ heading: string; text: string }> {
    return postJson<{ heading: string; text: string }>(
      '/api/ai/lesson/transform',
      {
        lessonTitle: params.lessonTitle,
        subject: params.subject,
        currentContent: params.currentContent,
        action: params.action,
        language: params.language,
      },
      params.signal
    );
  },

  async generateQuiz(params: {
    topic: string;
    subject: SubjectCategory;
    difficulty: DifficultyLevel;
    language: LanguageCode;
    questionCount?: number;
    lessonId?: string;
    lessonSummary?: string;
    signal?: AbortSignal;
  }): Promise<Quiz> {
    const data = await postJson<{
      quiz: {
        title: string;
        subject: SubjectCategory;
        topic: string;
        difficulty: DifficultyLevel;
        estimatedMinutes: number;
        questions: Quiz['questions'];
      };
    }>(
      '/api/ai/quiz',
      {
        topic: params.topic,
        subject: params.subject,
        difficulty: params.difficulty,
        language: params.language,
        questionCount: params.questionCount ?? 4,
        lessonSummary: params.lessonSummary,
      },
      params.signal
    );

    const q = data.quiz;
    return {
      id: `ai-quiz-${Date.now()}`,
      title: q.title,
      subject: params.subject,
      topic: q.topic || params.topic,
      difficulty: q.difficulty || params.difficulty,
      lessonId: params.lessonId,
      language: params.language,
      estimatedMinutes: q.estimatedMinutes,
      isAiGenerated: true,
      questions: q.questions,
    };
  },

  async getQuizRecommendation(params: {
    topic: string;
    subject: SubjectCategory;
    score: number;
    total: number;
    missedPrompts: string[];
    language: LanguageCode;
  }): Promise<string> {
    const data = await postJson<{ recommendation: string }>(
      '/api/ai/quiz/recommendation',
      {
        topic: params.topic,
        subject: params.subject,
        score: params.score,
        total: params.total,
        missedPrompts: params.missedPrompts,
        language: params.language,
      }
    );
    return data.recommendation;
  },

  async interpretIntent(params: {
    transcript: string;
    currentPage: PageId;
    language: LanguageCode;
    availableLessonTitles: string[];
    recentContext?: string;
    signal?: AbortSignal;
  }): Promise<VoiceCommandAction> {
    const data = await postJson<{ intent?: Partial<VoiceCommandAction> }>(
      '/api/ai/intent',
      {
        transcript: params.transcript,
        currentPage: params.currentPage,
        language: params.language,
        availableLessonTitles: params.availableLessonTitles,
        recentContext: params.recentContext,
      },
      params.signal
    );

    const raw = data?.intent;
    if (!raw || typeof raw !== 'object' || typeof raw.type !== 'string') {
      return {
        type: 'ASK_TUTOR',
        targetPage: 'tutor',
        tutorPrompt: params.transcript.trim(),
        confirmationText: 'Let me help you with that.',
      };
    }

    return {
      ...(raw as VoiceCommandAction),
      confirmationText:
        typeof raw.confirmationText === 'string' && raw.confirmationText.trim()
          ? raw.confirmationText.trim()
          : 'Done.',
    };
  },

  async transcribeAudio(params: {
    base64Audio: string;
    mimeType: string;
    language: LanguageCode;
    signal?: AbortSignal;
  }): Promise<string> {
    const data = await postJson<{ transcript: string }>(
      '/api/ai/transcribe',
      {
        base64Audio: params.base64Audio,
        mimeType: params.mimeType,
        language: params.language,
      },
      params.signal
    );
    return data.transcript;
  },

  async synthesizeSpeech(params: {
    text: string;
    language: LanguageCode;
    requestId?: string;
    signal?: AbortSignal;
  }): Promise<{
    base64Wav: string;
    mimeType: string;
    rawMimeType?: string;
    isValidRiffWave?: boolean;
    httpStatus?: number;
    resolvedLanguage?: LanguageCode;
    model?: string;
    tierUsed?: string;
    tiersAttempted?: number;
    byteLength?: number;
    durationMs?: number;
    wavWrapMs?: number;
  }> {
    const { data, status } = await postJsonWithStatus<{
      base64Wav: string;
      mimeType: string;
      rawMimeType?: string;
      isValidRiffWave?: boolean;
      resolvedLanguage?: LanguageCode;
      model?: string;
      tierUsed?: string;
      tiersAttempted?: number;
      byteLength?: number;
      durationMs?: number;
      wavWrapMs?: number;
    }>(
      '/api/ai/tts',
      {
        text: params.text,
        language: params.language,
      },
      params.signal,
      params.requestId,
      45_000
    );
    return {
      ...data,
      httpStatus: status,
    };
  },
};
