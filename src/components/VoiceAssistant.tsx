import React, { useEffect, useRef } from 'react';
import {
  AlertCircle,
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLanguageOption, getTranslations } from '../data/languages';
import { VoiceAssistantState } from '../types';

const WAVE_BARS = [0.35, 0.72, 0.95, 0.55, 1, 0.68, 0.88, 0.42, 0.78, 0.5, 0.9, 0.38];

const AudioWaveVisualizer: React.FC<{ state: VoiceAssistantState }> = ({ state }) => {
  const isAnimated =
    state === 'listening' || state === 'speech-detected' || state === 'speaking';
  const isBusy =
    state === 'transcribing' || state === 'processing' || state === 'responding';

  const barColor =
    state === 'error'
      ? 'bg-red-500'
      : state === 'speaking'
      ? 'bg-emerald-500'
      : state === 'paused'
      ? 'bg-amber-500'
      : isBusy
      ? 'bg-blue-500'
      : state === 'listening' || state === 'speech-detected'
      ? 'bg-indigo-600 dark:bg-indigo-400'
      : 'bg-slate-300 dark:bg-slate-700';

  return (
    <div className="flex items-center justify-center gap-1.5 h-12" aria-hidden="true">
      {WAVE_BARS.map((height, idx) => (
        <span
          key={idx}
          className={`w-1.5 rounded-full transition-colors duration-200 ${barColor} ${
            isAnimated ? 'voice-wave-bar' : ''
          }`}
          style={{
            height: isAnimated
              ? `${Math.round(height * 40)}px`
              : isBusy
              ? `${Math.round(height * 22)}px`
              : `${Math.round(height * 14)}px`,
            animationDelay: isAnimated ? `${idx * 75}ms` : undefined,
          }}
        />
      ))}
    </div>
  );
};

interface VoiceAssistantSurfaceProps {
  mode?: 'hero' | 'drawer' | 'accessibility';
  onClose?: () => void;
}

