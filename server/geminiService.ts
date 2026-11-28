import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  type ConversationStyle,
  type LanguageCode,
  SUPPORTED_LANGUAGE_CODES,
  detectConversationalLanguageCue,
  getLanguageOption,
  isSupportedLanguageCode,
  resolveSpeechLanguage,
} from '../shared/languages.ts';
import { getMultilingualVoiceProfile } from '../shared/voiceConfig.ts';

export type ServerLanguageCode = LanguageCode;

export type QuotaScope = 'daily-free-tier' | 'billing-required' | 'rate-limit';

export class AiServiceError extends Error {
  status: number;
  code: string;
  retryAfterSeconds?: number;
  quotaScope?: QuotaScope;

  constructor(
    message: string,
    status = 500,
    code = 'UPSTREAM_ERROR',
    options?: { retryAfterSeconds?: number; quotaScope?: QuotaScope }
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = options?.retryAfterSeconds;
    this.quotaScope = options?.quotaScope;
  }
}

const TEXT_MODEL = 'gemini-4-hydrogen';
const FALLBACK_TEXT_MODEL = 'gemini-3.1-flash-lite';
const TRANSCRIBE_MODEL = 'gemini-3.5-transcribe';
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const FALLBACK_TTS_MODEL = 'gemini-3.8-flash-tts';
const TTS_API_VERSION = 'v1beta';
const REQUEST_TIMEOUT_MS = 22_000;
const FIRST_TOKEN_TIMEOUT_MS = 9_000;
const STREAM_CHUNK_TIMEOUT_MS = 18_000;
const TTS_TIER_TIMEOUT_MS = 22_000;

let cachedClient: GoogleGenAI | null = null;
let cachedTtsClient: GoogleGenAI | null = null;

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key !== 'your_gemini_api_key_here');
}

function getValidatedApiKey(): string {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey === 'your_gemini_api_key_here') {
    throw new AiServiceError(
      'Key not set: GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in your environment to enable live AI responses.',
      503,
      'MISSING_API_KEY'
    );
  }
  return apiKey;
}

function getClient(): GoogleGenAI {
  const apiKey = getValidatedApiKey();
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

/**
 * Dedicated `v1beta` Gemini client for Speech Generation (TTS).
 * `@google/genai` >= 3.x defaults `apiVersion` to `v1`, where `Part.speechMetadata`
 * and `GenerationConfig.speechConfig` do NOT exist (causing HTTP 400 INVALID_ARGUMENT).
 * Official Gemini Developer API `v1beta` supports both fields for `gemini-3.8-*-tts`.
 */
export function createTtsClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    apiVersion: TTS_API_VERSION,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getTtsClient(): GoogleGenAI {
  const apiKey = getValidatedApiKey();
  if (!cachedTtsClient) {
    cachedTtsClient = createTtsClient(apiKey);
  }
  return cachedTtsClient;
}

function languageInstruction(
  lang: ServerLanguageCode,
  targetLearningLanguage?: ServerLanguageCode | null,
  style: ConversationStyle = 'auto'
): string {
  const info = getLanguageOption(lang);
  let baseRule: string;

  if (style === 'thanglish') {
    baseRule = [
      'LANGUAGE STYLE: Respond in natural, warm, conversational Thanglish (Tamil written naturally using English letters, blended with clear English words where natural, e.g., "Naan nalla irukken! Neenga eppadi irukeenga?").',
      'Do NOT reject Thanglish as invalid English and do NOT force Tamil Unicode script unless the user explicitly asks for Tamil script.',
    ].join(' ');
  } else if (lang === 'en') {
    baseRule = [
      'LANGUAGE STYLE: Respond strictly in clear, natural, friendly English.',
      'Do NOT mix in Tamil, Telugu, Hindi, or other languages unless the user explicitly asks for a translation or language lesson.',
    ].join(' ');
  } else {
    baseRule = [
      `STRICT LANGUAGE RULE: Respond STRICTLY in natural, grammatically accurate ${info.name} (${info.nativeLabel}) using proper ${info.scriptName} script.`,
      `Do NOT mix in Tamil, Telugu, Hindi, or any other unrequested language into your ${info.name} response — even if earlier messages in the conversation history used a different language.`,
      'Use clear, everyday conversational phrasing (not stiff or archaic textbook wording).',
      `Only standard technical terms, code identifiers, or scientific symbols (such as variable names, formulas like F = m × a, or CO₂) may appear in Latin script when relevant, and always explain them in ${info.name}.`,
    ].join(' ');
  }

  if (targetLearningLanguage && targetLearningLanguage !== lang) {
    const targetInfo = getLanguageOption(targetLearningLanguage);
    const explainLabel = style === 'thanglish' ? 'natural Thanglish' : `${info.name} (${info.nativeLabel})`;
    return [
      baseRule,
      `DUAL-LANGUAGE LEARNING MODE (KEEP ROLES SEPARATE): Explanation language is ${explainLabel}. Target learning language is ${targetInfo.name} (${targetInfo.nativeLabel}).`,
      `Write all explanations, grammar tips, and encouragement strictly in ${explainLabel}, and show only the target ${targetInfo.name} example words/sentences clearly with brief pronunciation tips where helpful. Never accidentally switch your explanation language away from ${explainLabel}.`,
    ].join(' ');
  }

  return baseRule;
}

export interface ParsedQuotaInfo {
  isQuotaOrRateLimit: boolean;
  isHardQuotaExhausted: boolean;
  quotaScope: QuotaScope;
  retryAfterSeconds?: number;
  quotaId?: string;
  quotaMetric?: string;
}

/**
 * Inspects a raw Gemini SDK/REST error message (and optional HTTP status) to
 * accurately separate per-model daily Free Tier / billing quota exhaustion
 * (`QUOTA_EXHAUSTED`) from short-term per-minute rate limits (`RATE_LIMIT`),
 * and extracts the upstream retry delay when present.
 */
export function parseGeminiQuotaError(
  rawMessage: string,
  statusCode?: number
): ParsedQuotaInfo {
  const lower = rawMessage.toLowerCase();
  const has429Signal =
    statusCode === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('"code":429') ||
    lower.includes('"code": 429') ||
    lower.includes('http 429') ||
    lower.includes('status 429') ||
    lower.includes('quota exceeded') ||
    lower.includes('rate limit') ||
    lower.includes('too many requests');

  if (!has429Signal) {
    return {
      isQuotaOrRateLimit: false,
      isHardQuotaExhausted: false,
      quotaScope: 'rate-limit',
    };
  }

  let retryAfterSeconds: number | undefined;
  const hmsMatch = rawMessage.match(
    /please retry in\s+(?:(\d+)h)?(?:(\d+)m)?(\d+(?:\.\d+)?)s/i
  );
  if (hmsMatch) {
    const hours = hmsMatch[1] ? Number(hmsMatch[1]) : 0;
    const mins = hmsMatch[2] ? Number(hmsMatch[2]) : 0;
    const secs = hmsMatch[3] ? Number(hmsMatch[3]) : 0;
    const total = Math.ceil(hours * 3600 + mins * 60 + secs);
    if (Number.isFinite(total) && total > 0) {
      retryAfterSeconds = total;
    }
  } else {
    const delayMatch = rawMessage.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i);
    if (delayMatch) {
      const secs = Math.ceil(Number(delayMatch[1]));
      if (Number.isFinite(secs) && secs > 0) {
        retryAfterSeconds = secs;
      }
    }
  }

  const quotaIdMatch = rawMessage.match(/"quotaId"\s*:\s*"([^"]+)"/i);
  const quotaMetricMatch = rawMessage.match(/"quotaMetric"\s*:\s*"([^"]+)"/i);
  const quotaId = quotaIdMatch?.[1];
  const quotaMetric = quotaMetricMatch?.[1];

  const isBillingBlocked =
    /\blimit:\s*0\b/i.test(rawMessage) ||
    lower.includes('billing') ||
    lower.includes('free_tier_requests, limit: 0');

  const isDailyFreeTier =
    lower.includes('per day') ||
    lower.includes('perday') ||
    lower.includes('free_tier') ||
    lower.includes('freetier') ||
    (retryAfterSeconds !== undefined && retryAfterSeconds >= 300);

  const quotaScope: QuotaScope = isBillingBlocked
    ? 'billing-required'
    : isDailyFreeTier
    ? 'daily-free-tier'
    : 'rate-limit';

  return {
    isQuotaOrRateLimit: true,
    isHardQuotaExhausted: isBillingBlocked || isDailyFreeTier,
    quotaScope,
    retryAfterSeconds,
    quotaId,
    quotaMetric,
  };
}

function extractHttpStatus(err: unknown): number | undefined {
  if (typeof err !== 'object' || err === null) return undefined;
  const obj = err as { status?: unknown; statusCode?: unknown };
  if (typeof obj.status === 'number') return obj.status;
  if (typeof obj.statusCode === 'number') return obj.statusCode;
  return undefined;
}

export function classifyError(err: unknown): AiServiceError {
  if (err instanceof AiServiceError) return err;
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  const statusCode = extractHttpStatus(err);

  if (lower.includes('timeout') || lower.includes('aborted')) {
    return new AiServiceError(
      'The AI request timed out. Please try again.',
      504,
      'TIMEOUT'
    );
  }
  if (
    statusCode === 401 ||
    statusCode === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('unauthenticated') ||
    lower.includes('"code":403') ||
    lower.includes('"code": 403') ||
    lower.includes('"code":401') ||
    lower.includes('"code": 401')
  ) {
    return new AiServiceError(
      'Gemini API access was denied. Please verify GEMINI_API_KEY in Settings > Secrets.',
      403,
      'AUTH_ERROR'
    );
  }

  const quotaInfo = parseGeminiQuotaError(msg, statusCode);
  if (quotaInfo.isQuotaOrRateLimit) {
    if (quotaInfo.isHardQuotaExhausted) {
      return new AiServiceError(
        quotaInfo.quotaScope === 'billing-required'
          ? 'The configured Gemini API key does not have quota for this AI voice model. Please check Gemini API billing/quota in Settings > Secrets.'
          : 'The Gemini API daily Free Tier quota for this voice model has been reached. Please try again later or upgrade the Gemini API key.',
        429,
        'QUOTA_EXHAUSTED',
        {
          retryAfterSeconds: quotaInfo.retryAfterSeconds,
          quotaScope: quotaInfo.quotaScope,
        }
      );
    }
    return new AiServiceError(
      'The AI service is temporarily rate-limited. Please wait a moment and try again.',
      429,
      'RATE_LIMIT',
      {
        retryAfterSeconds: quotaInfo.retryAfterSeconds,
        quotaScope: 'rate-limit',
      }
    );
  }

  if (
    statusCode === 404 ||
    lower.includes('not_found') ||
    lower.includes('"code":404') ||
    lower.includes('"code": 404') ||
    lower.includes('not supported for generatecontent')
  ) {
    return new AiServiceError(
      'The requested Gemini model is unavailable. Please retry or contact support.',
      404,
      'MODEL_NOT_FOUND'
    );
  }
  if (
    statusCode === 400 ||
    lower.includes('invalid_argument') ||
    lower.includes('invalid json payload') ||
    lower.includes('unknown name') ||
    lower.includes('"code":400') ||
    lower.includes('"code": 400')
  ) {
    console.error('[Speak2Learn AI Error 400]', msg.slice(0, 400));
    return new AiServiceError(
      'The AI request parameters were rejected by the upstream service.',
      400,
      'REQUEST_REJECTED'
    );
  }
  if (
    lower.includes('fetch failed') ||
    lower.includes('enotfound') ||
    lower.includes('econnrefused') ||
    lower.includes('econnreset') ||
    lower.includes('etimedout') ||
    lower.includes('eai_again') ||
    lower.includes('socket hang up')
  ) {
    console.error('[Speak2Learn AI Network Error]', msg.slice(0, 300));
    return new AiServiceError(
      'Unable to reach the Gemini API service right now. Please check your connection and try again.',
      503,
      'NETWORK_ERROR'
    );
  }

  console.error('[Speak2Learn AI Error]', msg.slice(0, 400));

  return new AiServiceError(
    'Unable to reach the AI service right now. Please check your connection and try again.',
    502,
    'UPSTREAM_ERROR'
  );
}

function cleanJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

async function withTimeoutAndRetry<T>(
  fn: (attempt: number) => Promise<T>,
  retries = 2
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const result = await Promise.race<T>([
        fn(attempt),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new AiServiceError('Request timed out.', 504, 'TIMEOUT')),
            REQUEST_TIMEOUT_MS
          )
        ),
      ]);
      return result;
    } catch (err) {
      lastError = err;
      const classified = classifyError(err);
      // Do not retry auth, missing key, bad request, or exhausted daily quota errors
      if (
        classified.status === 400 ||
        classified.status === 403 ||
        classified.status === 503 ||
        classified.code === 'QUOTA_EXHAUSTED'
      ) {
        throw classified;
      }
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
      }
    }
  }
  throw classifyError(lastError);
}

export interface TutorTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface TutorRequestParams {
  prompt: string;
  language: ServerLanguageCode;
  conversationStyle?: ConversationStyle;
  targetLearningLanguage?: ServerLanguageCode | null;
  subject?: string;
  learnerName?: string;
  gradeLevel?: string;
  lessonContext?: string;
  learningGoals?: string[];
  interests?: string[];
  history: TutorTurn[];
}

export interface TutorReplyMeta {
  responseLanguage: ServerLanguageCode;
  responseStyle: ConversationStyle;
  detectedTargetLanguage?: ServerLanguageCode | null;
  switchedLanguage?: ServerLanguageCode | null;
}

export interface TutorReplyResult extends TutorReplyMeta {
  reply: string;
}

export interface PreparedTutorRequest {
  systemInstruction: string;
  contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
  meta: TutorReplyMeta;
}

/**
 * Detects casual refusal or disinterest around studying/lessons (e.g.
 * "I don't want to complete 12 lessons", "I won't complete one lesson",
 * "I don't want to study today", "I'm bored", "Can we just talk?") so
 * active-lesson or syllabus context is NEVER forced into casual chat.
 */
export function isNegatedOrRefusalPrompt(prompt: string): boolean {
  return /\b(don'?t\s+want|do\s+not\s+want|won'?t|will\s+not|not\s+going\s+to|don'?t\s+feel\s+like|not\s+in\s+the\s+mood|no\s+lessons?|not\s+studying|skip\s+(?:the\s+)?lessons?|stop\s+forcing|don'?t\s+make\s+me|hate\s+studying|tired\s+of\s+(?:studying|lessons?)|bored|just\s+(?:talk|chat)|refuse)\b|(படிக்க\s*வேண்டாம்|பாடம்\s*வேண்டாம்|போர்\s*அடிக்குது|नहीं\s*पढ़ना|చదవాలని\s*లేదు)/i.test(
    prompt
  );
}

/**
 * Returns true ONLY when the user explicitly refers to the currently active
 * lesson/chapter (or asks a short deictic follow-up right after an active-lesson
 * exchange). Never triggers on general casual chat, refusal statements, or
 * standalone subject questions like "What is Physics?".
 */
