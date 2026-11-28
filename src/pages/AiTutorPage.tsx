import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Globe,
  Headphones,
  Languages,
  Loader2,
  Mic,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import {
  SUPPORTED_LANGUAGES,
  getLanguageOption,
  getLocalizedSuggestedPrompts,
  getTranslations,
} from '../data/languages';
import { LESSONS, SUBJECT_CATEGORIES } from '../data/lessons';
import { localizeVoiceActionConfirmation } from '../data/spokenFeedback';
import { aiService } from '../services/aiService';
import {
  detectAppActionInMessage,
  looksLikePotentialAppCommand,
} from '../services/navigationRegistry';
import { speechSynthesisService } from '../services/speechSynthesisService';
import { LanguageCode, SubjectCategory, TutorMessage } from '../types';

export const AiTutorPage: React.FC = () => {
  const { isDemoMode, account } = useAuth();
  const {
    aiConfigured,
    speechInputBackend,
    settings,
    updateSettings,
    setLanguage,
    openLanguagePicker,
    activeLesson,
    customLessons,
    tutorMessages,
    tutorSubject,
    setTutorSubject,
    pendingTutorPrompt,
    consumePendingTutorPrompt,
    addTutorMessage,
    updateTutorMessage,
    clearTutorConversation,
    voiceState,
    voiceErrorMessage,
    interimTranscript,
    isSpeechPlaying,
    isSpeechPaused,
    startVoiceListening,
    stopVoiceListening,
    cancelVoiceInteraction,
    executeAppCommand,
    speakText,
    stopSpeaking,
    pauseSpeaking,
    resumeSpeaking,
    repeatLastSpeech,
    showToast,
  } = useApp();

  const [inputValue, setInputValue] = useState('');
  const [isResponding, setIsResponding] = useState(false);
  const [responseStage, setResponseStage] = useState<
    'idle' | 'thinking' | 'streaming' | 'preparing-audio'
  >('idle');
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const activeTurnIdRef = useRef<string | null>(null);
  const turnSeqRef = useRef(0);
  const sendingRef = useRef(false);
  const isMountedRef = useRef(true);

  // Refs to prevent stale closures during continuous hands-free voice follow-ups
  const tutorMessagesRef = useRef<TutorMessage[]>(tutorMessages);
  const settingsRef = useRef(settings);
  const sendPromptRef = useRef<
    (text: string, method?: 'text' | 'voice' | 'suggestion') => Promise<void>
  >(async () => {});

  tutorMessagesRef.current = tutorMessages;
  settingsRef.current = settings;

  const t = getTranslations(settings.language);
  const currentLang = getLanguageOption(settings.language);
  const targetLearnLang = settings.targetLearningLanguage
    ? getLanguageOption(settings.targetLearningLanguage)
    : null;
  const isListening = voiceState === 'listening' || voiceState === 'speech-detected';

  const suggestedQuestions = getLocalizedSuggestedPrompts(
    settings.language,
    settings.targetLearningLanguage
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [tutorMessages, isResponding]);

  useEffect(() => {
    if (isSpeechPlaying) {
      setResponseStage((prev) => (prev === 'preparing-audio' ? 'idle' : prev));
    }
    if (!isSpeechPlaying && responseStage !== 'preparing-audio') {
      setSpeakingMessageId(null);
    }
  }, [isSpeechPlaying, responseStage]);

  const stopSpeakingRef = useRef(stopSpeaking);
  const cancelVoiceRef = useRef(cancelVoiceInteraction);
  stopSpeakingRef.current = stopSpeaking;
  cancelVoiceRef.current = cancelVoiceInteraction;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      activeTurnIdRef.current = null;
      abortRef.current?.abort();
      stopSpeakingRef.current();
      cancelVoiceRef.current();
    };
  }, []);

  const sendPrompt = async (
    text: string,
    method: 'text' | 'voice' | 'suggestion' = 'text'
  ) => {
    const trimmed = text.trim();
    if (!trimmed || sendingRef.current) return;

    sendingRef.current = true;
    const requestId = `turn-${Date.now()}-${++turnSeqRef.current}`;
    activeTurnIdRef.current = requestId;

    // Unlock Web Audio / HTMLAudioElement synchronously inside the user gesture
    speechSynthesisService.primeAudioPlayback();
    // Stop any previous speech cleanly before starting this turn
    stopSpeaking();
    setLastFailedPrompt(null);

    const activeSettings = settingsRef.current;
    speechSynthesisService.startTurnTiming(requestId, activeSettings.language);

    const userMsg: TutorMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      language: activeSettings.language,
      subject: tutorSubject,
      timestamp: 'Just now',
      inputMethod: method,
    };
    addTutorMessage(userMsg);
    setInputValue('');
    setIsResponding(true);
    setResponseStage('thinking');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      // 1. Check fast deterministic app-control commands (Blind Mode, navigation,
      //    contextual quiz, playback controls, read page, text size, speech speed).
      let appAction = detectAppActionInMessage(trimmed, 'tutor', customLessons);

      // 2. For novel/misspelled app-control utterances (e.g., phonetic Blind Mode phrases),
      //    consult Gemini semantic intent classifier before treating as plain chat.
      if (
        !appAction &&
        !isDemoMode &&
        aiConfigured !== false &&
        looksLikePotentialAppCommand(trimmed)
      ) {
        const recentContext = tutorMessagesRef.current
          .filter((m) => !m.error && m.id !== 'msg-welcome')
          .slice(-4)
          .map((m) => `${m.role}: ${m.text.slice(0, 110)}`)
          .join(' | ');
        const titles = [...customLessons, ...LESSONS].map((l) => l.title);
        try {
          const semanticAction = await aiService.interpretIntent({
            transcript: trimmed,
            currentPage: 'tutor',
            language: activeSettings.language,
            availableLessonTitles: titles,
            recentContext,
            signal: controller.signal,
          });
          if (
            semanticAction &&
            semanticAction.type !== 'ASK_TUTOR' &&
            semanticAction.type !== 'CLARIFY' &&
            semanticAction.type !== 'SET_LANGUAGE'
          ) {
            appAction = semanticAction;
          }
        } catch {
          // If semantic check fails or times out, fall through to conversational tutor
        }
      }

      if (!isMountedRef.current) return;

      if (appAction) {
        const confirmLang = appAction.language ?? activeSettings.language;
        const confirmation = localizeVoiceActionConfirmation(appAction, confirmLang);
        addTutorMessage({
          id: `ai-cmd-${Date.now()}`,
          role: 'assistant',
          text: confirmation,
          language: confirmLang,
          subject: tutorSubject,
          timestamp: 'Just now',
        });
        await executeAppCommand(appAction, {
          speakConfirmation: activeSettings.voiceOutputEnabled,
        });
        return;
      }

      // 2b. Honest Demo Mode / Missing API Key handling (never fake AI or throw raw 401/503 crashes)
      if (aiConfigured === false || (isDemoMode && !account)) {
        const noticeText =
          aiConfigured === false
            ? 'Key not set: The server AI key is not configured yet, so live Gemini AI replies are paused. Local voice commands (try "Change language to Tamil", "மொழியை ஆங்கிலத்திற்கு மாற்று", "Open quiz", or "Enable blind mode"), built-in lessons, and starter quizzes work immediately.'
            : 'Demo Mode active: Live Gemini AI chat requires Google Sign-In so server requests are securely authenticated. Local commands (try "Change language to Tamil", "மொழியை ஆங்கிலத்திற்கு மாற்று", "Open quiz", or "Enable blind mode"), built-in lessons, and starter quizzes work right now.';
        addTutorMessage({
          id: `ai-notice-${Date.now()}`,
          role: 'assistant',
          text: noticeText,
          language: activeSettings.language,
          subject: tutorSubject,
          timestamp: 'Just now',
        });
        setResponseStage('idle');
        return;
      }

      // 3. Full open-ended, multilingual, streaming conversational AI turn.
      //    Text streams token-by-token immediately so the learner reads without waiting,
      //    followed by EXACTLY ONE deduplicated TTS request once the response is complete.
      const historyForApi = tutorMessagesRef.current
        .filter((m) => !m.error && m.id !== 'msg-welcome' && m.text.trim().length > 0)
        .slice(-10)
        .map((m) => ({ role: m.role, text: m.text }));

      const msgId = `ai-${Date.now()}`;
      let streamBubbleCreated = false;
      let streamedText = '';
      let streamLang: LanguageCode = activeSettings.language;
      let streamStyle: 'auto' | 'thanglish' = activeSettings.conversationStyle ?? 'auto';
      let appliedLanguageSwitch = false;

      const requestParams = {
        prompt: trimmed,
        language: activeSettings.language,
        conversationStyle: activeSettings.conversationStyle ?? 'auto',
        targetLearningLanguage: activeSettings.targetLearningLanguage ?? null,
        subject: tutorSubject,
        learnerName: activeSettings.learnerName,
        gradeLevel: activeSettings.gradeLevel,
        learningGoals: activeSettings.learningGoals,
        interests: activeSettings.interests,
        lessonContext: activeLesson ? `${activeLesson.title} (${activeLesson.subject})` : undefined,
        history: historyForApi,
        requestId,
        signal: controller.signal,
      };

      speechSynthesisService.markTurnStage(requestId, 'geminiStart');

      const result = await aiService.askTutorStream(requestParams, {
        onMeta: (meta) => {
          streamLang = meta.responseLanguage;
          streamStyle = meta.responseStyle;
          if (meta.switchedLanguage && !appliedLanguageSwitch) {
            appliedLanguageSwitch = true;
            setLanguage(meta.switchedLanguage, {
              stopAudio: false,
              conversationStyle: meta.responseStyle,
            });
          }
        },
        onChunk: (delta) => {
          if (!isMountedRef.current || activeTurnIdRef.current !== requestId) return;
          streamedText += delta;
          if (!streamBubbleCreated) {
            streamBubbleCreated = true;
            speechSynthesisService.markTurnStage(requestId, 'firstToken', {
              language: streamLang,
            });
            setResponseStage('streaming');
            addTutorMessage(
              {
                id: msgId,
                role: 'assistant',
                text: streamedText,
                language: streamLang,
                responseStyle: streamStyle,
                subject: tutorSubject,
                timestamp: 'Just now',
              },
              { persist: false }
            );
          } else {
            updateTutorMessage(
              msgId,
              {
                text: streamedText,
                language: streamLang,
                responseStyle: streamStyle,
              },
              { persist: false }
            );
          }
        },
      });

      if (!isMountedRef.current || activeTurnIdRef.current !== requestId) {
        speechSynthesisService.markTurnStage(requestId, 'cancelled');
        return;
      }

      speechSynthesisService.markTurnStage(requestId, 'textDone', {
        language: result.responseLanguage,
      });

      // Display the finalized assistant text immediately (never wait on audio)
      if (streamBubbleCreated) {
        updateTutorMessage(
          msgId,
          {
            text: result.reply,
            language: result.responseLanguage,
            responseStyle: result.responseStyle,
          },
          { persist: true }
        );
      } else {
        addTutorMessage(
          {
            id: msgId,
            role: 'assistant',
            text: result.reply,
            language: result.responseLanguage,
            responseStyle: result.responseStyle,
            subject: tutorSubject,
            timestamp: 'Just now',
          },
          { persist: true }
        );
      }

      // Start EXACTLY ONE speech synthesis request immediately without waiting for
      // settings sync or Firestore persistence.
      if (settingsRef.current.voiceOutputEnabled) {
        const isThanglishReply = result.responseStyle === 'thanglish';
        const isAlreadyCached = speechSynthesisService.hasCachedAudio(
          result.reply,
          result.responseLanguage,
          isThanglishReply
        );
        setSpeakingMessageId(msgId);
        if (!isAlreadyCached) {
          setResponseStage('preparing-audio');
        } else {
          setResponseStage('idle');
        }

        void speakText(result.reply, result.responseLanguage, {
          isThanglish: isThanglishReply,
          requestId,
          onStarted: () => {
            if (!isMountedRef.current || activeTurnIdRef.current !== requestId) return;
            setResponseStage('idle');
          },
          onError: () => {
            if (!isMountedRef.current || activeTurnIdRef.current !== requestId) return;
            setResponseStage('idle');
            setSpeakingMessageId(null);
          },
          onFinished: () => {
            if (!isMountedRef.current || activeTurnIdRef.current !== requestId) return;
            setResponseStage('idle');
            setSpeakingMessageId(null);
            if (
              settingsRef.current.autoListenEnabled &&
              speechInputBackend !== 'unsupported' &&
              !sendingRef.current
            ) {
              startVoiceListening((followUp) => {
                void sendPromptRef.current(followUp, 'voice');
              });
            }
          },
        }).finally(() => {
          if (isMountedRef.current && activeTurnIdRef.current === requestId) {
            setResponseStage((prev) => (prev === 'preparing-audio' ? 'idle' : prev));
          }
        });
      } else {
        setResponseStage('idle');
      }

      // Sync app language / Thanglish style cleanly if not already applied in onMeta
      if (result.switchedLanguage && !appliedLanguageSwitch) {
        setLanguage(result.switchedLanguage, {
          stopAudio: false,
          conversationStyle: result.responseStyle,
        });
      } else if (
        !appliedLanguageSwitch &&
        result.responseStyle !== (activeSettings.conversationStyle ?? 'auto')
      ) {
        updateSettings({ conversationStyle: result.responseStyle });
      }
    } catch (err) {
      speechSynthesisService.markTurnStage(requestId, 'error');
      if (!isMountedRef.current) return;
      const errMsg =
        err instanceof Error
          ? err.message
          : 'Could not get an answer right now. Please try again.';
      setLastFailedPrompt(trimmed);
      setResponseStage('idle');
      addTutorMessage({
        id: `ai-err-${Date.now()}`,
        role: 'assistant',
        text: errMsg,
        language: activeSettings.language,
        subject: tutorSubject,
        timestamp: 'Just now',
        error: true,
      });
      showToast(errMsg);
    } finally {
      abortRef.current = null;
      sendingRef.current = false;
      if (isMountedRef.current) {
        setIsResponding(false);
        setResponseStage((prev) => (prev === 'preparing-audio' ? prev : 'idle'));
      }
    }
  };

  sendPromptRef.current = sendPrompt;

  // Auto-consume prompt routed from Lesson "Ask a doubt" or Global Voice Command
  useEffect(() => {
    if (!pendingTutorPrompt) return;
    const prompt = consumePendingTutorPrompt();
    if (prompt) {
      void sendPromptRef.current(prompt, 'suggestion');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingTutorPrompt]);

  const handleMicToggle = () => {
    speechSynthesisService.primeAudioPlayback();
    if (isListening) {
      stopVoiceListening();
    } else {
      // Allow natural interruption: stop AI speech immediately and listen
      if (isSpeechPlaying) {
        stopSpeaking();
      }
      startVoiceListening((transcript) => {
        void sendPromptRef.current(transcript, 'voice');
      });
    }
  };

  const handleReadMessage = (msg: TutorMessage, bypassQuotaCooldown = false) => {
    speechSynthesisService.primeAudioPlayback();
    const requestId = `read-${Date.now()}-${++turnSeqRef.current}`;
    activeTurnIdRef.current = requestId;
    const isThanglishMsg = msg.responseStyle === 'thanglish';
    const isCached = speechSynthesisService.hasCachedAudio(
      msg.text,
      msg.language,
      isThanglishMsg
    );

    speechSynthesisService.startTurnTiming(requestId, msg.language);
    speechSynthesisService.markTurnStage(requestId, 'textDone', { language: msg.language });
    setSpeakingMessageId(msg.id);
    if (!isCached) {
      setResponseStage('preparing-audio');
    }

    void speakText(msg.text, msg.language, {
      isThanglish: isThanglishMsg,
      requestId,
      bypassQuotaCooldown,
      onStarted: () => {
        if (!isMountedRef.current || activeTurnIdRef.current !== requestId) return;
        setResponseStage('idle');
      },
      onError: () => {
        if (!isMountedRef.current || activeTurnIdRef.current !== requestId) return;
        setResponseStage('idle');
        setSpeakingMessageId(null);
      },
      onFinished: () => {
        if (!isMountedRef.current || activeTurnIdRef.current !== requestId) return;
        setResponseStage('idle');
        setSpeakingMessageId(null);
      },
    }).finally(() => {
      if (isMountedRef.current && activeTurnIdRef.current === requestId) {
        setResponseStage((prev) => (prev === 'preparing-audio' ? 'idle' : prev));
      }
    });
  };

  const handleRetryLastVoice = () => {
    speechSynthesisService.primeAudioPlayback();
    const latestAssistantMsg = [...tutorMessages]
      .reverse()
      .find((m) => m.role === 'assistant' && !m.error && m.text.trim().length > 0);
    if (latestAssistantMsg) {
      handleReadMessage(latestAssistantMsg, true);
    } else {
      void repeatLastSpeech();
    }
  };

  const handleStopRequest = () => {
    if (activeTurnIdRef.current) {
      speechSynthesisService.markTurnStage(activeTurnIdRef.current, 'cancelled');
    }
    activeTurnIdRef.current = null;
    abortRef.current?.abort();
    stopSpeaking();
    setIsResponding(false);
    setResponseStage('idle');
    setSpeakingMessageId(null);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendPrompt(inputValue, 'text');
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
            {t.tutor.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {t.tutor.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label={t.tutor.subjectLabel}
            value={tutorSubject}
            onChange={(e) => setTutorSubject(e.target.value as SubjectCategory)}
            className="px-3 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131926] text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            {SUBJECT_CATEGORIES.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>

          {/* Explanation language button opening the ONE unified 32-language picker */}
          <button
            type="button"
            onClick={openLanguagePicker}
            title={t.tutor.explanationLanguageLabel}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131926] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <span>
              {settings.conversationStyle === 'thanglish'
                ? 'Thanglish'
                : currentLang.nativeLabel}
            </span>
          </button>

          {/* Optional Target Language Being Learned (Separate from Explanation Language) */}
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131926]">
            <Languages className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
            <select
              aria-label={t.tutor.targetLearningLabel}
              value={settings.targetLearningLanguage ?? ''}
              onChange={(e) =>
                updateSettings({
                  targetLearningLanguage: e.target.value ? (e.target.value as LanguageCode) : null,
                })
              }
              className="bg-transparent text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer max-w-[175px]"
            >
              <option value="">{t.tutor.sameAsExplanation}</option>
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name} ({lang.nativeLabel})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={clearTutorConversation}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            {t.tutor.clearChat}
          </button>
        </div>
      </div>

      {targetLearnLang && targetLearnLang.code !== settings.language && (
        <div className="px-4 py-2.5 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs sm:text-sm text-indigo-800 dark:text-indigo-200 flex items-center justify-between gap-3">
          <span>
            <strong>{t.tutor.explanationLanguageLabel}:</strong> {currentLang.nativeLabel} ({currentLang.name}) ·{' '}
            <strong>{t.tutor.targetLearningLabel}:</strong> {targetLearnLang.nativeLabel} ({targetLearnLang.name})
          </span>
          <button
            type="button"
            onClick={() => updateSettings({ targetLearningLanguage: null })}
            className="text-xs font-bold underline shrink-0 cursor-pointer"
          >
            {t.common.clear}
          </button>
        </div>
      )}

      {(aiConfigured === false || (isDemoMode && !account)) && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-sm text-amber-900 dark:text-amber-200 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            {aiConfigured === false
              ? 'Key not set: The server AI key is not configured yet, so live Gemini AI responses are paused. Local voice commands, 32-language UI switching (try "Change language to Tamil" or "மொழியை ஆங்கிலத்திற்கு மாற்று"), built-in lessons, and starter quizzes work immediately.'
              : 'Demo Mode: Live Gemini AI chat requires Google Sign-In. Local voice commands, 32-language switching (try "Change language to Tamil" or "மொழியை ஆங்கிலத்திற்கு மாற்று"), built-in lessons, and starter quizzes work right now.'}
          </span>
        </div>
      )}

      {/* Main Conversation Container */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131926] flex flex-col min-h-[540px] max-h-[72vh]">
        {/* Top Audio Toolbar */}
        <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600 dark:text-slate-400 flex flex-wrap items-center gap-2">
            <span className="font-semibold text-blue-700 dark:text-blue-400">
              {tutorSubject}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {settings.conversationStyle === 'thanglish'
                ? 'Thanglish (Tamil + English)'
                : `${currentLang.name} (${currentLang.nativeLabel})`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{settings.speechSpeed.toFixed(2)}x</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {speechInputBackend !== 'unsupported' && (
              <button
                type="button"
                aria-pressed={settings.autoListenEnabled}
                onClick={() => {
                  const nextEnabled = !settings.autoListenEnabled;
                  updateSettings({ autoListenEnabled: nextEnabled });
                  if (!nextEnabled) {
                    cancelVoiceInteraction();
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  settings.autoListenEnabled
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
                {settings.autoListenEnabled ? 'Hands-Free: On' : 'Hands-Free'}
              </button>
            )}

            {isSpeechPlaying ? (
              <>
                {isSpeechPaused ? (
                  <button
                    type="button"
                    onClick={resumeSpeaking}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Resume
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={pauseSpeaking}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    Pause
                  </button>
                )}
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Square className="w-3.5 h-3.5" />
                  Stop speaking
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void repeatLastSpeech()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Repeat last audio
              </button>
            )}
          </div>
        </div>

        {/* Accessible inline voice error banner with explicit Retry Voice action */}
        {voiceState === 'error' && voiceErrorMessage && !isSpeechPlaying && (
          <div
            role="alert"
            className="px-5 py-3 border-b border-amber-200 dark:border-amber-800/80 bg-amber-50/90 dark:bg-amber-950/30 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200"
          >
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>{voiceErrorMessage}</span>
            </div>
            <button
              type="button"
              onClick={handleRetryLastVoice}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry voice
            </button>
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5" aria-live="polite">
          {tutorMessages.map((msg) => {
            const isUser = msg.role === 'user';
            const isSpeakingThis = speakingMessageId === msg.id && isSpeechPlaying;

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed whitespace-pre-line ${
                    isUser
                      ? 'bg-indigo-600 text-white rounded-br-sm'
                      : msg.error
                      ? 'bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-900 dark:text-red-200 rounded-bl-sm'
                      : 'bg-slate-50 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-3 px-1 text-xs text-slate-500 dark:text-slate-400">
                  <span>{isUser ? 'You' : 'Speak2Learn Assistant'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{msg.timestamp}</span>

                  {!isUser && !msg.error && (
                    <>
                      <span aria-hidden="true">·</span>
                      {isSpeakingThis ? (
                        <button
                          type="button"
                          onClick={stopSpeaking}
                          className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 cursor-pointer"
                        >
                          <Square className="w-3 h-3" />
                          Stop audio
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleReadMessage(msg)}
                          className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          Read aloud
                        </button>
                      )}
                    </>
                  )}

                  {msg.error && lastFailedPrompt && (
                    <button
                      type="button"
                      onClick={() => void sendPrompt(lastFailedPrompt, 'text')}
                      className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Retry
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {(isResponding || (responseStage === 'preparing-audio' && !isSpeechPlaying)) && (
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 text-sm text-blue-700 dark:text-blue-300">
              <span className="inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                {responseStage === 'preparing-audio'
                  ? 'Preparing voice...'
                  : responseStage === 'streaming'
                  ? 'Responding...'
                  : 'Thinking...'}
              </span>
              <button
                type="button"
                onClick={handleStopRequest}
                className="text-xs font-semibold underline cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          {isListening && (
            <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-sm text-indigo-800 dark:text-indigo-200">
              <p className="font-semibold">
                Listening... {interimTranscript ? `“${interimTranscript}”` : 'Speak naturally in English, Tamil, Hindi, or Thanglish.'}
              </p>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Follow-Up Prompts */}
        <div className="px-5 py-3 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            {t.tutor.suggestedPromptsTitle}
          </p>
          <div className="flex flex-wrap gap-2">
            {suggestedQuestions.map((question) => (
              <button
                key={question}
                type="button"
                disabled={isResponding}
                onClick={() => void sendPrompt(question, 'suggestion')}
                className="px-3 py-1.5 min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131926] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors cursor-pointer disabled:opacity-50"
              >
                {question}
              </button>
            ))}
          </div>
        </div>

        {/* Live Voice + Text Input Bar */}
        <form
          onSubmit={handleFormSubmit}
          className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2.5"
        >
          <button
            type="button"
            disabled={speechInputBackend === 'unsupported' || isResponding}
            onClick={handleMicToggle}
            aria-label={isListening ? t.stopListeningButton : t.listenButton}
            className={`w-11 h-11 rounded-xl text-white inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-45 ${
              isListening
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            {isListening ? <Square className="w-4 h-4" /> : <Mic className="w-5 h-5" />}
          </button>

          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={t.tutor.inputPlaceholder}
            aria-label={t.tutor.inputPlaceholder}
            className="flex-1 min-w-0 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-950"
          />

          <button
            type="submit"
            disabled={!inputValue.trim() || isResponding}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">{t.common.send}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