export const VoiceAssistantSurface: React.FC<VoiceAssistantSurfaceProps> = ({
  mode = 'hero',
  onClose,
}) => {
  const {
    aiConfigured,
    speechInputBackend,
    settings,
    updateSettings,
    voiceState,
    interimTranscript,
    draftTranscript,
    setDraftTranscript,
    lastTranscript,
    lastVoiceResponse,
    voiceErrorMessage,
    isSpeechPlaying,
    isSpeechPaused,
    startVoiceListening,
    stopVoiceListening,
    cancelVoiceInteraction,
    submitVoiceTranscript,
    stopSpeaking,
    pauseSpeaking,
    resumeSpeaking,
    repeatLastSpeech,
    resetVoiceSession,
  } = useApp();

  const t = getTranslations(settings.language);
  const langInfo = getLanguageOption(settings.language);

  const stateLabels: Record<
    VoiceAssistantState,
    { label: string; description: string; toneClass: string }
  > = {
    idle: {
      label: t.voice.idleTitle,
      description: t.voice.listeningHint,
      toneClass: 'text-slate-600 dark:text-slate-300',
    },
    listening: {
      label: t.voice.listeningTitle,
      description: t.voice.listeningHint,
      toneClass: 'text-indigo-700 dark:text-indigo-300',
    },
    'speech-detected': {
      label: t.voice.listeningTitle,
      description: t.voice.listeningHint,
      toneClass: 'text-indigo-700 dark:text-indigo-300',
    },
    transcribing: {
      label: t.voice.processingTitle,
      description: t.common.loading,
      toneClass: 'text-blue-700 dark:text-blue-300',
    },
    processing: {
      label: t.voice.processingTitle,
      description: t.common.loading,
      toneClass: 'text-blue-700 dark:text-blue-300',
    },
    responding: {
      label: t.voice.processingTitle,
      description: t.common.loading,
      toneClass: 'text-violet-700 dark:text-violet-300',
    },
    speaking: {
      label: t.voice.speakingTitle,
      description: `${t.common.pause} / ${t.common.resume} / ${t.common.stopSpeaking}`,
      toneClass: 'text-emerald-700 dark:text-emerald-300',
    },
    paused: {
      label: t.voice.pausedTitle,
      description: t.common.resume,
      toneClass: 'text-amber-700 dark:text-amber-300',
    },
    stopped: {
      label: t.voice.idleTitle,
      description: t.voice.tapToSpeak,
      toneClass: 'text-slate-600 dark:text-slate-400',
    },
    error: {
      label: t.voice.errorTitle,
      description: t.voice.typeCommandPlaceholder,
      toneClass: 'text-red-700 dark:text-red-400',
    },
  };

  const currentMeta = stateLabels[voiceState] ?? stateLabels.idle;
  const isListening = voiceState === 'listening' || voiceState === 'speech-detected';
  const isBusy =
    voiceState === 'transcribing' ||
    voiceState === 'processing' ||
    voiceState === 'responding';
  const isAccessibility = mode === 'accessibility' || settings.accessibilityMode;

  const handleMicPress = () => {
    if (isListening) {
      stopVoiceListening();
    } else if (isSpeechPlaying) {
      // Allow natural interruption: stop AI playback immediately and start listening
      stopSpeaking();
      if (speechInputBackend !== 'unsupported') {
        startVoiceListening();
      }
    } else if (!isBusy) {
      startVoiceListening();
    }
  };

  const handleDraftSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTranscript.trim()) return;
    void submitVoiceTranscript(draftTranscript, { keepDrawerOpen: mode === 'hero' });
  };

  const sampleCommands = t.voice.sampleExamples;

  return (
    <section
      aria-label={t.voice.drawerTitle}
      className={`rounded-2xl border transition-colors ${
        isAccessibility
          ? 'bg-white dark:bg-slate-950 border-2 border-slate-900 dark:border-amber-400 p-6 sm:p-8'
          : 'bg-white dark:bg-[#131926] border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xs'
      }`}
    >
      {/* Top Row */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            {t.voice.drawerTitle} · {langInfo.nativeLabel} ({langInfo.name})
          </p>
          <h2
            className={`font-display font-bold tracking-tight text-slate-900 dark:text-white mt-1 ${
              isAccessibility ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
            }`}
          >
            {t.voice.drawerSubtitle}
          </h2>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="p-2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Honest Server / Browser Capability Notices */}
      {aiConfigured === false && (
        <div
          role="alert"
          className="mt-4 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Live AI service is currently unavailable on the server. Starter lessons, offline quizzes, and voice navigation remain available.
          </span>
        </div>
      )}

      {speechInputBackend === 'unsupported' && (
        <div
          role="status"
          className="mt-4 p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300"
        >
          This browser does not support microphone voice capture. You can still type commands below or use all text and button controls.
        </div>
      )}

      {/* Center Interactive Mic + Audio Waveform */}
      <div className="mt-6 flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
        <div className="flex flex-col items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={speechInputBackend === 'unsupported' || isBusy}
            onClick={handleMicPress}
            aria-label={isListening ? t.stopListeningButton : t.listenButton}
            className={`relative inline-flex items-center justify-center rounded-full transition-transform duration-150 active:scale-95 cursor-pointer disabled:opacity-50 focus-visible:ring-4 focus-visible:ring-indigo-300 ${
              isAccessibility ? 'w-24 h-24' : 'w-20 h-20'
            } ${
              isListening
                ? 'bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-600/25'
                : voiceState === 'speaking'
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/25'
                : voiceState === 'error'
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20'
            }`}
          >
            {isBusy ? (
              <Loader2 className="w-8 h-8 animate-spin" />
            ) : voiceState === 'speaking' ? (
              <Volume2 className="w-8 h-8" />
            ) : isListening ? (
              <Square className="w-7 h-7" />
            ) : voiceState === 'error' ? (
              <MicOff className="w-8 h-8" />
            ) : (
              <Mic className="w-8 h-8" />
            )}
          </button>

          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
            {isListening
              ? t.stopListeningButton
              : voiceState === 'speaking'
              ? t.common.stopSpeaking
              : t.listenButton}
          </span>
        </div>

        {/* Status, Waveform, Playback Controls, Transcript */}
        <div className="flex-1 w-full min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-2 text-sm font-semibold ${currentMeta.toneClass}`}
            >
              {voiceState === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : voiceState === 'speaking' ? (
                <Volume2 className="w-4 h-4 shrink-0" />
              ) : isBusy ? (
                <Sparkles className="w-4 h-4 shrink-0" />
              ) : (
                <Mic className="w-4 h-4 shrink-0" />
              )}
              <span>{currentMeta.label}</span>
            </div>

            {/* Active Session Controls */}
            <div className="flex flex-wrap items-center gap-2">
              {(isListening || isBusy) && (
                <button
                  type="button"
                  onClick={cancelVoiceInteraction}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  {t.common.cancel}
                </button>
              )}

              {isSpeechPlaying && (
                <>
                  {isSpeechPaused ? (
                    <button
                      type="button"
                      onClick={resumeSpeaking}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      {t.common.resume}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={pauseSpeaking}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      {t.common.pause}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 cursor-pointer whitespace-nowrap"
                  >
                    <Square className="w-3.5 h-3.5" />
                    {t.common.stopSpeaking}
                  </button>
                </>
              )}

              {!isSpeechPlaying && lastVoiceResponse && (
                <button
                  type="button"
                  onClick={() => void repeatLastSpeech()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t.common.repeat}
                </button>
              )}

              {voiceState === 'error' && (
                <button
                  type="button"
                  onClick={resetVoiceSession}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t.common.close}
                </button>
              )}
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {voiceErrorMessage || currentMeta.description}
          </p>

          <div className="mt-3 py-2 px-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800">
            <AudioWaveVisualizer state={voiceState} />
            {interimTranscript && (
              <p
                aria-live="polite"
                className="text-center text-sm font-medium text-indigo-700 dark:text-indigo-300 mt-1"
              >
                “{interimTranscript}”
              </p>
            )}
          </div>

          {/* Review Transcription Before Submission / Manual Voice Command Box */}
          <form onSubmit={handleDraftSubmit} className="mt-3 flex items-center gap-2">
            <input
              type="text"
              value={draftTranscript}
              onChange={(e) => setDraftTranscript(e.target.value)}
              placeholder={t.voice.typeCommandPlaceholder}
              aria-label={t.voice.typeCommandPlaceholder}
              className="flex-1 min-w-0 px-3.5 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={!draftTranscript.trim() || isBusy}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              {t.common.send}
            </button>
          </form>

          {/* Last Transcribed Speech & Assistant Action */}
          {(lastTranscript || lastVoiceResponse) && (
            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-sm">
              {lastTranscript && (
                <div>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Heard
                  </span>
                  <p className="text-slate-900 dark:text-slate-100 font-medium mt-0.5">
                    “{lastTranscript}”
                  </p>
                </div>
              )}
              {lastVoiceResponse && (
                <div>
                  <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                    Speak2Learn
                  </span>
                  <p className="text-slate-700 dark:text-slate-200 mt-0.5">{lastVoiceResponse}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Quick Spoken Command Examples + Review Toggle */}
      <div className="mt-6 pt-5 border-t border-slate-200/80 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            {t.voice.sampleCommandsLabel}
          </p>
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.reviewTranscriptBeforeSend}
              onChange={(e) =>
                updateSettings({ reviewTranscriptBeforeSend: e.target.checked })
              }
              className="rounded accent-indigo-600 cursor-pointer"
            />
            {t.settings.reviewTranscriptLabel}
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {sampleCommands.map((cmd) => (
            <button
              key={cmd}
              type="button"
              disabled={isBusy}
              onClick={() =>
                void submitVoiceTranscript(cmd, { keepDrawerOpen: mode === 'hero' })
              }
              className={`px-3.5 py-2 min-h-[40px] text-start rounded-lg border text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                isAccessibility
                  ? 'border-2 border-slate-900 dark:border-amber-400 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white hover:bg-amber-50 dark:hover:bg-slate-800'
                  : 'border-slate-200 dark:border-slate-700/90 bg-slate-50/70 dark:bg-slate-900/60 text-slate-800 dark:text-slate-200 hover:border-indigo-400 hover:bg-indigo-50/60 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/40'
              }`}
            >
              “{cmd}”
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

export const GlobalVoiceDrawer: React.FC = () => {
  const { voiceDrawerOpen, closeVoiceDrawer, settings } = useApp();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const t = getTranslations(settings.language);

  useEffect(() => {
    if (!voiceDrawerOpen) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    containerRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeVoiceDrawer();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      prevFocus?.focus();
    };
  }, [closeVoiceDrawer, voiceDrawerOpen]);

  if (!voiceDrawerOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.voice.drawerTitle}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      onClick={closeVoiceDrawer}
    >
      <div
        ref={containerRef}
        tabIndex={-1}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <VoiceAssistantSurface mode="drawer" onClose={closeVoiceDrawer} />
      </div>
    </div>
  );
};
