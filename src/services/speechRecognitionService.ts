import { getLanguageOption } from '../data/languages';
import { LanguageCode } from '../types';
import { aiService } from './aiService';

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
  message?: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, unknown>;
  const ctor = (w.SpeechRecognition || w.webkitSpeechRecognition) as
    | SpeechRecognitionCtor
    | undefined;
  return ctor ?? null;
}

export type SpeechInputBackend = 'web-speech' | 'media-recorder' | 'unsupported';

export interface SpeechRecognitionCallbacks {
  onListeningStart: () => void;
  onSpeechDetected: () => void;
  onInterimTranscript: (text: string) => void;
  onTranscribing: () => void;
  onFinalTranscript: (text: string) => void;
  onError: (friendlyMessage: string, code: string) => void;
  onStopped: () => void;
}

class SpeechRecognitionController {
  private recognition: BrowserSpeechRecognition | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private mediaStream: MediaStream | null = null;
  private recordedChunks: Blob[] = [];
  private active = false;
  private cancelled = false;
  private finalText = '';
  private latestInterimText = '';
  private finalDelivered = false;
  private silenceTimer: number | null = null;
  private postSpeechTimer: number | null = null;
  private transcribeAbort: AbortController | null = null;

  hasMediaRecorder(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined'
    );
  }

  getBackend(): SpeechInputBackend {
    if (getSpeechRecognitionCtor()) return 'web-speech';
    if (this.hasMediaRecorder()) {
      return 'media-recorder';
    }
    return 'unsupported';
  }

  isActive(): boolean {
    return this.active;
  }

  async start(language: LanguageCode, callbacks: SpeechRecognitionCallbacks): Promise<void> {
    // Prevent duplicate simultaneous sessions
    if (this.active) {
      this.cancel();
    }

    const backend = this.getBackend();
    if (backend === 'unsupported') {
      callbacks.onError(
        'Voice input is not supported in this browser. Please use Chrome/Edge or type your question below.',
        'UNSUPPORTED'
      );
      return;
    }

    this.cancelled = false;
    this.finalText = '';
    this.latestInterimText = '';
    this.finalDelivered = false;
    this.active = true;

    const langConfig = getLanguageOption(language);
    // For languages lacking Web Speech API locale support, prefer MediaRecorder + Gemini Transcribe
    if (langConfig.capabilities.stt === 'ai-fallback' && this.hasMediaRecorder()) {
      await this.startMediaRecorderFallback(language, callbacks);
      return;
    }

    if (backend === 'web-speech') {
      this.startWebSpeech(language, callbacks);
    } else {
      await this.startMediaRecorderFallback(language, callbacks);
    }
  }

  private startWebSpeech(language: LanguageCode, callbacks: SpeechRecognitionCallbacks) {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      this.active = false;
      callbacks.onError('Speech recognition is unavailable in this browser.', 'UNSUPPORTED');
      return;
    }

    const langConfig = getLanguageOption(language);
    const recognition = new Ctor();
    this.recognition = recognition;
    recognition.lang = langConfig.bcp47;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    let gotResult = false;
    let errored = false;

    recognition.onstart = () => {
      if (this.cancelled) return;
      callbacks.onListeningStart();
      this.clearSilenceTimer();
      this.silenceTimer = window.setTimeout(() => {
        if (this.active && !gotResult) {
          this.stop();
        }
      }, 7_000);
    };

    recognition.onspeechstart = () => {
      if (this.cancelled) return;
      callbacks.onSpeechDetected();
    };

    recognition.onspeechend = () => {
      if (this.cancelled || !this.active) return;
      // Once browser VAD detects speech ended and we already have text, finalize quickly
      const captured = (this.finalText || this.latestInterimText).trim();
      if (captured) {
        this.clearPostSpeechTimer();
        this.postSpeechTimer = window.setTimeout(() => {
          if (this.active && !this.cancelled) {
            this.stop();
          }
        }, 220);
      }
    };

    recognition.onresult = (event) => {
      if (this.cancelled) return;
      gotResult = true;
      this.clearSilenceTimer();
      this.clearPostSpeechTimer();

      let interim = '';
      let finalChunk = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0]?.transcript ?? '';
        if (event.results[i].isFinal) {
          finalChunk += transcript;
        } else {
          interim += transcript;
        }
      }

      if (finalChunk) {
        this.finalText = `${this.finalText} ${finalChunk}`.trim();
      }
      this.latestInterimText = interim.trim();

      const display = `${this.finalText} ${interim}`.trim();
      if (display) {
        callbacks.onInterimTranscript(display);
        // Fast finalization: when Web Speech already finalized the phrase with no trailing
        // interim words, stop after a tiny 150ms grace window instead of waiting 1.8s.
        // For ongoing interim speech, wait 1.05s of silence before finalizing.
        const stopDelayMs = finalChunk && !this.latestInterimText ? 150 : 1_050;
        this.postSpeechTimer = window.setTimeout(() => {
          if (this.active && !this.cancelled) {
            this.stop();
          }
        }, stopDelayMs);
      }
    };

    recognition.onerror = (event) => {
      this.clearSilenceTimer();
      errored = true;
      this.active = false;
      this.recognition = null;

      if (this.cancelled) return;

      switch (event.error) {
        case 'not-allowed':
        case 'service-not-allowed':
          callbacks.onError(
            'Microphone access was denied. Please allow microphone permission in your browser settings or type your question.',
            'PERMISSION_DENIED'
          );
          break;
        case 'audio-capture':
          callbacks.onError(
            'No working microphone was detected. Please connect a microphone or use text input.',
            'MIC_UNAVAILABLE'
          );
          break;
        case 'no-speech':
          callbacks.onError(
            'No speech was detected. Tap the microphone and speak clearly near your device.',
            'NO_SPEECH'
          );
          break;
        case 'network':
          callbacks.onError(
            'Speech recognition network error. Check your internet connection and try again.',
            'NETWORK_ERROR'
          );
          break;
        case 'language-not-supported':
          if (this.hasMediaRecorder()) {
            this.active = true;
            void this.startMediaRecorderFallback(language, callbacks);
          } else {
            callbacks.onError(
              `Browser speech recognition does not natively support ${langConfig.name}. Please type your question or switch browser.`,
              'LANGUAGE_NOT_SUPPORTED'
            );
          }
          break;
        case 'aborted':
          callbacks.onStopped();
          break;
        default:
          callbacks.onError(
            'Speech recognition encountered an issue. Please try speaking again or type your message.',
            event.error || 'RECOGNITION_ERROR'
          );
      }
    };

    recognition.onend = () => {
      this.clearSilenceTimer();
      this.clearPostSpeechTimer();
      this.active = false;
      this.recognition = null;

      if (this.cancelled || errored || this.finalDelivered) return;

      const trimmed = (this.finalText || this.latestInterimText).trim();
      if (trimmed) {
        this.finalDelivered = true;
        callbacks.onFinalTranscript(trimmed);
      } else {
        callbacks.onError(
          'Could not capture clear speech. Please tap the microphone and try again.',
          'NO_SPEECH'
        );
      }
    };

    try {
      recognition.start();
    } catch {
      this.active = false;
      this.recognition = null;
      callbacks.onError(
        'Could not start the microphone. Please ensure no other tab is locking it and try again.',
        'START_FAILED'
      );
    }
  }

  private async startMediaRecorderFallback(
    language: LanguageCode,
    callbacks: SpeechRecognitionCallbacks
  ) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (this.cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      this.mediaStream = stream;
      this.recordedChunks = [];

      const preferredMimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      const recorder = preferredMimeType
        ? new MediaRecorder(stream, { mimeType: preferredMimeType })
        : new MediaRecorder(stream);
      const mimeType = recorder.mimeType || preferredMimeType || 'audio/webm';
      this.mediaRecorder = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          this.recordedChunks.push(ev.data);
        }
      };

      recorder.onstart = () => {
        callbacks.onListeningStart();
        callbacks.onSpeechDetected();
        this.clearSilenceTimer();
        // Auto-stop after 12 seconds so recording never hangs indefinitely
        this.silenceTimer = window.setTimeout(() => {
          this.stop();
        }, 12_000);
      };

      recorder.onstop = async () => {
        this.clearSilenceTimer();
        this.cleanupMediaStream();
        this.mediaRecorder = null;
        this.active = false;

        if (this.cancelled) {
          callbacks.onStopped();
          return;
        }

        if (this.recordedChunks.length === 0) {
          callbacks.onError('No audio was captured. Please try speaking again.', 'NO_SPEECH');
          return;
        }

        callbacks.onTranscribing();
        try {
          const blob = new Blob(this.recordedChunks, { type: mimeType });
          const base64Audio = await blobToBase64(blob);
          this.transcribeAbort = new AbortController();
          const transcript = await aiService.transcribeAudio({
            base64Audio,
            mimeType,
            language,
            signal: this.transcribeAbort.signal,
          });
          this.transcribeAbort = null;

          if (transcript.trim()) {
            callbacks.onFinalTranscript(transcript.trim());
          } else {
            callbacks.onError(
              'No clear words were recognized. Please try speaking again.',
              'NO_SPEECH'
            );
          }
        } catch (err) {
          this.transcribeAbort = null;
          if (!this.cancelled) {
            const msg =
              err instanceof Error
                ? err.message
                : 'Audio transcription failed. Please try again.';
            callbacks.onError(msg, 'TRANSCRIBE_ERROR');
          }
        }
      };

      recorder.start();
    } catch (err) {
      this.active = false;
      this.cleanupMediaStream();
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        callbacks.onError(
          'Microphone permission was denied. Please allow access in browser settings or type instead.',
          'PERMISSION_DENIED'
        );
      } else if (name === 'NotFoundError') {
        callbacks.onError(
          'No microphone device was found on your system.',
          'MIC_UNAVAILABLE'
        );
      } else {
        callbacks.onError(
          'Could not access the microphone. Please check device permissions.',
          'MIC_ERROR'
        );
      }
    }
  }

  stop(): void {
    this.clearSilenceTimer();
    this.clearPostSpeechTimer();
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore stop race
      }
    }
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        this.mediaRecorder.stop();
      } catch {
        // Ignore stop race
      }
    }
  }

  cancel(): void {
    this.cancelled = true;
    this.active = false;
    this.clearSilenceTimer();
    this.clearPostSpeechTimer();
    if (this.transcribeAbort) {
      this.transcribeAbort.abort();
      this.transcribeAbort = null;
    }
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch {
        // Ignore abort error
      }
      this.recognition = null;
    }
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        this.mediaRecorder.stop();
      } catch {
        // Ignore
      }
    }
    this.mediaRecorder = null;
    this.cleanupMediaStream();
  }

  private cleanupMediaStream() {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
      this.mediaStream = null;
    }
  }

  private clearSilenceTimer() {
    if (this.silenceTimer !== null) {
      window.clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
  }

  private clearPostSpeechTimer() {
    if (this.postSpeechTimer !== null) {
      window.clearTimeout(this.postSpeechTimer);
      this.postSpeechTimer = null;
    }
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

export const speechRecognitionService = new SpeechRecognitionController();
