import { StreamingSentenceChunker } from '../../shared/speechChunker';
import {
  getLanguageOption,
  getMultilingualVoiceProfile,
  resolveSpeechLanguage,
} from '../data/languages';
import { SpeechErrorKind, formatSpeechErrorNotice } from '../data/spokenFeedback';
import { LanguageCode } from '../types';
import { ClientAiError, aiService } from './aiService';

/**
 * Maps runtime TTS or playback errors to distinct, honest user-facing categories
 * so autoplay restrictions, API auth issues, quota limits, missing models,
 * rejected requests, network failures, and decode errors are never lumped together.
 */
export function classifySpeechErrorKind(err: unknown): SpeechErrorKind {
  const errName =
    err instanceof DOMException
      ? err.name
      : typeof err === 'object' &&
        err !== null &&
        typeof (err as { name?: unknown }).name === 'string'
      ? (err as { name: string }).name
      : '';

  if (errName === 'NotAllowedError') return 'autoplay-blocked';
  if (errName === 'NotSupportedError' || errName === 'EncodingError') {
    return 'audio-decode-failed';
  }

  if (err instanceof ClientAiError) {
    if (err.status === 401 || err.code === 'UNAUTHORIZED') return 'auth-expired';
    if (err.status === 403 || err.code === 'AUTH_ERROR' || err.code === 'MISSING_API_KEY') {
      return 'api-auth-error';
    }
    if (err.status === 404 || err.code === 'MODEL_NOT_FOUND') return 'model-unavailable';
    if (err.code === 'QUOTA_EXHAUSTED') return 'quota-exhausted';
    if (err.status === 429 || err.code === 'RATE_LIMIT') return 'rate-limit';
    if (err.status === 400 || err.code === 'REQUEST_REJECTED' || err.code === 'BAD_REQUEST') {
      return 'request-rejected';
    }
    if (err.status === 408 || err.status === 504 || err.code === 'TIMEOUT') return 'timeout';
    if (err.status === 0 || err.status === 503 || err.code === 'NETWORK_ERROR') {
      return 'network-error';
    }
    if (
      err.code === 'TTS_EMPTY' ||
      err.code === 'TTS_INVALID' ||
      err.status === 502 ||
      err.code === 'UPSTREAM_ERROR'
    ) {
      return 'tts-generation-failed';
    }
  }

  return 'unavailable';
}

export interface SpeechOutputCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onPause?: () => void;
  onResume?: () => void;
  onError?: (message: string) => void;
}

export interface SpeechSpeakOptions {
  /** Set true ONLY for Romanized Thanglish replies written in Latin letters */
  isThanglish?: boolean;
  /** Optional single per-turn request ID for end-to-end latency and duplicate-call diagnostics */
  requestId?: string;
  /** Set true on explicit user "Retry voice" clicks to immediately test TTS recovery */
  bypassQuotaCooldown?: boolean;
}

export interface BrowserVoiceLike {
  name: string;
  lang: string;
  localService?: boolean;
  default?: boolean;
}

export interface SpeechPlaybackPlan {
  resolvedLanguage: LanguageCode;
  bcp47: string;
  primaryProvider: 'gemini' | 'browser';
  verifiedBrowserVoice: BrowserVoiceLike | null;
  allowUnverifiedBrowserFallback: boolean;
}

export interface CachedAudioChunk {
  audioBytes: Uint8Array;
  mimeType: string;
  decodedBuffer?: AudioBuffer;
  audioContextGeneration?: number;
}

interface CachedAudioEntry {
  chunks: CachedAudioChunk[];
  language: LanguageCode;
  isThanglish: boolean;
  text: string;
  cachedAt: number;
}

export interface SpeechPipelineMetrics {
  requestId?: string;
  provider: 'cache' | 'gemini' | 'browser';
  language: LanguageCode;
  chunkCount: number;
  cacheHit: boolean;
  ttsRequestCount: number;
  tierUsed?: string;
  tiersAttempted?: number;
  firstChunkTtsMs: number | null;
  firstChunkDecodeMs: number | null;
  timeToFirstAudioMs: number | null;
}

export type AudioTraceLifecycleState =
  | 'idle'
  | 'preparing'
  | 'playing'
  | 'paused'
  | 'finished'
  | 'error'
  | 'cancelled';

export type PlaybackLifecycleState =
  | 'idle'
  | 'preparing'
  | 'playing'
  | 'paused'
  | 'completed'
  | 'error';

/**
 * Safe end-to-end audio trace snapshot for diagnosing TTS & browser playback.
 * NEVER stores API keys, Firebase tokens, or user/assistant conversation text.
 */
export interface AudioDiagnosticSnapshot {
  requestId: string;
  language: LanguageCode;
  provider: 'cache' | 'gemini' | 'browser' | null;
  usedCache: boolean;
  ttsCalled: boolean;
  httpStatus: number | null;
  mimeType: string | null;
  rawMimeType: string | null;
  isValidRiffWave: boolean | null;
  byteLength: number | null;
  model: string | null;
  tierUsed: string | null;
  tiersAttempted: number | null;
  serverDurationMs: number | null;
  audioContextStateBefore: string | null;
  audioContextStateAfterResume: string | null;
  decodeSucceeded: boolean | null;
  decodedDurationSec: number | null;
  decodeError: string | null;
  playbackEngine: 'webaudio' | 'htmlaudio' | 'browser' | 'none';
  playbackCall:
    | 'AudioBufferSourceNode.start'
    | 'HTMLAudioElement.play'
    | 'speechSynthesis.speak'
    | 'none';
  playbackCallSucceeded: boolean | null;
  playbackError: string | null;
  cancelledByStaleSession: boolean;
  stateHistory: AudioTraceLifecycleState[];
}

export interface TurnLatencyReport {
  requestId: string;
  language: LanguageCode;
  submitAtPerfMs: number;
  geminiStartMs: number | null;
  firstTokenMs: number | null;
  textDoneMs: number | null;
  ttsStartMs: number | null;
  ttsResponseMs: number | null;
  audioDecodeMs: number | null;
  audioPlayMs: number | null;
  preparingVoiceDurationMs: number | null;
  serverTtsMs: number | null;
  tierUsed: string | null;
  tiersAttempted: number | null;
  ttsRequestCount: number;
  provider: 'cache' | 'gemini' | 'browser' | null;
  outcome: 'in-progress' | 'playing' | 'error' | 'cancelled';
}

export interface StreamingSpeechSession {
  /** Feed incremental streamed text deltas from Gemini SSE */
  pushText: (delta: string) => void;
  /** Flush any trailing text once Gemini SSE finishes and cache the full audio */
  finish: (fullFinalText: string, finalLanguage?: LanguageCode, finalIsThanglish?: boolean) => void;
  /** Cancel all in-flight TTS fetches and stop playback cleanly */
  cancel: () => void;
  /** Whether audible playback has already begun for this session */
  hasStartedPlayback: () => boolean;
}

interface InFlightTtsEntry {
  promise: Promise<{
    bytes: Uint8Array;
    mimeType: string;
    rawMimeType: string | null;
    isValidRiffWave: boolean | null;
    httpStatus: number | null;
    model: string | null;
    ttsMs: number;
    serverTtsMs: number | null;
    tierUsed: string | null;
    tiersAttempted: number | null;
  }>;
  controller: AbortController;
}

const MAX_AUDIO_CACHE_ENTRIES = 24;
const MAX_PARALLEL_TTS_FETCHES = 2;
const AUDIO_CONTEXT_RESUME_TIMEOUT_MS = 250;
const BROWSER_SPEECH_START_WATCHDOG_MS = 1_800;
const BROWSER_SPEECH_CANCEL_DELAY_MS = 40;

/**
 * Safely attempts to resume a suspended AudioContext with a strict upper time bound.
 * In Chromium/WebKit, `audioContext.resume()` called outside an active user gesture
 * (such as voice recognition callbacks or Hands-Free auto-listen) returns a Promise
 * that NEVER resolves or rejects until the next manual click — freezing playback and
 * leaving "Preparing voice..." stuck indefinitely. Racing against a 250 ms timeout
 * lets playback immediately fall back to HTMLAudioElement without hanging.
 */
export async function resumeAudioContextWithTimeout(
  ctx: { state: string; resume: () => Promise<void> },
  timeoutMs = AUDIO_CONTEXT_RESUME_TIMEOUT_MS
): Promise<boolean> {
  if (ctx.state === 'running') return true;
  if (ctx.state !== 'suspended' && ctx.state !== 'interrupted') return false;

  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    await Promise.race([
      ctx.resume(),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, timeoutMs);
      }),
    ]);
  } catch {
    return false;
  } finally {
    if (timer !== null) {
      clearTimeout(timer);
    }
  }
  return String(ctx.state) === 'running';
}

/**
 * Validates that decoded audio bytes represent a genuine playable audio payload
 * (RIFF/WAVE, MP3/ID3, Ogg, WebM, or MP4/M4A) rather than truncated garbage or HTML.
 */
