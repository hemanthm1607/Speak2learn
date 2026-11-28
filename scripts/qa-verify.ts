import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import module from 'node:module';
import path from 'node:path';
import { SignJWT } from 'jose';
import {
  SUPPORTED_LANGUAGES,
  detectConversationalLanguageCue,
  detectScriptLanguageFromText,
  getLanguageOption,
  getLocalizedSuggestedPrompts,
  isLatinScriptLanguage,
  isThanglishText,
  resolveSpeechLanguage,
} from '../shared/languages.ts';
import {
  MULTILINGUAL_VOICE_CONFIG,
  getMultilingualVoiceProfile,
} from '../shared/voiceConfig.ts';
import {
  StreamingSentenceChunker,
  splitTextIntoSpeechChunks,
} from '../shared/speechChunker.ts';
import { ClientAiError, aiService } from '../src/services/aiService.ts';
import {
  BrowserVoiceLike,
  classifySpeechErrorKind,
  cleanTextForSpeech,
  isValidAudioPayload,
  planSpeechPlayback,
  resumeAudioContextWithTimeout,
  selectBestBrowserVoice,
  speechSynthesisService,
} from '../src/services/speechSynthesisService.ts';
import {
  AiServiceError,
  buildGeminiTtsRequest,
  classifyError,
  clearTtsModelCooldownsForTest,
  createTtsClient,
  ensurePlayableWavAudio,
  getTtsModelCooldownState,
  isNegatedOrRefusalPrompt,
  looksEducationalPrompt,
  parseGeminiQuotaError,
  prepareTutorRequest,
  shouldInjectLessonContext,
  shouldInjectProfileName,
  shouldInjectProfileRecommendations,
  shouldSkipSameModelPlainTier,
  synthesizeSpeechAudio,
  validateQuizPayload,
} from '../server/geminiService.ts';
import {
  STARTER_QUIZZES,
  getStarterQuizById,
  getStarterQuizzesForLanguage,
} from '../src/data/quizzes.ts';
import {
  formatPageSummaryForSpeech,
  formatQuizSpokenFeedback,
  formatSpeechErrorNotice,
  localizeVoiceActionConfirmation,
} from '../src/data/spokenFeedback.ts';

// Allow Node ESM tests to import Vite static asset modules (.jpg/.png/.svg)
module.registerHooks({
  load(url, context, nextLoad) {
    if (/\.(?:jpe?g|png|webp|svg)(?:\?.*)?$/i.test(url)) {
      return {
        format: 'module',
        shortCircuit: true,
        source: `export default ${JSON.stringify(url)};`,
      };
    }
    return nextLoad(url, context);
  },
});

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

const results: TestResult[] = [];