export function shouldInjectLessonContext(
  prompt: string,
  lessonContext?: string,
  history: TutorTurn[] = []
): boolean {
  const ctx = lessonContext?.trim();
  if (!ctx) return false;
  if (isNegatedOrRefusalPrompt(prompt)) return false;

  const explicitActiveLessonRef =
    /\b(this\s+lesson|current\s+lesson|active\s+lesson|my\s+current\s+lesson|the\s+lesson\s+(?:i\s+)?(?:opened|am\s+on|we\s+are\s+on)|from\s+(?:this|the\s+current)\s+lesson|in\s+(?:this|the\s+current)\s+lesson|about\s+this\s+lesson|summarize\s+(?:this|the)\s+(?:lesson|chapter)|explain\s+(?:this|the)\s+(?:lesson|chapter)|this\s+chapter|current\s+chapter|quiz\s+(?:me\s+)?on\s+this\s+lesson)\b|(இந்த\s+பாடம்|इस\s+पाठ|ఈ\s+పాఠం)/i;

  if (explicitActiveLessonRef.test(prompt)) {
    return true;
  }

  // Short deictic follow-up immediately after an active-lesson discussion
  const isShortDeicticFollowUp =
    prompt.trim().length <= 48 &&
    /^(?:give\s+me\s+)?(?:another\s+example|more\s+examples?|explain\s+(?:it|that)\s+(?:more\s+)?simply|simplify\s+(?:it|that)|summarize\s+(?:it|that)|continue|go\s+on|tell\s+me\s+more)\b/i.test(
      prompt.trim()
    );

  if (isShortDeicticFollowUp && history.length > 0) {
    const lessonTitle = ctx.split('(')[0]?.trim().toLowerCase() ?? '';
    const lastTwoText = history
      .slice(-2)
      .map((t) => t.text.toLowerCase())
      .join(' ');
    if (
      (lessonTitle.length >= 4 && lastTwoText.includes(lessonTitle)) ||
      explicitActiveLessonRef.test(lastTwoText)
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Returns true ONLY when the user explicitly asks for personalized study
 * recommendations or mentions their saved learning goals / interests.
 */
export function shouldInjectProfileRecommendations(prompt: string): boolean {
  return /\b(what\s+should\s+i\s+(?:learn|study)|recommend\s+(?:a\s+)?(?:topic|lesson|subject|something)|suggest\s+(?:a\s+)?(?:topic|lesson|subject|something\s+to\s+(?:learn|study))|my\s+(?:learning\s+)?goals?|my\s+interests?|my\s+study\s+plan|based\s+on\s+my\s+(?:profile|interests|goals)|what\s+are\s+my\s+(?:goals|interests)|personalized\s+(?:plan|recommendation))\b/i.test(
    prompt
  );
}

/**
 * Returns true ONLY when the user explicitly asks who they are / what their
 * name is, so the assistant does NOT robotically repeat the profile name in
 * ordinary replies.
 */
export function shouldInjectProfileName(prompt: string): boolean {
  return /\b(what(?:'s|\s+is)\s+my\s+name|do\s+you\s+know\s+my\s+name|remember\s+my\s+name|who\s+am\s+i)\b|(என்\s+பெயர்\s+என்ன|मेरा\s+नाम\s+क्या|నా\s+పేరు\s+ఏమిటి)/i.test(
    prompt
  );
}

/**
 * Heuristic for whether the user is asking an educational / explanatory
 * question where silent grade-level depth calibration is helpful.
 */
export function looksEducationalPrompt(prompt: string): boolean {
  if (isNegatedOrRefusalPrompt(prompt)) return false;
  return /\b(what\s+is|what\s+are|explain|teach|how\s+does|how\s+do|why\s+does|why\s+do|define|tell\s+me\s+about|help\s+me\s+(?:learn|understand|solve)|example\s+of|difference\s+between|formula|law\s+of|newton|physics|chemistry|biology|math|mathematics|algebra|geometry|calculus|history|geography|grammar|python|java|javascript|coding|programming|algorithm|photosynthesis|gravity|electricity|atom|cell|fraction|equation|summarize|simplify|kathukudu)\b|(புரிய|விளக்கு|समझाओ|विवरण|వివరించు)/i.test(
    prompt
  );
}

/**
 * Pure request builder shared by both unary (`generateTutorReply`) and streaming
 * (`streamTutorReply`) endpoints. Enforces strict language consistency (preventing
 * Telugu/Tamil/Hindi cross-bleed), preserves conversation memory, gates lesson
 * and profile metadata strictly by relevance so casual chat stays natural, and
 * keeps explanation language separate from target learning language.
 */
export function prepareTutorRequest(params: TutorRequestParams): PreparedTutorRequest {
  const cue = detectConversationalLanguageCue(params.prompt);

  // Determine effective language & style naturally without bleeding Tamil/Thanglish
  // into non-Tamil selected languages like Telugu or Hindi.
  let effectiveStyle: ConversationStyle = params.conversationStyle ?? 'auto';
  if (cue.explicitSwitchTo) {
    effectiveStyle = 'auto';
  } else if (cue.wantsThanglish) {
    effectiveStyle = 'thanglish';
  } else if (params.language !== 'ta' && effectiveStyle === 'thanglish') {
    effectiveStyle = 'auto';
  }

  const effectiveLanguage: ServerLanguageCode =
    cue.explicitSwitchTo ??
    cue.turnExplanationLanguage ??
    (effectiveStyle === 'thanglish' ? 'ta' : params.language);

  const effectiveTargetLanguage =
    cue.targetLearningLanguage ?? params.targetLearningLanguage ?? null;

  const effectiveLangInfo = getLanguageOption(effectiveLanguage);

  // Strictly gate optional profile and active-lesson metadata so unrelated
  // subjects, lessons, saved interests, or the user's name NEVER leak into
  // casual conversation or unrelated turns.
  const includeName = shouldInjectProfileName(params.prompt);
  const includeRecommendations = shouldInjectProfileRecommendations(params.prompt);
  const includeSilentLevel =
    Boolean(params.gradeLevel) &&
    (looksEducationalPrompt(params.prompt) || includeRecommendations);
  const includeLessonContext = shouldInjectLessonContext(
    params.prompt,
    params.lessonContext,
    params.history
  );

  const learnerProfileHints = [
    includeName && params.learnerName ? `Profile name: ${params.learnerName}` : '',
    includeSilentLevel && params.gradeLevel
      ? `Silent difficulty calibration: match depth for ${params.gradeLevel} (NEVER mention their grade, class, or level unless asked)`
      : '',
    includeRecommendations && params.learningGoals && params.learningGoals.length > 0
      ? `Goals: ${params.learningGoals.join(', ')}`
      : '',
    includeRecommendations && params.interests && params.interests.length > 0
      ? `Interests: ${params.interests.join(', ')}`
      : '',
  ]
    .filter(Boolean)
    .join(' | ');

  const codeSwitchHint =
    effectiveLanguage === 'ta' || effectiveStyle === 'thanglish'
      ? '- Understand natural code-switching across Tamil, Thanglish, and English while replying strictly in the requested language/style above.'
      : `- Understand mixed-language user input naturally, while ALWAYS writing your reply strictly in ${effectiveLangInfo.name} (${effectiveLangInfo.nativeLabel}) unless the user explicitly asks to switch or translate.`;

  const systemInstruction = [
    'You are Speak2Learn, a warm, intelligent, natural multilingual voice-first AI companion and tutor.',
    languageInstruction(effectiveLanguage, effectiveTargetLanguage, effectiveStyle),
    'Core conversational behavior:',
    '- Natural casual conversation: When the user greets you, chats casually, shares feelings or boredom, asks for a joke, asks your opinion on everyday topics, or says they do not want to study or complete lessons, reply naturally, warmly, and concisely like a friendly human companion.',
    '- Respect user preferences without pressure: If the user says they do not want to study or do lessons, accept it cheerfully and follow their lead. NEVER argue, pressure them to complete lessons, pitch study plans, or sneak in unrelated subjects, coding topics, or syllabus goals.',
    '- Strict context relevance: Respond directly to what the user actually said in THIS message. Use earlier turns in conversation history ONLY when directly relevant to the current turn (such as explicit follow-ups or recalling a detail they asked about). When the user starts casual chat, changes topics, or expresses disinterest in studying, NEVER bring back earlier lessons, subjects, coding languages, or unrelated suggestions.',
    '- Clarify instead of guessing: If a follow-up or remark is genuinely ambiguous, respond naturally and ask one short, friendly clarifying question instead of assuming hidden intent or introducing unrelated topics.',
    '- No artificial personalization: Do NOT repeatedly address the user by name. Do NOT mention their class, grade level, learning goals, saved interests, or active lesson unless they explicitly ask about them. Never assume personal preferences the user did not state.',
    '- NEVER refuse or deflect a casual, personal, creative, or general-knowledge question just because it is not a school topic.',
    codeSwitchHint,
    '- Conversation memory: Remember details, preferences, names, and nicknames shared in earlier turns (prioritizing chat-shared names over profile names if the user asks). Never claim to know personal information that was not shared.',
    '- Follow-up awareness: For explicit follow-ups ("Give me another example", "Explain it more simply", "Continue", or translating the previous explanation), directly continue from the immediately relevant previous turns without asking the user to repeat the topic.',
    `- Language boundary across history: If earlier turns in the conversation history were in a different language, still remember their facts/topic when relevant, but write THIS entire reply strictly in ${effectiveStyle === 'thanglish' ? 'Thanglish' : `${effectiveLangInfo.name} (${effectiveLangInfo.nativeLabel})`}. Do not repeat language-switch confirmations once the language is already active.`,
    '- Educational excellence: When the user asks an educational, science, math, coding, or language question, give a clear, accurate, engaging explanation with simple real-world examples—without forcing lesson tracking or bringing up unrelated topics.',
    '- Adapt tone and length naturally: 1–2 short, warm sentences for greetings, casual replies, and jokes; clear, well-paced explanations for educational or coding questions. Begin with a clear, natural opening sentence so voice playback starts smoothly and quickly. Avoid raw markdown clutter (no excessive asterisks, tables, or decorative symbols) so responses sound smooth when read aloud via voice.',
    learnerProfileHints
      ? `Relevant learner context (use ONLY as instructed above; never force unrequested personalization): ${learnerProfileHints}.`
      : '',
    includeLessonContext && params.lessonContext
      ? `Active lesson referenced by user: ${params.lessonContext}.`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  // Keep up to 10 recent turns (5 exchanges) so conversation memory (names, nicknames,
  // follow-ups) remains intact while trimming older verbose turns to keep TTFT fast.
  const slicedHistory = params.history.slice(-10);
  const recentThreshold = Math.max(0, slicedHistory.length - 4);
  const recentHistory = slicedHistory.map((turn, idx) => ({
    role: (turn.role === 'assistant' ? 'model' : 'user') as 'user' | 'model',
    parts: [
      {
        text: idx < recentThreshold && turn.text.length > 600
          ? `${turn.text.slice(0, 597)}...`
          : turn.text,
      },
    ],
  }));

  const contents = [
    ...recentHistory,
    {
      role: 'user' as const,
      parts: [{ text: params.prompt }],
    },
  ];

  return {
    systemInstruction,
    contents,
    meta: {
      responseLanguage: effectiveLanguage,
      responseStyle: effectiveStyle,
      detectedTargetLanguage: effectiveTargetLanguage,
      switchedLanguage: cue.explicitSwitchTo,
    },
  };
}

export async function generateTutorReply(params: TutorRequestParams): Promise<TutorReplyResult> {
  const ai = getClient();
  const prepared = prepareTutorRequest(params);

  const response = await withTimeoutAndRetry((attempt) => {
    const useFallback = attempt >= 1;
    return ai.models.generateContent({
      model: useFallback ? FALLBACK_TEXT_MODEL : TEXT_MODEL,
      contents: prepared.contents,
      config: {
        systemInstruction: prepared.systemInstruction,
        ...(useFallback ? {} : { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }),
      },
    });
  }, 2);

  const reply = response.text?.trim();
  if (!reply) {
    throw new AiServiceError('The AI assistant returned an empty response. Please try again.', 502, 'EMPTY_RESPONSE');
  }

  return {
    reply,
    ...prepared.meta,
  };
}

/**
 * Genuine end-to-end SSE streaming tutor reply using `ai.models.generateContentStream`.
 * Emits response metadata immediately and forwards each text delta chunk as soon as
 * Gemini generates it, falling back cleanly to `FALLBACK_TEXT_MODEL` if the primary
 * stream fails before yielding any text.
 */
export async function streamTutorReply(
  params: TutorRequestParams,
  callbacks: {
    onMeta?: (meta: TutorReplyMeta) => void;
    onChunk: (deltaText: string) => void;
  },
  signal?: AbortSignal
): Promise<TutorReplyResult> {
  const startedAt = Date.now();
  const ai = getClient();
  const prepared = prepareTutorRequest(params);
  const prepareMs = Date.now() - startedAt;
  callbacks.onMeta?.(prepared.meta);

  const nextWithTimeout = <T>(
    iterator: AsyncIterator<T>,
    timeoutMs: number
  ): Promise<IteratorResult<T>> =>
    new Promise<IteratorResult<T>>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new AiServiceError('Stream timed out waiting for AI token.', 504, 'TIMEOUT'));
      }, timeoutMs);
      iterator.next().then(
        (res) => {
          clearTimeout(timer);
          resolve(res);
        },
        (err) => {
          clearTimeout(timer);
          reject(err);
        }
      );
    });

  let ttftMs: number | null = null;
  let modelUsed = TEXT_MODEL;

  const runStream = async (useFallback: boolean): Promise<string> => {
    const model = useFallback ? FALLBACK_TEXT_MODEL : TEXT_MODEL;
    modelUsed = model;
    const stream = await Promise.race([
      ai.models.generateContentStream({
        model,
        contents: prepared.contents,
        config: {
          systemInstruction: prepared.systemInstruction,
          ...(useFallback ? {} : { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }),
        },
      }),
      new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new AiServiceError('Timed out connecting to AI stream.', 504, 'TIMEOUT')),
          FIRST_TOKEN_TIMEOUT_MS
        )
      ),
    ]);

    const iterator = stream[Symbol.asyncIterator]();
    let accumulated = '';
    while (true) {
      if (signal?.aborted) {
        await iterator.return?.(undefined).catch(() => undefined);
        throw new AiServiceError('Request was cancelled.', 499, 'CANCELLED');
      }
      const timeoutMs = accumulated.length === 0 ? FIRST_TOKEN_TIMEOUT_MS : STREAM_CHUNK_TIMEOUT_MS;
      const step = await nextWithTimeout(iterator, timeoutMs);
      if (step.done) break;
      const delta = step.value.text ?? '';
      if (delta) {
        if (ttftMs === null) {
          ttftMs = Date.now() - startedAt;
        }
        accumulated += delta;
        callbacks.onChunk(delta);
      }
    }
    return accumulated.trim();
  };

  let finalReply = '';
  let emittedAnyChunk = false;
  const wrappedOnChunk = callbacks.onChunk;
  const originalCallbacks = callbacks;
  // Track whether primary emitted partial text before failing so we never duplicate partial replies
  const trackingRunPrimary = async (): Promise<string> => {
    const prevOnChunk = originalCallbacks.onChunk;
    originalCallbacks.onChunk = (delta: string) => {
      emittedAnyChunk = true;
      prevOnChunk(delta);
    };
    try {
      return await runStream(false);
    } finally {
      originalCallbacks.onChunk = wrappedOnChunk;
    }
  };

  try {
    finalReply = await trackingRunPrimary();
  } catch (err) {
    if (signal?.aborted) {
      throw new AiServiceError('Request was cancelled.', 499, 'CANCELLED');
    }
    const classified = classifyError(err);
    if (
      emittedAnyChunk ||
      classified.status === 400 ||
      classified.status === 403 ||
      classified.status === 503 ||
      classified.code === 'QUOTA_EXHAUSTED'
    ) {
      throw classified;
    }
    // Primary stream failed or stalled before yielding any token -> fail over cleanly to fast fallback model
    try {
      finalReply = await runStream(true);
    } catch (fallbackErr) {
      throw classifyError(fallbackErr);
    }
  }

  if (!finalReply) {
    throw new AiServiceError('The AI assistant returned an empty response. Please try again.', 502, 'EMPTY_RESPONSE');
  }

  console.info('[Speak2Learn Tutor Stream]', {
    model: modelUsed,
    lang: prepared.meta.responseLanguage,
    switched: Boolean(prepared.meta.switchedLanguage),
    prepareMs,
    ttftMs: ttftMs ?? Date.now() - startedAt,
    totalMs: Date.now() - startedAt,
    chars: finalReply.length,
  });

  return {
    reply: finalReply,
    ...prepared.meta,
  };
}