export function isValidAudioPayload(bytes: Uint8Array, mimeType: string): boolean {
  if (!bytes || bytes.byteLength < 16) return false;
  const norm = (mimeType || '').toLowerCase();

  // Check RIFF/WAVE magic header
  const isRiffWave =
    bytes.byteLength >= 44 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x41 &&
    bytes[10] === 0x56 &&
    bytes[11] === 0x45;
  if (isRiffWave) return true;

  // Reject WAV claims that lack RIFF/WAVE header (e.g. HTML error page or corrupted bytes)
  if (norm.includes('wav')) return false;

  // Check compressed audio magic headers: MP3 (ID3 or frame sync), OggS, EBML/WebM, ISO MP4 ftyp
  const isMp3 =
    (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
    (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
  const isOgg =
    bytes[0] === 0x4f && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53;
  const isWebm =
    bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
  const isMp4 =
    bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;

  return isMp3 || isOgg || isWebm || isMp4;
}

/**
 * Strip markdown formatting, code fences, links, and decorative symbols so spoken
 * explanations sound clean and natural without reading raw markup aloud.
 */
export function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[•▪►▸→←]/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeBcp47(tag: string): string {
  return tag.trim().toLowerCase().replace(/_/g, '-');
}

function makeAudioCacheKey(text: string, language: LanguageCode, isThanglish: boolean): string {
  return `${language}::${isThanglish ? 'th' : 'std'}::${text}`;
}

function decodeBase64ToUint8Array(base64: string): Uint8Array {
  if (typeof atob === 'function') {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  return new Uint8Array(Buffer.from(base64, 'base64'));
}

/**
 * Selects the highest-quality genuinely matching browser SpeechSynthesis voice
 * for the requested language using the centralized 32-language voice configuration.
 *
 * CRITICAL: For non-English languages (Tamil ta-IN, Telugu te-IN, Hindi hi-IN,
 * Malayalam ml-IN, Kannada kn-IN, Arabic ar-SA, Urdu ur-IN, etc.), NEVER returns
 * an English or unrelated fallback voice! Returns null if no genuine voice exists.
 */
export function selectBestBrowserVoice<T extends BrowserVoiceLike>(
  voices: readonly T[],
  language: LanguageCode
): T | null {
  if (!voices || voices.length === 0) return null;

  const langInfo = getLanguageOption(language);
  const voiceProfile = getMultilingualVoiceProfile(language);
  const targetBcp = normalizeBcp47(voiceProfile.bcp47);
  const preferredPrefixes = voiceProfile.browserLangPrefixes;
  const langPrefix = language.toLowerCase();
  const langNameLower = langInfo.name.toLowerCase();
  const nativeLower = langInfo.nativeLabel.toLowerCase();

  const scoreVoice = (v: T): number => {
    const vLang = normalizeBcp47(v.lang || '');
    const vName = (v.name || '').toLowerCase();
    const qualityBonus = /google|natural|neural|wavenet|enhanced|siri/i.test(v.name || '') ? 2 : 0;

    if (vLang === targetBcp) return 110 + qualityBonus;

    const prefIdx = preferredPrefixes.indexOf(vLang);
    if (prefIdx !== -1) return 100 - prefIdx * 3 + qualityBonus;

    if (vLang === langPrefix || vLang.startsWith(`${langPrefix}-`)) return 80 + qualityBonus;

    const vBase = vLang.split('-')[0];
    const hasCompatibleLangTag = !vBase || vBase === langPrefix;
    if (
      hasCompatibleLangTag &&
      (vName.includes(langNameLower) || (nativeLower.length >= 2 && vName.includes(nativeLower)))
    ) {
      return 60 + qualityBonus;
    }

    return 0;
  };

  let best: T | null = null;
  let bestScore = 0;

  for (const voice of voices) {
    const score = scoreVoice(voice);
    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }

  if (best) return best;

  if (voiceProfile.allowUnverifiedBrowserFallback) {
    return voices.find((v) => v.default) ?? voices[0] ?? null;
  }

  return null;
}

/**
 * Pure playback strategy planner shared by runtime speech synthesis and automated QA.
 */
export function planSpeechPlayback(params: {
  text: string;
  requestedLanguage: LanguageCode;
  voices: readonly BrowserVoiceLike[];
  isThanglish?: boolean;
  browserSupported?: boolean;
}): SpeechPlaybackPlan {
  const cleaned = cleanTextForSpeech(params.text);
  const resolved = resolveSpeechLanguage(cleaned, params.requestedLanguage, {
    isThanglish: params.isThanglish,
  });
  const profile = getMultilingualVoiceProfile(resolved.speechLanguage);
  const browserSupported = params.browserSupported ?? true;
  const verifiedBrowserVoice = browserSupported
    ? selectBestBrowserVoice(params.voices, resolved.speechLanguage)
    : null;

  if (profile.primaryProvider === 'browser') {
    return {
      resolvedLanguage: resolved.speechLanguage,
      bcp47: profile.bcp47,
      primaryProvider: browserSupported && verifiedBrowserVoice ? 'browser' : 'gemini',
      verifiedBrowserVoice,
      allowUnverifiedBrowserFallback: profile.allowUnverifiedBrowserFallback,
    };
  }

  return {
    resolvedLanguage: resolved.speechLanguage,
    bcp47: profile.bcp47,
    primaryProvider: 'gemini',
    verifiedBrowserVoice,
    allowUnverifiedBrowserFallback: false,
  };
}

class SpeechSynthesisController {
  // Active HTMLAudioElement playback state (fresh element per clip avoids Chrome's
  // async MEDIA_ERR_SRC_NOT_SUPPORTED event triggered by removeAttribute('src') + load())
  private activeAudioElement: HTMLAudioElement | null = null;
  private currentAudioUrl: string | null = null;

  // Web Audio API playback state (immune to async HTMLAudioElement autoplay drops once unlocked)
  private audioContext: AudioContext | null = null;
  private audioContextGeneration = 0;
  private unlockedAudioContextGeneration = -1;
  private activeBufferSource: AudioBufferSourceNode | null = null;
  private activeAudioBuffer: AudioBuffer | null = null;
  private webAudioStartTime = 0;
  private webAudioOffsetSec = 0;
  private webAudioRate = 1.0;
  private activePlaybackMode: 'none' | 'webaudio' | 'htmlaudio' | 'browser' = 'none';
  private activeCallbacks: SpeechOutputCallbacks = {};
  private onCurrentChunkFinished: (() => void) | null = null;

  // Multi-chunk cancellation handles & in-flight single-response TTS deduplication
  private activeAbortControllers = new Set<AbortController>();
  private inFlightTtsRequests = new Map<string, InFlightTtsEntry>();
  private pauseResumeResolver: (() => void) | null = null;
  private browserWatchdogTimer: ReturnType<typeof setTimeout> | null = null;
  private browserSpeakDelayTimer: ReturnType<typeof setTimeout> | null = null;

  private lastSpokenText = '';
  private lastLanguage: LanguageCode = 'en';
  private lastIsThanglish = false;
  private lastRate = 1.0;
  private lastCacheKey: string | null = null;
  private speaking = false;
  private paused = false;
  private playbackState: PlaybackLifecycleState = 'idle';
  private activeSessionId = 0;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private voicesListenerAttached = false;
  private gestureListenersAttached = false;
  private lastMetrics: SpeechPipelineMetrics | null = null;

  // Bounded client-side cooldown when ALL server TTS models report QUOTA_EXHAUSTED
  // (prevents auto-speak from spamming doomed requests while still allowing cached playback
  // and explicit user "Retry voice" clicks via bypassQuotaCooldown)
  private ttsQuotaCooldownUntilMs = 0;

  // Per-turn 8-stage timing & 12-point audio playback diagnostics (zero secrets/tokens/text)
  private turnTimings = new Map<string, TurnLatencyReport>();
  private lastTurnTiming: TurnLatencyReport | null = null;
  private lastAudioDiagnostic: AudioDiagnosticSnapshot | null = null;

  // Per-session in-memory audio cache (cleared completely on resetHistory / sign-out)
  private audioCache = new Map<string, CachedAudioEntry>();

  constructor() {
    this.initVoiceLoading();
    this.attachGestureUnlockListeners();
  }

  private attachGestureUnlockListeners(): void {
    if (typeof window === 'undefined' || this.gestureListenersAttached) return;
    this.gestureListenersAttached = true;

    const unlock = () => {
      this.primeAudioPlayback();
    };

    try {
      window.addEventListener('pointerdown', unlock, { passive: true, capture: true });
      window.addEventListener('keydown', unlock, { passive: true, capture: true });
    } catch {
      // Ignore in restricted environments
    }
  }

  /**
   * Unlocks Web Audio (`AudioContext`) synchronously during a user gesture
   * (including playing a 1-sample silent buffer for Safari/iOS/embedded iframes)
   * so asynchronous Gemini TTS audio plays reliably without hitting autoplay blocks.
   */
  primeAudioPlayback(): void {
    if (typeof window === 'undefined') return;

    try {
      const w = window as unknown as {
        AudioContext?: typeof AudioContext;
        webkitAudioContext?: typeof AudioContext;
      };
      const AudioCtx = w.AudioContext || w.webkitAudioContext;
      if (AudioCtx) {
        if (!this.audioContext || this.audioContext.state === 'closed') {
          this.audioContext = new AudioCtx();
          this.audioContextGeneration++;
        }
        if (this.audioContext.state === 'suspended' || String(this.audioContext.state) === 'interrupted') {
          void this.audioContext.resume().catch(() => {
            // Will retry on next gesture
          });
        }
        if (this.unlockedAudioContextGeneration !== this.audioContextGeneration) {
          try {
            const silentBuffer = this.audioContext.createBuffer(1, 1, 22050);
            const silentSource = this.audioContext.createBufferSource();
            silentSource.buffer = silentBuffer;
            silentSource.connect(this.audioContext.destination);
            silentSource.start(0);
            this.unlockedAudioContextGeneration = this.audioContextGeneration;
          } catch {
            // Ignore if destination not ready yet; will retry on next gesture
          }
        }
      }
    } catch {
      // AudioContext unavailable; fall back to HTMLAudioElement
    }
  }

  private initVoiceLoading(): void {
    if (!this.isBrowserSpeechSupported() || this.voicesListenerAttached) return;
    this.voicesListenerAttached = true;

    const refresh = () => {
      try {
        const list = window.speechSynthesis.getVoices();
        if (list && list.length > 0) {
          this.cachedVoices = list;
        }
      } catch {
        // Ignore browser quirks
      }
    };

    refresh();
    try {
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', refresh);
      } else {
        window.speechSynthesis.onvoiceschanged = refresh;
      }
    } catch {
      // Ignore if read-only
    }
  }

  /**
   * Synchronous zero-latency voice read — used so Gemini-primary non-English
   * languages NEVER waste 350ms waiting for browser voices before calling /api/ai/tts.
   */
  private getImmediateBrowserVoices(): SpeechSynthesisVoice[] {
    if (!this.isBrowserSpeechSupported()) return [];
    this.initVoiceLoading();
    try {
      const list = window.speechSynthesis.getVoices();
      if (list && list.length > 0) {
        this.cachedVoices = list;
        return list;
      }
    } catch {
      // Ignore
    }
    return this.cachedVoices;
  }

  /**
   * Waits briefly for asynchronous browser voice loading (`voiceschanged`).
   * Used ONLY when browser speech is primary (English) or as fallback after a Gemini TTS failure.
   */
  async ensureBrowserVoicesLoaded(timeoutMs = 250): Promise<SpeechSynthesisVoice[]> {
    const immediate = this.getImmediateBrowserVoices();
    if (immediate.length > 0 || !this.isBrowserSpeechSupported()) {
      return immediate;
    }

    return new Promise<SpeechSynthesisVoice[]>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        if (typeof window.speechSynthesis.removeEventListener === 'function') {
          window.speechSynthesis.removeEventListener('voiceschanged', onVoicesChanged);
        }
        resolve(this.getImmediateBrowserVoices());
      };

      const onVoicesChanged = () => finish();
      const timer = window.setTimeout(finish, timeoutMs);

      try {
        if (typeof window.speechSynthesis.addEventListener === 'function') {
          window.speechSynthesis.addEventListener('voiceschanged', onVoicesChanged);
        } else {
          const prev = window.speechSynthesis.onvoiceschanged;
          window.speechSynthesis.onvoiceschanged = (ev) => {
            if (typeof prev === 'function') prev.call(window.speechSynthesis, ev);
            finish();
          };
        }
      } catch {
        finish();
      }
    });
  }

  isBrowserSpeechSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  isSpeaking(): boolean {
    return this.speaking;
  }

  isPaused(): boolean {
    return this.paused;
  }

  getPlaybackState(): PlaybackLifecycleState {
    return this.playbackState;
  }

  getTtsQuotaCooldownRemainingMs(): number {
    return Math.max(0, this.ttsQuotaCooldownUntilMs - Date.now());
  }

  clearQuotaCooldown(): void {
    this.ttsQuotaCooldownUntilMs = 0;
  }

  getLastSpokenText(): string {
    return this.lastSpokenText;
  }

  getLastLanguage(): LanguageCode {
    return this.lastLanguage;
  }

  getLastMetrics(): SpeechPipelineMetrics | null {
    return this.lastMetrics;
  }

  getLastAudioDiagnostic(): AudioDiagnosticSnapshot | null {
    if (!this.lastAudioDiagnostic) return null;
    return {
      ...this.lastAudioDiagnostic,
      stateHistory: [...this.lastAudioDiagnostic.stateHistory],
    };
  }

  private initAudioDiagnostic(
    requestId: string,
    language: LanguageCode,
    usedCache = false
  ): AudioDiagnosticSnapshot {
    const snap: AudioDiagnosticSnapshot = {
      requestId,
      language,
      provider: usedCache ? 'cache' : null,
      usedCache,
      ttsCalled: false,
      httpStatus: null,
      mimeType: null,
      rawMimeType: null,
      isValidRiffWave: null,
      byteLength: null,
      model: null,
      tierUsed: null,
      tiersAttempted: null,
      serverDurationMs: null,
      audioContextStateBefore: null,
      audioContextStateAfterResume: null,
      decodeSucceeded: null,
      decodedDurationSec: null,
      decodeError: null,
      playbackEngine: 'none',
      playbackCall: 'none',
      playbackCallSucceeded: null,
      playbackError: null,
      cancelledByStaleSession: false,
      stateHistory: ['preparing'],
    };
    this.lastAudioDiagnostic = snap;
    this.playbackState = 'preparing';
    return snap;
  }

  private recordAudioState(state: AudioTraceLifecycleState): void {
    if (state === 'preparing') this.playbackState = 'preparing';
    else if (state === 'playing') this.playbackState = 'playing';
    else if (state === 'paused') this.playbackState = 'paused';
    else if (state === 'finished') this.playbackState = 'completed';
    else if (state === 'error') this.playbackState = 'error';
    else if (state === 'cancelled' || state === 'idle') this.playbackState = 'idle';

    const diag = this.lastAudioDiagnostic;
    if (!diag) return;
    if (diag.stateHistory[diag.stateHistory.length - 1] !== state) {
      diag.stateHistory.push(state);
    }
  }

  private formatUnknownError(err: unknown): string {
    if (err instanceof Error) {
      return `${err.name}: ${err.message}`.slice(0, 220);
    }
    if (typeof err === 'object' && err !== null) {
      const obj = err as { name?: unknown; message?: unknown; code?: unknown };
      const name = typeof obj.name === 'string' ? obj.name : 'Error';
      const msg = typeof obj.message === 'string' ? obj.message : String(obj.code ?? '');
      return `${name}${msg ? `: ${msg}` : ''}`.slice(0, 220);
    }
    return String(err).slice(0, 220);
  }

  private logAudioTrace(
    event: string,
    payload: Record<string, unknown>,
    level: 'info' | 'warn' = 'info'
  ): void {
    if (level === 'warn') {
      console.warn(`[Speak2Learn Audio Trace] ${event}`, payload);
    } else {
      console.info(`[Speak2Learn Audio Trace] ${event}`, payload);
    }
  }

  private markStaleSessionCancel(
    where: string,
    sessionId: number,
    requestId?: string
  ): void {
    if (this.lastAudioDiagnostic && (!requestId || this.lastAudioDiagnostic.requestId === requestId)) {
      this.lastAudioDiagnostic.cancelledByStaleSession = true;
      this.recordAudioState('cancelled');
    }
    this.logAudioTrace('stale_session_cancelled', {
      where,
      requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'unknown',
      sessionId,
      activeSessionId: this.activeSessionId,
    });
  }

  /**
   * Starts 8-stage latency tracking for a single user conversation turn.
   * Stores ONLY numeric timestamps, language code, provider, and request counts
   * (never API keys, auth tokens, or user/assistant text).
   */
  startTurnTiming(requestId: string, language: LanguageCode): void {
    const report: TurnLatencyReport = {
      requestId,
      language,
      submitAtPerfMs: performance.now(),
      geminiStartMs: null,
      firstTokenMs: null,
      textDoneMs: null,
      ttsStartMs: null,
      ttsResponseMs: null,
      audioDecodeMs: null,
      audioPlayMs: null,
      preparingVoiceDurationMs: null,
      serverTtsMs: null,
      tierUsed: null,
      tiersAttempted: null,
      ttsRequestCount: 0,
      provider: null,
      outcome: 'in-progress',
    };
    this.turnTimings.set(requestId, report);
    this.lastTurnTiming = report;
    // Keep map bounded to the 12 most recent turns
    if (this.turnTimings.size > 12) {
      const oldest = this.turnTimings.keys().next().value;
      if (oldest) this.turnTimings.delete(oldest);
    }
  }

  markTurnStage(
    requestId: string | undefined,
    stage:
      | 'geminiStart'
      | 'firstToken'
      | 'textDone'
      | 'ttsStart'
      | 'ttsResponse'
      | 'audioDecode'
      | 'audioPlay'
      | 'error'
      | 'cancelled',
    extra?: {
      language?: LanguageCode;
      provider?: 'cache' | 'gemini' | 'browser';
      serverTtsMs?: number | null;
      tierUsed?: string | null;
      tiersAttempted?: number | null;
      incrementTtsRequest?: boolean;
    }
  ): void {
    if (!requestId) return;
    const report = this.turnTimings.get(requestId);
    if (!report) return;

    const elapsedMs = Math.round(performance.now() - report.submitAtPerfMs);
    if (extra?.language) report.language = extra.language;
    if (extra?.provider) report.provider = extra.provider;
    if (extra?.serverTtsMs !== undefined) report.serverTtsMs = extra.serverTtsMs;
    if (extra?.tierUsed !== undefined) report.tierUsed = extra.tierUsed;
    if (extra?.tiersAttempted !== undefined) report.tiersAttempted = extra.tiersAttempted;
    if (extra?.incrementTtsRequest) report.ttsRequestCount += 1;

    switch (stage) {
      case 'geminiStart':
        if (report.geminiStartMs === null) report.geminiStartMs = elapsedMs;
        break;
      case 'firstToken':
        if (report.firstTokenMs === null) report.firstTokenMs = elapsedMs;
        break;
      case 'textDone':
        report.textDoneMs = elapsedMs;
        break;
      case 'ttsStart':
        if (report.ttsStartMs === null) report.ttsStartMs = elapsedMs;
        break;
      case 'ttsResponse':
        report.ttsResponseMs = elapsedMs;
        break;
      case 'audioDecode':
        report.audioDecodeMs = elapsedMs;
        break;
      case 'audioPlay':
        if (report.audioPlayMs === null) {
          report.audioPlayMs = elapsedMs;
          report.preparingVoiceDurationMs =
            report.textDoneMs !== null ? Math.max(0, elapsedMs - report.textDoneMs) : elapsedMs;
          report.outcome = 'playing';
          this.logTurnTiming(report);
        }
        break;
      case 'error':
        report.outcome = 'error';
        this.logTurnTiming(report);
        break;
      case 'cancelled':
        if (report.outcome === 'in-progress') {
          report.outcome = 'cancelled';
        }
        break;
    }
  }

  getLastTurnTimings(): TurnLatencyReport | null {
    return this.lastTurnTiming ? { ...this.lastTurnTiming } : null;
  }

  getTtsRequestCount(requestId: string): number {
    return this.turnTimings.get(requestId)?.ttsRequestCount ?? 0;
  }

  private logTurnTiming(report: TurnLatencyReport): void {
    console.info('[Speak2Learn Pipeline Timing]', {
      requestId: report.requestId,
      language: report.language,
      provider: report.provider,
      outcome: report.outcome,
      ttsRequestCount: report.ttsRequestCount,
      tierUsed: report.tierUsed,
      tiersAttempted: report.tiersAttempted,
      serverTtsMs: report.serverTtsMs,
      preparingVoiceDurationMs: report.preparingVoiceDurationMs,
      stagesFromSubmitMs: {
        geminiStart: report.geminiStartMs,
        firstToken: report.firstTokenMs,
        textDone: report.textDoneMs,
        ttsStart: report.ttsStartMs,
        ttsResponse: report.ttsResponseMs,
        audioDecode: report.audioDecodeMs,
        audioPlay: report.audioPlayMs,
      },
    });
  }

  /**
   * Cache inspection helpers (used by Repeat Last Audio and automated QA tests).
   */
  hasCachedAudio(rawText: string, language: LanguageCode, isThanglish = false): boolean {
    const cleaned = cleanTextForSpeech(rawText);
    if (!cleaned) return false;
    const resolved = resolveSpeechLanguage(cleaned, language, { isThanglish });
    const key = makeAudioCacheKey(cleaned, resolved.speechLanguage, isThanglish);
    return this.audioCache.has(key);
  }

  getCacheSize(): number {
    return this.audioCache.size;
  }

  /**
   * Inserts a single-chunk audio clip into the per-session LRU cache.
   */
  cacheAudioEntry(params: {
    text: string;
    language: LanguageCode;
    audioBytes: Uint8Array;
    mimeType: string;
    isThanglish?: boolean;
    decodedBuffer?: AudioBuffer;
  }): string {
    return this.cacheAudioChunks({
      text: params.text,
      language: params.language,
      chunks: [
        {
          audioBytes: params.audioBytes,
          mimeType: params.mimeType,
          decodedBuffer: params.decodedBuffer,
        },
      ],
      isThanglish: params.isThanglish,
    });
  }

  /**
   * Inserts an ordered sequence of synthesized audio chunks under the full response key
   * so Repeat Last Audio replays multi-sentence responses instantaneously with zero API calls.
   */
  cacheAudioChunks(params: {
    text: string;
    language: LanguageCode;
    chunks: CachedAudioChunk[];
    isThanglish?: boolean;
  }): string {
    const cleaned = cleanTextForSpeech(params.text);
    const key = makeAudioCacheKey(cleaned, params.language, Boolean(params.isThanglish));
    if (this.audioCache.has(key)) {
      this.audioCache.delete(key);
    }
    this.audioCache.set(key, {
      chunks: params.chunks,
      language: params.language,
      isThanglish: Boolean(params.isThanglish),
      text: cleaned,
      cachedAt: Date.now(),
    });
    if (this.audioCache.size > MAX_AUDIO_CACHE_ENTRIES) {
      const oldestKey = this.audioCache.keys().next().value;
      if (oldestKey) {
        this.audioCache.delete(oldestKey);
      }
    }
    return key;
  }

  /**
   * Pre-decodes WAV/audio bytes into an `AudioBuffer` ahead of playback so transitions
   * between pipelined sentences and Repeat Last Audio replays have near-zero decode lag.
   */
  private async tryPreDecodeAudio(audioBytes: Uint8Array): Promise<AudioBuffer | undefined> {
    if (typeof window === 'undefined') return undefined;
    const w = window as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const AudioCtx = w.AudioContext || w.webkitAudioContext;
    if (!AudioCtx) return undefined;

    try {
      if (!this.audioContext || this.audioContext.state === 'closed') {
        this.audioContext = new AudioCtx();
        this.audioContextGeneration++;
      }
      const copy = audioBytes.slice().buffer;
      return await this.audioContext.decodeAudioData(copy);
    } catch {
      return undefined;
    }
  }

  /**
   * Creates a pipelined sentence-level streaming TTS session used while Gemini SSE text
   * is actively arriving. Synthesizes sentence 0 immediately while sentences 1..N are still
   * streaming, pre-decodes upcoming chunks in parallel (max 2 concurrent), plays chunks in
   * strict 0→1→2 order without overlap, and caches the full chunk list for instant Repeat Last Audio.
   */
  createStreamingSpeechSession(params: {
    language: LanguageCode;
    rate?: number;
    isThanglish?: boolean;
    callbacks?: SpeechOutputCallbacks;
  }): StreamingSpeechSession {
    this.stop();

    const sessionId = ++this.activeSessionId;
    const clampedRate = Math.min(1.75, Math.max(0.6, params.rate ?? 1.0));
    const callbacks = params.callbacks ?? {};
    this.paused = false;
    this.activeCallbacks = callbacks;

    let currentLanguage = params.language;
    let currentIsThanglish = Boolean(params.isThanglish);
    let cancelled = false;
    let streamEnded = false;
    let playbackStarted = false;
    let fatalErrorReported = false;
    let fullFinalText = '';

    const startedAt = performance.now();
    let firstChunkTtsMs: number | null = null;
    let firstChunkDecodeMs: number | null = null;
    let timeToFirstAudioMs: number | null = null;

    const chunker = new StreamingSentenceChunker({
      minFirstChunkChars: 18,
      minNextChunkChars: 75,
      maxFirstChunkClauseChars: 105,
      maxChunkChars: 280,
    });

    interface PendingChunkJob {
      index: number;
      text: string;
      status: 'queued' | 'fetching' | 'ready' | 'failed';
      chunk?: CachedAudioChunk;
      error?: unknown;
    }

    const jobs: PendingChunkJob[] = [];
    let activeFetches = 0;
    let nextPlayIndex = 0;
    let playingLoopActive = false;

    // Determine provider once on first chunk (fast synchronous check for Gemini-primary languages)
    let resolvedProvider: 'gemini' | 'browser' | null = null;
    let resolvedVoice: SpeechSynthesisVoice | null = null;
    let resolvedLangForSession: LanguageCode = currentLanguage;
    let browserQueuedCount = 0;
    let browserCompletedCount = 0;

    const resolveSessionProvider = (sampleText: string) => {
      if (resolvedProvider) return;
      const voices = this.getImmediateBrowserVoices();
      const plan = planSpeechPlayback({
        text: sampleText,
        requestedLanguage: currentLanguage,
        voices,
        isThanglish: currentIsThanglish,
        browserSupported: this.isBrowserSpeechSupported(),
      });
      resolvedLangForSession = plan.resolvedLanguage;
      resolvedVoice = plan.verifiedBrowserVoice as SpeechSynthesisVoice | null;
      resolvedProvider =
        plan.primaryProvider === 'browser' && resolvedVoice ? 'browser' : 'gemini';
    };

    const finalizeSessionIfDone = () => {
      if (cancelled || sessionId !== this.activeSessionId || fatalErrorReported) return;
      if (!streamEnded) return;

      if (resolvedProvider === 'browser') {
        if (browserCompletedCount < browserQueuedCount) return;
        this.speaking = false;
        this.paused = false;
        this.activePlaybackMode = 'none';
        const cleanedFull = cleanTextForSpeech(fullFinalText);
        if (cleanedFull) {
          this.lastSpokenText = cleanedFull;
          this.lastLanguage = resolvedLangForSession;
          this.lastIsThanglish = currentIsThanglish;
          this.lastRate = clampedRate;
          this.lastCacheKey = null;
        }
        this.lastMetrics = {
          provider: 'browser',
          language: resolvedLangForSession,
          chunkCount: browserQueuedCount,
          cacheHit: false,
          ttsRequestCount: 0,
          firstChunkTtsMs: 0,
          firstChunkDecodeMs: 0,
          timeToFirstAudioMs,
        };
        callbacks.onEnd?.();
        return;
      }

      if (nextPlayIndex < jobs.length) return;

      // All ordered Gemini chunks have finished playing!
      this.speaking = false;
      this.paused = false;
      this.activePlaybackMode = 'none';

      const readyChunks = jobs
        .map((j) => j.chunk)
        .filter((c): c is CachedAudioChunk => Boolean(c));
      const cleanedFull = cleanTextForSpeech(fullFinalText);
      if (cleanedFull) {
        this.lastSpokenText = cleanedFull;
        this.lastLanguage = resolvedLangForSession;
        this.lastIsThanglish = currentIsThanglish;
        this.lastRate = clampedRate;
        if (readyChunks.length > 0 && readyChunks.length === jobs.length) {
          this.lastCacheKey = this.cacheAudioChunks({
            text: cleanedFull,
            language: resolvedLangForSession,
            chunks: readyChunks,
            isThanglish: currentIsThanglish,
          });
        }
      }
      this.lastMetrics = {
        provider: 'gemini',
        language: resolvedLangForSession,
        chunkCount: jobs.length,
        cacheHit: false,
        ttsRequestCount: jobs.length,
        firstChunkTtsMs,
        firstChunkDecodeMs,
        timeToFirstAudioMs,
      };
      callbacks.onEnd?.();
    };

    const enqueueBrowserChunk = (chunkText: string, index: number) => {
      if (!resolvedVoice || !this.isBrowserSpeechSupported()) return;
      browserQueuedCount++;
      try {
        if (index === 0) {
          window.speechSynthesis.cancel();
        }
        const utterance = new SpeechSynthesisUtterance(chunkText);
        utterance.voice = resolvedVoice;
        utterance.lang = resolvedVoice.lang || getLanguageOption(resolvedLangForSession).bcp47;
        utterance.rate = clampedRate;
        this.activePlaybackMode = 'browser';

        utterance.onstart = () => {
          if (cancelled || sessionId !== this.activeSessionId) return;
          if (!playbackStarted) {
            playbackStarted = true;
            timeToFirstAudioMs = Math.round(performance.now() - startedAt);
            this.speaking = true;
            this.paused = false;
            callbacks.onStart?.();
          }
        };

        utterance.onpause = () => {
          if (cancelled || sessionId !== this.activeSessionId) return;
          this.paused = true;
          callbacks.onPause?.();
        };

        utterance.onresume = () => {
          if (cancelled || sessionId !== this.activeSessionId) return;
          this.paused = false;
          callbacks.onResume?.();
        };

        utterance.onend = () => {
          if (cancelled || sessionId !== this.activeSessionId) return;
          browserCompletedCount++;
          finalizeSessionIfDone();
        };

        utterance.onerror = (ev) => {
          if (cancelled || sessionId !== this.activeSessionId) return;
          if (ev.error === 'interrupted' || ev.error === 'canceled') return;
          browserCompletedCount++;
          finalizeSessionIfDone();
        };

        window.speechSynthesis.speak(utterance);
      } catch {
        browserCompletedCount++;
        finalizeSessionIfDone();
      }
    };

    const pumpGeminiFetches = () => {
      if (cancelled || sessionId !== this.activeSessionId || fatalErrorReported) return;

      while (activeFetches < MAX_PARALLEL_TTS_FETCHES) {
        const nextJob = jobs.find((j) => j.status === 'queued');
        if (!nextJob) break;

        nextJob.status = 'fetching';
        activeFetches++;
        const abortController = new AbortController();
        this.activeAbortControllers.add(abortController);
        const ttsStart = performance.now();

        void (async () => {
          try {
            const ttsRes = await aiService.synthesizeSpeech({
              text: nextJob.text,
              language: resolvedLangForSession,
              signal: abortController.signal,
            });
            if (cancelled || sessionId !== this.activeSessionId) return;

            if (nextJob.index === 0 && firstChunkTtsMs === null) {
              firstChunkTtsMs = Math.round(performance.now() - ttsStart);
            }

            const bytes = decodeBase64ToUint8Array(ttsRes.base64Wav);
            if (bytes.length < 16) {
              throw new ClientAiError('Received empty audio data from TTS service.', 'TTS_EMPTY', 502);
            }

            const decodeStart = performance.now();
            const decodedBuffer = await this.tryPreDecodeAudio(bytes);
            if (cancelled || sessionId !== this.activeSessionId) return;
            if (nextJob.index === 0 && firstChunkDecodeMs === null) {
              firstChunkDecodeMs = Math.round(performance.now() - decodeStart);
            }

            nextJob.chunk = {
              audioBytes: bytes,
              mimeType: ttsRes.mimeType || 'audio/wav',
              decodedBuffer,
              audioContextGeneration: decodedBuffer ? this.audioContextGeneration : undefined,
            };
            nextJob.status = 'ready';
          } catch (err) {
            nextJob.status = 'failed';
            nextJob.error = err;
          } finally {
            this.activeAbortControllers.delete(abortController);
            activeFetches--;
            pumpGeminiFetches();
            void pumpGeminiPlayback();
          }
        })();
      }
    };

    const pumpGeminiPlayback = async () => {
      if (playingLoopActive || cancelled || sessionId !== this.activeSessionId || fatalErrorReported) {
        return;
      }
      playingLoopActive = true;

      try {
        while (!cancelled && sessionId === this.activeSessionId && !fatalErrorReported) {
          // If user paused between chunks, wait cleanly until resume() or stop()
          if (this.paused) {
            await new Promise<void>((resolve) => {
              this.pauseResumeResolver = resolve;
            });
            if (cancelled || sessionId !== this.activeSessionId) break;
          }

          const currentJob = jobs[nextPlayIndex];
          if (!currentJob) break;
          if (currentJob.status === 'queued' || currentJob.status === 'fetching') {
            // Wait for this exact ordered chunk to finish synthesizing (never play out of order!)
            break;
          }

          if (currentJob.status === 'failed') {
            const err = currentJob.error;
            if (err instanceof ClientAiError && err.code === 'CANCELLED') {
              break;
            }
            // Check verified matching browser voice fallback for this chunk before failing
            const freshVoices = await this.ensureBrowserVoicesLoaded(150);
            if (cancelled || sessionId !== this.activeSessionId) break;
            const fallbackVoice =
              resolvedVoice ??
              (selectBestBrowserVoice(freshVoices, resolvedLangForSession) as SpeechSynthesisVoice | null);

            if (fallbackVoice && this.isBrowserSpeechSupported()) {
              await this.playSingleBrowserUtteranceAsync(
                currentJob.text,
                resolvedLangForSession,
                clampedRate,
                fallbackVoice,
                sessionId,
                () => {
                  if (!playbackStarted) {
                    playbackStarted = true;
                    timeToFirstAudioMs = Math.round(performance.now() - startedAt);
                    callbacks.onStart?.();
                  }
                }
              );
              nextPlayIndex++;
              continue;
            }

            fatalErrorReported = true;
            this.speaking = false;
            this.paused = false;
            this.activePlaybackMode = 'none';
            const errorKind = classifySpeechErrorKind(err);
            console.warn('[Speak2Learn TTS] Streaming chunk synthesis failed', {
              language: resolvedLangForSession,
              chunkIndex: currentJob.index,
              category: errorKind,
              code: err instanceof ClientAiError ? err.code : 'UNKNOWN',
              status: err instanceof ClientAiError ? err.status : 0,
            });
            callbacks.onError?.(formatSpeechErrorNotice(errorKind, resolvedLangForSession));
            return;
          }

          if (currentJob.status === 'ready' && currentJob.chunk) {
            const outcome = await this.playSingleChunkAsync(
              currentJob.chunk,
              resolvedLangForSession,
              clampedRate,
              sessionId,
              () => {
                if (!playbackStarted) {
                  playbackStarted = true;
                  timeToFirstAudioMs = Math.round(performance.now() - startedAt);
                  callbacks.onStart?.();
                }
              }
            );

            if (cancelled || sessionId !== this.activeSessionId) break;

            if (outcome === 'autoplay-blocked') {
              // Cache everything already ready + let remaining chunks finish caching for instant Repeat/Play
              fatalErrorReported = true;
              this.speaking = false;
              this.paused = false;
              this.activePlaybackMode = 'none';
              const readyChunks = jobs
                .map((j) => j.chunk)
                .filter((c): c is CachedAudioChunk => Boolean(c));
              if (readyChunks.length > 0) {
                const seedText = cleanTextForSpeech(fullFinalText || jobs.map((j) => j.text).join(' '));
                this.lastSpokenText = seedText;
                this.lastLanguage = resolvedLangForSession;
                this.lastIsThanglish = currentIsThanglish;
                this.lastRate = clampedRate;
                this.lastCacheKey = this.cacheAudioChunks({
                  text: seedText,
                  language: resolvedLangForSession,
                  chunks: readyChunks,
                  isThanglish: currentIsThanglish,
                });
              }
              callbacks.onError?.(formatSpeechErrorNotice('autoplay-blocked', resolvedLangForSession));
              return;
            }

            if (outcome === 'decode-failed') {
              fatalErrorReported = true;
              this.speaking = false;
              this.paused = false;
              this.activePlaybackMode = 'none';
              callbacks.onError?.(formatSpeechErrorNotice('audio-decode-failed', resolvedLangForSession));
              return;
            }

            nextPlayIndex++;
          }
        }
      } finally {
        playingLoopActive = false;
      }

      finalizeSessionIfDone();
    };

    const enqueueReadySentence = (rawSentence: string) => {
      const cleanedSentence = cleanTextForSpeech(rawSentence);
      if (!cleanedSentence || cancelled || sessionId !== this.activeSessionId || fatalErrorReported) {
        return;
      }

      resolveSessionProvider(cleanedSentence);
      const idx = jobs.length;

      if (resolvedProvider === 'browser') {
        jobs.push({ index: idx, text: cleanedSentence, status: 'ready' });
        enqueueBrowserChunk(cleanedSentence, idx);
        return;
      }

      jobs.push({ index: idx, text: cleanedSentence, status: 'queued' });
      pumpGeminiFetches();
      void pumpGeminiPlayback();
    };

    return {
      pushText: (delta: string) => {
        if (cancelled || sessionId !== this.activeSessionId || !delta) return;
        const readySentences = chunker.push(delta);
        for (const sentence of readySentences) {
          enqueueReadySentence(sentence);
        }
      },

      finish: (finalText: string, finalLang?: LanguageCode, finalIsThanglish?: boolean) => {
        if (cancelled || sessionId !== this.activeSessionId) return;
        if (finalLang) currentLanguage = finalLang;
        if (typeof finalIsThanglish === 'boolean') currentIsThanglish = finalIsThanglish;
        fullFinalText = finalText;
        streamEnded = true;

        const cleanedFull = cleanTextForSpeech(finalText);
        if (cleanedFull) {
          this.lastSpokenText = cleanedFull;
          this.lastLanguage = resolvedProvider ? resolvedLangForSession : currentLanguage;
          this.lastIsThanglish = currentIsThanglish;
          this.lastRate = clampedRate;
        }

        const trailing = chunker.flush();
        for (const sentence of trailing) {
          enqueueReadySentence(sentence);
        }

        // Edge case: reply arrived with zero chunks pushed (e.g. non-streamed fallback or tiny text)
        if (jobs.length === 0 && cleanedFull) {
          enqueueReadySentence(cleanedFull);
        }

        finalizeSessionIfDone();
      },

      cancel: () => {
        cancelled = true;
        if (sessionId === this.activeSessionId) {
          this.stop();
        }
      },

      hasStartedPlayback: () => playbackStarted,
    };
  }

  async speak(
    rawText: string,
    language: LanguageCode,
    rate = 1.0,
    callbacks: SpeechOutputCallbacks = {},
    options?: SpeechSpeakOptions
  ): Promise<void> {
    const cleaned = cleanTextForSpeech(rawText);
    const requestId = options?.requestId ?? `speak-${Date.now()}`;
    if (!cleaned) {
      const diag = this.initAudioDiagnostic(requestId, language, false);
      diag.playbackError = 'empty-text';
      this.recordAudioState('error');
      callbacks.onError?.(formatSpeechErrorNotice('empty-text', language));
      return;
    }

    const isThanglish = Boolean(options?.isThanglish);
    const resolved = resolveSpeechLanguage(cleaned, language, { isThanglish });
    const cacheKey = makeAudioCacheKey(cleaned, resolved.speechLanguage, isThanglish);

    // Stop any previous audio cleanly to prevent overlapping speech, while preserving
    // an already in-flight TTS request for the exact same (text, language) so duplicate
    // triggers/double-clicks reuse the single primary request instead of restarting it.
    this.stop(cacheKey);

    const startedAt = performance.now();
    const sessionId = ++this.activeSessionId;
    const clampedRate = Math.min(1.75, Math.max(0.6, rate));
    this.paused = false;
    this.activeCallbacks = callbacks;

    // 1. Check audio cache FIRST (zero voice-loading wait, zero network, zero auth!)
    this.lastSpokenText = cleaned;
    this.lastLanguage = resolved.speechLanguage;
    this.lastIsThanglish = isThanglish;
    this.lastRate = clampedRate;
    this.lastCacheKey = cacheKey;

    const cached = this.audioCache.get(cacheKey);
    if (cached && cached.chunks.length > 0) {
      this.initAudioDiagnostic(requestId, resolved.speechLanguage, true);
      this.markTurnStage(requestId, 'ttsStart', {
        language: resolved.speechLanguage,
        provider: 'cache',
      });
      await this.playCachedChunks(
        cached.chunks,
        resolved.speechLanguage,
        clampedRate,
        sessionId,
        callbacks,
        startedAt,
        requestId
      );
      return;
    }

    this.initAudioDiagnostic(requestId, resolved.speechLanguage, false);

    // 2. Determine playback plan WITHOUT blocking non-English languages on voice loading!
    const profile = getMultilingualVoiceProfile(resolved.speechLanguage);
    const voices =
      profile.primaryProvider === 'browser'
        ? await this.ensureBrowserVoicesLoaded(220)
        : this.getImmediateBrowserVoices();
    if (sessionId !== this.activeSessionId) {
      this.markStaleSessionCancel('speak:after_voices', sessionId, requestId);
      return;
    }

    const plan = planSpeechPlayback({
      text: cleaned,
      requestedLanguage: language,
      voices,
      isThanglish,
      browserSupported: this.isBrowserSpeechSupported(),
    });

    // 3. Low-latency verified browser voice for English (and Romanized Thanglish)
    if (plan.primaryProvider === 'browser' && plan.verifiedBrowserVoice) {
      if (this.lastAudioDiagnostic) {
        this.lastAudioDiagnostic.provider = 'browser';
      }
      this.markTurnStage(requestId, 'ttsStart', {
        language: plan.resolvedLanguage,
        provider: 'browser',
      });
      await this.speakWithBrowser(
        cleaned,
        plan.resolvedLanguage,
        clampedRate,
        plan.verifiedBrowserVoice as SpeechSynthesisVoice,
        sessionId,
        callbacks,
        true,
        startedAt,
        requestId
      );
      return;
    }

    // 4. Single-request Gemini Multilingual TTS (exactly ONE /api/ai/tts request per response;
    //    no speculative multi-chunk parallel requests, full in-flight deduplication).
    if (this.lastAudioDiagnostic) {
      this.lastAudioDiagnostic.provider = 'gemini';
    }
    await this.speakWithGeminiTts(
      cleaned,
      plan.resolvedLanguage,
      isThanglish,
      clampedRate,
      sessionId,
      callbacks,
      plan.verifiedBrowserVoice as SpeechSynthesisVoice | null,
      plan.allowUnverifiedBrowserFallback,
      startedAt,
      requestId,
      Boolean(options?.bypassQuotaCooldown)
    );
  }

  private async playCachedChunks(
    chunks: CachedAudioChunk[],
    language: LanguageCode,
    rate: number,
    sessionId: number,
    callbacks: SpeechOutputCallbacks,
    startedAt: number,
    requestId?: string
  ): Promise<void> {
    let startedNotified = false;
    let firstAudioMs: number | null = null;

    for (let i = 0; i < chunks.length; i++) {
      if (sessionId !== this.activeSessionId) {
        this.markStaleSessionCancel('playCachedChunks:loop', sessionId, requestId);
        return;
      }

      if (!chunks[i] || chunks[i].audioBytes.byteLength < 16) {
        if (this.lastAudioDiagnostic) {
          this.lastAudioDiagnostic.playbackError = 'Cached audio chunk was empty or invalid.';
        }
        this.recordAudioState('error');
        this.speaking = false;
        this.paused = false;
        this.activePlaybackMode = 'none';
        this.markTurnStage(requestId, 'error', { language, provider: 'cache' });
        callbacks.onError?.(formatSpeechErrorNotice('audio-decode-failed', language));
        return;
      }

      if (this.paused) {
        await new Promise<void>((resolve) => {
          this.pauseResumeResolver = resolve;
        });
        if (sessionId !== this.activeSessionId) {
          this.markStaleSessionCancel('playCachedChunks:resume', sessionId, requestId);
          return;
        }
      }

      const outcome = await this.playSingleChunkAsync(
        chunks[i],
        language,
        rate,
        sessionId,
        () => {
          if (!startedNotified) {
            startedNotified = true;
            firstAudioMs = Math.round(performance.now() - startedAt);
            this.recordAudioState('playing');
            this.markTurnStage(requestId, 'audioPlay', {
              language,
              provider: 'cache',
            });
            callbacks.onStart?.();
          }
        },
        undefined,
        requestId
      );

      if (sessionId !== this.activeSessionId) {
        this.markStaleSessionCancel('playCachedChunks:after_chunk', sessionId, requestId);
        return;
      }

      if (outcome === 'autoplay-blocked') {
        this.speaking = false;
        this.paused = false;
        this.activePlaybackMode = 'none';
        this.recordAudioState('error');
        this.markTurnStage(requestId, 'error', { language, provider: 'cache' });
        callbacks.onError?.(formatSpeechErrorNotice('autoplay-blocked', language));
        return;
      }

      if (outcome === 'decode-failed') {
        this.speaking = false;
        this.paused = false;
        this.activePlaybackMode = 'none';
        this.recordAudioState('error');
        this.markTurnStage(requestId, 'error', { language, provider: 'cache' });
        callbacks.onError?.(formatSpeechErrorNotice('audio-decode-failed', language));
        return;
      }
    }

    if (sessionId !== this.activeSessionId) {
      this.markStaleSessionCancel('playCachedChunks:end', sessionId, requestId);
      return;
    }
    this.speaking = false;
    this.paused = false;
    this.activePlaybackMode = 'none';
    this.recordAudioState('finished');
    this.logAudioTrace('playback_finished', {
      requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'cache',
      language,
      provider: 'cache',
      chunkCount: chunks.length,
    });
    this.lastMetrics = {
      requestId,
      provider: 'cache',
      language,
      chunkCount: chunks.length,
      cacheHit: true,
      ttsRequestCount: 0,
      firstChunkTtsMs: 0,
      firstChunkDecodeMs: 0,
      timeToFirstAudioMs: firstAudioMs,
    };
    callbacks.onEnd?.();
  }

  private playSingleBrowserUtteranceAsync(
    text: string,
    language: LanguageCode,
    rate: number,
    voice: SpeechSynthesisVoice,
    sessionId: number,
    onFirstStart: () => void
  ): Promise<void> {
    return new Promise<void>((resolve) => {
      if (!this.isBrowserSpeechSupported() || sessionId !== this.activeSessionId) {
        resolve();
        return;
      }
      try {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = voice;
        utterance.lang = voice.lang || getLanguageOption(language).bcp47;
        utterance.rate = rate;
        this.activePlaybackMode = 'browser';

        utterance.onstart = () => {
          if (sessionId !== this.activeSessionId) return;
          this.speaking = true;
          this.paused = false;
          onFirstStart();
        };
        utterance.onend = () => resolve();
        utterance.onerror = () => resolve();

        window.speechSynthesis.speak(utterance);
      } catch {
        resolve();
      }
    });
  }

  private clearBrowserTimers(): void {
    if (this.browserWatchdogTimer !== null) {
      clearTimeout(this.browserWatchdogTimer);
      this.browserWatchdogTimer = null;
    }
    if (this.browserSpeakDelayTimer !== null) {
      clearTimeout(this.browserSpeakDelayTimer);
      this.browserSpeakDelayTimer = null;
    }
  }

  private speakWithBrowser(
    text: string,
    language: LanguageCode,
    rate: number,
    voice: SpeechSynthesisVoice,
    sessionId: number,
    callbacks: SpeechOutputCallbacks,
    allowGeminiFallback: boolean,
    startedAt: number,
    requestId?: string
  ): Promise<void> {
    return new Promise<void>((resolve) => {
      let settled = false;
      let started = false;
      const done = () => {
        if (settled) return;
        settled = true;
        this.clearBrowserTimers();
        resolve();
      };

      const triggerFallbackOrError = (reason: string) => {
        if (settled || sessionId !== this.activeSessionId) {
          done();
          return;
        }
        this.clearBrowserTimers();
        this.speaking = false;
        this.paused = false;
        this.activePlaybackMode = 'none';
        if (this.lastAudioDiagnostic) {
          this.lastAudioDiagnostic.playbackCallSucceeded = false;
          this.lastAudioDiagnostic.playbackError = reason;
        }
        this.logAudioTrace(
          'browser_tts_failed',
          {
            requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'browser',
            language,
            reason,
            fallingBackToGemini: allowGeminiFallback,
          },
          'warn'
        );

        if (allowGeminiFallback) {
          if (this.lastAudioDiagnostic) {
            this.lastAudioDiagnostic.provider = 'gemini';
          }
          void this.speakWithGeminiTts(
            text,
            language,
            this.lastIsThanglish,
            rate,
            sessionId,
            callbacks,
            null,
            false,
            startedAt,
            requestId
          ).finally(done);
        } else {
          this.recordAudioState('error');
          this.markTurnStage(requestId, 'error', { language, provider: 'browser' });
          callbacks.onError?.(formatSpeechErrorNotice('unavailable', language));
          done();
        }
      };

      try {
        const synth = window.speechSynthesis;
        try {
          synth.resume();
        } catch {
          // Ignore resume quirks
        }

        const needsCancelYield = Boolean(synth.speaking || synth.pending);
        if (needsCancelYield) {
          try {
            synth.cancel();
          } catch {
            // Ignore
          }
        }

        const startUtterance = () => {
          if (settled || sessionId !== this.activeSessionId) {
            if (sessionId !== this.activeSessionId) {
              this.markStaleSessionCancel('speakWithBrowser:delay', sessionId, requestId);
            }
            done();
            return;
          }

          const utterance = new SpeechSynthesisUtterance(text);
          utterance.voice = voice;
          utterance.lang = voice.lang || getLanguageOption(language).bcp47;
          utterance.rate = rate;
          this.activePlaybackMode = 'browser';

          if (this.lastAudioDiagnostic) {
            this.lastAudioDiagnostic.playbackEngine = 'browser';
            this.lastAudioDiagnostic.playbackCall = 'speechSynthesis.speak';
          }

          utterance.onstart = () => {
            if (sessionId !== this.activeSessionId) return;
            started = true;
            this.clearBrowserTimers();
            this.speaking = true;
            this.paused = false;
            if (this.lastAudioDiagnostic) {
              this.lastAudioDiagnostic.playbackCallSucceeded = true;
            }
            this.recordAudioState('playing');
            this.logAudioTrace('playback_start', {
              requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'browser',
              language,
              engine: 'browser',
              call: 'speechSynthesis.speak',
            });
            this.markTurnStage(requestId, 'audioPlay', {
              language,
              provider: 'browser',
            });
            this.lastMetrics = {
              requestId,
              provider: 'browser',
              language,
              chunkCount: 1,
              cacheHit: false,
              ttsRequestCount: 0,
              firstChunkTtsMs: 0,
              firstChunkDecodeMs: 0,
              timeToFirstAudioMs: Math.round(performance.now() - startedAt),
            };
            callbacks.onStart?.();
          };

          utterance.onpause = () => {
            if (sessionId !== this.activeSessionId) return;
            this.paused = true;
            this.recordAudioState('paused');
            callbacks.onPause?.();
          };

          utterance.onresume = () => {
            if (sessionId !== this.activeSessionId) return;
            this.paused = false;
            this.recordAudioState('playing');
            callbacks.onResume?.();
          };

          utterance.onend = () => {
            if (sessionId !== this.activeSessionId) {
              done();
              return;
            }
            this.speaking = false;
            this.paused = false;
            this.activePlaybackMode = 'none';
            this.recordAudioState('finished');
            this.logAudioTrace('playback_finished', {
              requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'browser',
              language,
              engine: 'browser',
            });
            callbacks.onEnd?.();
            done();
          };

          utterance.onerror = (ev) => {
            if (sessionId !== this.activeSessionId) {
              done();
              return;
            }
            if (ev.error === 'interrupted' || ev.error === 'canceled') {
              this.speaking = false;
              this.paused = false;
              this.activePlaybackMode = 'none';
              this.recordAudioState('cancelled');
              callbacks.onEnd?.();
              done();
              return;
            }
            triggerFallbackOrError(`SpeechSynthesisError: ${ev.error || 'unknown'}`);
          };

          // Watchdog for Chromium's silent utterance drop (when speak() neither starts nor errors)
          this.browserWatchdogTimer = setTimeout(() => {
            if (!started && !settled && sessionId === this.activeSessionId) {
              try {
                synth.cancel();
              } catch {
                // Ignore
              }
              triggerFallbackOrError('Browser speechSynthesis did not start within 1800ms.');
            }
          }, BROWSER_SPEECH_START_WATCHDOG_MS);

          synth.speak(utterance);
        };

        if (needsCancelYield) {
          this.browserSpeakDelayTimer = setTimeout(startUtterance, BROWSER_SPEECH_CANCEL_DELAY_MS);
        } else {
          startUtterance();
        }
      } catch (err) {
        triggerFallbackOrError(this.formatUnknownError(err));
      }
    });
  }

  /**
   * Plays a single `CachedAudioChunk` via pre-decoded Web Audio (`AudioBufferSourceNode`)
   * first, falling back to a clean per-clip `HTMLAudioElement` (`Blob` URL), resolving only
   * when that chunk finishes playing (or is cancelled/errored). Guarantees zero audio overlap.
   */
  private async playSingleChunkAsync(
    chunk: CachedAudioChunk,
    language: LanguageCode,
    rate: number,
    sessionId: number,
    onChunkStart: () => void,
    onDecodeMeasured?: (decodeMs: number) => void,
    requestId?: string
  ): Promise<'ended' | 'cancelled' | 'autoplay-blocked' | 'decode-failed'> {
    if (sessionId !== this.activeSessionId) {
      this.markStaleSessionCancel('playSingleChunkAsync:entry', sessionId, requestId);
      return 'cancelled';
    }

    if (this.lastAudioDiagnostic) {
      this.lastAudioDiagnostic.byteLength = chunk.audioBytes.byteLength;
      this.lastAudioDiagnostic.mimeType = chunk.mimeType || 'audio/wav';
    }

    // 1. Prefer Web Audio API (bounded AudioContext resume prevents infinite hang on suspended contexts!)
    const webAudioResult = await this.playChunkViaWebAudio(
      chunk,
      language,
      rate,
      sessionId,
      onChunkStart,
      onDecodeMeasured,
      requestId
    );
    if (webAudioResult === 'ended' || webAudioResult === 'cancelled') {
      return webAudioResult;
    }

    if (sessionId !== this.activeSessionId) {
      this.markStaleSessionCancel('playSingleChunkAsync:after_webaudio', sessionId, requestId);
      return 'cancelled';
    }

    // 2. Fallback to a clean per-clip HTMLAudioElement with isolated Blob URL lifecycle.
    //    CRITICAL: Never reuse an element after removeAttribute('src') + load(), which
    //    queues an async MEDIA_ERR_SRC_NOT_SUPPORTED error in Chrome/WebKit!
    return new Promise<'ended' | 'cancelled' | 'autoplay-blocked' | 'decode-failed'>((resolve) => {
      let settled = false;
      const finish = (outcome: 'ended' | 'cancelled' | 'autoplay-blocked' | 'decode-failed') => {
        if (settled) return;
        settled = true;
        this.onCurrentChunkFinished = null;
        resolve(outcome);
      };

      this.onCurrentChunkFinished = () => finish('cancelled');

      try {
        this.cleanupAudioElement();
        const isolatedCopy = new Uint8Array(chunk.audioBytes.length);
        isolatedCopy.set(chunk.audioBytes);
        const blob = new Blob([isolatedCopy.buffer], { type: chunk.mimeType || 'audio/wav' });
        const url = URL.createObjectURL(blob);
        this.currentAudioUrl = url;

        const audio = new Audio();
        audio.preload = 'auto';
        audio.muted = false;
        audio.volume = 1;
        audio.playbackRate = rate;
        audio.src = url;
        this.activeAudioElement = audio;
        this.activePlaybackMode = 'htmlaudio';

        if (this.lastAudioDiagnostic) {
          this.lastAudioDiagnostic.playbackEngine = 'htmlaudio';
          this.lastAudioDiagnostic.playbackCall = 'HTMLAudioElement.play';
        }

        audio.onplay = () => {
          if (sessionId !== this.activeSessionId) return;
          this.speaking = true;
          this.paused = false;
          if (this.lastAudioDiagnostic) {
            this.lastAudioDiagnostic.playbackCallSucceeded = true;
            this.lastAudioDiagnostic.playbackError = null;
          }
          this.logAudioTrace('playback_start', {
            requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'audio',
            language,
            engine: 'htmlaudio',
            call: 'HTMLAudioElement.play',
            mimeType: chunk.mimeType || 'audio/wav',
            byteLength: chunk.audioBytes.byteLength,
          });
          onChunkStart();
        };

        audio.onpause = () => {
          if (sessionId !== this.activeSessionId || audio.ended) return;
          this.paused = true;
          this.recordAudioState('paused');
          this.activeCallbacks.onPause?.();
        };

        audio.onended = () => {
          if (sessionId !== this.activeSessionId) {
            finish('cancelled');
            return;
          }
          this.cleanupAudioElement();
          finish('ended');
        };

        audio.onerror = () => {
          if (sessionId !== this.activeSessionId) {
            finish('cancelled');
            return;
          }
          const mediaErrorCode = audio.error?.code ?? 'unknown';
          const mediaErrorMsg = audio.error?.message || '';
          const detail = `HTMLAudioElement error code=${mediaErrorCode}${mediaErrorMsg ? ` (${mediaErrorMsg})` : ''}`;
          if (this.lastAudioDiagnostic) {
            this.lastAudioDiagnostic.playbackCallSucceeded = false;
            this.lastAudioDiagnostic.playbackError = detail;
          }
          this.logAudioTrace(
            'playback_error',
            {
              requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'audio',
              language,
              engine: 'htmlaudio',
              mimeType: chunk.mimeType,
              byteLength: chunk.audioBytes.byteLength,
              mediaErrorCode,
              detail,
            },
            'warn'
          );
          this.cleanupAudioElement();
          finish('decode-failed');
        };

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          void playPromise.catch((err) => {
            if (sessionId !== this.activeSessionId) {
              finish('cancelled');
              return;
            }
            const errDetail = this.formatUnknownError(err);
            const kind = classifySpeechErrorKind(err);
            if (this.lastAudioDiagnostic) {
              this.lastAudioDiagnostic.playbackCallSucceeded = false;
              this.lastAudioDiagnostic.playbackError = errDetail;
            }
            this.cleanupAudioElement();
            this.logAudioTrace(
              'playback_error',
              {
                requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'audio',
                language,
                engine: 'htmlaudio',
                mimeType: chunk.mimeType,
                byteLength: chunk.audioBytes.byteLength,
                kind,
                error: errDetail,
              },
              'warn'
            );
            if (kind === 'autoplay-blocked') {
              finish('autoplay-blocked');
              return;
            }
            finish('decode-failed');
          });
        }
      } catch (err) {
        const errDetail = this.formatUnknownError(err);
        if (this.lastAudioDiagnostic) {
          this.lastAudioDiagnostic.playbackCallSucceeded = false;
          this.lastAudioDiagnostic.playbackError = errDetail;
        }
        this.logAudioTrace(
          'playback_error',
          {
            requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'audio',
            language,
            engine: 'htmlaudio',
            error: errDetail,
          },
          'warn'
        );
        this.cleanupAudioElement();
        finish('decode-failed');
      }
    });
  }

  private async playChunkViaWebAudio(
    chunk: CachedAudioChunk,
    language: LanguageCode,
    rate: number,
    sessionId: number,
    onChunkStart: () => void,
    onDecodeMeasured?: (decodeMs: number) => void,
    requestId?: string
  ): Promise<'ended' | 'cancelled' | 'fallback'> {
    if (typeof window === 'undefined') return 'fallback';
    const w = window as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const AudioCtx = w.AudioContext || w.webkitAudioContext;
    if (!AudioCtx) return 'fallback';

    try {
      if (!this.audioContext || this.audioContext.state === 'closed') {
        this.audioContext = new AudioCtx();
        this.audioContextGeneration++;
      }

      if (this.lastAudioDiagnostic) {
        this.lastAudioDiagnostic.audioContextStateBefore = String(this.audioContext.state);
      }

      // CRITICAL: Bound audioContext.resume() to 250 ms so a suspended AudioContext
      // (common after voice recognition submit or Hands-Free follow-ups) NEVER hangs
      // indefinitely while leaving "Preparing voice..." stuck on screen!
      const isRunning = await resumeAudioContextWithTimeout(
        this.audioContext,
        AUDIO_CONTEXT_RESUME_TIMEOUT_MS
      );
      if (this.lastAudioDiagnostic) {
        this.lastAudioDiagnostic.audioContextStateAfterResume = String(this.audioContext.state);
      }
      if (sessionId !== this.activeSessionId) {
        this.markStaleSessionCancel('playChunkViaWebAudio:after_resume', sessionId, requestId);
        return 'cancelled';
      }
      if (!isRunning) {
        this.logAudioTrace(
          'webaudio_fallback',
          {
            requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'audio',
            language,
            reason: `AudioContext stayed ${this.audioContext.state} after ${AUDIO_CONTEXT_RESUME_TIMEOUT_MS}ms resume attempt`,
          },
          'warn'
        );
        return 'fallback';
      }

      // Decode AT MOST ONCE per AudioContext generation and cache the AudioBuffer
      // directly on the chunk so Repeat Last Audio replays with 0 ms decode time.
      let decoded =
        chunk.decodedBuffer && chunk.audioContextGeneration === this.audioContextGeneration
          ? chunk.decodedBuffer
          : undefined;

      if (!decoded) {
        const decodeStart = performance.now();
        const copy = chunk.audioBytes.slice().buffer;
        try {
          decoded = await this.audioContext.decodeAudioData(copy);
        } catch (decodeErr) {
          const detail = this.formatUnknownError(decodeErr);
          if (this.lastAudioDiagnostic) {
            this.lastAudioDiagnostic.decodeSucceeded = false;
            this.lastAudioDiagnostic.decodeError = detail;
          }
          this.logAudioTrace(
            'decode_error',
            {
              requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'audio',
              language,
              mimeType: chunk.mimeType,
              byteLength: chunk.audioBytes.byteLength,
              error: detail,
            },
            'warn'
          );
          return 'fallback';
        }
        const decodeMs = Math.round(performance.now() - decodeStart);
        if (!decoded || !(decoded.duration > 0) || !(decoded.numberOfChannels > 0)) {
          const detail = 'Decoded AudioBuffer had zero duration or zero channels.';
          if (this.lastAudioDiagnostic) {
            this.lastAudioDiagnostic.decodeSucceeded = false;
            this.lastAudioDiagnostic.decodeError = detail;
          }
          this.logAudioTrace(
            'decode_error',
            {
              requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'audio',
              language,
              error: detail,
            },
            'warn'
          );
          return 'fallback';
        }
        chunk.decodedBuffer = decoded;
        chunk.audioContextGeneration = this.audioContextGeneration;
        if (this.lastAudioDiagnostic) {
          this.lastAudioDiagnostic.decodeSucceeded = true;
          this.lastAudioDiagnostic.decodedDurationSec = Number(decoded.duration.toFixed(2));
          this.lastAudioDiagnostic.decodeError = null;
        }
        this.logAudioTrace('decode_ok', {
          requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'audio',
          language,
          decodeMs,
          durationSec: Number(decoded.duration.toFixed(2)),
          sampleRate: decoded.sampleRate,
          channels: decoded.numberOfChannels,
        });
        onDecodeMeasured?.(decodeMs);
        this.markTurnStage(requestId, 'audioDecode');
      } else {
        if (this.lastAudioDiagnostic) {
          this.lastAudioDiagnostic.decodeSucceeded = true;
          this.lastAudioDiagnostic.decodedDurationSec = Number(decoded.duration.toFixed(2));
          this.lastAudioDiagnostic.decodeError = null;
        }
        onDecodeMeasured?.(0);
        this.markTurnStage(requestId, 'audioDecode');
      }

      if (sessionId !== this.activeSessionId) {
        this.markStaleSessionCancel('playChunkViaWebAudio:after_decode', sessionId, requestId);
        return 'cancelled';
      }

      // Re-verify AudioContext is still running immediately before calling source.start()
      if (String(this.audioContext.state) !== 'running') {
        const stillRunning = await resumeAudioContextWithTimeout(
          this.audioContext,
          AUDIO_CONTEXT_RESUME_TIMEOUT_MS
        );
        if (this.lastAudioDiagnostic) {
          this.lastAudioDiagnostic.audioContextStateAfterResume = String(this.audioContext.state);
        }
        if (sessionId !== this.activeSessionId) {
          this.markStaleSessionCancel('playChunkViaWebAudio:pre_start', sessionId, requestId);
          return 'cancelled';
        }
        if (!stillRunning) {
          this.logAudioTrace(
            'webaudio_fallback',
            {
              requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'audio',
              language,
              reason: `AudioContext not running before source.start() (state=${this.audioContext.state})`,
            },
            'warn'
          );
          return 'fallback';
        }
      }

      return await new Promise<'ended' | 'cancelled'>((resolve, reject) => {
        let settled = false;
        const finish = (outcome: 'ended' | 'cancelled') => {
          if (settled) return;
          settled = true;
          this.onCurrentChunkFinished = null;
          resolve(outcome);
        };

        this.activeAudioBuffer = decoded;
        this.webAudioOffsetSec = 0;
        this.webAudioRate = rate;
        this.onCurrentChunkFinished = () => finish('cancelled');
        try {
          this.startWebAudioSource(sessionId, onChunkStart, () => finish('ended'), requestId, language);
        } catch (startErr) {
          this.onCurrentChunkFinished = null;
          reject(startErr);
        }
      });
    } catch (err) {
      const detail = this.formatUnknownError(err);
      if (this.lastAudioDiagnostic && !this.lastAudioDiagnostic.decodeError) {
        this.lastAudioDiagnostic.playbackError = `WebAudio: ${detail}`;
      }
      this.logAudioTrace(
        'webaudio_fallback',
        {
          requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'audio',
          language,
          error: detail,
        },
        'warn'
      );
      return 'fallback';
    }
  }

  private startWebAudioSource(
    sessionId: number,
    onStart?: () => void,
    onFinished?: () => void,
    requestId?: string,
    language?: LanguageCode
  ): void {
    if (!this.audioContext || !this.activeAudioBuffer) {
      throw new Error('AudioContext or AudioBuffer missing before source.start().');
    }

    this.stopWebAudioSourceOnly();
    const source = this.audioContext.createBufferSource();
    source.buffer = this.activeAudioBuffer;
    source.playbackRate.value = this.webAudioRate;
    source.connect(this.audioContext.destination);

    this.activeBufferSource = source;
    this.activePlaybackMode = 'webaudio';
    this.webAudioStartTime = this.audioContext.currentTime;
    this.speaking = true;
    this.paused = false;

    const finishCallback = onFinished ?? this.activeWebAudioEndHandler;
    this.activeWebAudioEndHandler = finishCallback;

    source.onended = () => {
      if (sessionId !== this.activeSessionId) return;
      if (this.paused) return; // Ended intentionally because pause() stopped the node
      this.activeBufferSource = null;
      this.activeAudioBuffer = null;
      this.activeWebAudioEndHandler = null;
      finishCallback?.();
    };

    const safeOffset = Math.min(
      Math.max(0, this.webAudioOffsetSec),
      Math.max(0, this.activeAudioBuffer.duration - 0.01)
    );

    if (this.lastAudioDiagnostic) {
      this.lastAudioDiagnostic.playbackEngine = 'webaudio';
      this.lastAudioDiagnostic.playbackCall = 'AudioBufferSourceNode.start';
    }

    source.start(0, safeOffset);

    if (this.lastAudioDiagnostic) {
      this.lastAudioDiagnostic.playbackCallSucceeded = true;
      this.lastAudioDiagnostic.playbackError = null;
    }

    this.logAudioTrace('playback_start', {
      requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'audio',
      language: language ?? this.lastLanguage,
      engine: 'webaudio',
      call: 'AudioBufferSourceNode.start',
      audioContextState: this.audioContext.state,
      durationSec: Number(this.activeAudioBuffer.duration.toFixed(2)),
    });

    onStart?.();
  }

  private activeWebAudioEndHandler: (() => void) | null = null;

  private stopWebAudioSourceOnly(): void {
    if (this.activeBufferSource) {
      try {
        this.activeBufferSource.onended = null;
        this.activeBufferSource.stop();
        this.activeBufferSource.disconnect();
      } catch {
        // Ignore already-stopped node
      }
      this.activeBufferSource = null;
    }
  }

  /**
   * Executes or joins a deduplicated single `/api/ai/tts` request for a given cache key.
   * Ensures accidental double-clicks, React rerenders, or duplicate handlers can NEVER
   * trigger more than ONE primary Gemini TTS request for the same response.
   */
  private fetchGeminiTtsDeduplicated(
    cacheKey: string,
    text: string,
    language: LanguageCode,
    requestId?: string
  ): Promise<{
    bytes: Uint8Array;
    mimeType: string;
    rawMimeType: string | null;
    isValidRiffWave: boolean | null;
    httpStatus: number | null;
    model: string | null;
    ttsMs: number;
    serverTtsMs: number | null;
    tierUsed: string | null;
    tiersAttempted: number | null;
  }> {
    const existing = this.inFlightTtsRequests.get(cacheKey);
    if (existing) {
      if (this.lastAudioDiagnostic) {
        this.lastAudioDiagnostic.ttsCalled = true;
      }
      return existing.promise;
    }

    const controller = new AbortController();
    this.activeAbortControllers.add(controller);

    if (this.lastAudioDiagnostic) {
      this.lastAudioDiagnostic.ttsCalled = true;
    }
    this.logAudioTrace('tts_request_start', {
      requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'tts',
      language,
      textChars: text.length,
    });

    this.markTurnStage(requestId, 'ttsStart', {
      language,
      provider: 'gemini',
      incrementTtsRequest: true,
    });

    const ttsStart = performance.now();
    const promise = (async () => {
      try {
        const res = await aiService.synthesizeSpeech({
          text,
          language,
          requestId,
          signal: controller.signal,
        });
        const ttsMs = Math.round(performance.now() - ttsStart);
        const rawB64 = typeof res.base64Wav === 'string' ? res.base64Wav.trim() : '';
        if (!rawB64) {
          throw new ClientAiError('Received empty audio data from TTS service.', 'TTS_EMPTY', 502);
        }
        let bytes: Uint8Array;
        try {
          bytes = decodeBase64ToUint8Array(rawB64);
        } catch {
          throw new ClientAiError('Received malformed base64 audio data from TTS service.', 'TTS_INVALID', 502);
        }
        if (bytes.length < 16) {
          throw new ClientAiError('Received empty audio data from TTS service.', 'TTS_EMPTY', 502);
        }

        const httpStatus = typeof res.httpStatus === 'number' ? res.httpStatus : 200;
        const model = typeof res.model === 'string' ? res.model : null;
        const rawMimeType = typeof res.rawMimeType === 'string' ? res.rawMimeType : null;
        const isValidRiffWave =
          typeof res.isValidRiffWave === 'boolean' ? res.isValidRiffWave : null;
        const serverTtsMs = typeof res.durationMs === 'number' ? res.durationMs : null;
        const tierUsed = typeof res.tierUsed === 'string' ? res.tierUsed : null;
        const tiersAttempted = typeof res.tiersAttempted === 'number' ? res.tiersAttempted : null;
        const mimeType = res.mimeType || 'audio/wav';

        if (!isValidAudioPayload(bytes, mimeType)) {
          throw new ClientAiError(
            'Received invalid audio format from TTS service.',
            'TTS_INVALID',
            502
          );
        }

        // Clear any prior quota cooldown on a successful TTS synthesis
        this.ttsQuotaCooldownUntilMs = 0;

        if (this.lastAudioDiagnostic) {
          this.lastAudioDiagnostic.httpStatus = httpStatus;
          this.lastAudioDiagnostic.mimeType = mimeType;
          this.lastAudioDiagnostic.rawMimeType = rawMimeType;
          this.lastAudioDiagnostic.isValidRiffWave = isValidRiffWave;
          this.lastAudioDiagnostic.byteLength = bytes.byteLength;
          this.lastAudioDiagnostic.model = model;
          this.lastAudioDiagnostic.tierUsed = tierUsed;
          this.lastAudioDiagnostic.tiersAttempted = tiersAttempted;
          this.lastAudioDiagnostic.serverDurationMs = serverTtsMs;
        }

        this.logAudioTrace('tts_response_ok', {
          requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'tts',
          language,
          httpStatus,
          mimeType,
          rawMimeType,
          isValidRiffWave,
          byteLength: bytes.byteLength,
          model,
          tierUsed,
          tiersAttempted,
          serverDurationMs: serverTtsMs,
          clientRoundTripMs: ttsMs,
        });

        this.markTurnStage(requestId, 'ttsResponse', {
          language,
          provider: 'gemini',
          serverTtsMs,
          tierUsed,
          tiersAttempted,
        });

        return {
          bytes,
          mimeType,
          rawMimeType,
          isValidRiffWave,
          httpStatus,
          model,
          ttsMs,
          serverTtsMs,
          tierUsed,
          tiersAttempted,
        };
      } catch (err) {
        const httpStatus = err instanceof ClientAiError ? err.status : 0;
        const code = err instanceof ClientAiError ? err.code : 'UNKNOWN';
        const errDetail = this.formatUnknownError(err);
        if (this.lastAudioDiagnostic) {
          this.lastAudioDiagnostic.httpStatus = httpStatus;
          this.lastAudioDiagnostic.playbackError = `${code}/${httpStatus}: ${errDetail}`;
        }
        this.logAudioTrace(
          'tts_response_error',
          {
            requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'tts',
            language,
            httpStatus,
            code,
            error: errDetail,
            elapsedMs: Math.round(performance.now() - ttsStart),
          },
          'warn'
        );
        throw err;
      } finally {
        this.activeAbortControllers.delete(controller);
        if (this.inFlightTtsRequests.get(cacheKey)?.controller === controller) {
          this.inFlightTtsRequests.delete(cacheKey);
        }
      }
    })();

    this.inFlightTtsRequests.set(cacheKey, { promise, controller });
    return promise;
  }

  private async speakWithGeminiTts(
    text: string,
    language: LanguageCode,
    isThanglish: boolean,
    rate: number,
    sessionId: number,
    callbacks: SpeechOutputCallbacks,
    verifiedBrowserVoice: SpeechSynthesisVoice | null,
    allowUnverifiedBrowserFallback: boolean,
    startedAt: number,
    requestId?: string,
    bypassQuotaCooldown = false
  ): Promise<void> {
    const cacheKey = makeAudioCacheKey(text, language, isThanglish);
    try {
      if (!bypassQuotaCooldown && this.ttsQuotaCooldownUntilMs > Date.now()) {
        const remainingSec = Math.max(
          1,
          Math.ceil((this.ttsQuotaCooldownUntilMs - Date.now()) / 1000)
        );
        this.logAudioTrace(
          'tts_quota_cooldown_skip',
          {
            requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'tts',
            language,
            remainingSec,
          },
          'warn'
        );
        throw new ClientAiError(
          'AI voice service daily quota is currently in cooldown across configured models.',
          'QUOTA_EXHAUSTED',
          429,
          { retryAfterSeconds: remainingSec, quotaScope: 'daily-free-tier' }
        );
      }

      const synthesized = await this.fetchGeminiTtsDeduplicated(
        cacheKey,
        text,
        language,
        requestId
      );

      if (sessionId !== this.activeSessionId) {
        this.markStaleSessionCancel('speakWithGeminiTts:after_fetch', sessionId, requestId);
        return;
      }

      const chunk: CachedAudioChunk = {
        audioBytes: synthesized.bytes,
        mimeType: synthesized.mimeType,
      };

      // Cache audio bytes immediately (before playback finishes) so Repeat Last Audio
      // or clicking Read Aloud again is instant even if the user stops playback early.
      const storedKey = this.cacheAudioChunks({
        text,
        language,
        chunks: [chunk],
        isThanglish,
      });
      this.lastCacheKey = storedKey;

      let decodeMs: number | null = null;
      let firstAudioMs: number | null = null;
      const outcome = await this.playSingleChunkAsync(
        chunk,
        language,
        rate,
        sessionId,
        () => {
          firstAudioMs = Math.round(performance.now() - startedAt);
          this.recordAudioState('playing');
          this.markTurnStage(requestId, 'audioPlay', {
            language,
            provider: 'gemini',
          });
          callbacks.onStart?.();
        },
        (measuredDecodeMs) => {
          decodeMs = measuredDecodeMs;
        },
        requestId
      );

      if (sessionId !== this.activeSessionId) {
        this.markStaleSessionCancel('speakWithGeminiTts:after_play', sessionId, requestId);
        return;
      }

      if (outcome === 'autoplay-blocked') {
        this.speaking = false;
        this.paused = false;
        this.activePlaybackMode = 'none';
        this.recordAudioState('error');
        this.markTurnStage(requestId, 'error', { language, provider: 'gemini' });
        callbacks.onError?.(formatSpeechErrorNotice('autoplay-blocked', language));
        return;
      }

      if (outcome === 'decode-failed') {
        this.speaking = false;
        this.paused = false;
        this.activePlaybackMode = 'none';
        if (verifiedBrowserVoice && this.isBrowserSpeechSupported()) {
          await this.speakWithBrowser(
            text,
            language,
            rate,
            verifiedBrowserVoice,
            sessionId,
            callbacks,
            false,
            startedAt,
            requestId
          );
        } else {
          this.recordAudioState('error');
          this.markTurnStage(requestId, 'error', { language, provider: 'gemini' });
          callbacks.onError?.(formatSpeechErrorNotice('audio-decode-failed', language));
        }
        return;
      }

      this.speaking = false;
      this.paused = false;
      this.activePlaybackMode = 'none';
      this.recordAudioState('finished');
      this.logAudioTrace('playback_finished', {
        requestId: requestId ?? this.lastAudioDiagnostic?.requestId ?? 'tts',
        language,
        provider: 'gemini',
        engine: this.lastAudioDiagnostic?.playbackEngine ?? 'unknown',
      });
      this.lastMetrics = {
        requestId,
        provider: 'gemini',
        language,
        chunkCount: 1,
        cacheHit: false,
        ttsRequestCount: 1,
        tierUsed: synthesized.tierUsed ?? undefined,
        tiersAttempted: synthesized.tiersAttempted ?? undefined,
        firstChunkTtsMs: synthesized.ttsMs,
        firstChunkDecodeMs: decodeMs ?? 0,
        timeToFirstAudioMs: firstAudioMs,
      };
      callbacks.onEnd?.();
    } catch (err) {
      if (sessionId !== this.activeSessionId) {
        this.markStaleSessionCancel('speakWithGeminiTts:catch', sessionId, requestId);
        return;
      }
      this.speaking = false;
      this.paused = false;
      this.activePlaybackMode = 'none';

      if (err instanceof ClientAiError && err.code === 'CANCELLED') {
        this.recordAudioState('cancelled');
        this.markTurnStage(requestId, 'cancelled', { language, provider: 'gemini' });
        return;
      }

      // Engage bounded client-side cooldown when ALL configured server TTS models report QUOTA_EXHAUSTED
      if (err instanceof ClientAiError && err.code === 'QUOTA_EXHAUSTED') {
        const cooldownMs = Math.min(
          Math.max(15_000, (err.retryAfterSeconds ?? 60) * 1000),
          5 * 60 * 1000
        );
        this.ttsQuotaCooldownUntilMs = Math.max(
          this.ttsQuotaCooldownUntilMs,
          Date.now() + cooldownMs
        );
      }

      // Re-check browser voices in case voiceschanged fired while Gemini TTS was in flight
      const freshVoices = await this.ensureBrowserVoicesLoaded(150);
      if (sessionId !== this.activeSessionId) {
        this.markStaleSessionCancel('speakWithGeminiTts:fallback_voices', sessionId, requestId);
        return;
      }
      const fallbackVoice =
        verifiedBrowserVoice ??
        (selectBestBrowserVoice(freshVoices, language) as SpeechSynthesisVoice | null);

      if (this.isBrowserSpeechSupported() && fallbackVoice) {
        await this.speakWithBrowser(
          text,
          language,
          rate,
          fallbackVoice,
          sessionId,
          callbacks,
          false,
          startedAt,
          requestId
        );
        return;
      }

      if (this.isBrowserSpeechSupported() && allowUnverifiedBrowserFallback && language === 'en') {
        const syntheticVoice = {
          name: 'Default English',
          lang: getLanguageOption('en').bcp47,
          localService: true,
          default: true,
          voiceURI: 'default',
        } as SpeechSynthesisVoice;
        await this.speakWithBrowser(
          text,
          'en',
          rate,
          syntheticVoice,
          sessionId,
          callbacks,
          false,
          startedAt,
          requestId
        );
        return;
      }

      const errorKind = classifySpeechErrorKind(err);
      this.recordAudioState('error');
      this.markTurnStage(requestId, 'error', { language, provider: 'gemini' });
      console.warn('[Speak2Learn TTS] Synthesis failed', {
        requestId,
        language,
        category: errorKind,
        code: err instanceof ClientAiError ? err.code : 'UNKNOWN',
        status: err instanceof ClientAiError ? err.status : 0,
      });
      callbacks.onError?.(formatSpeechErrorNotice(errorKind, language));
    }
  }

  pause(): boolean {
    if (!this.speaking || this.paused) return false;

    if (this.activePlaybackMode === 'webaudio' && this.audioContext && this.activeAudioBuffer) {
      const elapsed = (this.audioContext.currentTime - this.webAudioStartTime) * this.webAudioRate;
      this.webAudioOffsetSec = Math.min(this.activeAudioBuffer.duration, this.webAudioOffsetSec + elapsed);
      this.paused = true;
      this.stopWebAudioSourceOnly();
      this.recordAudioState('paused');
      this.activeCallbacks.onPause?.();
      return true;
    }

    if (this.activePlaybackMode === 'htmlaudio' && this.activeAudioElement) {
      this.activeAudioElement.pause();
      this.paused = true;
      return true;
    }

    if (this.activePlaybackMode === 'browser' && this.isBrowserSpeechSupported() && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      this.paused = true;
      return true;
    }

    return false;
  }

  resume(): boolean {
    if (!this.paused) return false;

    if (this.pauseResumeResolver) {
      const resolve = this.pauseResumeResolver;
      this.pauseResumeResolver = null;
      this.paused = false;
      this.recordAudioState('playing');
      this.activeCallbacks.onResume?.();
      resolve();
      return true;
    }

    if (this.activePlaybackMode === 'webaudio' && this.audioContext && this.activeAudioBuffer) {
      this.paused = false;
      this.startWebAudioSource(this.activeSessionId, undefined, this.activeWebAudioEndHandler ?? undefined);
      this.recordAudioState('playing');
      this.activeCallbacks.onResume?.();
      return true;
    }

    if (this.activePlaybackMode === 'htmlaudio' && this.activeAudioElement) {
      void this.activeAudioElement.play().catch((err) => {
        const detail = this.formatUnknownError(err);
        if (this.lastAudioDiagnostic) {
          this.lastAudioDiagnostic.playbackError = detail;
        }
        this.logAudioTrace('resume_error', { engine: 'htmlaudio', error: detail }, 'warn');
      });
      this.paused = false;
      this.recordAudioState('playing');
      this.activeCallbacks.onResume?.();
      return true;
    }

    if (this.activePlaybackMode === 'browser' && this.isBrowserSpeechSupported() && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      this.paused = false;
      this.recordAudioState('playing');
      this.activeCallbacks.onResume?.();
      return true;
    }

    return false;
  }

  /**
   * Replays the complete last spoken response in its exact language & voice:
   * - If synthesized audio chunks are cached in memory: replays IMMEDIATELY with ZERO
   *   Gemini calls, ZERO auth token fetches, ZERO voice-loading waits, and ZERO decode lag!
   * - Otherwise (e.g. browser voice was used or cache evicted): replays speech only.
   */
  async repeat(callbacks?: SpeechOutputCallbacks, overrideRate?: number): Promise<void> {
    this.primeAudioPlayback();

    if (!this.lastSpokenText) {
      callbacks?.onError?.(formatSpeechErrorNotice('no-previous', this.lastLanguage));
      return;
    }

    const effectiveRate = Math.min(1.75, Math.max(0.6, overrideRate ?? this.lastRate));
    const cb = callbacks ?? {};
    const requestId = `repeat-${Date.now()}`;

    if (this.lastCacheKey && this.audioCache.has(this.lastCacheKey)) {
      const cached = this.audioCache.get(this.lastCacheKey)!;
      const hasValidBytes =
        cached.chunks.length > 0 && cached.chunks.every((c) => c.audioBytes.byteLength >= 16);
      if (hasValidBytes) {
        const startedAt = performance.now();
        this.stop();
        const sessionId = ++this.activeSessionId;
        this.paused = false;
        this.activeCallbacks = cb;
        this.lastRate = effectiveRate;
        this.initAudioDiagnostic(requestId, cached.language, true);

        await this.playCachedChunks(
          cached.chunks,
          cached.language,
          effectiveRate,
          sessionId,
          cb,
          startedAt,
          requestId
        );
        return;
      }
    }

    await this.speak(
      this.lastSpokenText,
      this.lastLanguage,
      effectiveRate,
      cb,
      { isThanglish: this.lastIsThanglish, requestId }
    );
  }

  stop(preserveInFlightKey?: string): void {
    this.activeSessionId++;
    this.speaking = false;
    this.paused = false;
    this.playbackState = 'idle';
    this.activePlaybackMode = 'none';
    this.clearBrowserTimers();

    if (this.pauseResumeResolver) {
      const resolve = this.pauseResumeResolver;
      this.pauseResumeResolver = null;
      resolve();
    }

    if (this.onCurrentChunkFinished) {
      const cancelCurrent = this.onCurrentChunkFinished;
      this.onCurrentChunkFinished = null;
      cancelCurrent();
    }

    const preservedController = preserveInFlightKey
      ? this.inFlightTtsRequests.get(preserveInFlightKey)?.controller
      : undefined;

    for (const controller of this.activeAbortControllers) {
      if (preservedController && controller === preservedController) {
        continue;
      }
      try {
        controller.abort();
      } catch {
        // Ignore
      }
      this.activeAbortControllers.delete(controller);
    }

    for (const [key, entry] of this.inFlightTtsRequests.entries()) {
      if (!preserveInFlightKey || key !== preserveInFlightKey) {
        this.inFlightTtsRequests.delete(key);
        try {
          entry.controller.abort();
        } catch {
          // Ignore
        }
      }
    }

    this.stopWebAudioSourceOnly();
    this.activeAudioBuffer = null;
    this.activeWebAudioEndHandler = null;
    this.webAudioOffsetSec = 0;

    if (this.isBrowserSpeechSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }

    this.cleanupAudioElement();
  }

  /**
   * Stops playback and completely wipes cached speech history, in-flight requests,
   * and audio bytes/buffers so signing out or switching accounts can NEVER leak or
   * replay another learner's audio.
   */
  resetHistory(): void {
    this.stop();
    this.lastSpokenText = '';
    this.lastLanguage = 'en';
    this.lastIsThanglish = false;
    this.lastRate = 1.0;
    this.lastCacheKey = null;
    this.lastMetrics = null;
    this.lastTurnTiming = null;
    this.lastAudioDiagnostic = null;
    this.ttsQuotaCooldownUntilMs = 0;
    this.turnTimings.clear();
    this.inFlightTtsRequests.clear();
    this.audioCache.clear();
  }

  private cleanupAudioElement() {
    if (this.activeAudioElement) {
      const el = this.activeAudioElement;
      this.activeAudioElement = null;
      try {
        el.onplay = null;
        el.onpause = null;
        el.onended = null;
        el.onerror = null;
        el.pause();
      } catch {
        // Ignore
      }
    }
    if (this.currentAudioUrl) {
      try {
        URL.revokeObjectURL(this.currentAudioUrl);
      } catch {
        // Ignore
      }
      this.currentAudioUrl = null;
    }
  }
}

export const speechSynthesisService = new SpeechSynthesisController();