async function test(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    results.push({ name, passed: true });
    console.log(`PASS: ${name}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    results.push({ name, passed: false, error: message });
    console.error(`FAIL: ${name}\n  -> ${message}`);
  }
}

const BASE_URL = process.env.QA_BASE_URL || 'http://127.0.0.1:3000';
const PROTECTED_POST_ENDPOINTS = [
  '/api/ai/tutor',
  '/api/ai/tutor/stream',
  '/api/ai/lesson',
  '/api/ai/lesson/transform',
  '/api/ai/quiz',
  '/api/ai/quiz/recommendation',
  '/api/ai/intent',
  '/api/ai/transcribe',
  '/api/ai/tts',
];

async function run() {
  const {
    detectAppActionInMessage,
    looksLikePotentialAppCommand,
    parseDeterministicVoiceCommand,
  } = await import('../src/services/navigationRegistry.ts');
  const { LESSONS } = await import('../src/data/lessons.ts');

  // 1. Multilingual & Thanglish tests
  await test('Multilingual: exactly 32 supported languages with unique codes and valid RTL metadata', () => {
    assert.equal(SUPPORTED_LANGUAGES.length, 32);
    const codes = new Set(SUPPORTED_LANGUAGES.map((l) => l.code));
    assert.equal(codes.size, 32);
    for (const rtlCode of ['ur', 'ar', 'ks', 'sd'] as const) {
      assert.equal(getLanguageOption(rtlCode).dir, 'rtl', `${rtlCode} must be RTL`);
    }
    for (const ltrCode of ['en', 'ta', 'hi', 'te', 'ml'] as const) {
      assert.equal(getLanguageOption(ltrCode).dir, 'ltr', `${ltrCode} must be LTR`);
    }
  });

  await test('Thanglish detection: identifies natural Thanglish and avoids false positives on English', () => {
    assert.equal(isThanglishText('Enaku Python kathukudu'), true);
    assert.equal(isThanglishText('Variables explain pannu'), true);
    assert.equal(isThanglishText('Enoda progress sollu'), true);
    assert.equal(isThanglishText('Explain photosynthesis in simple terms'), false);
    assert.equal(isThanglishText('Hello, how are you today?'), false);
    assert.equal(isThanglishText('தமிழில் விளக்குங்கள்'), false);
  });

  await test('Conversational language cues: explicit switch, turn explanation, and translation safety', () => {
    const switchTa = detectConversationalLanguageCue('Switch to Tamil');
    assert.equal(switchTa.explicitSwitchTo, 'ta');

    const switchEn = detectConversationalLanguageCue('Switch to English');
    assert.equal(switchEn.explicitSwitchTo, 'en');

    const switchHi = detectConversationalLanguageCue('Switch to Hindi');
    assert.equal(switchHi.explicitSwitchTo, 'hi');

    const explainTa = detectConversationalLanguageCue('Explain this in Tamil');
    assert.equal(explainTa.turnExplanationLanguage, 'ta');
    assert.equal(explainTa.explicitSwitchTo, null);

    const explainHi = detectConversationalLanguageCue('Explain photosynthesis in Hindi');
    assert.equal(explainHi.turnExplanationLanguage, 'hi');

    const translateOnly = detectConversationalLanguageCue('Translate good morning to Tamil');
    assert.equal(translateOnly.isTranslationRequest, true);
    assert.equal(translateOnly.explicitSwitchTo, null);
  });

  // 2. Voice navigation & safety tests
  await test('Voice commands: all 18 core navigation, accessibility, speech, quiz, and auth commands', () => {
    const cases: Array<{
      input: string;
      page?: 'dashboard' | 'tutor' | 'explore' | 'lesson' | 'quiz' | 'progress' | 'settings' | 'accessibility';
      check: (res: ReturnType<typeof parseDeterministicVoiceCommand>) => void;
    }> = [
      { input: 'Open AI Tutor', check: (r) => assert.equal(r?.type === 'NAVIGATE' && r.targetPage, 'tutor') },
      { input: 'Open lessons', check: (r) => assert.equal(r?.type === 'NAVIGATE' && r.targetPage, 'explore') },
      { input: 'Show my progress', check: (r) => assert.equal(r?.type === 'NAVIGATE' && r.targetPage, 'progress') },
      { input: 'Read my progress', check: (r) => assert.equal(r?.type, 'PROGRESS_SUMMARY') },
      { input: 'Enoda progress sollu', check: (r) => assert.equal(r?.type, 'PROGRESS_SUMMARY') },
      { input: 'Open settings', check: (r) => assert.equal(r?.type === 'NAVIGATE' && r.targetPage, 'settings') },
      { input: 'Turn on Blind Mode', check: (r) => assert.equal(r?.type === 'TOGGLE_ACCESSIBILITY' && r.accessibilityEnabled, true) },
      { input: 'Turn off Blind Mode', check: (r) => assert.equal(r?.type === 'TOGGLE_ACCESSIBILITY' && r.accessibilityEnabled, false) },
      { input: 'Make text bigger', check: (r) => assert.equal(r?.type === 'TOGGLE_TEXT_SIZE' && r.largeTextEnabled, true) },
      { input: 'Read this page', check: (r) => assert.equal(r?.type, 'READ_PAGE') },
      { input: 'Stop speaking', check: (r) => assert.equal(r?.type, 'STOP_SPEAKING') },
      { input: 'Speak slower', check: (r) => assert.equal(r?.type === 'ADJUST_SPEECH_SPEED' && (r.speedDelta ?? 0) < 0, true) },
      { input: 'Quiz me', check: (r) => assert.equal(r?.type, 'START_QUIZ') },
      { input: 'Next question', page: 'quiz', check: (r) => assert.equal(r?.type === 'QUIZ_ACTION' && r.quizAction, 'next') },
      { input: 'Previous question', page: 'quiz', check: (r) => assert.equal(r?.type === 'QUIZ_ACTION' && r.quizAction, 'previous') },
      { input: 'Option A', page: 'quiz', check: (r) => assert.equal(r?.type === 'QUIZ_ACTION' && r.quizAction, 'select-A') },
      { input: 'Option B', page: 'quiz', check: (r) => assert.equal(r?.type === 'QUIZ_ACTION' && r.quizAction, 'select-B') },
      { input: 'Submit answer', page: 'quiz', check: (r) => assert.equal(r?.type === 'QUIZ_ACTION' && r.quizAction, 'submit') },
      { input: 'Sign out', check: (r) => assert.equal(r?.type, 'SIGN_OUT') },
      { input: 'Switch to Tamil', check: (r) => assert.equal(r?.type === 'SET_LANGUAGE' && r.language, 'ta') },
      { input: 'Switch to English', check: (r) => assert.equal(r?.type === 'SET_LANGUAGE' && r.language, 'en') },
      { input: 'Switch to Hindi', check: (r) => assert.equal(r?.type === 'SET_LANGUAGE' && r.language, 'hi') },
    ];

    for (const c of cases) {
      const parsed = parseDeterministicVoiceCommand(c.input, c.page ?? 'dashboard');
      assert.ok(parsed, `Expected deterministic command for "${c.input}"`);
      c.check(parsed);
    }
  });

  await test('Voice commands: ambiguous/destructive safety and non-hijacking of casual/tutor chat', () => {
    assert.equal(parseDeterministicVoiceCommand('clear my history', 'dashboard')?.type, 'CLARIFY');
    assert.equal(parseDeterministicVoiceCommand('Option A or Option B', 'quiz')?.type, 'CLARIFY');
    assert.equal(parseDeterministicVoiceCommand('change language to Klingon', 'dashboard')?.type, 'CLARIFY');

    for (const naturalPrompt of [
      'Hi',
      'Hello',
      'How are you?',
      'Enaku Python kathukudu',
      'Variables explain pannu',
      'Explain this in Tamil',
    ]) {
      assert.equal(
        parseDeterministicVoiceCommand(naturalPrompt, 'dashboard'),
        null,
        `"${naturalPrompt}" must not be hijacked as a deterministic navigation command`
      );
    }
  });

  // 3. Speech cleanliness, Tamil & multilingual TTS/voice selection, fallback & session reset
  await test('Speech synthesis: markdown stripping and session history reset isolation', () => {
    const cleaned = cleanTextForSpeech('**Photosynthesis**: `CO2` + *H2O* -> [Glucose](https://example.com)');
    assert.equal(cleaned.includes('**'), false);
    assert.equal(cleaned.includes('`'), false);
    assert.equal(cleaned.includes('https://'), false);
    assert.equal(cleaned.includes('Photosynthesis'), true);

    speechSynthesisService.resetHistory();
    assert.equal(speechSynthesisService.getLastSpokenText(), '');
  });

  await test('Speech language & TTS: Tamil selected resolves to ta-IN (even with English tech terms) and builds strict Tamil Gemini TTS config', () => {
    const mixedTamil = 'வணக்கம்! Python variables என்றால் தரவை சேமிக்கும் பெட்டி போல செயல்படும்.';
    const resolved = resolveSpeechLanguage(mixedTamil, 'ta');
    assert.equal(resolved.speechLanguage, 'ta');
    assert.equal(resolved.bcp47, 'ta-IN');
    assert.equal(resolved.preferAiTts, true);
    assert.equal(resolved.isRomanizedIndian, false);

    const ttsCfg = buildGeminiTtsRequest(mixedTamil, 'ta');
    assert.equal(ttsCfg.resolvedLanguage, 'ta');
    assert.equal(ttsCfg.bcp47, 'ta-IN');
    assert.equal(ttsCfg.languageName, 'Tamil');
    assert.equal(ttsCfg.nativeLabel, 'தமிழ்');
    assert.equal(ttsCfg.styleText.includes('Tamil'), true);
    assert.equal(ttsCfg.styleText.includes('ta-IN'), true);
    assert.equal(ttsCfg.styleText.includes('Do not translate into English'), true);
    assert.equal(ttsCfg.primaryModel, 'gemini-3.8-flash-lite-tts');
    assert.equal(ttsCfg.fallbackModel, 'gemini-3.8-flash-tts');

    // Telugu TTS request config
    const teluguSample = 'కిరణజన్య సంయోగక్రియ అంటే మొక్కలు సూర్యరశ్మితో ఆహారం తయారు చేసే ప్రక్రియ.';
    const teluguTts = buildGeminiTtsRequest(teluguSample, 'te');
    assert.equal(teluguTts.resolvedLanguage, 'te');
    assert.equal(teluguTts.bcp47, 'te-IN');
    assert.equal(teluguTts.languageName, 'Telugu');
    assert.equal(teluguTts.nativeLabel, 'తెలుగు');
    assert.equal(teluguTts.styleText.includes('Telugu'), true);
    assert.equal(teluguTts.styleText.includes('te-IN'), true);

    // Raw PCM (audio/L16 24kHz mono) gets wrapped into a valid 44-byte RIFF/WAVE header
    const rawPcm = Buffer.alloc(64, 0x11).toString('base64');
    const wrapped = ensurePlayableWavAudio(rawPcm, 'audio/L16;codec=pcm;rate=24000');
    assert.equal(wrapped.mimeType, 'audio/wav');
    const wavBuf = Buffer.from(wrapped.base64Wav, 'base64');
    assert.equal(wavBuf.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(wavBuf.subarray(8, 12).toString('ascii'), 'WAVE');
    assert.equal(wavBuf.readUInt16LE(22), 1);
    assert.equal(wavBuf.readUInt32LE(24), 24000);
    assert.equal(wavBuf.readUInt16LE(34), 16);
    assert.equal(wavBuf.length, 44 + 64);

    // Dynamic stereo 16kHz PCM wrapping
    const stereoWrapped = ensurePlayableWavAudio(rawPcm, 'audio/L16;codec=pcm;rate=16000;channels=2');
    const stereoBuf = Buffer.from(stereoWrapped.base64Wav, 'base64');
    assert.equal(stereoBuf.readUInt16LE(22), 2);
    assert.equal(stereoBuf.readUInt32LE(24), 16000);

    // Already-valid WAV passes through untouched (never double-wrapped)
    const passthrough = ensurePlayableWavAudio(wrapped.base64Wav, 'audio/wav');
    assert.equal(passthrough.base64Wav, wrapped.base64Wav);
    assert.equal(passthrough.mimeType, 'audio/wav');

    // Compressed MP3 passes through untouched
    const fakeMp3 = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(32, 0x22)]).toString('base64');
    const mp3Passthrough = ensurePlayableWavAudio(fakeMp3, 'audio/mpeg');
    assert.equal(mp3Passthrough.base64Wav, fakeMp3);
    assert.equal(mp3Passthrough.mimeType, 'audio/mpeg');

    // Empty and truncated audio payloads are rejected cleanly
    assert.throws(() => ensurePlayableWavAudio('', 'audio/wav'));
    assert.throws(() => ensurePlayableWavAudio(Buffer.from('short').toString('base64'), 'audio/wav'));
  });

  await test('Gemini TTS v1beta client & REST schema verification (prevents v1 HTTP 400 speechConfig/speechMetadata rejection)', async () => {
    const ttsClient = createTtsClient('diagnostic-non-secret-placeholder');
    const apiClient = (ttsClient as unknown as { apiClient: { getApiVersion: () => string } }).apiClient;
    assert.equal(apiClient.getApiVersion(), 'v1beta', 'TTS client MUST target v1beta');

    const taReq = buildGeminiTtsRequest('வணக்கம், நான் உங்கள் AI உதவியாளர்.', 'ta');
    assert.equal(taReq.apiVersion, 'v1beta');
    assert.equal(taReq.primaryModel, 'gemini-3.8-flash-lite-tts');
    assert.equal(taReq.fallbackModel, 'gemini-3.8-flash-tts');
    assert.equal(taReq.resolvedLanguage, 'ta');

    const teReq = buildGeminiTtsRequest('నమస్కారం, నేను మీ AI సహాయకుడిని.', 'te');
    assert.equal(teReq.apiVersion, 'v1beta');
    assert.equal(teReq.resolvedLanguage, 'te');

    const hiReq = buildGeminiTtsRequest('नमस्ते। आप कैसे हैं?', 'hi');
    assert.equal(hiReq.apiVersion, 'v1beta');
    assert.equal(hiReq.resolvedLanguage, 'hi');

    // Verify against Google's live public Discovery document that v1beta supports speechConfig & speechMetadata
    const v1BetaRes = await fetch('https://generativelanguage.googleapis.com/$discovery/rest?version=v1beta');
    assert.equal(v1BetaRes.status, 200);
    const v1BetaDoc = (await v1BetaRes.json()) as {
      schemas?: {
        GenerationConfig?: { properties?: Record<string, unknown> };
        Part?: { properties?: Record<string, unknown> };
      };
    };
    assert.equal('speechConfig' in (v1BetaDoc.schemas?.GenerationConfig?.properties ?? {}), true);
    assert.equal('speechMetadata' in (v1BetaDoc.schemas?.Part?.properties ?? {}), true);
  });

  await test('Granular speech error classification: separates autoplay, auth, model, quota, 400, timeout, network, decode, and TTS errors', () => {
    assert.equal(classifySpeechErrorKind(new DOMException('Blocked', 'NotAllowedError')), 'autoplay-blocked');
    assert.equal(classifySpeechErrorKind(new DOMException('Bad audio', 'NotSupportedError')), 'audio-decode-failed');
    assert.equal(classifySpeechErrorKind(new DOMException('Corrupt', 'EncodingError')), 'audio-decode-failed');
    assert.equal(classifySpeechErrorKind(new ClientAiError('Unauth', 'UNAUTHORIZED', 401)), 'auth-expired');
    assert.equal(classifySpeechErrorKind(new ClientAiError('Denied', 'AUTH_ERROR', 403)), 'api-auth-error');
    assert.equal(classifySpeechErrorKind(new ClientAiError('No key', 'MISSING_API_KEY', 503)), 'api-auth-error');
    assert.equal(classifySpeechErrorKind(new ClientAiError('Missing model', 'MODEL_NOT_FOUND', 404)), 'model-unavailable');
    assert.equal(classifySpeechErrorKind(new ClientAiError('Quota', 'RATE_LIMIT', 429)), 'rate-limit');
    assert.equal(classifySpeechErrorKind(new ClientAiError('Rejected', 'REQUEST_REJECTED', 400)), 'request-rejected');
    assert.equal(classifySpeechErrorKind(new ClientAiError('Timeout', 'TIMEOUT', 504)), 'timeout');
    assert.equal(classifySpeechErrorKind(new ClientAiError('Offline', 'NETWORK_ERROR', 0)), 'network-error');
    assert.equal(classifySpeechErrorKind(new ClientAiError('Empty', 'TTS_EMPTY', 502)), 'tts-generation-failed');

    // Verify Tamil, Telugu, and Hindi localized notices for distinct failure categories
    for (const kind of [
      'api-auth-error',
      'model-unavailable',
      'rate-limit',
      'request-rejected',
      'timeout',
      'network-error',
      'audio-decode-failed',
      'tts-generation-failed',
      'autoplay-blocked',
    ] as const) {
      assert.match(formatSpeechErrorNotice(kind, 'ta'), /[\u0B80-\u0BFF]/, `Tamil notice missing for ${kind}`);
      assert.match(formatSpeechErrorNotice(kind, 'te'), /[\u0C00-\u0C7F]/, `Telugu notice missing for ${kind}`);
      assert.match(formatSpeechErrorNotice(kind, 'hi'), /[\u0900-\u097F]/, `Hindi notice missing for ${kind}`);
      assert.ok(formatSpeechErrorNotice(kind, 'en').length > 15, `English notice missing for ${kind}`);
    }
  });

  await test('Centralized voice config: all 32 languages defined with strict non-English fallback safety', () => {
    assert.equal(Object.keys(MULTILINGUAL_VOICE_CONFIG).length, 32);
    for (const lang of SUPPORTED_LANGUAGES) {
      const profile = getMultilingualVoiceProfile(lang.code);
      assert.equal(profile.code, lang.code);
      assert.equal(profile.bcp47, lang.bcp47);
      assert.ok(profile.browserLangPrefixes.length >= 2);
      assert.ok(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'].includes(profile.geminiVoiceName));
      assert.ok(profile.geminiStyle.length > 20);
      if (lang.code === 'en') {
        assert.equal(profile.primaryProvider, 'browser');
        assert.equal(profile.allowUnverifiedBrowserFallback, true);
      } else {
        assert.equal(profile.primaryProvider, 'gemini');
        assert.equal(profile.allowUnverifiedBrowserFallback, false);
      }
    }
  });

  await test('Anti-language-mixing, dual-language separation & conversation memory (prepareTutorRequest)', () => {
    // 1. Telugu selected after earlier Tamil turns -> strictly Telugu, no Thanglish bleed
    const teluguAfterTamil = prepareTutorRequest({
      prompt: 'Python గురించి సులభంగా చెప్పు',
      language: 'te',
      conversationStyle: 'thanglish', // even if stale style was passed, non-Tamil resets it!
      history: [
        { role: 'user', text: 'வணக்கம்' },
        { role: 'assistant', text: 'வணக்கம்! இன்று என்ன கற்கலாம்?' },
      ],
    });
    assert.equal(teluguAfterTamil.meta.responseLanguage, 'te');
    assert.equal(teluguAfterTamil.meta.responseStyle, 'auto');
    assert.equal(teluguAfterTamil.systemInstruction.includes('Telugu (తెలుగు)'), true);
    assert.equal(teluguAfterTamil.systemInstruction.includes('STRICT LANGUAGE RULE'), true);
    assert.equal(teluguAfterTamil.systemInstruction.includes('Do NOT mix in Tamil'), true);

    // 2. Dual-language separation: Telugu explanation teaching English
    const dualTeEn = prepareTutorRequest({
      prompt: 'Teach me English using Telugu',
      language: 'te',
      history: [],
    });
    assert.equal(dualTeEn.meta.responseLanguage, 'te');
    assert.equal(dualTeEn.meta.detectedTargetLanguage, 'en');
    assert.equal(dualTeEn.systemInstruction.includes('DUAL-LANGUAGE LEARNING MODE'), true);

    // 3. Tamil explanation teaching Hindi
    const dualTaHi = prepareTutorRequest({
      prompt: 'Can you teach me Hindi?',
      language: 'ta',
      history: [],
    });
    assert.equal(dualTaHi.meta.responseLanguage, 'ta');
    assert.equal(dualTaHi.meta.detectedTargetLanguage, 'hi');

    // 4. Conversation memory: remembers name/nickname across turns
    const nameRecall = prepareTutorRequest({
      prompt: 'What is my name?',
      language: 'en',
      learnerName: 'Learner',
      history: [
        { role: 'user', text: 'My name is Speaker. Call me Speak.' },
        { role: 'assistant', text: 'Nice to meet you, Speak!' },
      ],
    });
    assert.equal(nameRecall.contents.length, 3);
    assert.equal(nameRecall.contents[0].parts[0].text.includes('Call me Speak'), true);
    assert.equal(nameRecall.systemInstruction.includes('Conversation memory'), true);

    // 5. Natural conversation utterances NEVER intercepted by deterministic/intent routers
    const conversationalSamples = [
      'Hi',
      'Hello',
      'How are you?',
      'எப்படி இருக்க?',
      'ఎలా ఉన్నావు?',
      'Enaku Python kathukudu',
      'Can you teach me Hindi?',
      'Explain Newtons laws',
      'What is my name?',
      'My name is Speaker. Call me Speak.',
      'Tell me a story',
      'Tell me a joke',
      'Give me another example',
      'Explain it more simply',
      'Continue',
    ];
    for (const sample of conversationalSamples) {
      assert.equal(
        detectAppActionInMessage(sample, 'tutor', []),
        null,
        `"${sample}" must go directly to Gemini, not deterministic command interception`
      );
      assert.equal(
        looksLikePotentialAppCommand(sample),
        false,
        `"${sample}" must NOT trigger an extra /api/ai/intent round-trip`
      );
    }

    // 6. Localized suggested prompts for Telugu never include Tamil/Thanglish
    const teluguPrompts = getLocalizedSuggestedPrompts('te');
    assert.ok(teluguPrompts.length >= 3);
    assert.match(teluguPrompts[0], /[\u0C00-\u0C7F]/);
    assert.equal(teluguPrompts.some((p) => p.toLowerCase().includes('kathukudu')), false);
  });

  await test('Repeat Last Audio cache & per-user audio isolation (resetHistory wipes cached audio)', () => {
    speechSynthesisService.resetHistory();
    assert.equal(speechSynthesisService.getCacheSize(), 0);

    const sampleBytes = new Uint8Array(64).fill(7);
    const teluguText = 'నమస్కారం! ఈరోజు మనం సైన్స్ నేర్చుకుందాం.';
    speechSynthesisService.cacheAudioEntry({
      text: teluguText,
      language: 'te',
      audioBytes: sampleBytes,
      mimeType: 'audio/wav',
    });

    assert.equal(speechSynthesisService.getCacheSize(), 1);
    assert.equal(speechSynthesisService.hasCachedAudio(teluguText, 'te'), true);

    // Multi-chunk pipelined response caching (Tamil)
    const tamilFull = 'வணக்கம்! இன்று நாம் Python கற்கலாம். இது மிகவும் எளிமையான மொழி.';
    speechSynthesisService.cacheAudioChunks({
      text: tamilFull,
      language: 'ta',
      chunks: [
        { audioBytes: new Uint8Array(64).fill(1), mimeType: 'audio/wav' },
        { audioBytes: new Uint8Array(64).fill(2), mimeType: 'audio/wav' },
      ],
    });
    assert.equal(speechSynthesisService.getCacheSize(), 2);
    assert.equal(speechSynthesisService.hasCachedAudio(tamilFull, 'ta'), true);

    // Sign-out / account switch MUST clear all cached audio bytes completely
    speechSynthesisService.resetHistory();
    assert.equal(speechSynthesisService.getCacheSize(), 0);
    assert.equal(speechSynthesisService.hasCachedAudio(teluguText, 'te'), false);
    assert.equal(speechSynthesisService.hasCachedAudio(tamilFull, 'ta'), false);
    assert.equal(speechSynthesisService.getLastSpokenText(), '');
  });

  await test('StreamingSentenceChunker: multilingual early first-sentence flush, strict ordering, zero truncation & abbreviation safety', () => {
    // 1. Tamil incremental streaming flushes sentence 1 BEFORE full response arrives
    const taFull =
      'வணக்கம்! இன்று நாம் Python அடிப்படைகளை எளிமையாகக் கற்கலாம். மாறிகள் என்பது தகவல்களைச் சேமிக்கும் பெட்டிகள் போன்றவை. முதலில் ஒரு சிறிய உதாரணத்தைப் பார்ப்போம்.';
    const taChunker = new StreamingSentenceChunker();
    const taEmitted: string[] = [];
    let firstFlushCharIndex = -1;
    for (let i = 0; i < taFull.length; i += 10) {
      const piece = taFull.slice(i, i + 10);
      const ready = taChunker.push(piece);
      if (ready.length > 0 && firstFlushCharIndex === -1) {
        firstFlushCharIndex = i + piece.length;
      }
      taEmitted.push(...ready);
    }
    taEmitted.push(...taChunker.flush());
    assert.ok(taEmitted.length >= 2, `Expected >=2 Tamil chunks, got ${taEmitted.length}`);
    assert.ok(
      firstFlushCharIndex > 0 && firstFlushCharIndex < taFull.length,
      'First Tamil sentence must flush BEFORE the stream completes'
    );
    assert.equal(taEmitted.join(' '), taFull, 'Tamil chunking must preserve exact order with zero truncation');

    // 2. Telugu, Hindi (Devanagari danda), Malayalam, Kannada zero-truncation check
    const samples = [
      'నమస్కారం! ఈరోజు మనం పైథాన్ ప్రోగ్రామింగ్ నేర్చుకుందాం. ఇది చాలా సులభమైన భాష.',
      'नमस्ते! आज हम पायथन प्रोग्रामिंग सीखेंगे। यह बहुत आसान और उपयोगी भाषा है।',
      'നമസ്കారం! ഇന്ന് നമുക്ക് സയൻസ് പഠിക്കാം. ഇത് വളരെ രസകരമാണ്.',
      'ನಮಸ್ಕಾರ! ಇಂದು ನಾವು ವಿಜ್ಞಾನವನ್ನು ಕಲಿಯೋಣ. ಇದು ತುಂಬಾ ಸುಲಭವಾಗಿದೆ.',
    ];
    for (const sample of samples) {
      const chunks = splitTextIntoSpeechChunks(sample);
      assert.ok(chunks.length >= 1);
      assert.equal(chunks.join(' '), sample, 'Chunker must never drop or reorder multilingual text');
    }

    // 3. Abbreviations & decimals must NOT cause premature breaks
    const engWithDecimals =
      'Dr. Rao explained that pi is approximately 3.14 in math. That makes circle calculations easy!';
    const engChunks = splitTextIntoSpeechChunks(engWithDecimals);
    assert.equal(engChunks[0].includes('Dr. Rao') && engChunks[0].includes('3.14'), true);
    assert.equal(engChunks.join(' '), engWithDecimals);
  });

  await test('Performance optimization: history trimming & measured local pipeline stage timings', () => {
    // 20-turn history trims cleanly to 14 turns while keeping recent 6 intact
    const longHistory = Array.from({ length: 20 }, (_, i) => ({
      role: (i % 2 === 0 ? 'user' : 'assistant') as 'user' | 'assistant',
      text: i < 4 ? 'A'.repeat(1600) : `Turn ${i}: important detail`,
    }));
    const tPrepStart = performance.now();
    const prepared = prepareTutorRequest({
      prompt: 'Summarize our discussion briefly.',
      language: 'ta',
      history: longHistory,
    });
    const prepMs = performance.now() - tPrepStart;
    // 10 history turns + 1 current prompt = 11 contents
    assert.equal(prepared.contents.length, 11);
    assert.ok(prepared.contents[0].parts[0].text.length <= 600, 'Older verbose turns must be trimmed');

    const tTtsCfgStart = performance.now();
    const ttsCfg = buildGeminiTtsRequest('வணக்கம்! இது வேக சோதனை.', 'ta');
    const ttsCfgMs = performance.now() - tTtsCfgStart;
    assert.equal(ttsCfg.apiVersion, 'v1beta');

    // Measure PCM->WAV wrapping & WAV passthrough on realistic ~48KB (1 second 24kHz mono L16) buffer
    const pcm1Sec = Buffer.alloc(48_000, 0x11).toString('base64');
    const tWavStart = performance.now();
    const wavOut = ensurePlayableWavAudio(pcm1Sec, 'audio/L16;rate=24000');
    const wavWrapMs = performance.now() - tWavStart;
    assert.equal(wavOut.mimeType, 'audio/wav');

    // Measure cache hit lookup latency
    const wavBytes = new Uint8Array(Buffer.from(wavOut.base64Wav, 'base64'));
    speechSynthesisService.resetHistory();
    speechSynthesisService.cacheAudioEntry({
      text: 'வணக்கம்! இது வேக சோதனை.',
      language: 'ta',
      audioBytes: wavBytes,
      mimeType: 'audio/wav',
    });
    const tCacheStart = performance.now();
    const hit = speechSynthesisService.hasCachedAudio('வணக்கம்! இது வேக சோதனை.', 'ta');
    const cacheLookupMs = performance.now() - tCacheStart;
    assert.equal(hit, true);
    speechSynthesisService.resetHistory();

    console.log(
      `  [Measured local stages] prepareTutorRequest=${prepMs.toFixed(2)}ms | buildGeminiTtsRequest=${ttsCfgMs.toFixed(2)}ms | wavWrap(1s@24kHz)=${wavWrapMs.toFixed(2)}ms | audioCacheLookup=${cacheLookupMs.toFixed(3)}ms`
    );
  });

  await test('Single TTS request per response & in-flight deduplication: long Tamil reply + duplicate trigger make exactly 1 TTS call', async () => {
    speechSynthesisService.resetHistory();
    const originalSynthesize = aiService.synthesizeSpeech;
    let callCount = 0;
    const validWavBase64 = ensurePlayableWavAudio(
      Buffer.alloc(1600, 0x22).toString('base64'),
      'audio/L16;rate=24000'
    ).base64Wav;

    // Long >300-char Tamil response that previously split into multiple parallel TTS chunks
    const longTamilReply =
      'பைதான் என்பது மிகவும் எளிமையான மற்றும் சக்திவாய்ந்த கணினி நிரலாக்க மொழியாகும். ' +
      'இதில் மாறிகள் என்பது தகவல்களைச் சேமித்து வைக்கும் பெட்டிகள் போல செயல்படுகின்றன. ' +
      'எடுத்துக்காட்டாக பெயர் அல்லது எண்ணை ஒரு மாறியில் சேமித்து பின்னர் எப்போது வேண்டுமானாலும் பயன்படுத்தலாம். ' +
      'தொடக்க நிலை மாணவர்களுக்கு பைதான் கற்றுக்கொள்வது மிகவும் சுலபம்.';
    assert.ok(longTamilReply.length > 300, 'Test reply must exceed 300 chars');

    aiService.synthesizeSpeech = async (params) => {
      callCount++;
      await new Promise((r) => setTimeout(r, 35));
      return {
        base64Wav: validWavBase64,
        mimeType: 'audio/wav',
        resolvedLanguage: params.language,
        model: 'gemini-3.8-flash-lite-tts',
        tierUsed: 'lite-styled',
        tiersAttempted: 1,
        byteLength: 1644,
        durationMs: 35,
        wavWrapMs: 0.1,
      };
    };

    try {
      const reqId = 'qa-turn-single-tts-1';
      speechSynthesisService.startTurnTiming(reqId, 'ta');
      speechSynthesisService.markTurnStage(reqId, 'geminiStart');
      speechSynthesisService.markTurnStage(reqId, 'firstToken');
      speechSynthesisService.markTurnStage(reqId, 'textDone');

      // Fire TWO concurrent speak() calls for the exact same response (simulating duplicate click/handler)
      const p1 = speechSynthesisService.speak(longTamilReply, 'ta', 1.0, {}, { requestId: reqId });
      const p2 = speechSynthesisService.speak(longTamilReply, 'ta', 1.0, {}, { requestId: reqId });
      await Promise.all([p1, p2]);

      assert.equal(callCount, 1, `Expected EXACTLY 1 TTS request for long Tamil reply + duplicate trigger, got ${callCount}`);
      assert.equal(speechSynthesisService.getTtsRequestCount(reqId), 1);
      assert.equal(
        speechSynthesisService.hasCachedAudio(longTamilReply, 'ta'),
        true,
        'Completed TTS response must be cached immediately for Repeat Last Audio'
      );

      // Replaying / re-reading the same response hits cache with ZERO additional TTS requests
      await speechSynthesisService.speak(longTamilReply, 'ta', 1.0, {}, { requestId: reqId });
      assert.equal(callCount, 1, 'Cached replay must make 0 additional TTS requests');

      const timings = speechSynthesisService.getLastTurnTimings();
      assert.ok(timings, 'Turn timings report should be recorded');
      assert.equal(timings.requestId, reqId);
      assert.equal(timings.ttsRequestCount, 1);
      assert.equal(timings.tierUsed, 'lite-styled');
      assert.equal(timings.tiersAttempted, 1);
    } finally {
      aiService.synthesizeSpeech = originalSynthesize;
      speechSynthesisService.resetHistory();
      assert.equal(speechSynthesisService.getLastTurnTimings(), null, 'resetHistory must wipe turn timings');
    }
  });

  await test('AudioContext anti-hang & Preparing Voice safety: suspended resume() never blocks indefinitely', async () => {
    // 1. Permanently suspended AudioContext whose resume() never resolves (real Chromium/WebKit voice-submit bug)
    const hangingCtx = {
      state: 'suspended',
      resume: () => new Promise<void>(() => {
        // Intentionally never resolves
      }),
    };
    const t0 = performance.now();
    const resumed = await resumeAudioContextWithTimeout(hangingCtx, 50);
    const elapsed = performance.now() - t0;
    assert.equal(resumed, false, 'Suspended hanging AudioContext must return false instead of hanging');
    assert.ok(elapsed >= 40 && elapsed < 300, `Expected bounded ~50ms timeout, took ${elapsed.toFixed(1)}ms`);

    // 2. Healthy AudioContext that transitions suspended -> running immediately
    const healthyCtx = {
      state: 'suspended',
      resume: async () => {
        healthyCtx.state = 'running';
      },
    };
    const healthyResumed = await resumeAudioContextWithTimeout(healthyCtx, 50);
    assert.equal(healthyResumed, true, 'Healthy AudioContext must resume immediately');

    // 3. Empty/whitespace text must fire onError synchronously so Preparing voice never gets stuck
    let emptyErrorFired = false;
    await speechSynthesisService.speak('   ', 'ta', 1.0, {
      onError: () => {
        emptyErrorFired = true;
      },
    });
    assert.equal(emptyErrorFired, true, 'Empty text must invoke onError so Preparing voice transitions out cleanly');
  });

  await test('Server TTS fallback skip logic: skips redundant same-model plain tier on 404/timeout/network/quota while keeping plain retry for style/400/empty errors', () => {
    assert.equal(shouldSkipSameModelPlainTier('MODEL_NOT_FOUND'), true);
    assert.equal(shouldSkipSameModelPlainTier('TIMEOUT'), true);
    assert.equal(shouldSkipSameModelPlainTier('NETWORK_ERROR'), true);
    assert.equal(shouldSkipSameModelPlainTier('RATE_LIMIT'), true);
    assert.equal(shouldSkipSameModelPlainTier('QUOTA_EXHAUSTED'), true);
    assert.equal(shouldSkipSameModelPlainTier('REQUEST_REJECTED'), false);
    assert.equal(shouldSkipSameModelPlainTier('TTS_EMPTY'), false);
    assert.equal(shouldSkipSameModelPlainTier('UPSTREAM_ERROR'), false);
  });

  await test('Server quota parsing & independent-model TTS failover: 429 on flash-lite-tts falls back to flash-tts, caches cooldown, and classifies all-models-exhausted', async () => {
    // 1. Real live Gemini Free Tier daily quota error payload classification
    const realLive429 = JSON.stringify({
      error: {
        code: 429,
        status: 'RESOURCE_EXHAUSTED',
        message:
          'You exceeded your current quota. Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 10, model: gemini-3.8-flash-lite-tts. Please retry in 14h53m8.051786735s.',
        details: [
          {
            '@type': 'type.googleapis.com/google.rpc.QuotaFailure',
            violations: [
              {
                quotaMetric: 'generativelanguage.googleapis.com/generate_content_free_tier_requests',
                quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier',
              },
            ],
          },
          { '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: '53588s' },
        ],
      },
    });
    const parsedLive = parseGeminiQuotaError(realLive429, 429);
    assert.equal(parsedLive.isQuotaOrRateLimit, true);
    assert.equal(parsedLive.isHardQuotaExhausted, true);
    assert.equal(parsedLive.quotaScope, 'daily-free-tier');
    assert.equal(parsedLive.retryAfterSeconds, 53589);

    const classifiedLive = classifyError(Object.assign(new Error(realLive429), { status: 429 }));
    assert.equal(classifiedLive.code, 'QUOTA_EXHAUSTED');
    assert.equal(classifiedLive.status, 429);
    assert.equal(classifiedLive.quotaScope, 'daily-free-tier');

    // Non-quota messages containing numbers "429" or "403" must NOT false-positive
    const benignErr = classifyError(new Error('Upstream socket error id=142903403 failed'));
    assert.equal(benignErr.code, 'UPSTREAM_ERROR');

    // Short-term RPM rate limit -> RATE_LIMIT (not QUOTA_EXHAUSTED)
    const rpmErr = classifyError(
      Object.assign(new Error('RESOURCE_EXHAUSTED: Too many requests per minute. Please retry in 12s.'), {
        status: 429,
      })
    );
    assert.equal(rpmErr.code, 'RATE_LIMIT');
    assert.equal(rpmErr.retryAfterSeconds, 12);

    // 2. Real synthesizeSpeechAudio() failover: flash-lite-tts 429 -> skips lite-plain -> succeeds on flash-tts
    clearTtsModelCooldownsForTest();
    const validPcmB64 = Buffer.alloc(1600, 0x22).toString('base64');
    const callsMade: Array<{ model: string; hasStyle: boolean }> = [];

    const mockClient = {
      models: {
        async generateContent(req: { model: string; contents?: Array<{ parts?: Array<{ speechMetadata?: unknown }> }> }) {
          const hasStyle = Boolean(req.contents?.[0]?.parts?.[0]?.speechMetadata);
          callsMade.push({ model: req.model, hasStyle });
          if (req.model === 'gemini-3.8-flash-lite-tts') {
            throw Object.assign(new Error(realLive429), { status: 429 });
          }
          return {
            candidates: [
              {
                content: {
                  parts: [
                    {
                      inlineData: {
                        data: validPcmB64,
                        mimeType: 'audio/L16;rate=24000',
                      },
                    },
                  ],
                },
              },
            ],
          };
        },
      },
    };

    try {
      const firstResult = await synthesizeSpeechAudio({
        text: 'வணக்கம்!',
        language: 'ta',
        requestId: 'qa-failover-1',
        ttsClientOverride: mockClient as never,
      });
      assert.equal(firstResult.model, 'gemini-3.8-flash-tts', 'Must fall back to independent-quota flash-tts');
      assert.equal(firstResult.tierUsed, 'flash-styled');
      assert.equal(firstResult.isValidRiffWave, true);
      assert.equal(firstResult.tiersAttempted, 2, 'Must skip lite-plain and jump straight to flash-styled');
      assert.deepEqual(callsMade, [
        { model: 'gemini-3.8-flash-lite-tts', hasStyle: true },
        { model: 'gemini-3.8-flash-tts', hasStyle: true },
      ]);
      assert.ok(
        getTtsModelCooldownState('gemini-3.8-flash-lite-tts'),
        'Exhausted primary model must be placed in cooldown'
      );

      // Second request skips exhausted lite-tts in 0ms (1 call directly to flash-tts!)
      callsMade.length = 0;
      const secondResult = await synthesizeSpeechAudio({
        text: 'நன்றி!',
        language: 'ta',
        requestId: 'qa-failover-2',
        ttsClientOverride: mockClient as never,
      });
      assert.equal(secondResult.model, 'gemini-3.8-flash-tts');
      assert.equal(secondResult.tiersAttempted, 1, 'Cooldown must skip exhausted lite model in 0ms');
      assert.deepEqual(callsMade, [{ model: 'gemini-3.8-flash-tts', hasStyle: true }]);

      // 3. When ALL configured models are exhausted -> surfaces QUOTA_EXHAUSTED with retryAfterSeconds
      clearTtsModelCooldownsForTest();
      const allExhaustedClient = {
        models: {
          async generateContent() {
            throw Object.assign(new Error(realLive429), { status: 429 });
          },
        },
      };
      let caughtAllExhausted: unknown = null;
      try {
        await synthesizeSpeechAudio({
          text: 'வணக்கம்',
          language: 'ta',
          requestId: 'qa-all-exhausted',
          ttsClientOverride: allExhaustedClient as never,
        });
      } catch (err) {
        caughtAllExhausted = err;
      }
      assert.ok(caughtAllExhausted instanceof AiServiceError);
      assert.equal(caughtAllExhausted.code, 'QUOTA_EXHAUSTED');
      assert.equal(caughtAllExhausted.status, 429);
      assert.equal(caughtAllExhausted.quotaScope, 'daily-free-tier');
      assert.ok((caughtAllExhausted.retryAfterSeconds ?? 0) > 0);
    } finally {
      clearTtsModelCooldownsForTest();
    }
  });

  await test('Browser voice selection: selects Tamil ta-IN voice when available and NEVER defaults to English when missing', () => {
    const englishOnlyVoices: BrowserVoiceLike[] = [
      { name: 'Google US English', lang: 'en-US', default: true },
      { name: 'Google UK English Female', lang: 'en-GB' },
      { name: 'Microsoft Heera - English (India)', lang: 'en-IN' },
    ];

    const multilingualVoices: BrowserVoiceLike[] = [
      ...englishOnlyVoices,
      { name: 'Google தமிழ்', lang: 'ta-IN' },
      { name: 'Google हिन्दी', lang: 'hi-IN' },
      { name: 'Google español', lang: 'es-ES' },
    ];

    // With Tamil voice installed -> selects Tamil ta-IN voice, not English
    const tamilVoice = selectBestBrowserVoice(multilingualVoices, 'ta');
    assert.ok(tamilVoice, 'Expected Tamil browser voice to be selected');
    assert.equal(tamilVoice.lang, 'ta-IN');

    // With only English voices installed -> MUST return null for Tamil, Hindi, Telugu, Malayalam, Kannada, Arabic, Urdu
    for (const nonEn of ['ta', 'hi', 'te', 'ml', 'kn', 'ar', 'ur', 'es', 'fr', 'de'] as const) {
      assert.equal(
        selectBestBrowserVoice(englishOnlyVoices, nonEn),
        null,
        `selectBestBrowserVoice must NEVER return an English voice for "${nonEn}"`
      );
    }

    // Playback plan for Tamil without browser Tamil voice: Gemini TTS first, no unverified English fallback
    const planNoBrowserTamil = planSpeechPlayback({
      text: 'ஒளிச்சேர்க்கை என்பது தாவரங்கள் உணவு தயாரிக்கும் செயல்முறை.',
      requestedLanguage: 'ta',
      voices: englishOnlyVoices,
    });
    assert.equal(planNoBrowserTamil.resolvedLanguage, 'ta');
    assert.equal(planNoBrowserTamil.bcp47, 'ta-IN');
    assert.equal(planNoBrowserTamil.primaryProvider, 'gemini');
    assert.equal(planNoBrowserTamil.verifiedBrowserVoice, null);
    assert.equal(planNoBrowserTamil.allowUnverifiedBrowserFallback, false);

    // Playback plan for Tamil WITH browser Tamil voice: Gemini TTS primary + verified ta-IN browser fallback
    const planWithBrowserTamil = planSpeechPlayback({
      text: 'வணக்கம்! இன்று என்ன கற்கலாம்?',
      requestedLanguage: 'ta',
      voices: multilingualVoices,
    });
    assert.equal(planWithBrowserTamil.resolvedLanguage, 'ta');
    assert.equal(planWithBrowserTamil.primaryProvider, 'gemini');
    assert.equal(planWithBrowserTamil.verifiedBrowserVoice?.lang, 'ta-IN');
    assert.equal(planWithBrowserTamil.allowUnverifiedBrowserFallback, false);

    // Playback plan for English: prefers verified en-IN browser voice with low latency
    const planEnglish = planSpeechPlayback({
      text: 'Photosynthesis converts sunlight into chemical energy.',
      requestedLanguage: 'en',
      voices: englishOnlyVoices,
    });
    assert.equal(planEnglish.resolvedLanguage, 'en');
    assert.equal(planEnglish.bcp47, 'en-IN');
    assert.equal(planEnglish.primaryProvider, 'browser');
    assert.equal(planEnglish.verifiedBrowserVoice?.lang, 'en-IN');
  });

  await test('Speech language resolution: explicit language override, Thanglish preservation, and 32-language regression', () => {
    // User selected Tamil, asked "Explain this in English" -> English response text speaks in English
    const explicitEnglishOverride = resolveSpeechLanguage(
      'Photosynthesis converts sunlight, water, and carbon dioxide into glucose and oxygen.',
      'ta'
    );
    assert.equal(explicitEnglishOverride.speechLanguage, 'en');
    assert.equal(explicitEnglishOverride.bcp47, 'en-IN');

    // User selected English, asked "Explain this in Tamil" -> Tamil response text speaks in Tamil
    const explicitTamilOverride = resolveSpeechLanguage(
      'ஒளிச்சேர்க்கை சூரிய ஒளியைப் பயன்படுத்தி தாவரங்கள் உணவு தயாரிக்கும் செயல்முறையாகும்.',
      'en'
    );
    assert.equal(explicitTamilOverride.speechLanguage, 'ta');
    assert.equal(explicitTamilOverride.bcp47, 'ta-IN');

    // Thanglish preservation (Romanized Tamil-English mix speaks naturally with en-IN)
    const thanglish = resolveSpeechLanguage('Python romba easy-aana programming language da, ippo variables paapom.', 'ta', {
      isThanglish: true,
    });
    assert.equal(thanglish.speechLanguage, 'en');
    assert.equal(thanglish.bcp47, 'en-IN');
    assert.equal(thanglish.isRomanizedIndian, true);

    // Latin-script European languages MUST NOT be hijacked to English
    for (const [code, sample, expectedBcp] of [
      ['es', 'La fotosíntesis convierte la luz solar en energía química.', 'es-ES'],
      ['fr', 'La photosynthèse transforme la lumière du soleil en énergie.', 'fr-FR'],
      ['de', 'Photosynthese wandelt Sonnenlicht in chemische Energie um.', 'de-DE'],
      ['pt', 'A fotossíntese transforma a luz solar em energia química.', 'pt-BR'],
    ] as const) {
      assert.equal(isLatinScriptLanguage(code), true);
      const res = resolveSpeechLanguage(sample, code);
      assert.equal(res.speechLanguage, code, `${code} must remain ${code} and not default to en`);
      assert.equal(res.bcp47, expectedBcp);
    }

    // Major non-Latin Indian & global scripts resolve accurately
    assert.equal(detectScriptLanguageFromText('प्रकाश संश्लेषण पौधों की भोजन बनाने की प्रक्रिया है।', 'hi'), 'hi');
    assert.equal(detectScriptLanguageFromText('కిరణజన్య సంయోగక్రియ మొక్కలలో జరుగుతుంది.', 'te'), 'te');
    assert.equal(detectScriptLanguageFromText('പ്രകാശസംശ്ലേഷണം സസ്യങ്ങളിൽ നടക്കുന്നു.', 'ml'), 'ml');
    assert.equal(detectScriptLanguageFromText('ದ್ಯುತಿಸಂಶ್ಲೇಷಣೆ ಸಸ್ಯಗಳಲ್ಲಿ ನಡೆಯುತ್ತದೆ.', 'kn'), 'kn');
    assert.equal(detectScriptLanguageFromText('التمثيل الضوئي عملية حيوية في النباتات.', 'ar'), 'ar');
    assert.equal(detectScriptLanguageFromText('ضیائی تالیف پودوں میں خوراک بنانے کا عمل ہے۔', 'ur'), 'ur');

    // All 32 supported languages produce valid Gemini TTS configs with matching BCP-47 tags
    for (const lang of SUPPORTED_LANGUAGES) {
      const cfg = buildGeminiTtsRequest(lang.nativeLabel, lang.code);
      assert.ok(cfg.bcp47.includes('-'), `Expected valid BCP-47 locale for ${lang.code}, got ${cfg.bcp47}`);
      assert.ok(cfg.styleText.length > 20, `Expected non-empty TTS style for ${lang.code}`);
    }
  });

  await test('Localized spoken feedback & starter quizzes: Tamil and Hindi speak in native script (not English)', () => {
    const tamilSwitch = localizeVoiceActionConfirmation(
      { type: 'SET_LANGUAGE', language: 'ta', confirmationText: 'Language switched to Tamil.' },
      'en'
    );
    assert.match(tamilSwitch, /[\u0B80-\u0BFF]/, 'Tamil language switch announcement must be in Tamil script');

    const tamilNav = localizeVoiceActionConfirmation(
      { type: 'NAVIGATE', targetPage: 'tutor', confirmationText: 'Opening your AI Tutor.' },
      'ta'
    );
    assert.match(tamilNav, /[\u0B80-\u0BFF]/, 'Tamil navigation announcement must be in Tamil script');

    const tamilBlind = localizeVoiceActionConfirmation(
      { type: 'TOGGLE_ACCESSIBILITY', accessibilityEnabled: true, confirmationText: 'Blind Mode enabled.' },
      'ta'
    );
    assert.match(tamilBlind, /[\u0B80-\u0BFF]/, 'Tamil Blind Mode announcement must be in Tamil script');

    const tamilPageSummary = formatPageSummaryForSpeech('dashboard', 'ta', 'ஒளிச்சேர்க்கை');
    assert.match(tamilPageSummary, /[\u0B80-\u0BFF]/, 'Tamil read-page summary must be in Tamil script');

    const tamilScore = formatQuizSpokenFeedback('final-score', 'ta', { correct: 3, total: 4, percentage: 75 });
    assert.match(tamilScore, /[\u0B80-\u0BFF]/, 'Tamil quiz score feedback must be in Tamil script');

    const teluguSwitch = localizeVoiceActionConfirmation(
      { type: 'SET_LANGUAGE', language: 'te', confirmationText: 'Language switched to Telugu.' },
      'en'
    );
    assert.match(teluguSwitch, /[\u0C00-\u0C7F]/, 'Telugu language switch announcement must be in Telugu script');

    const teluguPageSummary = formatPageSummaryForSpeech('dashboard', 'te', 'కిరణజన్య సంయోగక్రియ');
    assert.match(teluguPageSummary, /[\u0C00-\u0C7F]/, 'Telugu read-page summary must be in Telugu script');

    const teluguAutoplayNotice = formatSpeechErrorNotice('autoplay-blocked', 'te');
    assert.match(teluguAutoplayNotice, /[\u0C00-\u0C7F]/, 'Telugu autoplay notice must be in Telugu script');

    const tamilAutoplayNotice = formatSpeechErrorNotice('autoplay-blocked', 'ta');
    assert.match(tamilAutoplayNotice, /[\u0B80-\u0BFF]/, 'Tamil autoplay notice must be in Tamil script');

    const hindiSwitch = localizeVoiceActionConfirmation(
      { type: 'SET_LANGUAGE', language: 'hi', confirmationText: 'Language switched to Hindi.' },
      'en'
    );
    assert.match(hindiSwitch, /[\u0900-\u097F]/, 'Hindi language switch announcement must be in Devanagari');

    const tamilQuizzes = getStarterQuizzesForLanguage('ta');
    assert.ok(tamilQuizzes.length >= 2);
    assert.equal(tamilQuizzes[0].language, 'ta');
    assert.match(tamilQuizzes[0].questions[0].prompt, /[\u0B80-\u0BFF]/);
    assert.equal(getStarterQuizById(tamilQuizzes[0].id, 'ta')?.language, 'ta');

    const hindiQuizzes = getStarterQuizzesForLanguage('hi');
    assert.ok(hindiQuizzes.length >= 2);
    assert.equal(hindiQuizzes[0].language, 'hi');
    assert.match(hindiQuizzes[0].questions[0].prompt, /[\u0900-\u097F]/);
  });

  // 4. Quiz payload validation
  await test('Quiz validation: accepts valid payload and rejects duplicate prompts/options or <3 questions', () => {
    const makeQuestion = (prompt: string, opts = ['Alpha', 'Beta', 'Gamma', 'Delta'], correctLabel = 'A') => ({
      prompt,
      options: [
        { label: 'A', text: opts[0] },
        { label: 'B', text: opts[1] },
        { label: 'C', text: opts[2] },
        { label: 'D', text: opts[3] },
      ],
      correctLabel,
      explanation: 'Clear explanation text.',
      voiceHint: 'Say Option A',
    });

    const valid = validateQuizPayload(
      {
        title: 'Physics Basics',
        subject: 'Physics',
        questions: [
          makeQuestion('Question 1?'),
          makeQuestion('Question 2?'),
          makeQuestion('Question 3?'),
        ],
      },
      'Physics',
      'Motion',
      'Beginner'
    );
    assert.equal(valid.questions.length, 3);

    // Duplicate prompt drops count below 3 -> must reject
    assert.throws(() =>
      validateQuizPayload(
        {
          title: 'Dup Quiz',
          subject: 'Physics',
          questions: [
            makeQuestion('Same prompt?'),
            makeQuestion('same prompt?'),
            makeQuestion('Unique prompt?'),
          ],
        },
        'Physics',
        'Motion',
        'Beginner'
      )
    );

    // Duplicate options inside a question -> dropped, leaving <3 -> must reject
    assert.throws(() =>
      validateQuizPayload(
        {
          title: 'Dup Option Quiz',
          subject: 'Physics',
          questions: [
            makeQuestion('Q1?', ['Same', 'Same', 'Gamma', 'Delta']),
            makeQuestion('Q2?'),
            makeQuestion('Q3?'),
          ],
        },
        'Physics',
        'Motion',
        'Beginner'
      )
    );

    // Invalid correctLabel -> rejected
    assert.throws(() =>
      validateQuizPayload(
        {
          title: 'Bad Label Quiz',
          subject: 'Physics',
          questions: [
            makeQuestion('Q1?', ['A1', 'B1', 'C1', 'D1'], 'Z'),
            makeQuestion('Q2?'),
            makeQuestion('Q3?'),
          ],
        },
        'Physics',
        'Motion',
        'Beginner'
      )
    );
  });

  // 5. Starter lesson & quiz catalog integrity
  await test('Starter lessons & quizzes: valid schema, English content, 4 distinct options, and explanations', () => {
    assert.ok(LESSONS.length >= 6, `Expected >= 6 starter lessons, got ${LESSONS.length}`);
    for (const lesson of LESSONS) {
      assert.ok(lesson.id && lesson.title && lesson.subject);
      assert.ok(lesson.content.en?.summary && lesson.content.en.explanation.length > 0);
      assert.ok(lesson.objectives.length > 0);
      if (lesson.image) {
        assert.equal(lesson.image.startsWith('/src/assets/'), false, `Lesson ${lesson.id} still uses raw /src/assets/ path`);
      }
    }

    assert.ok(STARTER_QUIZZES.length >= 2);
    for (const quiz of STARTER_QUIZZES) {
      assert.ok(quiz.questions.length >= 3, `Quiz ${quiz.id} needs >= 3 questions`);
      for (const q of quiz.questions) {
        assert.equal(q.options.length, 4);
        const texts = new Set(q.options.map((o) => o.text.trim().toLowerCase()));
        assert.equal(texts.size, 4, `Duplicate options in ${quiz.id}/${q.id}`);
        assert.ok(['A', 'B', 'C', 'D'].includes(q.correctLabel));
        assert.ok(q.explanation.trim().length > 10);
      }
    }
  });

  // 6. Production build artifact security & asset bundling checks
  await test('Production bundle (dist/): zero server secrets leaked and all 4 images bundled', () => {
    const assetsDir = path.resolve(process.cwd(), 'dist', 'assets');
    assert.ok(fs.existsSync(assetsDir), 'dist/assets must exist (run npm run build first)');
    const files = fs.readdirSync(assetsDir);

    const jsFiles = files.filter((f) => f.endsWith('.js'));
    assert.ok(jsFiles.length > 0, 'Expected compiled JS bundles in dist/assets');
    for (const f of jsFiles) {
      const content = fs.readFileSync(path.join(assetsDir, f), 'utf8');
      assert.equal(content.includes('GEMINI_API_KEY'), false, `Secret name leaked in ${f}`);
      assert.equal(content.includes('GoogleGenAI'), false, `Server SDK leaked in ${f}`);
      assert.equal(content.includes('requireFirebaseAuth'), false, `Server auth middleware leaked in ${f}`);
      assert.equal(content.includes('/src/assets/images/'), false, `Unbundled /src/assets/images path in ${f}`);
    }

    const jpgFiles = files.filter((f) => f.endsWith('.jpg'));
    assert.ok(jpgFiles.length >= 4, `Expected >= 4 bundled JPG assets in dist/assets, found ${jpgFiles.length}`);
  });

  // 7. Live server security & contract tests
  await test('WAV header integrity: repairs streaming 0xFFFFFFFF/0 RIFF & data chunk sizes for Chromium decodeAudioData', () => {
    const pcmPayload = Buffer.alloc(960, 0x33);
    const badWav = Buffer.alloc(44 + pcmPayload.length);
    badWav.write('RIFF', 0, 'ascii');
    badWav.writeUInt32LE(0xffffffff, 4); // Streaming placeholder size rejected by Chromium decodeAudioData
    badWav.write('WAVE', 8, 'ascii');
    badWav.write('fmt ', 12, 'ascii');
    badWav.writeUInt32LE(16, 16);
    badWav.writeUInt16LE(1, 20);
    badWav.writeUInt16LE(1, 22);
    badWav.writeUInt32LE(24000, 24);
    badWav.writeUInt32LE(48000, 28);
    badWav.writeUInt16LE(2, 32);
    badWav.writeUInt16LE(16, 34);
    badWav.write('data', 36, 'ascii');
    badWav.writeUInt32LE(0, 40); // Streaming placeholder data size
    pcmPayload.copy(badWav, 44);

    const fixed = ensurePlayableWavAudio(badWav.toString('base64'), 'audio/wav');
    assert.equal(fixed.mimeType, 'audio/wav');
    assert.equal(fixed.isValidRiffWave, true);
    assert.equal(fixed.headerPatched, true);

    const fixedBuf = Buffer.from(fixed.base64Wav, 'base64');
    assert.equal(fixedBuf.readUInt32LE(4), fixedBuf.length - 8, 'RIFF chunkSize must equal fileSize - 8');
    assert.equal(fixedBuf.readUInt32LE(40), pcmPayload.length, 'data chunkSize must equal PCM byte length');

    // Valid WAV must pass through untouched without headerPatch
    const validPass = ensurePlayableWavAudio(fixed.base64Wav, 'audio/wav');
    assert.equal(validPass.headerPatched, false);
    assert.equal(validPass.isValidRiffWave, true);
  });

  await test('Cross-realm playback error classification: handles iframe NotAllowedError, EncodingError, NotSupportedError', () => {
    assert.equal(classifySpeechErrorKind({ name: 'NotAllowedError', message: 'play() failed' }), 'autoplay-blocked');
    assert.equal(classifySpeechErrorKind({ name: 'EncodingError', message: 'Unable to decode audio data' }), 'audio-decode-failed');
    assert.equal(classifySpeechErrorKind({ name: 'NotSupportedError', message: 'No supported source' }), 'audio-decode-failed');
  });

  await test('End-to-end audio playback pipeline: WebAudio start, HTMLAudio fallback without stale load(), 12-point diagnostics, and Repeat Last Audio cache', async () => {
    speechSynthesisService.resetHistory();
    const originalSynthesize = aiService.synthesizeSpeech;
    const originalWindow = (globalThis as Record<string, unknown>).window;
    const originalAudio = (globalThis as Record<string, unknown>).Audio;
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;

    const validWavBase64 = ensurePlayableWavAudio(
      Buffer.alloc(2400, 0x1a).toString('base64'),
      'audio/L16;rate=24000'
    ).base64Wav;

    let ttsCalls = 0;
    aiService.synthesizeSpeech = async (params) => {
      ttsCalls++;
      return {
        base64Wav: validWavBase64,
        mimeType: 'audio/wav',
        rawMimeType: 'audio/L16;rate=24000',
        isValidRiffWave: true,
        httpStatus: 200,
        resolvedLanguage: params.language,
        model: 'gemini-3.8-flash-lite-tts',
        tierUsed: 'lite-styled',
        tiersAttempted: 1,
        byteLength: 2444,
        durationMs: 42,
        wavWrapMs: 0.2,
      };
    };

    try {
      // Case A: Web Audio succeeds -> AudioBufferSourceNode.start() called, Repeat Last Audio hits cache with 0 extra TTS calls
      let webAudioStartCalls = 0;
      let decodeCalls = 0;
      class MockAudioContext {
        state = 'suspended';
        currentTime = 0;
        destination = {};
        async resume() {
          this.state = 'running';
        }
        createBuffer(_ch: number, len: number, sr: number) {
          return { duration: len / sr, numberOfChannels: 1, sampleRate: sr };
        }
        async decodeAudioData(_buf: ArrayBuffer) {
          decodeCalls++;
          return { duration: 1.25, numberOfChannels: 1, sampleRate: 24000 };
        }
        createBufferSource() {
          return {
            buffer: null as unknown,
            playbackRate: { value: 1 },
            onended: null as (() => void) | null,
            connect() {},
            disconnect() {},
            stop() {},
            start() {
              webAudioStartCalls++;
              setTimeout(() => {
                this.onended?.();
              }, 5);
            },
          };
        }
      }

      (globalThis as Record<string, unknown>).window = { AudioContext: MockAudioContext };

      let startedA = false;
      let endedA = false;
      await speechSynthesisService.speak(
        'வணக்கம்! இன்று நாம் அறிவியல் கற்கலாம்.',
        'ta',
        1.0,
        {
          onStart: () => {
            startedA = true;
          },
          onEnd: () => {
            endedA = true;
          },
        },
        { requestId: 'qa-trace-webaudio' }
      );

      assert.equal(ttsCalls, 1, 'Expected 1 TTS call on initial Tamil speak');
      assert.equal(startedA, true, 'onStart must fire on Web Audio playback');
      assert.equal(endedA, true, 'onEnd must fire when Web Audio finishes');
      assert.equal(webAudioStartCalls, 1, 'AudioBufferSourceNode.start() must be called');
      assert.equal(decodeCalls, 1, 'decodeAudioData() must be called once');

      const diagA = speechSynthesisService.getLastAudioDiagnostic();
      assert.ok(diagA, 'AudioDiagnosticSnapshot must be recorded');
      assert.equal(diagA.requestId, 'qa-trace-webaudio');
      assert.equal(diagA.ttsCalled, true);
      assert.equal(diagA.httpStatus, 200);
      assert.equal(diagA.mimeType, 'audio/wav');
      assert.equal(diagA.byteLength, 2444);
      assert.equal(diagA.model, 'gemini-3.8-flash-lite-tts');
      assert.equal(diagA.tierUsed, 'lite-styled');
      assert.equal(diagA.audioContextStateAfterResume, 'running');
      assert.equal(diagA.decodeSucceeded, true);
      assert.equal(diagA.playbackEngine, 'webaudio');
      assert.equal(diagA.playbackCall, 'AudioBufferSourceNode.start');
      assert.equal(diagA.playbackCallSucceeded, true);
      assert.deepEqual(diagA.stateHistory, ['preparing', 'playing', 'finished']);

      // Repeat Last Audio MUST reuse cached audio & decoded AudioBuffer (0 new TTS calls, 0 new decode calls)
      let repeatStarted = false;
      let repeatEnded = false;
      await speechSynthesisService.repeat({
        onStart: () => {
          repeatStarted = true;
        },
        onEnd: () => {
          repeatEnded = true;
        },
      });
      assert.equal(ttsCalls, 1, 'Repeat Last Audio must make 0 additional TTS calls');
      assert.equal(decodeCalls, 1, 'Repeat Last Audio must reuse cached AudioBuffer on same AudioContext');
      assert.equal(repeatStarted, true);
      assert.equal(repeatEnded, true);
      const diagRepeat = speechSynthesisService.getLastAudioDiagnostic();
      assert.equal(diagRepeat?.usedCache, true);
      assert.deepEqual(diagRepeat?.stateHistory, ['preparing', 'playing', 'finished']);

      // Case B: Web Audio decodeAudioData fails -> error is captured (not swallowed) and clean HTMLAudioElement plays without stale load()
      let htmlPlayCalls = 0;
      let loadCallsOnAudio = 0;
      let removeAttrCallsOnAudio = 0;
      let lastAudioVolume = -1;
      let lastAudioMuted = true;

      class FailingDecodeAudioContext extends MockAudioContext {
        async decodeAudioData(_buf: ArrayBuffer): Promise<{ duration: number; numberOfChannels: number; sampleRate: number }> {
          const err = new Error('Simulated WebAudio decode error');
          err.name = 'EncodingError';
          throw err;
        }
      }
      class MockHTMLAudioElement {
        src = '';
        preload = '';
        muted = true;
        volume = 0;
        playbackRate = 1;
        ended = false;
        error: { code: number; message?: string } | null = null;
        onplay: (() => void) | null = null;
        onpause: (() => void) | null = null;
        onended: (() => void) | null = null;
        onerror: (() => void) | null = null;
        pause() {}
        load() {
          loadCallsOnAudio++;
        }
        removeAttribute(_name: string) {
          removeAttrCallsOnAudio++;
        }
        async play() {
          htmlPlayCalls++;
          lastAudioVolume = this.volume;
          lastAudioMuted = this.muted;
          this.onplay?.();
          setTimeout(() => {
            this.ended = true;
            this.onended?.();
          }, 5);
        }
      }

      // Reset cached AudioContext by replacing with FailingDecodeAudioContext and clearing history
      speechSynthesisService.resetHistory();
      assert.equal(speechSynthesisService.getLastAudioDiagnostic(), null, 'resetHistory must clear audio diagnostics');
      (speechSynthesisService as unknown as { audioContext: unknown }).audioContext = null;
      (globalThis as Record<string, unknown>).window = { AudioContext: FailingDecodeAudioContext };
      (globalThis as Record<string, unknown>).Audio = MockHTMLAudioElement;
      URL.createObjectURL = () => 'blob:qa-mock-audio';
      URL.revokeObjectURL = () => {};

      let startedB = false;
      let endedB = false;
      await speechSynthesisService.speak(
        'నమస్కారం! తెలుగు వాయిస్ పరీక్ష.',
        'te',
        1.0,
        {
          onStart: () => {
            startedB = true;
          },
          onEnd: () => {
            endedB = true;
          },
        },
        { requestId: 'qa-trace-htmlaudio' }
      );

      assert.equal(startedB, true, 'HTMLAudioElement fallback must fire onStart');
      assert.equal(endedB, true, 'HTMLAudioElement fallback must fire onEnd');
      assert.equal(htmlPlayCalls, 1, 'HTMLAudioElement.play() must be called');
      assert.equal(loadCallsOnAudio, 0, 'Must NEVER call stale audio.load() on HTMLAudioElement');
      assert.equal(removeAttrCallsOnAudio, 0, 'Must NEVER call stale removeAttribute(src) on HTMLAudioElement');
      assert.equal(lastAudioVolume, 1, 'HTMLAudioElement volume must be 1');
      assert.equal(lastAudioMuted, false, 'HTMLAudioElement muted must be false');

      const diagB = speechSynthesisService.getLastAudioDiagnostic();
      assert.equal(diagB?.decodeSucceeded, false, 'Web Audio decode error must be captured in diagnostics');
      assert.ok(diagB?.decodeError?.includes('EncodingError'), 'Actual decode error must be exposed, not swallowed');
      assert.equal(diagB?.playbackEngine, 'htmlaudio');
      assert.equal(diagB?.playbackCall, 'HTMLAudioElement.play');
      assert.equal(diagB?.playbackCallSucceeded, true);
      assert.deepEqual(diagB?.stateHistory, ['preparing', 'playing', 'finished']);
    } finally {
      aiService.synthesizeSpeech = originalSynthesize;
      (speechSynthesisService as unknown as { audioContext: unknown }).audioContext = null;
      speechSynthesisService.resetHistory();
      if (originalWindow === undefined) {
        delete (globalThis as Record<string, unknown>).window;
      } else {
        (globalThis as Record<string, unknown>).window = originalWindow;
      }
      if (originalAudio === undefined) {
        delete (globalThis as Record<string, unknown>).Audio;
      } else {
        (globalThis as Record<string, unknown>).Audio = originalAudio;
      }
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
    }
  });

  await test('Comprehensive Voice QA Matrix: empty/invalid payload, AudioContext interrupted & resume reject, network error, quota cooldown + bypass recovery, rapid overlap prevention, navigation stop, and post-error recovery', async () => {
    speechSynthesisService.resetHistory();
    const originalSynthesize = aiService.synthesizeSpeech;
    const originalWindow = (globalThis as Record<string, unknown>).window;
    const originalAudio = (globalThis as Record<string, unknown>).Audio;
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;

    const validWavBase64 = ensurePlayableWavAudio(
      Buffer.alloc(2400, 0x1a).toString('base64'),
      'audio/L16;rate=24000'
    ).base64Wav;

    // Payload validator checks
    assert.equal(isValidAudioPayload(new Uint8Array(Buffer.from(validWavBase64, 'base64')), 'audio/wav'), true);
    assert.equal(isValidAudioPayload(new Uint8Array(Buffer.from('<html>502 Bad Gateway</html>')), 'audio/wav'), false);
    assert.equal(isValidAudioPayload(new Uint8Array(4), 'audio/wav'), false);

    // iOS AudioContext 'interrupted' state must resume cleanly, and rejecting resume() must return false cleanly
    const interruptedCtx = {
      state: 'interrupted',
      async resume() {
        this.state = 'running';
      },
    };
    assert.equal(await resumeAudioContextWithTimeout(interruptedCtx, 50), true);
    const rejectingCtx = {
      state: 'suspended',
      async resume() {
        throw new Error('NotAllowedError: user gesture required');
      },
    };
    assert.equal(await resumeAudioContextWithTimeout(rejectingCtx, 50), false);

    let mode: 'empty' | 'invalid' | 'network' | 'quota' | 'valid' | 'slow-valid' = 'empty';
    let networkCalls = 0;

    aiService.synthesizeSpeech = async (params) => {
      networkCalls++;
      if (mode === 'empty') {
        return {
          base64Wav: '',
          mimeType: 'audio/wav',
          httpStatus: 200,
          resolvedLanguage: params.language,
        };
      }
      if (mode === 'invalid') {
        return {
          base64Wav: Buffer.from('<html>Not audio bytes at all!</html>').toString('base64'),
          mimeType: 'audio/wav',
          httpStatus: 200,
          resolvedLanguage: params.language,
        };
      }
      if (mode === 'network') {
        throw new ClientAiError('Unable to connect.', 'NETWORK_ERROR', 0);
      }
      if (mode === 'quota') {
        throw new ClientAiError('Daily quota exhausted.', 'QUOTA_EXHAUSTED', 429, {
          retryAfterSeconds: 600,
          quotaScope: 'daily-free-tier',
        });
      }
      if (mode === 'slow-valid') {
        await new Promise((r) => setTimeout(r, 35));
      }
      return {
        base64Wav: validWavBase64,
        mimeType: 'audio/wav',
        rawMimeType: 'audio/L16;rate=24000',
        isValidRiffWave: true,
        httpStatus: 200,
        resolvedLanguage: params.language,
        model: 'gemini-3.8-flash-tts',
        tierUsed: 'flash-styled',
        tiersAttempted: 1,
        byteLength: 2444,
        durationMs: 30,
        wavWrapMs: 0.1,
      };
    };

    let activeSourcesCount = 0;
    let maxConcurrentSources = 0;

    class HealthyMockAudioContext {
      state = 'running';
      currentTime = 0;
      destination = {};
      async resume() {
        this.state = 'running';
      }
      createBuffer(_ch: number, len: number, sr: number) {
        return { duration: len / sr, numberOfChannels: 1, sampleRate: sr };
      }
      async decodeAudioData(_buf: ArrayBuffer) {
        return { duration: 0.8, numberOfChannels: 1, sampleRate: 24000 };
      }
      createBufferSource() {
        let timer: ReturnType<typeof setTimeout> | null = null;
        return {
          buffer: null as unknown,
          playbackRate: { value: 1 },
          onended: null as (() => void) | null,
          connect() {},
          disconnect() {},
          stop() {
            if (timer) {
              clearTimeout(timer);
              timer = null;
              activeSourcesCount = Math.max(0, activeSourcesCount - 1);
            }
          },
          start() {
            activeSourcesCount++;
            maxConcurrentSources = Math.max(maxConcurrentSources, activeSourcesCount);
            timer = setTimeout(() => {
              timer = null;
              activeSourcesCount = Math.max(0, activeSourcesCount - 1);
              this.onended?.();
            }, 25);
          },
        };
      }
    }

    class RejectingResumeAudioContext extends HealthyMockAudioContext {
      state = 'suspended';
      async resume() {
        throw new Error('Blocked');
      }
    }

    let htmlFallbackPlays = 0;
    class SimpleMockAudio {
      src = '';
      preload = '';
      muted = true;
      volume = 0;
      playbackRate = 1;
      ended = false;
      onplay: (() => void) | null = null;
      onpause: (() => void) | null = null;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      pause() {}
      async play() {
        htmlFallbackPlays++;
        this.onplay?.();
        setTimeout(() => {
          this.ended = true;
          this.onended?.();
        }, 5);
      }
    }

    try {
      (speechSynthesisService as unknown as { audioContext: unknown }).audioContext = null;
      (globalThis as Record<string, unknown>).window = { AudioContext: HealthyMockAudioContext };
      (globalThis as Record<string, unknown>).Audio = SimpleMockAudio;
      URL.createObjectURL = () => 'blob:qa-matrix';
      URL.revokeObjectURL = () => {};

      // 1. Empty payload -> honest error state
      mode = 'empty';
      let errMsg = '';
      await speechSynthesisService.speak('வணக்கம் empty', 'ta', 1.0, {
        onError: (m) => {
          errMsg = m;
        },
      });
      assert.ok(errMsg.length > 0, 'Empty TTS payload must report clear error');
      assert.equal(speechSynthesisService.getPlaybackState(), 'error');

      // 2. Invalid payload (HTML instead of WAV) -> TTS_INVALID -> honest error state
      mode = 'invalid';
      errMsg = '';
      await speechSynthesisService.speak('வணக்கம் invalid', 'ta', 1.0, {
        onError: (m) => {
          errMsg = m;
        },
      });
      assert.ok(errMsg.length > 0, 'Invalid non-WAV payload must be rejected');
      assert.equal(speechSynthesisService.getPlaybackState(), 'error');

      // 3. Network failure -> honest localized network error
      mode = 'network';
      errMsg = '';
      await speechSynthesisService.speak('வணக்கம் network', 'ta', 1.0, {
        onError: (m) => {
          errMsg = m;
        },
      });
      assert.match(errMsg, /இணைய|AI குரல்/, 'Network error must surface localized Tamil network notice');
      assert.equal(speechSynthesisService.getPlaybackState(), 'error');

      // 4. All-models QUOTA_EXHAUSTED -> engages client cooldown so subsequent auto-speak does NOT spam server
      mode = 'quota';
      networkCalls = 0;
      let quotaErr1 = '';
      await speechSynthesisService.speak('வணக்கம் quota1', 'ta', 1.0, {
        onError: (m) => {
          quotaErr1 = m;
        },
      });
      assert.equal(networkCalls, 1);
      assert.match(quotaErr1, /தினசரி|வரம்பு/, 'QUOTA_EXHAUSTED must surface localized daily-quota Tamil notice');
      assert.ok(speechSynthesisService.getTtsQuotaCooldownRemainingMs() > 0, 'Client quota cooldown must activate');

      // Second auto-speak during cooldown makes 0 network calls!
      await speechSynthesisService.speak('வணக்கம் quota2', 'ta', 1.0, {
        onError: () => {},
      });
      assert.equal(networkCalls, 1, 'Client cooldown must prevent repeated doomed TTS calls');

      // 5. Recovery after error + explicit bypassQuotaCooldown ("Retry voice") succeeds cleanly!
      mode = 'valid';
      let recoveredStart = false;
      let recoveredEnd = false;
      await speechSynthesisService.speak(
        'வணக்கம் recovery',
        'ta',
        1.0,
        {
          onStart: () => {
            recoveredStart = true;
          },
          onEnd: () => {
            recoveredEnd = true;
          },
        },
        { bypassQuotaCooldown: true }
      );
      assert.equal(recoveredStart, true, 'Subsequent playback after errors must recover cleanly');
      assert.equal(recoveredEnd, true);
      assert.equal(speechSynthesisService.getPlaybackState(), 'completed');
      assert.equal(speechSynthesisService.getTtsQuotaCooldownRemainingMs(), 0, 'Successful TTS must clear cooldown');

      // 6. AudioContext resume rejection -> cleanly falls back to HTMLAudioElement without hanging
      (speechSynthesisService as unknown as { audioContext: unknown }).audioContext = null;
      (globalThis as Record<string, unknown>).window = { AudioContext: RejectingResumeAudioContext };
      let fallbackStarted = false;
      await speechSynthesisService.speak('வணக்கம் resume-reject', 'ta', 1.0, {
        onStart: () => {
          fallbackStarted = true;
        },
      });
      assert.equal(fallbackStarted, true);
      assert.equal(htmlFallbackPlays, 1, 'Rejected AudioContext.resume() must fall back to HTMLAudioElement');

      // 7. Rapid repeated playback & new message while playing -> zero overlap, stale cancelled
      (speechSynthesisService as unknown as { audioContext: unknown }).audioContext = null;
      (globalThis as Record<string, unknown>).window = { AudioContext: HealthyMockAudioContext };
      mode = 'slow-valid';
      activeSourcesCount = 0;
      maxConcurrentSources = 0;

      let firstEnded = false;
      let secondEnded = false;
      const p1 = speechSynthesisService.speak('வணக்கம் rapid-1', 'ta', 1.0, {
        onEnd: () => {
          firstEnded = true;
        },
      });
      await new Promise((r) => setTimeout(r, 10));
      const p2 = speechSynthesisService.speak('வணக்கம் rapid-2', 'ta', 1.0, {
        onEnd: () => {
          secondEnded = true;
        },
      });
      await Promise.all([p1, p2]);
      assert.equal(firstEnded, false, 'Stale interrupted playback must NOT fire onEnd');
      assert.equal(secondEnded, true, 'Latest playback must finish cleanly');
      assert.equal(maxConcurrentSources, 1, 'Rapid repeated playback must NEVER overlap audio sources');

      // 8. Navigation / stop while playing cleanly resets playbackState to idle
      mode = 'valid';
      const pNav = speechSynthesisService.speak('வணக்கம் nav-stop', 'ta', 1.0);
      await new Promise((r) => setTimeout(r, 5));
      speechSynthesisService.stop();
      await pNav;
      assert.equal(speechSynthesisService.isSpeaking(), false);
      assert.equal(speechSynthesisService.getPlaybackState(), 'idle');
    } finally {
      aiService.synthesizeSpeech = originalSynthesize;
      (speechSynthesisService as unknown as { audioContext: unknown }).audioContext = null;
      speechSynthesisService.resetHistory();
      if (originalWindow === undefined) {
        delete (globalThis as Record<string, unknown>).window;
      } else {
        (globalThis as Record<string, unknown>).window = originalWindow;
      }
      if (originalAudio === undefined) {
        delete (globalThis as Record<string, unknown>).Audio;
      } else {
        (globalThis as Record<string, unknown>).Audio = originalAudio;
      }
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
    }
  });

  await test('Live API: GET /api/ai/status returns healthy JSON with hardened headers and no secrets', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/status`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.equal(res.headers.get('x-powered-by'), null);
    const body = (await res.json()) as Record<string, unknown>;
    assert.ok(Array.isArray(body.supportedLanguages), 'supportedLanguages should be an array');
    assert.equal(body.supportedLanguages.length, 32);
    assert.equal(typeof body.configured, 'boolean');
    assert.equal('apiKey' in body, false);
  });

  await test('Live API: all 9 protected POST /api/ai/* routes reject missing, malformed, and forged JWTs (401)', async () => {
    const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const forgedToken = await new SignJWT({
      email: 'attacker@example.com',
      email_verified: true,
      auth_time: Math.floor(Date.now() / 1000) - 10,
    })
      .setProtectedHeader({ alg: 'RS256', kid: 'forged-kid' })
      .setSubject('attacker-uid-123')
      .setIssuer('https://securetoken.google.com/mercurial-tube-7drm3')
      .setAudience('mercurial-tube-7drm3')
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(privateKey);

    for (const endpoint of PROTECTED_POST_ENDPOINTS) {
      // Missing Authorization
      const r1 = await fetch(`${BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      assert.equal(r1.status, 401, `${endpoint} should return 401 without Authorization`);

      // Malformed Bearer token
      const r2 = await fetch(`${BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer not-a-real-jwt',
        },
        body: JSON.stringify({}),
      });
      assert.equal(r2.status, 401, `${endpoint} should return 401 for malformed token`);

      // Forged RS256 JWT
      const r3 = await fetch(`${BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${forgedToken}`,
        },
        body: JSON.stringify({}),
      });
      assert.equal(r3.status, 401, `${endpoint} should return 401 for forged RS256 JWT`);
    }
  });

  await test('Live API: malformed JSON returns clean 400 JSON and unknown /api route returns 404 JSON', async () => {
    const badJsonRes = await fetch(`${BASE_URL}/api/ai/tutor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"broken":',
    });
    assert.equal(badJsonRes.status, 400);
    const badJsonText = await badJsonRes.text();
    assert.equal(badJsonText.includes('<html'), false);
    const badJsonObj = JSON.parse(badJsonText) as Record<string, unknown>;
    assert.equal(badJsonObj.code, 'BAD_REQUEST');

    const notFoundRes = await fetch(`${BASE_URL}/api/does-not-exist`);
    assert.equal(notFoundRes.status, 404);
    const notFoundObj = (await notFoundRes.json()) as Record<string, unknown>;
    assert.equal(notFoundObj.code, 'NOT_FOUND');

    // Ensure temporary diagnostic probe route is permanently removed
    const probeRes = await fetch(`${BASE_URL}/api/_internal_tts_probe`);
    assert.equal(probeRes.status, 404, 'Temporary /api/_internal_tts_probe route must not exist');
  });

  await test('Conversation relevance & context gating: all 16 casual, refusal, educational, and multilingual scenarios', () => {
    const typicalProfile = {
      learnerName: 'Maha Lakshmi',
      gradeLevel: 'Grade 10',
      learningGoals: ['Complete 12 lessons'],
      interests: ['Python', 'Space'],
      lessonContext: "Newton's Laws of Motion (Physics)",
    };

    // Scenarios 1–6, 10–11, 16: Casual chat, preference refusal, jokes, music, and post-lesson casual chat
    const casualScenarios: Array<{ label: string; prompt: string; history?: Array<{ role: 'user' | 'assistant'; text: string }> }> = [
      { label: '1. Greeting', prompt: 'Hi, how are you?' },
      { label: '2. Boredom', prompt: "I'm bored." },
      { label: '3. No study today', prompt: "I don't want to study today." },
      { label: '4. No 12 lessons', prompt: "I don't want to complete 12 lessons." },
      {
        label: '5. Follow-up refusal',
        prompt: "So you want me to complete one lesson? I won't.",
        history: [
          { role: 'user', text: "I don't want to complete 12 lessons." },
          { role: 'assistant', text: "That's completely fine! No pressure to do lessons right now." },
        ],
      },
      { label: '6. Joke', prompt: 'Tell me a joke.' },
      { label: '10. Just talk', prompt: 'Can we just talk?' },
      { label: '11. Everyday opinion (music)', prompt: 'What do you think about music?' },
      {
        label: '16. Casual chat after opening/completing a lesson',
        prompt: 'Hey, how is your day going?',
        history: [
          { role: 'user', text: 'Summarize this lesson' },
          { role: 'assistant', text: "Newton's Laws describe how forces affect motion." },
        ],
      },
    ];

    for (const scenario of casualScenarios) {
      assert.equal(
        detectAppActionInMessage(scenario.prompt, 'tutor', []),
        null,
        `${scenario.label}: must not be intercepted as an app command`
      );
      assert.equal(
        looksLikePotentialAppCommand(scenario.prompt),
        false,
        `${scenario.label}: must not trigger semantic intent round-trip`
      );

      const prepared = prepareTutorRequest({
        prompt: scenario.prompt,
        language: 'en',
        ...typicalProfile,
        history: scenario.history ?? [],
      });

      assert.equal(
        prepared.systemInstruction.includes("Newton's Laws"),
        false,
        `${scenario.label}: must NOT inject active lesson Newton's Laws`
      );
      assert.equal(
        prepared.systemInstruction.includes('Physics'),
        false,
        `${scenario.label}: must NOT inject unrelated subject Physics`
      );
      assert.equal(
        prepared.systemInstruction.includes('Python'),
        false,
        `${scenario.label}: must NOT inject profile interest Python`
      );
      assert.equal(
        prepared.systemInstruction.includes('Maha Lakshmi'),
        false,
        `${scenario.label}: must NOT inject user name Maha Lakshmi`
      );
      assert.equal(
        prepared.systemInstruction.includes('Grade 10'),
        false,
        `${scenario.label}: must NOT inject grade level on casual chat`
      );
      assert.equal(
        prepared.systemInstruction.includes('Complete 12 lessons'),
        false,
        `${scenario.label}: must NOT inject learning goals on casual chat`
      );
      assert.equal(
        prepared.systemInstruction.includes('Respect user preferences without pressure'),
        true,
        `${scenario.label}: must include casual preference respect guardrail`
      );
    }

    // Negated lesson/subject/quiz preferences NEVER hijack voice/chat commands
    const negatedCommands = [
      "I don't want to complete 12 Physics lessons.",
      "I won't do the Newton's Laws lesson.",
      "I don't want to take a quiz today.",
      'I refuse to open Biology lessons.',
    ];
    for (const utterance of negatedCommands) {
      assert.equal(
        parseDeterministicVoiceCommand(utterance, 'tutor', []),
        null,
        `Negated preference "${utterance}" must NOT trigger navigation/lesson/quiz commands`
      );
    }
    // Positive commands STILL work
    assert.equal(
      parseDeterministicVoiceCommand("Open Newton's Laws lesson", 'tutor', [])?.type,
      'OPEN_LESSON'
    );
    assert.equal(
      parseDeterministicVoiceCommand('Open Physics lessons', 'tutor', [])?.type,
      'NAVIGATE'
    );
    assert.equal(
      parseDeterministicVoiceCommand('Start a quiz', 'tutor', [])?.type,
      'START_QUIZ'
    );

    // Scenarios 7, 8, 9, 15: Educational explanations preserved cleanly without unrelated leaks
    const eduScenarios = [
      { label: '7. What is Physics?', prompt: 'What is Physics?', history: [] },
      { label: '8. Newton First Law', prompt: "Explain Newton's First Law.", history: [] },
      { label: '9. What is Python?', prompt: 'What is Python?', history: [] },
      {
        label: '15. Physics after casual chat',
        prompt: 'Tell me about Physics',
        history: [
          { role: 'user' as const, text: 'Can we just talk?' },
          { role: 'assistant' as const, text: 'Of course! What is on your mind?' },
        ],
      },
    ];
    for (const edu of eduScenarios) {
      assert.equal(looksEducationalPrompt(edu.prompt), true, `${edu.label}: detected as educational`);
      const prepared = prepareTutorRequest({
        prompt: edu.prompt,
        language: 'en',
        ...typicalProfile,
        history: edu.history,
      });
      assert.equal(
        prepared.systemInstruction.includes('Silent difficulty calibration: match depth for Grade 10'),
        true,
        `${edu.label}: silently calibrates difficulty without mentioning grade`
      );
      assert.equal(
        prepared.systemInstruction.includes('Maha Lakshmi'),
        false,
        `${edu.label}: does not force repeated profile name`
      );
      assert.equal(
        prepared.systemInstruction.includes('Interests:'),
        false,
        `${edu.label}: does not leak saved interests`
      );
      assert.equal(
        prepared.systemInstruction.includes('Active lesson referenced by user:'),
        false,
        `${edu.label}: does not force active lesson unless explicitly referenced`
      );
    }

    // Scenarios 12, 13, 14: Language switch to Tamil, Tamil greeting, switch back to English
    const toTamil = detectAppActionInMessage('Change language to Tamil.', 'tutor', []);
    assert.equal(toTamil?.type, 'SET_LANGUAGE');
    assert.equal(toTamil?.language, 'ta');

    const tamilGreeting = prepareTutorRequest({
      prompt: 'நீங்கள் எப்படி இருக்கிறீர்கள்?',
      language: 'ta',
      ...typicalProfile,
      history: [
        { role: 'user', text: 'Change language to Tamil.' },
        { role: 'assistant', text: 'மொழி தமிழ் ஆக மாற்றப்பட்டது.' },
      ],
    });
    assert.equal(tamilGreeting.meta.responseLanguage, 'ta');
    assert.equal(tamilGreeting.systemInstruction.includes('Tamil (தமிழ்)'), true);
    assert.equal(tamilGreeting.systemInstruction.includes('Maha Lakshmi'), false);
    assert.equal(tamilGreeting.systemInstruction.includes("Newton's Laws"), false);
    assert.equal(tamilGreeting.systemInstruction.includes('Python'), false);

    const toEnglish = detectAppActionInMessage('Change language to English.', 'tutor', []);
    assert.equal(toEnglish?.type, 'SET_LANGUAGE');
    assert.equal(toEnglish?.language, 'en');

    // Explicit opt-in contexts STILL work when genuinely requested
    assert.equal(
      shouldInjectLessonContext('Summarize this lesson', typicalProfile.lessonContext, []),
      true
    );
    assert.equal(
      shouldInjectLessonContext('Give me another example', typicalProfile.lessonContext, [
        { role: 'user', text: 'Explain this lesson simply' },
        { role: 'assistant', text: "Newton's Laws of Motion explain how forces move objects." },
      ]),
      true
    );
    assert.equal(
      shouldInjectLessonContext("I don't want to complete 12 lessons.", typicalProfile.lessonContext, []),
      false
    );
    assert.equal(isNegatedOrRefusalPrompt("I don't want to complete 12 lessons."), true);
    assert.equal(shouldInjectProfileRecommendations('What should I learn next?'), true);
    assert.equal(shouldInjectProfileRecommendations("I'm bored."), false);
    assert.equal(shouldInjectProfileName('What is my name?'), true);
    assert.equal(shouldInjectProfileName('Hi, how are you?'), false);

    const explicitLessonReq = prepareTutorRequest({
      prompt: 'Summarize this lesson',
      language: 'en',
      ...typicalProfile,
      history: [],
    });
    assert.equal(
      explicitLessonReq.systemInstruction.includes("Active lesson referenced by user: Newton's Laws of Motion (Physics)."),
      true
    );

    const explicitRecoReq = prepareTutorRequest({
      prompt: 'What should I learn next based on my interests?',
      language: 'en',
      ...typicalProfile,
      history: [],
    });
    assert.equal(explicitRecoReq.systemInstruction.includes('Interests: Python, Space'), true);
    assert.equal(explicitRecoReq.systemInstruction.includes('Goals: Complete 12 lessons'), true);
  });

  await test('Global application-wide language switching: Tamil, Hindi, Telugu, Malayalam, Kannada & English native-script commands + negation/translation guards', () => {
    const hardSwitchCases: Array<{ input: string; expected: string }> = [
      { input: 'மொழியை ஆங்கிலத்திற்கு மாற்று', expected: 'en' },
      { input: 'மொழியை இந்திக்கு மாற்று', expected: 'hi' },
      { input: 'மொழியை தமிழுக்கு மாற்று', expected: 'ta' },
      { input: 'भाषा अंग्रेजी में बदलो', expected: 'en' },
      { input: 'భాషను ఇంగ్లీష్‌లోకి మార్చు', expected: 'en' },
      { input: 'Change language to Tamil.', expected: 'ta' },
      { input: 'Switch language to Hindi', expected: 'hi' },
      { input: 'Switch to English', expected: 'en' },
    ];

    for (const c of hardSwitchCases) {
      const cue = detectConversationalLanguageCue(c.input);
      assert.equal(cue.explicitSwitchTo, c.expected, `Cue should switch to ${c.expected} for "${c.input}"`);
      assert.equal(cue.isHardLanguageSwitch, true, `Cue should mark hard UI switch for "${c.input}"`);

      const action = detectAppActionInMessage(c.input, 'tutor', []);
      assert.equal(action?.type, 'SET_LANGUAGE', `Tutor message "${c.input}" must dispatch SET_LANGUAGE`);
      assert.equal(action?.language, c.expected, `Tutor action language must be ${c.expected} for "${c.input}"`);

      const voiceAction = parseDeterministicVoiceCommand(c.input, 'dashboard', []);
      assert.equal(voiceAction?.type, 'SET_LANGUAGE', `Voice command "${c.input}" must dispatch SET_LANGUAGE`);
      assert.equal(voiceAction?.language, c.expected);
    }

    // Negation & translation safety
    for (const safePrompt of [
      "Don't change language to English",
      'மொழியை மாற்ற வேண்டாம்',
      'भाषा मत बदलो',
      'Translate hello to Tamil',
      'Explain gravity in English',
    ]) {
      const cue = detectConversationalLanguageCue(safePrompt);
      assert.equal(cue.isHardLanguageSwitch, false, `"${safePrompt}" must NOT trigger hard UI language switch`);
      assert.equal(detectAppActionInMessage(safePrompt, 'tutor', []), null, `"${safePrompt}" must NOT hijack tutor chat`);
    }
  });

  await test('Live API: GET /api/health returns healthy zero-key status & Docker/submission files pass static validation', async () => {
    const healthRes = await fetch(`${BASE_URL}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as Record<string, unknown>;
    assert.equal(health.ok, true);
    assert.equal(health.authRequired, true);
    assert.equal(health.demoModeSupported, true);
    assert.equal(typeof health.configured, 'boolean');

    const rootDir = path.resolve(process.cwd());
    const dockerfile = fs.readFileSync(path.join(rootDir, 'Dockerfile'), 'utf8');
    assert.equal(dockerfile.includes('FROM node:22-alpine'), true, 'Dockerfile must use Node 22');
    assert.equal(dockerfile.includes('USER node'), true, 'Dockerfile must run as non-root user');
    assert.equal(dockerfile.includes('EXPOSE 3000'), true, 'Dockerfile must expose port 3000');
    assert.equal(dockerfile.includes('HEALTHCHECK'), true, 'Dockerfile must define a HEALTHCHECK');

    const compose = fs.readFileSync(path.join(rootDir, 'docker-compose.yml'), 'utf8');
    assert.equal(compose.includes(':3000'), true, 'docker-compose.yml must expose port 3000');
    assert.equal(/^\s*env_file:/m.test(compose), false, 'docker-compose.yml must NOT require a .env file');
    assert.equal(compose.includes('GEMINI_API_KEY'), true);

    const envExample = fs.readFileSync(path.join(rootDir, '.env.example'), 'utf8');
    assert.equal(envExample.includes('GEMINI_API_KEY'), true);
    assert.equal(/AIza[0-9A-Za-z_-]{20,}/.test(envExample), false, '.env.example must not contain real API keys');

    const readme = fs.readFileSync(path.join(rootDir, 'README.md'), 'utf8');
    assert.equal(readme.includes('docker compose up'), true, 'README must document docker compose up');
    assert.equal(readme.includes('Demo Mode'), true, 'README must document Demo Mode');
  });

  const failed = results.filter((r) => !r.passed);
  console.log(`\nQA Verification Summary: ${results.length - failed.length}/${results.length} passed.`);
  process.exit(failed.length > 0 ? 1 : 0);
}

void run();