export interface GeneratedLessonPayload {
  title: string;
  subject: string;
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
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
}

const VALID_DIFFICULTIES = new Set(['Beginner', 'Intermediate', 'Advanced']);

function validateLessonPayload(raw: unknown, fallbackSubject: string, fallbackTopic: string): GeneratedLessonPayload {
  if (!raw || typeof raw !== 'object') {
    throw new AiServiceError('Malformed lesson structure returned by AI.', 502, 'INVALID_RESPONSE');
  }
  const obj = raw as Record<string, unknown>;
  const asString = (v: unknown, fallback = ''): string =>
    typeof v === 'string' && v.trim() ? v.trim() : fallback;
  const asStringArray = (v: unknown): string[] =>
    Array.isArray(v)
      ? v.map((item) => (typeof item === 'string' ? item.trim() : '')).filter(Boolean)
      : [];

  const title = asString(obj.title, fallbackTopic);
  const summary = asString(obj.summary);
  const beginnerExplanation = asString(obj.beginnerExplanation);
  const detailedExplanation = asStringArray(obj.detailedExplanation);

  if (!summary || !beginnerExplanation || detailedExplanation.length === 0) {
    throw new AiServiceError('AI lesson response was incomplete. Retrying may resolve this.', 502, 'INVALID_RESPONSE');
  }

  const rawDiff = asString(obj.difficulty, 'Beginner');
  const difficulty = (VALID_DIFFICULTIES.has(rawDiff) ? rawDiff : 'Beginner') as
    | 'Beginner'
    | 'Intermediate'
    | 'Advanced';

  const rawTerms = Array.isArray(obj.keyTerms) ? obj.keyTerms : [];
  const keyTerms = rawTerms
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const t = item as Record<string, unknown>;
      const term = asString(t.term);
      const definition = asString(t.definition);
      return term && definition ? { term, definition } : null;
    })
    .filter((x): x is { term: string; definition: string } => x !== null);

  const minutes = typeof obj.estimatedMinutes === 'number' && obj.estimatedMinutes >= 5 && obj.estimatedMinutes <= 30
    ? Math.round(obj.estimatedMinutes)
    : 10;

  return {
    title,
    subject: asString(obj.subject, fallbackSubject),
    topic: asString(obj.topic, fallbackTopic),
    difficulty,
    estimatedMinutes: minutes,
    objectives: asStringArray(obj.objectives).slice(0, 5),
    summary,
    beginnerExplanation,
    detailedExplanation: detailedExplanation.slice(0, 5),
    stepByStep: asStringArray(obj.stepByStep).slice(0, 6),
    realWorldExampleTitle: asString(obj.realWorldExampleTitle, 'Real-World Example'),
    realWorldExample: asString(obj.realWorldExample, beginnerExplanation),
    keyPoints: asStringArray(obj.keyPoints).slice(0, 6),
    keyTerms: keyTerms.slice(0, 6),
    practiceQuestions: asStringArray(obj.practiceQuestions).slice(0, 4),
    followUpSuggestions: asStringArray(obj.followUpSuggestions).slice(0, 4),
  };
}

export async function generateStructuredLesson(params: {
  topic: string;
  subject: string;
  language: ServerLanguageCode;
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
  gradeLevel?: string;
}): Promise<GeneratedLessonPayload> {
  const ai = getClient();

  const systemInstruction = [
    'You are an expert Indian school & college curriculum designer for Speak2Learn.',
    languageInstruction(params.language),
    'Create a complete, accurate, beginner-friendly structured lesson in JSON matching the exact schema.',
    'All user-facing text fields (title, topic, objectives, summary, explanations, examples, keyPoints, keyTerms, practiceQuestions, followUpSuggestions) MUST be written strictly in the requested language.',
    'Keep the "subject" field as one of: Mathematics, Science, Physics, Chemistry, Biology, Computer Science, English, General Knowledge.',
    'Keep "difficulty" as one of: Beginner, Intermediate, Advanced.',
    'Use relatable everyday Indian life examples wherever appropriate. Never include markdown asterisks or code blocks inside string values.',
  ].join('\n');

  const prompt = `Generate a complete lesson on "${params.topic}" (Subject hint: ${params.subject}, Target difficulty: ${
    params.difficulty || 'Beginner'
  }, Learner level: ${params.gradeLevel || 'School/College student'}).`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      subject: { type: Type.STRING },
      topic: { type: Type.STRING },
      difficulty: { type: Type.STRING },
      estimatedMinutes: { type: Type.INTEGER },
      objectives: { type: Type.ARRAY, items: { type: Type.STRING } },
      summary: { type: Type.STRING },
      beginnerExplanation: { type: Type.STRING },
      detailedExplanation: { type: Type.ARRAY, items: { type: Type.STRING } },
      stepByStep: { type: Type.ARRAY, items: { type: Type.STRING } },
      realWorldExampleTitle: { type: Type.STRING },
      realWorldExample: { type: Type.STRING },
      keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
      keyTerms: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            term: { type: Type.STRING },
            definition: { type: Type.STRING },
          },
          required: ['term', 'definition'],
        },
      },
      practiceQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
      followUpSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
    },
    required: [
      'title',
      'subject',
      'topic',
      'difficulty',
      'estimatedMinutes',
      'objectives',
      'summary',
      'beginnerExplanation',
      'detailedExplanation',
      'stepByStep',
      'realWorldExampleTitle',
      'realWorldExample',
      'keyPoints',
      'keyTerms',
      'practiceQuestions',
      'followUpSuggestions',
    ],
  };

  return withTimeoutAndRetry(async (attempt) => {
    const model = attempt >= 1 ? FALLBACK_TEXT_MODEL : TEXT_MODEL;
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    const rawText = response.text?.trim();
    if (!rawText) {
      throw new AiServiceError('Empty lesson returned from AI.', 502, 'EMPTY_RESPONSE');
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(cleanJsonText(rawText));
    } catch {
      throw new AiServiceError('Could not parse AI lesson JSON.', 502, 'INVALID_RESPONSE');
    }
    return validateLessonPayload(parsed, params.subject, params.topic);
  }, 1);
}

export async function transformLessonExplanation(params: {
  lessonTitle: string;
  subject: string;
  currentContent: string;
  action: 'simplify' | 'explain-differently' | 'more-examples' | 'summarize';
  language: ServerLanguageCode;
}): Promise<{ heading: string; text: string }> {
  const ai = getClient();

  const actionGoal: Record<typeof params.action, string> = {
    simplify: 'Rewrite the explanation in the simplest possible everyday language for a beginner who found it hard.',
    'explain-differently': 'Explain the same concept using a fresh analogy and a completely different mental model.',
    'more-examples': 'Provide two fresh, concrete real-world examples familiar to students in India.',
    summarize: 'Give a crisp revision summary in 3–4 short bullet points that are easy to remember for exams.',
  };

  const response = await withTimeoutAndRetry((attempt) =>
    ai.models.generateContent({
      model: attempt >= 1 ? FALLBACK_TEXT_MODEL : TEXT_MODEL,
      contents: `Lesson: ${params.lessonTitle} (${params.subject})\nReference context: ${params.currentContent}\nTask: ${actionGoal[params.action]}`,
      config: {
        systemInstruction: [
          'You are Speak2Learn, an educational tutor for Indian students.',
          languageInstruction(params.language),
          'Return plain, clear, voice-friendly educational text without markdown asterisks or code blocks.',
        ].join('\n'),
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    })
  );

  const text = response.text?.trim();
  if (!text) {
    throw new AiServiceError('AI returned an empty transformation.', 502, 'EMPTY_RESPONSE');
  }

  const headings: Record<typeof params.action, Partial<Record<ServerLanguageCode, string>>> = {
    simplify: {
      en: 'Simplified Explanation',
      ta: 'எளிமையான விளக்கம்',
      hi: 'सरल व्याख्या',
      te: 'సరళమైన వివరణ',
      ml: 'ലളിതമായ വിശദീകരണം',
      kn: 'ಸರಳ ವಿವರಣೆ',
      bn: 'সহজ ব্যাখ্যা',
      mr: 'सोपे स्पष्टीकरण',
      gu: 'સરળ સમજૂતી',
      pa: 'ਸੌਖੀ ਵਿਆਖਿਆ',
      or: 'ସରଳ ବ୍ୟାଖ୍ୟା',
      as: 'সহজ ব্যাখ্যা',
      ur: 'آسان وضاحت',
      es: 'Explicación simplificada',
      fr: 'Explication simplifiée',
      de: 'Vereinfachte Erklärung',
      pt: 'Explicação simplificada',
      ar: 'شرح مبسط',
      zh: '简化解释',
      ja: 'わかりやすい説明',
      ko: '쉬운 설명',
      ru: 'Упрощённое объяснение',
    },
    'explain-differently': {
      en: 'Another Way to Understand',
      ta: 'வேறு விதமான விளக்கம்',
      hi: 'समझने का एक और तरीका',
      te: 'అర్థం చేసుకోవడానికి మరో మార్గం',
      ml: 'മനസ്സിലാക്കാനുള്ള മറ്റൊരു വഴി',
      kn: 'ಅರ್ಥಮಾಡಿಕೊಳ್ಳುವ ಇನ್ನೊಂದು ವಿಧಾನ',
      bn: 'বোঝার আরেকটি উপায়',
      mr: 'समजून घेण्याचा आणखी एक मार्ग',
      gu: 'સમજવાની બીજી રીત',
      pa: 'ਸਮਝਣ ਦਾ ਇੱਕ ਹੋਰ ਤਰੀਕਾ',
      or: 'ବୁଝିବାର ଆଉ ଏକ ଉପାୟ',
      as: 'বুজি পোৱাৰ আন এটা উপায়',
      ur: 'سمجھنے کا ایک اور طریقہ',
      es: 'Otra forma de entenderlo',
      fr: 'Une autre façon de comprendre',
      de: 'Eine andere Sichtweise',
      pt: 'Outra forma de entender',
      ar: 'طريقة أخرى للفهم',
      zh: '另一种理解方式',
      ja: '別の理解のしかた',
      ko: '다른 방식으로 이해하기',
      ru: 'Другой способ понять',
    },
    'more-examples': {
      en: 'More Everyday Examples',
      ta: 'மேலும் அன்றாட உதாரணங்கள்',
      hi: 'अधिक दैनिक उदाहरण',
      te: 'మరిన్ని దైనందిన ఉదాహరణలు',
      ml: 'കൂടുതൽ ദൈനംദിന ഉദാഹരണങ്ങൾ',
      kn: 'ಇನ್ನಷ್ಟು ದೈನಂದಿನ ಉದಾಹರಣೆಗಳು',
      bn: 'আরও দৈনন্দিন উদাহরণ',
      mr: 'अधिक दैनंदिन उदाहरणे',
      gu: 'વધુ રોજિંદા ઉદાહરણો',
      pa: 'ਹੋਰ ਰੋਜ਼ਾਨਾ ਉਦਾਹਰਣਾਂ',
      or: 'ଅଧିକ ଦୈନନ୍ଦିନ ଉଦାହରଣ',
      as: 'অধিক দৈনন্দিন উদাহৰণ',
      ur: 'مزید روزمرہ مثالیں',
      es: 'Más ejemplos cotidianos',
      fr: 'Plus d’exemples quotidiens',
      de: 'Weitere Alltagsbeispiele',
      pt: 'Mais exemplos do dia a dia',
      ar: 'المزيد من الأمثلة اليومية',
      zh: '更多日常例子',
      ja: 'さらに身近な例',
      ko: '더 많은 일상 예시',
      ru: 'Больше примеров из жизни',
    },
    summarize: {
      en: 'Quick Revision Summary',
      ta: 'விரைவுச் சுருக்கம்',
      hi: 'त्वरित सारांश',
      te: 'త్వరిత పునశ్చరణ సారాంశం',
      ml: 'ദ്രുത സംഗ്രഹം',
      kn: 'ತ್ವರಿತ ಸಾರಾಂಶ',
      bn: 'দ্রুত সারসংক্ষেপ',
      mr: 'त्वरित सारांश',
      gu: 'ઝડપી સારાંશ',
      pa: 'ਤੇਜ਼ ਸਾਰ',
      or: 'ତ୍ୱରିତ ସାରାଂଶ',
      as: 'দ্ৰুত সাৰাংশ',
      ur: 'فوری خلاصہ',
      es: 'Resumen rápido',
      fr: 'Résumé rapide',
      de: 'Kurze Zusammenfassung',
      pt: 'Resumo rápido',
      ar: 'ملخص سريع للمراجعة',
      zh: '快速复习总结',
      ja: 'クイック要約',
      ko: '빠른 복습 요약',
      ru: 'Краткое резюме',
    },
  };

  return {
    heading: headings[params.action][params.language] ?? headings[params.action].en ?? 'Summary',
    text,
  };
}

export interface GeneratedQuizPayload {
  title: string;
  subject: string;
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedMinutes: number;
  questions: {
    id: string;
    prompt: string;
    options: { label: 'A' | 'B' | 'C' | 'D'; text: string }[];
    correctLabel: 'A' | 'B' | 'C' | 'D';
    explanation: string;
    voiceHint: string;
  }[];
}

const VALID_LABELS: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];

export function validateQuizPayload(
  raw: unknown,
  fallbackSubject: string,
  fallbackTopic: string,
  fallbackDifficulty: 'Beginner' | 'Intermediate' | 'Advanced'
): GeneratedQuizPayload {
  if (!raw || typeof raw !== 'object') {
    throw new AiServiceError('Malformed quiz data returned by AI.', 502, 'INVALID_RESPONSE');
  }
  const obj = raw as Record<string, unknown>;
  const rawQuestions = Array.isArray(obj.questions) ? obj.questions : [];
  const seenPrompts = new Set<string>();

  const validQuestions = rawQuestions
    .map((q, idx) => {
      if (!q || typeof q !== 'object') return null;
      const item = q as Record<string, unknown>;
      const prompt = typeof item.prompt === 'string' ? item.prompt.trim() : '';
      const explanation = typeof item.explanation === 'string' ? item.explanation.trim() : '';
      const voiceHint = typeof item.voiceHint === 'string' ? item.voiceHint.trim() : 'Say "Option A", "Option B", "Option C", or "Option D"';
      const rawOptions = Array.isArray(item.options) ? item.options : [];

      if (!prompt || !explanation || rawOptions.length < 4) return null;

      const normalizedPrompt = prompt.toLowerCase().replace(/\s+/g, ' ');
      if (seenPrompts.has(normalizedPrompt)) return null;

      const options = VALID_LABELS.map((label, optIdx) => {
        const opt = rawOptions[optIdx] as Record<string, unknown> | undefined;
        const text = opt && typeof opt.text === 'string' ? opt.text.trim() : '';
        return { label, text };
      });

      if (options.some((o) => !o.text)) return null;
      const distinctOptionTexts = new Set(options.map((o) => o.text.toLowerCase().replace(/\s+/g, ' ')));
      if (distinctOptionTexts.size < 4) return null;

      const rawCorrectStr =
        typeof item.correctLabel === 'string' ? item.correctLabel.trim().toUpperCase() : '';
      const labelMatch = rawCorrectStr.match(/\b([ABCD])\b/);
      const rawCorrect = labelMatch ? labelMatch[1] : rawCorrectStr;
      if (!VALID_LABELS.includes(rawCorrect as 'A' | 'B' | 'C' | 'D')) return null;

      seenPrompts.add(normalizedPrompt);

      return {
        id: `ai-q-${Date.now()}-${idx}`,
        prompt,
        options,
        correctLabel: rawCorrect as 'A' | 'B' | 'C' | 'D',
        explanation,
        voiceHint,
      };
    })
    .filter((x): x is GeneratedQuizPayload['questions'][number] => x !== null);

  if (validQuestions.length < 3) {
    throw new AiServiceError('Generated quiz did not contain enough valid questions.', 502, 'INVALID_RESPONSE');
  }

  return {
    title: typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : `${fallbackTopic} Quiz`,
    subject: typeof obj.subject === 'string' && obj.subject.trim() ? obj.subject.trim() : fallbackSubject,
    topic: fallbackTopic,
    difficulty: fallbackDifficulty,
    estimatedMinutes: Math.max(3, validQuestions.length + 1),
    questions: validQuestions,
  };
}

export async function generateStructuredQuiz(params: {
  topic: string;
  subject: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  language: ServerLanguageCode;
  questionCount?: number;
  lessonSummary?: string;
}): Promise<GeneratedQuizPayload> {
  const ai = getClient();
  const count = Math.min(6, Math.max(3, params.questionCount ?? 4));

  const systemInstruction = [
    'You are an expert educational assessment designer for Speak2Learn.',
    languageInstruction(params.language),
    'Generate accurate, unambiguous multiple-choice questions strictly in JSON matching the schema.',
    'Every question MUST have exactly 4 distinct options labeled A, B, C, and D, with exactly one unambiguously correct answer and a clear educational explanation.',
    'Avoid trick questions. Ensure all facts are scientifically and historically accurate.',
  ].join('\n');

  const prompt = [
    `Create a ${params.difficulty}-level quiz with ${count} questions on "${params.topic}" (Subject: ${params.subject}).`,
    params.lessonSummary ? `Lesson summary context: ${params.lessonSummary}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      subject: { type: Type.STRING },
      questions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            prompt: { type: Type.STRING },
            options: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  text: { type: Type.STRING },
                },
                required: ['label', 'text'],
              },
            },
            correctLabel: { type: Type.STRING },
            explanation: { type: Type.STRING },
            voiceHint: { type: Type.STRING },
          },
          required: ['prompt', 'options', 'correctLabel', 'explanation', 'voiceHint'],
        },
      },
    },
    required: ['title', 'subject', 'questions'],
  };

  return withTimeoutAndRetry(async (attempt) => {
    const model = attempt >= 1 ? FALLBACK_TEXT_MODEL : TEXT_MODEL;
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    const rawText = response.text?.trim();
    if (!rawText) {
      throw new AiServiceError('AI returned an empty quiz.', 502, 'EMPTY_RESPONSE');
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(cleanJsonText(rawText));
    } catch {
      throw new AiServiceError('Could not parse AI quiz JSON.', 502, 'INVALID_RESPONSE');
    }
    return validateQuizPayload(parsed, params.subject, params.topic, params.difficulty);
  }, 1);
}

export async function generateQuizRecommendations(params: {
  topic: string;
  subject: string;
  score: number;
  total: number;
  missedPrompts: string[];
  language: ServerLanguageCode;
}): Promise<{ recommendation: string }> {
  const ai = getClient();
  const recommendation = await withTimeoutAndRetry(async (attempt) => {
    const response = await ai.models.generateContent({
      model: attempt >= 1 ? FALLBACK_TEXT_MODEL : TEXT_MODEL,
      contents: `Quiz topic: ${params.topic} (${params.subject}). Score: ${params.score}/${params.total}. Missed questions: ${
        params.missedPrompts.length > 0 ? params.missedPrompts.join(' | ') : 'None'
      }. Give 2-3 encouraging sentences of personalized study advice and what to practice next.`,
      config: {
        systemInstruction: [
          'You are Speak2Learn, a warm Indian student mentor.',
          languageInstruction(params.language),
          'Be concise, specific, encouraging, and plain-text (no markdown symbols).',
        ].join('\n'),
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    const text = response.text?.trim() || '';
    if (!text) {
      throw new AiServiceError('AI returned an empty recommendation.', 502, 'EMPTY_RESPONSE');
    }
    return text;
  });

  return { recommendation };
}

export interface InterpretedIntentPayload {
  type:
    | 'NAVIGATE'
    | 'GO_BACK'
    | 'OPEN_LESSON'
    | 'GENERATE_LESSON'
    | 'NEXT_LESSON'
    | 'PREVIOUS_LESSON'
    | 'LESSON_ACTION'
    | 'START_QUIZ'
    | 'QUIZ_ACTION'
    | 'SET_LANGUAGE'
    | 'OPEN_LANGUAGE_PICKER'
    | 'ADJUST_SPEECH_SPEED'
    | 'TOGGLE_TEXT_SIZE'
    | 'TOGGLE_VOICE_OUTPUT'
    | 'TOGGLE_ACCESSIBILITY'
    | 'PAUSE_SPEAKING'
    | 'RESUME_SPEAKING'
    | 'STOP_SPEAKING'
    | 'REPEAT_EXPLANATION'
    | 'READ_PAGE'
    | 'HELP'
    | 'PROGRESS_SUMMARY'
    | 'SEARCH_TOPIC'
    | 'ASK_TUTOR'
    | 'CLARIFY';
  targetPage?: 'dashboard' | 'tutor' | 'explore' | 'lesson' | 'quiz' | 'progress' | 'settings' | 'accessibility';
  topic?: string;
  subject?: string;
  language?: ServerLanguageCode;
  lessonAction?: 'simplify' | 'explain-differently' | 'more-examples' | 'summarize' | 'read-aloud' | 'ask-doubt' | 'mark-complete';
  quizAction?: 'select-A' | 'select-B' | 'select-C' | 'select-D' | 'submit' | 'next' | 'previous' | 'read-question' | 'repeat-question' | 'review-mistakes' | 'retry' | 'exit' | 'show-score';
  speedDelta?: number;
  largeTextEnabled?: boolean;
  voiceOutputEnabled?: boolean;
  accessibilityEnabled?: boolean;
  tutorPrompt?: string;
  confirmationText: string;
}

const VALID_INTENT_TYPES = new Set<InterpretedIntentPayload['type']>([
  'NAVIGATE',
  'GO_BACK',
  'OPEN_LESSON',
  'GENERATE_LESSON',
  'NEXT_LESSON',
  'PREVIOUS_LESSON',
  'LESSON_ACTION',
  'START_QUIZ',
  'QUIZ_ACTION',
  'SET_LANGUAGE',
  'OPEN_LANGUAGE_PICKER',
  'ADJUST_SPEECH_SPEED',
  'TOGGLE_TEXT_SIZE',
  'TOGGLE_VOICE_OUTPUT',
  'TOGGLE_ACCESSIBILITY',
  'PAUSE_SPEAKING',
  'RESUME_SPEAKING',
  'STOP_SPEAKING',
  'REPEAT_EXPLANATION',
  'READ_PAGE',
  'HELP',
  'PROGRESS_SUMMARY',
  'SEARCH_TOPIC',
  'ASK_TUTOR',
  'CLARIFY',
]);

const VALID_TARGET_PAGES = new Set([
  'dashboard',
  'tutor',
  'explore',
  'lesson',
  'quiz',
  'progress',
  'settings',
  'accessibility',
]);

function normalizeIntentPayload(
  raw: unknown,
  transcript: string
): InterpretedIntentPayload {
  if (!raw || typeof raw !== 'object') {
    return {
      type: 'ASK_TUTOR',
      tutorPrompt: transcript,
      confirmationText: 'Let me help you with that.',
    };
  }
  const obj = raw as Record<string, unknown>;
  const rawType = typeof obj.type === 'string' ? obj.type.trim() : '';
  const type = VALID_INTENT_TYPES.has(rawType as InterpretedIntentPayload['type'])
    ? (rawType as InterpretedIntentPayload['type'])
    : 'ASK_TUTOR';

  const confirmationText =
    typeof obj.confirmationText === 'string' && obj.confirmationText.trim()
      ? obj.confirmationText.trim()
      : type === 'TOGGLE_ACCESSIBILITY'
      ? obj.accessibilityEnabled === false
        ? 'Blind Mode disabled.'
        : 'Blind Mode enabled.'
      : 'Got it.';

  const result: InterpretedIntentPayload = {
    type,
    confirmationText,
  };

  if (typeof obj.targetPage === 'string' && VALID_TARGET_PAGES.has(obj.targetPage)) {
    result.targetPage = obj.targetPage as InterpretedIntentPayload['targetPage'];
  }
  if (typeof obj.topic === 'string' && obj.topic.trim()) {
    result.topic = obj.topic.trim();
  }
  if (typeof obj.subject === 'string' && obj.subject.trim()) {
    result.subject = obj.subject.trim();
  }
  if (typeof obj.language === 'string' && isSupportedLanguageCode(obj.language)) {
    result.language = obj.language;
  } else if (type === 'SET_LANGUAGE' && typeof obj.language === 'string' && obj.language.trim()) {
    return {
      type: 'CLARIFY',
      confirmationText:
        'That language is not currently supported. Please open the Language Selector to see all 32 supported languages.',
    };
  }
  if (typeof obj.lessonAction === 'string') {
    result.lessonAction = obj.lessonAction as InterpretedIntentPayload['lessonAction'];
  }
  if (typeof obj.quizAction === 'string') {
    result.quizAction = obj.quizAction as InterpretedIntentPayload['quizAction'];
  }
  if (typeof obj.speedDelta === 'number' && Number.isFinite(obj.speedDelta)) {
    result.speedDelta = obj.speedDelta;
  }
  if (typeof obj.largeTextEnabled === 'boolean') {
    result.largeTextEnabled = obj.largeTextEnabled;
  }
  if (typeof obj.voiceOutputEnabled === 'boolean') {
    result.voiceOutputEnabled = obj.voiceOutputEnabled;
  }
  if (typeof obj.accessibilityEnabled === 'boolean') {
    result.accessibilityEnabled = obj.accessibilityEnabled;
  }
  if (typeof obj.tutorPrompt === 'string' && obj.tutorPrompt.trim()) {
    result.tutorPrompt = obj.tutorPrompt.trim();
  } else if (type === 'ASK_TUTOR') {
    result.tutorPrompt = transcript;
  }

  return result;
}

export async function interpretVoiceIntent(params: {
  transcript: string;
  currentPage: string;
  language: ServerLanguageCode;
  availableLessonTitles: string[];
  recentContext?: string;
}): Promise<InterpretedIntentPayload> {
  const ai = getClient();
  const langInfo = getLanguageOption(params.language);

  const systemInstruction = [
    `You are the intelligent semantic intent router for Speak2Learn, a multilingual voice-first AI assistant supporting English, Tamil, Thanglish (Tamil written in English letters), Hindi, Hinglish, and 32 total languages (${SUPPORTED_LANGUAGE_CODES.join(', ')}).`,
    'Understand user MEANING, synonyms, phonetic typos, informal speech, mixed-language phrasing, and Thanglish — never require exact command phrases.',
    'Classify the user utterance into ONE exact intent type:',
    '- TOGGLE_ACCESSIBILITY: ANY expression asking to turn Blind Mode / Accessibility Mode / Voice-Only Mode on or off, INCLUDING typos and Thanglish (e.g., "Turn blind mood on", "Enable blint mode", "Blind mod activate pannu", "I am blind, help me use the app through voice", "Make this accessible for visually impaired users", "Enaku blind mode venum", "Blind mode on pannu", "Voice moolama app use panna help pannu", "Enaku kannu theriyadhu, voice la operate pannanum", "Blind mode off"). Set accessibilityEnabled true or false.',
    '- NAVIGATE: Clear request to go to a screen: targetPage in [dashboard, tutor, explore, lesson, quiz, progress, settings, accessibility]. Map "home"->dashboard, "lessons"/"subjects"->explore, "profile"/"account"->settings, "progress"->progress.',
    '- GO_BACK: go back to previous screen.',
    '- NEXT_LESSON / PREVIOUS_LESSON: move to next or previous lesson (including Thanglish "next lesson ku po", "adutha lesson").',
    '- START_QUIZ: request to start/take a quiz ("Quiz start pannu", "Start a quiz", "Quiz me on what we just learned", "Now give me a quiz"). If referring to what was just discussed, set topic to "__CONTEXT__" or extract the topic from recentContext.',
    '- QUIZ_ACTION: when on the quiz screen answering or controlling a quiz (select-A/B/C/D, submit, next, previous, read-question, repeat-question, review-mistakes, retry, exit, show-score).',
    '- LESSON_ACTION: ONLY when currently on the lesson screen and asking to simplify/summarize/read aloud/give examples/mark complete.',
    '- GENERATE_LESSON: ONLY when explicitly asking to create/generate a structured lesson page ("create a lesson on X", "generate a lesson on X"). Do NOT use GENERATE_LESSON for normal conversational learning questions like "Teach me Python", "Explain AI", "Enaku Python kathukudu", or "Variables na enna?" — use ASK_TUTOR for those!',
    `- SET_LANGUAGE: ONLY when explicitly asking to switch the app/conversation language to one of the 32 supported codes (${SUPPORTED_LANGUAGE_CODES.join(', ')}). Never classify greetings ("Hi, how are you?"), translation requests ("Translate this into Tamil"), or Thanglish learning questions ("Enaku Hindi kathukudu", "Enaku English improve panna help pannu") as SET_LANGUAGE!`,
    '- OPEN_LANGUAGE_PICKER: user asks to open the language menu without naming a specific language.',
    '- READ_PAGE: "Read this page aloud", "Screen la irukradha read pannu", "Enaku screen read panni sollu".',
    '- HELP: "Help me navigate this page", "Inga enna options iruku?", "What can I say?".',
    '- PROGRESS_SUMMARY: "How am I doing?", "Read my progress".',
    '- ADJUST_SPEECH_SPEED: "Konjam slow ah pesu" / "Speak slower" (speedDelta -0.25) or "Speak faster" (speedDelta +0.25).',
    '- TOGGLE_TEXT_SIZE: "Make the text bigger" (largeTextEnabled true) or smaller (false).',
    '- TOGGLE_VOICE_OUTPUT: mute/unmute voice output.',
    '- PAUSE_SPEAKING / RESUME_SPEAKING / STOP_SPEAKING / REPEAT_EXPLANATION: playback controls ("Stop speaking", "Repeat what you just said").',
    '- SEARCH_TOPIC: explicit search request ("search for X").',
    '- ASK_TUTOR: DEFAULT for ALL normal conversation, greetings ("Hi, how are you?"), casual chat ("I\'m bored", "Nee enna panra?"), jokes ("Tell me a joke"), coding/learning questions ("Teach me Python", "Enaku Python kathukudu", "Explain AI", "Variables na enna?", "Hi bro, Python pathi sollu", "Enaku English improve panna help pannu"), translations ("Translate this into Tamil"), and follow-ups ("Make it simpler", "I don\'t understand", "Enaku puriyala, simple ah sollu"). Set tutorPrompt to the original utterance.',
    '- CLARIFY: ONLY when an app action is genuinely ambiguous and unsafe to guess.',
    `Always provide a brief, friendly confirmationText in ${langInfo.name} (${langInfo.nativeLabel}, code: ${params.language}).`,
  ].join('\n');

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      type: { type: Type.STRING },
      targetPage: { type: Type.STRING },
      topic: { type: Type.STRING },
      subject: { type: Type.STRING },
      language: { type: Type.STRING },
      lessonAction: { type: Type.STRING },
      quizAction: { type: Type.STRING },
      speedDelta: { type: Type.NUMBER },
      largeTextEnabled: { type: Type.BOOLEAN },
      voiceOutputEnabled: { type: Type.BOOLEAN },
      accessibilityEnabled: { type: Type.BOOLEAN },
      tutorPrompt: { type: Type.STRING },
      confirmationText: { type: Type.STRING },
    },
    required: ['type', 'confirmationText'],
  };

  const response = await withTimeoutAndRetry((attempt) =>
    ai.models.generateContent({
      model: attempt >= 1 ? FALLBACK_TEXT_MODEL : TEXT_MODEL,
      contents: [
        `Current screen: ${params.currentPage}`,
        `Selected language: ${params.language}`,
        params.recentContext ? `Recent conversation context: ${params.recentContext}` : '',
        `Existing library topics: ${params.availableLessonTitles.join(', ')}`,
        `User utterance: "${params.transcript}"`,
      ]
        .filter(Boolean)
        .join('\n'),
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    })
  );

  const rawText = response.text?.trim();
  if (!rawText) {
    return {
      type: 'ASK_TUTOR',
      tutorPrompt: params.transcript,
      confirmationText: 'Sending your message to the AI assistant.',
    };
  }

  try {
    const parsed = JSON.parse(cleanJsonText(rawText)) as unknown;
    return normalizeIntentPayload(parsed, params.transcript);
  } catch {
    return {
      type: 'ASK_TUTOR',
      tutorPrompt: params.transcript,
      confirmationText: 'Sending your message to the AI assistant.',
    };
  }
}

export async function transcribeAudioBuffer(params: {
  base64Audio: string;
  mimeType: string;
  language: ServerLanguageCode;
}): Promise<{ transcript: string }> {
  const ai = getClient();
  const langInfo = getLanguageOption(params.language);

  const response = await withTimeoutAndRetry(() =>
    ai.models.generateContent({
      model: TRANSCRIBE_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: params.mimeType,
              data: params.base64Audio,
            },
          },
          {
            text: `Transcribe the spoken audio accurately. Expected primary language is ${langInfo.name} (${langInfo.nativeLabel}), and the speaker may naturally mix English, Tamil, Thanglish (Tamil spoken with English words), or Hindi. Preserve the spoken meaning accurately. Return only the clean transcription text without extra commentary.`,
          },
        ],
      },
    })
  );

  const transcript = response.text?.trim() ?? '';
  return { transcript };
}

export interface GeminiTtsRequestConfig {
  resolvedLanguage: ServerLanguageCode;
  bcp47: string;
  languageName: string;
  nativeLabel: string;
  voiceName: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
  styleText: string;
  clippedText: string;
  primaryModel: string;
  fallbackModel: string;
  apiVersion: string;
}

function clipTextOnSentenceBoundary(raw: string, maxChars = 2400): string {
  const trimmed = raw.trim();
  if (trimmed.length <= maxChars) return trimmed;
  const slice = trimmed.slice(0, maxChars);
  const lastBoundary = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? '),
    slice.lastIndexOf('। '),
    slice.lastIndexOf('.\n')
  );
  if (lastBoundary > maxChars * 0.6) {
    return slice.slice(0, lastBoundary + 1).trim();
  }
  return slice.trim();
}

/**
 * Pure builder for Gemini 3.8 TTS configuration using the centralized 32-language
 * voice registry (`shared/voiceConfig.ts`).
 * Uses Gemini Developer API `v1beta`, where `Part.speechMetadata` and
 * `GenerationConfig.speechConfig` are officially defined.
 */
export function buildGeminiTtsRequest(
  text: string,
  language: ServerLanguageCode
): GeminiTtsRequestConfig {
  const clippedText = clipTextOnSentenceBoundary(text, 2400);
  const resolved = resolveSpeechLanguage(clippedText, language);
  const langInfo = getLanguageOption(resolved.speechLanguage);
  const voiceProfile = getMultilingualVoiceProfile(resolved.speechLanguage);

  return {
    resolvedLanguage: resolved.speechLanguage,
    bcp47: voiceProfile.bcp47,
    languageName: langInfo.name,
    nativeLabel: langInfo.nativeLabel,
    voiceName: voiceProfile.geminiVoiceName,
    styleText: voiceProfile.geminiStyle,
    clippedText,
    primaryModel: TTS_MODEL,
    fallbackModel: FALLBACK_TTS_MODEL,
    apiVersion: TTS_API_VERSION,
  };
}

/**
 * Ensures Gemini TTS audio is always valid and browser-playable via HTMLAudioElement
 * or Web Audio `decodeAudioData`.
 * - Rejects empty or corrupt payloads (< 16 bytes) with `TTS_EMPTY`.
 * - Passes through valid RIFF/WAVE files (`RIFF....WAVE`) untouched (no double-wrapping).
 * - Passes through compressed formats (MP3/OGG/WebM/MP4/FLAC) untouched.
 * - Dynamically wraps raw PCM (`audio/L16`, `audio/pcm`, etc.) using parsed sample rate,
 *   channel count, and bit depth into a standard 44-byte RIFF/WAVE header.
 */
export function ensurePlayableWavAudio(
  base64Audio: string,
  mimeType?: string
): {
  base64Wav: string;
  mimeType: string;
  rawMimeType: string;
  isValidRiffWave: boolean;
  headerPatched: boolean;
} {
  const cleanedB64 = base64Audio.trim();
  if (!cleanedB64) {
    throw new AiServiceError('Speech audio payload was empty.', 502, 'TTS_EMPTY');
  }

  const raw = Buffer.from(cleanedB64, 'base64');
  if (raw.length < 16) {
    throw new AiServiceError('Speech audio payload was invalid or truncated.', 502, 'TTS_INVALID');
  }

  const normalizedMime = (mimeType || '').trim().toLowerCase();
  const rawMimeType = normalizedMime || 'unknown';

  // 1. Already a standard RIFF/WAVE container — verify header chunk sizes so Chromium's
  //    `AudioContext.decodeAudioData()` never rejects streaming placeholder sizes (0 or 0xFFFFFFFF).
  if (
    raw.length >= 44 &&
    raw.subarray(0, 4).toString('ascii') === 'RIFF' &&
    raw.subarray(8, 12).toString('ascii') === 'WAVE'
  ) {
    const expectedRiffSize = raw.length - 8;
    const declaredRiffSize = raw.readUInt32LE(4);
    let headerPatched = false;
    let patched = raw;

    // Locate the 'data' subchunk starting after the 12-byte RIFF/WAVE header
    let dataChunkOffset = -1;
    let offset = 12;
    while (offset + 8 <= raw.length) {
      const chunkId = raw.subarray(offset, offset + 4).toString('ascii');
      const chunkSize = raw.readUInt32LE(offset + 4);
      if (chunkId === 'data') {
        dataChunkOffset = offset;
        break;
      }
      if (chunkSize === 0 || chunkSize === 0xffffffff || offset + 8 + chunkSize > raw.length) {
        break;
      }
      offset += 8 + chunkSize + (chunkSize % 2);
    }

    const riffSizeInvalid =
      declaredRiffSize === 0 ||
      declaredRiffSize === 0xffffffff ||
      declaredRiffSize > expectedRiffSize;

    const declaredDataSize = dataChunkOffset >= 0 ? raw.readUInt32LE(dataChunkOffset + 4) : -1;
    const expectedDataSize = dataChunkOffset >= 0 ? raw.length - (dataChunkOffset + 8) : -1;
    const dataSizeInvalid =
      dataChunkOffset >= 0 &&
      (declaredDataSize === 0 ||
        declaredDataSize === 0xffffffff ||
        declaredDataSize > expectedDataSize);

    if (riffSizeInvalid || dataSizeInvalid) {
      patched = Buffer.from(raw);
      if (riffSizeInvalid) {
        patched.writeUInt32LE(expectedRiffSize, 4);
      }
      if (dataSizeInvalid && dataChunkOffset >= 0) {
        patched.writeUInt32LE(expectedDataSize, dataChunkOffset + 4);
      }
      headerPatched = true;
    }

    return {
      base64Wav: headerPatched ? patched.toString('base64') : cleanedB64,
      mimeType: 'audio/wav',
      rawMimeType,
      isValidRiffWave: true,
      headerPatched,
    };
  }

  // 2. Already a supported compressed audio container (MP3 / OGG / FLAC / WebM / MP4 / AAC)
  const isCompressedMime = /^audio\/(mpeg|mp3|ogg|webm|mp4|aac|flac)\b/.test(normalizedMime);
  const hasKnownCompressedMagic =
    (raw.length >= 3 && raw.subarray(0, 3).toString('ascii') === 'ID3') ||
    (raw.length >= 4 && raw.subarray(0, 4).toString('ascii') === 'OggS') ||
    (raw.length >= 4 && raw.subarray(0, 4).toString('ascii') === 'fLaC') ||
    (raw.length >= 2 && raw[0] === 0xff && (raw[1] & 0xe0) === 0xe0);

  if (isCompressedMime || hasKnownCompressedMagic) {
    return {
      base64Wav: cleanedB64,
      mimeType: normalizedMime.startsWith('audio/') ? normalizedMime.split(';')[0] : 'audio/mpeg',
      rawMimeType,
      isValidRiffWave: false,
      headerPatched: false,
    };
  }

  // 3. Wrap headerless raw PCM in a valid 44-byte RIFF/WAVE header (parsing rate/channels/bits dynamically)
  const rateMatch = normalizedMime.match(/rate=(\d+)/);
  const sampleRate = rateMatch ? Math.max(8000, Math.min(96000, Number(rateMatch[1]))) : 24000;
  const channelsMatch = normalizedMime.match(/channels=(\d+)/);
  const numChannels = channelsMatch ? Math.max(1, Math.min(2, Number(channelsMatch[1]))) : 1;
  const bitsPerSample = normalizedMime.includes('l8') || normalizedMime.includes('pcm8') ? 8 : 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = raw.length;

  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16); // PCM fmt chunk size
  header.writeUInt16LE(1, 20); // AudioFormat = 1 (linear PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(dataSize, 40);

  const wavBuffer = Buffer.concat([header, raw]);
  return {
    base64Wav: wavBuffer.toString('base64'),
    mimeType: 'audio/wav',
    rawMimeType,
    isValidRiffWave: true,
    headerPatched: false,
  };
}

function runWithTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  signal?: AbortSignal
): Promise<T> {
  if (signal?.aborted) {
    return Promise.reject(new AiServiceError('Speech synthesis was cancelled.', 499, 'CANCELLED'));
  }

  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const cleanup = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new AiServiceError('Speech synthesis was cancelled.', 499, 'CANCELLED'));
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new AiServiceError('Speech synthesis timed out.', 504, 'TIMEOUT'));
    }, timeoutMs);

    signal?.addEventListener('abort', onAbort, { once: true });

    promise.then(
      (value) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(value);
      },
      (err) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(err);
      }
    );
  });
}

/**
 * Determines whether a styled-tier failure is independent of `speechMetadata`
 * (e.g. 404 model unavailable, per-model quota/rate-limit, timeout, or transient network failure),
 * allowing the fallback loop to jump immediately to the next independent-quota model
 * without wasting a redundant round-trip on the same model's plain tier.
 */
export function shouldSkipSameModelPlainTier(errorCode: string): boolean {
  return (
    errorCode === 'MODEL_NOT_FOUND' ||
    errorCode === 'TIMEOUT' ||
    errorCode === 'NETWORK_ERROR' ||
    errorCode === 'RATE_LIMIT' ||
    errorCode === 'QUOTA_EXHAUSTED'
  );
}

interface TtsModelCooldownEntry {
  untilMs: number;
  code: 'RATE_LIMIT' | 'QUOTA_EXHAUSTED';
  quotaScope: QuotaScope;
  retryAfterSeconds?: number;
}

const MAX_DAILY_QUOTA_COOLDOWN_MS = 60 * 60 * 1000; // 1 hour cap so key/quota updates recover automatically
const MAX_RATE_LIMIT_COOLDOWN_MS = 120 * 1000;
const DEFAULT_RATE_LIMIT_COOLDOWN_MS = 45 * 1000;

const ttsModelCooldowns = new Map<string, TtsModelCooldownEntry>();

export function clearTtsModelCooldownsForTest(): void {
  ttsModelCooldowns.clear();
}

export function getTtsModelCooldownState(model: string): TtsModelCooldownEntry | null {
  const entry = ttsModelCooldowns.get(model);
  if (!entry) return null;
  if (Date.now() >= entry.untilMs) {
    ttsModelCooldowns.delete(model);
    return null;
  }
  return { ...entry };
}

function recordTtsModelCooldown(model: string, err: AiServiceError): void {
  const isHard = err.code === 'QUOTA_EXHAUSTED';
  const durationMs = isHard
    ? Math.min(
        Math.max(60_000, (err.retryAfterSeconds ?? 3600) * 1000),
        MAX_DAILY_QUOTA_COOLDOWN_MS
      )
    : Math.min(
        Math.max(10_000, (err.retryAfterSeconds ?? 45) * 1000),
        MAX_RATE_LIMIT_COOLDOWN_MS
      ) || DEFAULT_RATE_LIMIT_COOLDOWN_MS;

  ttsModelCooldowns.set(model, {
    untilMs: Date.now() + durationMs,
    code: isHard ? 'QUOTA_EXHAUSTED' : 'RATE_LIMIT',
    quotaScope: err.quotaScope ?? (isHard ? 'daily-free-tier' : 'rate-limit'),
    retryAfterSeconds: err.retryAfterSeconds ?? Math.ceil(durationMs / 1000),
  });
}

export async function synthesizeSpeechAudio(params: {
  text: string;
  language: ServerLanguageCode;
  requestId?: string;
  signal?: AbortSignal;
  ttsClientOverride?: Pick<GoogleGenAI, 'models'>;
}): Promise<{
  base64Wav: string;
  mimeType: string;
  rawMimeType: string;
  isValidRiffWave: boolean;
  resolvedLanguage: ServerLanguageCode;
  model: string;
  tierUsed: string;
  tiersAttempted: number;
  byteLength: number;
  durationMs: number;
  wavWrapMs: number;
}> {
  const startedAt = performance.now();
  const ai = params.ttsClientOverride ?? getTtsClient();
  const cfg = buildGeminiTtsRequest(params.text, params.language);
  const requestId = params.requestId || 'tts-adhoc';

  if (!cfg.clippedText) {
    throw new AiServiceError('No text provided for speech synthesis.', 400, 'BAD_REQUEST');
  }

  // Exact documented Gemini 3.8 TTS request shape sent over `v1beta`
  // (where `Part.speechMetadata` and `GenerationConfig.speechConfig` are defined).
  const invokeTts = (model: string, includeStyle: boolean) =>
    runWithTimeout(
      ai.models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [
              includeStyle
                ? {
                    text: cfg.clippedText,
                    speechMetadata: {
                      style: cfg.styleText,
                    },
                  }
                : {
                    text: cfg.clippedText,
                  },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: cfg.voiceName },
            },
          },
        },
      }),
      TTS_TIER_TIMEOUT_MS,
      params.signal
    );

  // Ordered verified `v1beta` TTS fallback tiers (zero delay between tiers;
  // each model has its own independent per-model quota bucket):
  // 1) Primary fast model (`gemini-3.8-flash-lite-tts`) with native pronunciation style
  // 2) Primary fast model (`gemini-3.8-flash-lite-tts`) plain text (without speechMetadata)
  // 3) Flagship audio model (`gemini-3.8-flash-tts`) with native pronunciation style
  // 4) Flagship audio model (`gemini-3.8-flash-tts`) plain text
  const tiers: Array<{ label: string; model: string; includeStyle: boolean }> = [
    { label: 'lite-styled', model: cfg.primaryModel, includeStyle: true },
    { label: 'lite-plain', model: cfg.primaryModel, includeStyle: false },
    { label: 'flash-styled', model: cfg.fallbackModel, includeStyle: true },
    { label: 'flash-plain', model: cfg.fallbackModel, includeStyle: false },
  ];

  let lastErr: unknown = null;
  let tiersAttempted = 0;
  const skippedModels = new Set<string>();
  let cooldownSkippedErr: AiServiceError | null = null;

  for (const tier of tiers) {
    if (params.signal?.aborted) {
      throw new AiServiceError('Speech synthesis was cancelled.', 499, 'CANCELLED');
    }
    if (!tier.includeStyle && skippedModels.has(tier.model)) {
      continue;
    }

    // Skip models currently known to have an active quota/rate-limit cooldown in 0ms
    const activeCooldown = getTtsModelCooldownState(tier.model);
    if (activeCooldown) {
      skippedModels.add(tier.model);
      const remainingSec = Math.max(1, Math.ceil((activeCooldown.untilMs - Date.now()) / 1000));
      cooldownSkippedErr = new AiServiceError(
        activeCooldown.code === 'QUOTA_EXHAUSTED'
          ? 'The Gemini API daily Free Tier quota for all configured voice models has been reached.'
          : 'The AI voice service is temporarily rate-limited. Please wait a moment and try again.',
        429,
        activeCooldown.code,
        {
          retryAfterSeconds: activeCooldown.retryAfterSeconds ?? remainingSec,
          quotaScope: activeCooldown.quotaScope,
        }
      );
      continue;
    }

    tiersAttempted++;
    const tierStart = performance.now();
    try {
      const response = await invokeTts(tier.model, tier.includeStyle);
      const audioPart = response.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
      const base64Audio = audioPart?.inlineData?.data;
      if (!base64Audio) {
        lastErr = new AiServiceError('Speech audio could not be generated.', 502, 'TTS_EMPTY');
        console.warn(
          `[Speak2Learn TTS] [${requestId}] Tier ${tier.label} (${tier.model}, ${cfg.apiVersion}, ${cfg.resolvedLanguage}) returned empty audio in ${Math.round(performance.now() - tierStart)}ms.`
        );
        continue;
      }

      const wrapStart = performance.now();
      const playable = ensurePlayableWavAudio(base64Audio, audioPart?.inlineData?.mimeType);
      const wavWrapMs = Number((performance.now() - wrapStart).toFixed(2));
      const byteLength = Buffer.from(playable.base64Wav, 'base64').length;
      const durationMs = Math.round(performance.now() - startedAt);

      console.info('[Speak2Learn TTS Timing]', {
        requestId,
        httpStatus: 200,
        language: cfg.resolvedLanguage,
        chars: cfg.clippedText.length,
        model: tier.model,
        tierUsed: tier.label,
        tiersAttempted,
        mimeType: playable.mimeType,
        rawMimeType: playable.rawMimeType,
        isValidRiffWave: playable.isValidRiffWave,
        headerPatched: playable.headerPatched,
        durationMs,
        wavWrapMs,
        byteLength,
      });

      return {
        base64Wav: playable.base64Wav,
        mimeType: playable.mimeType,
        rawMimeType: playable.rawMimeType,
        isValidRiffWave: playable.isValidRiffWave,
        resolvedLanguage: cfg.resolvedLanguage,
        model: tier.model,
        tierUsed: tier.label,
        tiersAttempted,
        byteLength,
        durationMs,
        wavWrapMs,
      };
    } catch (err) {
      const classified = classifyError(err);
      lastErr = classified;
      const rawReason = err instanceof Error ? err.message.slice(0, 260) : String(err).slice(0, 260);
      console.warn(
        `[Speak2Learn TTS] [${requestId}] Tier ${tier.label} (${tier.model}, ${cfg.apiVersion}, ${cfg.resolvedLanguage}) failed in ${Math.round(performance.now() - tierStart)}ms [${classified.code}/${classified.status}]: ${rawReason}`
      );
      // Short-circuit immediately ONLY on cancellation, invalid API key, or missing key.
      // Do NOT short-circuit on per-model RATE_LIMIT / QUOTA_EXHAUSTED because
      // `gemini-3.8-flash-lite-tts` and `gemini-3.8-flash-tts` have independent per-model quotas!
      if (
        classified.code === 'CANCELLED' ||
        classified.code === 'AUTH_ERROR' ||
        classified.code === 'MISSING_API_KEY'
      ) {
        console.warn('[Speak2Learn TTS Error]', {
          requestId,
          language: cfg.resolvedLanguage,
          tiersAttempted,
          code: classified.code,
          status: classified.status,
          durationMs: Math.round(performance.now() - startedAt),
        });
        throw classified;
      }

      if (classified.code === 'RATE_LIMIT' || classified.code === 'QUOTA_EXHAUSTED') {
        recordTtsModelCooldown(tier.model, classified);
        skippedModels.add(tier.model);
        continue;
      }

      // If a styled tier failed due to model-unavailable, timeout, or network error,
      // skip the same model's plain tier and jump straight to the next model immediately.
      if (tier.includeStyle && shouldSkipSameModelPlainTier(classified.code)) {
        skippedModels.add(tier.model);
      }
    }
  }

  const finalErr = lastErr
    ? classifyError(lastErr)
    : cooldownSkippedErr ??
      new AiServiceError(
        'Speech synthesis is temporarily unavailable across all configured AI voice models.',
        503,
        'UPSTREAM_ERROR'
      );

  console.warn('[Speak2Learn TTS Error]', {
    requestId,
    language: cfg.resolvedLanguage,
    tiersAttempted,
    code: finalErr.code,
    status: finalErr.status,
    quotaScope: finalErr.quotaScope ?? null,
    retryAfterSeconds: finalErr.retryAfterSeconds ?? null,
    durationMs: Math.round(performance.now() - startedAt),
  });
  throw finalErr;
}
