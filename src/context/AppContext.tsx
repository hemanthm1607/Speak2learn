import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  formatSpokenProgress,
  getLanguageOption,
  getTranslations,
  normalizeLanguageCode,
} from '../data/languages';
import { LESSONS, getLessonById } from '../data/lessons';
import {
  STARTER_QUIZZES,
  getStarterQuizById,
  getStarterQuizzesForLanguage,
  isStarterQuizId,
} from '../data/quizzes';
import {
  formatPageSummaryForSpeech,
  localizeVoiceActionConfirmation,
} from '../data/spokenFeedback';
import { aiService } from '../services/aiService';
import { normalizeVoiceAction, resolveVoiceIntent } from '../services/navigationRegistry';
import { SpeechInputBackend, speechRecognitionService } from '../services/speechRecognitionService';
import {
  StreamingSpeechSession,
  speechSynthesisService,
} from '../services/speechSynthesisService';
import {
  FRESH_USER_PROGRESS,
  createDefaultUserSettings,
  userDataService,
} from '../services/userDataService';
import {
  ActivityItem,
  ConversationStyle,
  DifficultyLevel,
  LanguageCode,
  LearningProgressState,
  Lesson,
  LessonVoiceAction,
  PageId,
  Quiz,
  QuizResult,
  QuizVoiceAction,
  SubjectCategory,
  TutorMessage,
  UserSettings,
  VoiceAssistantState,
  VoiceCommandAction,
} from '../types';
import { useAuth } from './AuthContext';

export interface ProfileSetupPayload {
  learnerName: string;
  gradeLevel: string;
  language: LanguageCode;
  conversationStyle?: ConversationStyle;
  learningGoals: string[];
  interests: string[];
  accessibilityMode: boolean;
  largeText: boolean;
  highContrast: boolean;
}

function getInitialTutorWelcome(lang: LanguageCode): TutorMessage {
  const greetings: Partial<Record<LanguageCode, string>> = {
    en: 'Hi! I am your Speak2Learn AI Assistant. Chat with me about anything — study topics, coding, everyday questions, jokes, or language practice in English, Tamil, Hindi, or Thanglish!',
    ta: 'வணக்கம்! நான் உங்கள் Speak2Learn AI உதவியாளர். படிப்பு, கோடிங், பொது அறிவு அல்லது சாதாரண உரையாடல் எதுவானாலும் தமிழிலோ Thanglish-லோ பேசி கேளுங்கள்.',
    hi: 'नमस्ते! मैं आपका Speak2Learn AI असिस्टेंट हूँ। पढ़ाई, कोडिंग, सामान्य ज्ञान या कोई भी बातचीत — बोलकर या लिखकर पूछें।',
    te: 'నమస్కారం! నేను మీ Speak2Learn AI ట్యూటర్‌ని. ఏ సబ్జెక్టులోనైనా మీ సందేహాన్ని తెలుగులో అడగండి.',
    ml: 'നമസ്കാരം! ഞാൻ നിങ്ങളുടെ Speak2Learn AI ട്യൂട്ടർ ആണ്. ഏത് വിഷയത്തിലും സംശയങ്ങൾ മലയാളത്തിൽ ചോദിക്കൂ.',
    kn: 'ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ Speak2Learn AI ಟ್ಯೂಟರ್. ಯಾವುದೇ ವಿಷಯದಲ್ಲಿ ನಿಮ್ಮ ಸಂದೇಹವನ್ನು ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ.',
    bn: 'নমস্কার! আমি আপনার Speak2Learn AI টিউটর। যেকোনো বিষয়ে বাংলায় আপনার প্রশ্ন জিজ্ঞাসা করুন।',
    mr: 'नमस्कार! मी तुमचा Speak2Learn AI शिक्षक आहे. कोणत्याही विषयावरील शंका मराठीत विचारा.',
    gu: 'નમસ્તે! હું તમારો Speak2Learn AI શિક્ષક છું. કોઈપણ વિષય પર ગુજરાતીમાં પ્રશ્ન પૂછો.',
    pa: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਤੁਹਾਡਾ Speak2Learn AI ਅਧਿਆਪਕ ਹਾਂ। ਪੰਜਾਬੀ ਵਿੱਚ ਕੋਈ ਵੀ ਸਵਾਲ ਪੁੱਛੋ।',
    ur: 'السلام علیکم! میں آپ کا Speak2Learn AI ٹیوٹر ہوں۔ کسی بھی مضمون میں اپنا سوال اردو میں پوچھیں۔',
    es: '¡Hola! Soy tu Asistente IA de Speak2Learn. Pregúntame cualquier tema por voz o texto en español.',
    fr: 'Bonjour ! Je suis votre Assistant IA Speak2Learn. Discutez ou posez vos questions par la voix ou par écrit.',
    de: 'Hallo! Ich bin dein Speak2Learn KI-Assistent. Frage mich alles per Sprache oder Text.',
    ar: 'مرحباً! أنا مساعدك الذكي في Speak2Learn. اسأل أي سؤال بالصوت أو الكتابة بالعربية.',
  };
  const info = getLanguageOption(lang);
  return {
    id: 'msg-welcome',
    role: 'assistant',
    text:
      greetings[lang] ??
      `Hello! I am your Speak2Learn AI Assistant. Ask anything by voice or text — I can chat naturally and explain clearly in ${info.name} (${info.nativeLabel}).`,
    language: lang,
    subject: 'General Knowledge',
    timestamp: 'Just now',
  };
}

// Per-user state is persisted strictly in Cloud Firestore under /users/{uid}/** via userDataService.

/**
 * Extract the most recent learning topic discussed in AI Tutor so contextual
 * commands like "Quiz me on what we just learned" or "Now give me a quiz"
 * generate a quiz on that exact topic (e.g. Python variables, Photosynthesis).
 */
function extractRecentTutorTopic(
  messages: TutorMessage[]
): { topic: string; subject: SubjectCategory } | null {
  const recent = messages
    .filter((m) => !m.error && m.id !== 'msg-welcome')
    .slice(-8)
    .reverse();

  const knownTopics: { pattern: RegExp; topic: string; subject: SubjectCategory }[] = [
    { pattern: /\bpython\b.*\bvariable|\bvariable.*\bpython\b/i, topic: 'Python Variables', subject: 'Computer Science' },
    { pattern: /\bvariables?\b/i, topic: 'Programming Variables', subject: 'Computer Science' },
    { pattern: /\bpython\b/i, topic: 'Python Programming Basics', subject: 'Computer Science' },
    { pattern: /\bjava\b.*\bpython\b|\bpython\b.*\bjava\b/i, topic: 'Java vs Python', subject: 'Computer Science' },
    { pattern: /\bjavascript\b|\breact\b|\bhtml\b|\bcss\b|\bjava\b/i, topic: 'Programming Fundamentals', subject: 'Computer Science' },
    { pattern: /\bartificial intelligence\b|\bmachine learning\b|\b\bai\b/i, topic: 'Artificial Intelligence Basics', subject: 'Computer Science' },
    { pattern: /\bphotosynthesis\b/i, topic: 'Photosynthesis', subject: 'Biology' },
    { pattern: /\bnewton\b|\bforce\b|\bgravity\b|\bmotion\b/i, topic: "Newton's Laws of Motion", subject: 'Physics' },
    { pattern: /\balgebra\b|\bequation\b/i, topic: 'Basic Algebra', subject: 'Mathematics' },
    { pattern: /\bfraction\b/i, topic: 'Fractions', subject: 'Mathematics' },
    { pattern: /\benglish\b|\bgrammar\b|\btense\b|\bvocabulary\b/i, topic: 'English Communication & Grammar', subject: 'English' },
  ];

  const combinedText = recent.map((m) => m.text).join(' ');
  for (const item of knownTopics) {
    if (item.pattern.test(combinedText)) {
      return { topic: item.topic, subject: item.subject };
    }
  }

  // Fallback: pull a clean snippet from the latest substantive user message
  const lastUser = recent.find(
    (m) =>
      m.role === 'user' &&
      m.text.trim().length > 4 &&
      !/^(hi|hello|hey|ok|thanks|yes|no|quiz|make it simpler|give me an example|i don'?t understand)/i.test(
        m.text.trim()
      )
  );
  if (lastUser) {
    const cleaned = lastUser.text
      .replace(/^(teach me|explain|tell me about|what is|enaku|sollu|kathukudu|pathi)\s+/i, '')
      .replace(/[?.!]+$/, '')
      .trim()
      .slice(0, 60);
    if (cleaned.length >= 3) {
      return { topic: cleaned, subject: lastUser.subject || 'General Knowledge' };
    }
  }

  return null;
}

function buildRecentTutorContext(messages: TutorMessage[]): string {
  const recent = messages
    .filter((m) => !m.error && m.id !== 'msg-welcome')
    .slice(-4);
  if (recent.length === 0) return '';
  return recent
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text.slice(0, 130)}`)
    .join(' | ')
    .slice(0, 550);
}

export interface QuizRequestDraft {
  topic: string;
  subject: SubjectCategory;
  difficulty: DifficultyLevel;
  lessonId?: string;
  lessonSummary?: string;
  autoGenerate: boolean;
  nonce: number;
}

interface AppContextValue {
  // AI Backend status
  aiConfigured: boolean | null;
  speechInputBackend: SpeechInputBackend;

  // Navigation
  currentPage: PageId;
  history: PageId[];
  canGoBack: boolean;
  navigate: (page: PageId) => void;
  goBack: () => void;

  // Lessons
  allLessons: Lesson[];
  customLessons: Lesson[];
  activeLessonId: string;
  activeLesson: Lesson;
  lessonGenerating: boolean;
  lessonGenerationError: string | null;
  openLesson: (lessonId: string, options?: { autoSpeak?: boolean }) => void;
  generateAndOpenLesson: (params: {
    topic: string;
    subject: SubjectCategory;
    difficulty?: DifficultyLevel;
    languageOverride?: LanguageCode;
    autoSpeak?: boolean;
  }) => Promise<void>;
  ensureLessonInLanguage: (
    lessonId: string,
    lang: LanguageCode,
    options?: { autoSpeak?: boolean }
  ) => Promise<void>;
  openNextLesson: () => void;
  openPreviousLesson: () => void;
  pendingLessonVoiceAction: { action: LessonVoiceAction; nonce: number } | null;
  consumeLessonVoiceAction: () => void;

  // Quizzes
  activeQuiz: Quiz;
  setActiveQuiz: (quiz: Quiz) => void;
  quizRequestDraft: QuizRequestDraft | null;
  consumeQuizRequestDraft: () => void;
  openQuiz: (quizId?: string) => void;
  launchAiQuizForTopic: (params: {
    topic: string;
    subject: SubjectCategory;
    difficulty?: DifficultyLevel;
    lessonId?: string;
    lessonSummary?: string;
  }) => void;
  pendingQuizVoiceAction: { action: QuizVoiceAction; nonce: number } | null;
  consumeQuizVoiceAction: () => void;

  // Explore filters & search
  exploreSelectedSubject: SubjectCategory | 'All';
  setExploreSelectedSubject: (subject: SubjectCategory | 'All') => void;
  exploreSearchQuery: string;
  setExploreSearchQuery: (q: string) => void;
  openExploreWithSubject: (subject: SubjectCategory | 'All') => void;

  // Account & Cloud Sync
  userDataLoading: boolean;
  userDataError: string | null;
  retryLoadUserData: () => void;
  completeProfileSetup: (payload: ProfileSetupPayload) => Promise<void>;
  signOutAccount: () => Promise<void>;

  // Settings & Language
  settings: UserSettings;
  updateSettings: (patch: Partial<UserSettings>) => void;
  setLanguage: (
    lang: LanguageCode,
    options?: { stopAudio?: boolean; conversationStyle?: ConversationStyle }
  ) => void;
  languagePickerOpen: boolean;
  openLanguagePicker: () => void;
  closeLanguagePicker: () => void;
  completeOnboarding: () => void;
  toggleAccessibilityMode: (enable?: boolean) => void;

  // Progress
  progress: LearningProgressState;
  markLessonComplete: (lessonId: string) => void;
  recordQuizResult: (result: QuizResult) => void;
  logStudyMinutes: (minutes: number) => void;
  clearLearningHistory: () => void;
  readProgressSummary: () => Promise<void>;
  readCurrentPage: () => Promise<void>;

  // Tutor conversation
  tutorMessages: TutorMessage[];
  tutorSubject: SubjectCategory;
  setTutorSubject: (subject: SubjectCategory) => void;
  pendingTutorPrompt: { prompt: string; nonce: number } | null;
  consumePendingTutorPrompt: () => string | null;
  askDoubtInTutor: (topicPrompt: string, subject: SubjectCategory) => void;
  addTutorMessage: (msg: TutorMessage, options?: { persist?: boolean }) => void;
  updateTutorMessage: (
    id: string,
    patch: Partial<TutorMessage>,
    options?: { persist?: boolean }
  ) => void;
  clearTutorConversation: () => void;

  // Global Voice Input & Speech Output
  voiceState: VoiceAssistantState;
  voiceDrawerOpen: boolean;
  openVoiceDrawer: () => void;
  closeVoiceDrawer: () => void;
  interimTranscript: string;
  draftTranscript: string;
  setDraftTranscript: (text: string) => void;
  lastTranscript: string;
  lastVoiceResponse: string;
  voiceErrorMessage: string | null;
  isSpeechPlaying: boolean;
  isSpeechPaused: boolean;
  startVoiceListening: (onDirectTranscript?: (text: string) => void) => void;
  stopVoiceListening: () => void;
  cancelVoiceInteraction: () => void;
  executeAppCommand: (
    action: VoiceCommandAction,
    options?: { keepDrawerOpen?: boolean; speakConfirmation?: boolean }
  ) => Promise<void>;
  submitVoiceTranscript: (transcript: string, options?: { keepDrawerOpen?: boolean }) => Promise<void>;
  speakText: (
    text: string,
    languageOverride?: LanguageCode,
    options?: {
      onStarted?: () => void;
      onFinished?: () => void;
      onError?: (message: string) => void;
      isThanglish?: boolean;
      requestId?: string;
      bypassQuotaCooldown?: boolean;
    }
  ) => Promise<void>;
  createStreamingSpeechSession: (
    languageOverride?: LanguageCode,
    options?: { onStarted?: () => void; onFinished?: () => void; isThanglish?: boolean }
  ) => StreamingSpeechSession;
  stopSpeaking: () => void;
  pauseSpeaking: () => void;
  resumeSpeaking: () => void;
  repeatLastSpeech: () => Promise<void>;
  resetVoiceSession: () => void;

  // Toast & Screen-Reader Live Announcer
  toastMessage: string | null;
  showToast: (msg: string) => void;
  srAnnouncement: string;
  announce: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const UI_LANG_STORAGE_KEY = 'speak2learn_ui_lang';

function readStoredUiLanguage(): LanguageCode {
  try {
    const stored = typeof window !== 'undefined' ? window.localStorage.getItem(UI_LANG_STORAGE_KEY) : null;
    return stored ? normalizeLanguageCode(stored) : 'en';
  } catch {
    return 'en';
  }
}

function writeStoredUiLanguage(lang: LanguageCode): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(UI_LANG_STORAGE_KEY, lang);
    }
  } catch {
    // Ignore storage restrictions
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { account, isDemoMode, exitDemoMode, signOutUser } = useAuth();

  const [settings, setSettings] = useState<UserSettings>(() => ({
    ...createDefaultUserSettings(null),
    language: readStoredUiLanguage(),
  }));
  const [progress, setProgress] = useState<LearningProgressState>(() => ({ ...FRESH_USER_PROGRESS }));
  const [customLessons, setCustomLessons] = useState<Lesson[]>([]);
  const [userDataLoading, setUserDataLoading] = useState<boolean>(false);
  const [userDataError, setUserDataError] = useState<string | null>(null);
  const [loadedUid, setLoadedUid] = useState<string | null>(null);
  const [loadAttemptNonce, setLoadAttemptNonce] = useState<number>(0);

  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [speechInputBackend] = useState<SpeechInputBackend>(() =>
    speechRecognitionService.getBackend()
  );

  const [history, setHistory] = useState<PageId[]>(['dashboard']);
  const currentPage = history[history.length - 1];

  const [activeLessonId, setActiveLessonId] = useState<string>(LESSONS[0].id);
  const [lessonGenerating, setLessonGenerating] = useState(false);
  const [lessonGenerationError, setLessonGenerationError] = useState<string | null>(null);
  const [pendingLessonVoiceAction, setPendingLessonVoiceAction] = useState<{
    action: LessonVoiceAction;
    nonce: number;
  } | null>(null);

  const [activeQuiz, setActiveQuiz] = useState<Quiz>(STARTER_QUIZZES[0]);
  const [quizRequestDraft, setQuizRequestDraft] = useState<QuizRequestDraft | null>(null);
  const [pendingQuizVoiceAction, setPendingQuizVoiceAction] = useState<{
    action: QuizVoiceAction;
    nonce: number;
  } | null>(null);

  const [exploreSelectedSubject, setExploreSelectedSubject] = useState<SubjectCategory | 'All'>('All');
  const [exploreSearchQuery, setExploreSearchQuery] = useState('');

  const [tutorMessages, setTutorMessages] = useState<TutorMessage[]>(() => [
    getInitialTutorWelcome(readStoredUiLanguage()),
  ]);
  const [tutorSubject, setTutorSubject] = useState<SubjectCategory>('Physics');
  const [pendingTutorPrompt, setPendingTutorPrompt] = useState<{ prompt: string; nonce: number } | null>(
    null
  );

  // Voice, Language Modal & TTS states
  const [languagePickerOpen, setLanguagePickerOpen] = useState(false);
  const [voiceState, setVoiceState] = useState<VoiceAssistantState>('idle');
  const [voiceDrawerOpen, setVoiceDrawerOpen] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [draftTranscript, setDraftTranscript] = useState('');
  const [lastTranscript, setLastTranscript] = useState('');
  const [lastVoiceResponse, setLastVoiceResponse] = useState('');
  const [voiceErrorMessage, setVoiceErrorMessage] = useState<string | null>(null);
  const [isSpeechPlaying, setIsSpeechPlaying] = useState(false);
  const [isSpeechPaused, setIsSpeechPaused] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [srAnnouncement, setSrAnnouncement] = useState('');

  const intentAbortRef = useRef<AbortController | null>(null);
  const submittingVoiceRef = useRef(false);
  const lastSubmittedRef = useRef<{ text: string; at: number }>({ text: '', at: 0 });
  const loadedUidRef = useRef<string | null>(null);
  const loadSeqRef = useRef<number>(0);

  const allLessons = [...customLessons, ...LESSONS];
  const activeLesson = getLessonById(activeLessonId, customLessons);

  const announce = useCallback((msg: string) => {
    setSrAnnouncement('');
    window.setTimeout(() => setSrAnnouncement(msg), 20);
  }, []);

  const showToast = useCallback(
    (msg: string) => {
      setToastMessage(msg);
      announce(msg);
    },
    [announce]
  );

  const openLanguagePicker = useCallback(() => setLanguagePickerOpen(true), []);
  const closeLanguagePicker = useCallback(() => setLanguagePickerOpen(false), []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Check Gemini backend status on mount
  useEffect(() => {
    void aiService.checkStatus().then((s) => setAiConfigured(s.configured));
  }, []);

  // Preload browser speechSynthesis voices where supported
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      speechRecognitionService.cancel();
      speechSynthesisService.stop();
    };
  }, []);

  const resetInMemorySessionState = useCallback(() => {
    loadedUidRef.current = null;
    setLoadedUid(null);
    submittingVoiceRef.current = false;
    lastSubmittedRef.current = { text: '', at: 0 };
    speechRecognitionService.cancel();
    speechSynthesisService.resetHistory();
    if (intentAbortRef.current) {
      intentAbortRef.current.abort();
      intentAbortRef.current = null;
    }
    setIsSpeechPlaying(false);
    setIsSpeechPaused(false);
    setVoiceState('idle');
    setVoiceDrawerOpen(false);
    setLanguagePickerOpen(false);
    setInterimTranscript('');
    setDraftTranscript('');
    setLastTranscript('');
    setLastVoiceResponse('');
    setVoiceErrorMessage(null);
    const preferredLang = readStoredUiLanguage();
    setSettings({
      ...createDefaultUserSettings(null),
      language: preferredLang,
    });
    setProgress({ ...FRESH_USER_PROGRESS });
    setCustomLessons([]);
    setActiveLessonId(LESSONS[0].id);
    setLessonGenerating(false);
    setLessonGenerationError(null);
    setPendingLessonVoiceAction(null);
    setActiveQuiz(getStarterQuizzesForLanguage(preferredLang)[0]);
    setQuizRequestDraft(null);
    setPendingQuizVoiceAction(null);
    setExploreSelectedSubject('All');
    setExploreSearchQuery('');
    setTutorSubject('Physics');
    setPendingTutorPrompt(null);
    setTutorMessages([getInitialTutorWelcome(preferredLang)]);
    setHistory(['dashboard']);
    setToastMessage(null);
    setSrAnnouncement('');
  }, []);

  // Hydrate or reset per-user isolated state whenever the signed-in Google UID or Demo Mode changes
  useEffect(() => {
    const seq = ++loadSeqRef.current;

    if (!account) {
      resetInMemorySessionState();
      if (isDemoMode) {
        const preferredLang = readStoredUiLanguage();
        setSettings((prev) => ({
          ...prev,
          learnerName: 'Demo Learner',
          gradeLevel: 'General Learner',
          language: preferredLang,
          profileCompleted: true,
          onboardingCompleted: true,
        }));
        setActiveQuiz(getStarterQuizzesForLanguage(preferredLang)[0]);
        setTutorMessages([getInitialTutorWelcome(preferredLang)]);
      }
      setUserDataError(null);
      setUserDataLoading(false);
      return;
    }

    let cancelled = false;
    // Clear any prior user's in-memory session data immediately before hydrating the next UID
    resetInMemorySessionState();
    setUserDataLoading(true);
    setUserDataError(null);

    void userDataService
      .loadOrInitializeUserBundle(account)
      .then((bundle) => {
        if (cancelled || loadSeqRef.current !== seq) return;
        setSettings(bundle.settings);
        writeStoredUiLanguage(bundle.settings.language);
        setProgress(bundle.progress);
        setCustomLessons(bundle.customLessons);
        setActiveLessonId(bundle.progress.lastLessonId || LESSONS[0].id);
        setActiveQuiz(getStarterQuizzesForLanguage(bundle.settings.language)[0]);
        setTutorMessages(
          bundle.tutorMessages.length > 0
            ? bundle.tutorMessages
            : [getInitialTutorWelcome(bundle.settings.language)]
        );
        setHistory([bundle.settings.accessibilityMode ? 'accessibility' : 'dashboard']);
        loadedUidRef.current = account.uid;
        setLoadedUid(account.uid);
        setUserDataLoading(false);
      })
      .catch((err) => {
        if (cancelled || loadSeqRef.current !== seq) return;
        console.error('[Speak2Learn] Failed to load user profile:', err);
        setUserDataError(
          'Could not load your Speak2Learn account data from the cloud. Please check your connection and try again.'
        );
        setUserDataLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [account?.uid, isDemoMode, loadAttemptNonce, resetInMemorySessionState]);

  const retryLoadUserData = useCallback(() => {
    setLoadAttemptNonce((n) => n + 1);
  }, []);

  // Helper: safely persist Firestore updates without throwing unhandled promise rejections
  const runCloudSync = useCallback(
    (task: Promise<void>) => {
      void task.catch((err) => {
        console.error('[Speak2Learn] Cloud sync error:', err);
        showToast('Changes saved locally for this session; cloud sync will retry shortly.');
      });
    },
    [showToast]
  );

  // Sync dark mode, accessibility CSS classes, HTML lang & RTL directionality
  useEffect(() => {
    const root = document.documentElement;
    const langMeta = getLanguageOption(settings.language);
    root.lang = langMeta.code;
    root.dir = langMeta.dir;
    root.classList.toggle('dark', settings.theme === 'dark');
    root.classList.toggle('a11y-mode', settings.accessibilityMode);
    root.classList.toggle('a11y-large-text', settings.largeText || settings.accessibilityMode);
    root.classList.toggle('a11y-high-contrast', settings.highContrast || settings.accessibilityMode);
  }, [
    settings.language,
    settings.theme,
    settings.accessibilityMode,
    settings.largeText,
    settings.highContrast,
  ]);

  const navigate = useCallback((page: PageId) => {
    // Cleanly stop active speech and microphone capture when moving to a new screen
    speechRecognitionService.cancel();
    speechSynthesisService.stop();
    setIsSpeechPlaying(false);
    setIsSpeechPaused(false);
    setInterimTranscript('');
    setVoiceErrorMessage(null);
    setVoiceState((prev) => (prev === 'idle' ? prev : 'idle'));
    if (page !== 'onboarding') {
      setSettings((prev) =>
        prev.onboardingCompleted ? prev : { ...prev, onboardingCompleted: true }
      );
    }
    setHistory((prev) => {
      if (prev[prev.length - 1] === page) return prev;
      return [...prev.slice(-14), page];
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goBack = useCallback(() => {
    speechRecognitionService.cancel();
    speechSynthesisService.stop();
    setIsSpeechPlaying(false);
    setIsSpeechPaused(false);
    setInterimTranscript('');
    setVoiceErrorMessage(null);
    setVoiceState((prev) => (prev === 'idle' ? prev : 'idle'));
    setHistory((prev) => (prev.length <= 1 ? prev : prev.slice(0, -1)));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const persistSettingsPatchToCloud = useCallback(
    (patch: Partial<UserSettings>) => {
      const uid = loadedUidRef.current;
      if (!uid) return;

      // Strictly separate Action 1 (profile fields) and Action 2 (preference fields)
      // to satisfy hardened firestore.rules hasOnly(...) allowlists.
      const hasProfileOnlyKey =
        patch.learnerName !== undefined ||
        patch.gradeLevel !== undefined ||
        patch.learningGoals !== undefined ||
        patch.interests !== undefined ||
        patch.profileCompleted !== undefined;

      const hasPrefOnlyKey =
        patch.speechSpeed !== undefined ||
        patch.voiceOutputEnabled !== undefined ||
        patch.autoListenEnabled !== undefined ||
        patch.reviewTranscriptBeforeSend !== undefined ||
        patch.theme !== undefined;

      if (hasProfileOnlyKey) {
        const profilePayload: Parameters<typeof userDataService.saveUserProfile>[1] = {};
        if (patch.learnerName !== undefined) profilePayload.learnerName = patch.learnerName;
        if (patch.gradeLevel !== undefined) profilePayload.gradeLevel = patch.gradeLevel;
        if (patch.learningGoals !== undefined) profilePayload.learningGoals = patch.learningGoals;
        if (patch.interests !== undefined) profilePayload.interests = patch.interests;
        if (patch.profileCompleted !== undefined) profilePayload.profileCompleted = patch.profileCompleted;
        if (patch.onboardingCompleted !== undefined) profilePayload.onboardingCompleted = patch.onboardingCompleted;
        if (!hasPrefOnlyKey) {
          if (patch.language !== undefined) profilePayload.language = patch.language;
          if (patch.conversationStyle !== undefined) profilePayload.conversationStyle = patch.conversationStyle;
          if (patch.targetLearningLanguage !== undefined) {
            profilePayload.targetLearningLanguage = patch.targetLearningLanguage;
          }
          if (patch.accessibilityMode !== undefined) profilePayload.accessibilityMode = patch.accessibilityMode;
          if (patch.highContrast !== undefined) profilePayload.highContrast = patch.highContrast;
          if (patch.largeText !== undefined) profilePayload.largeText = patch.largeText;
        }
        runCloudSync(userDataService.saveUserProfile(uid, profilePayload));
      }

      if (hasPrefOnlyKey || !hasProfileOnlyKey) {
        const prefPayload: Parameters<typeof userDataService.saveUserPreferences>[1] = {};
        if (patch.language !== undefined) prefPayload.language = patch.language;
        if (patch.conversationStyle !== undefined) prefPayload.conversationStyle = patch.conversationStyle;
        if (patch.targetLearningLanguage !== undefined) {
          prefPayload.targetLearningLanguage = patch.targetLearningLanguage;
        }
        if (patch.speechSpeed !== undefined) prefPayload.speechSpeed = patch.speechSpeed;
        if (patch.voiceOutputEnabled !== undefined) prefPayload.voiceOutputEnabled = patch.voiceOutputEnabled;
        if (patch.autoListenEnabled !== undefined) prefPayload.autoListenEnabled = patch.autoListenEnabled;
        if (patch.reviewTranscriptBeforeSend !== undefined) {
          prefPayload.reviewTranscriptBeforeSend = patch.reviewTranscriptBeforeSend;
        }
        if (patch.accessibilityMode !== undefined) prefPayload.accessibilityMode = patch.accessibilityMode;
        if (patch.highContrast !== undefined) prefPayload.highContrast = patch.highContrast;
        if (patch.largeText !== undefined) prefPayload.largeText = patch.largeText;
        if (patch.theme !== undefined) prefPayload.theme = patch.theme;
        if (patch.onboardingCompleted !== undefined && !hasProfileOnlyKey) {
          prefPayload.onboardingCompleted = patch.onboardingCompleted;
        }
        if (Object.keys(prefPayload).length > 0) {
          runCloudSync(userDataService.saveUserPreferences(uid, prefPayload));
        }
      }
    },
    [runCloudSync]
  );

  const updateSettings = useCallback(
    (patch: Partial<UserSettings>) => {
      const normalizedPatch: Partial<UserSettings> = {
        ...patch,
        ...(patch.language ? { language: normalizeLanguageCode(patch.language) } : {}),
      };
      setSettings((prev) => ({
        ...prev,
        ...normalizedPatch,
      }));
      persistSettingsPatchToCloud(normalizedPatch);
    },
    [persistSettingsPatchToCloud]
  );

  const setLanguage = useCallback(
    (
      lang: LanguageCode,
      options?: { stopAudio?: boolean; conversationStyle?: ConversationStyle }
    ) => {
      const safe = normalizeLanguageCode(lang);
      const nextStyle = options?.conversationStyle ?? 'auto';
      const shouldStopAudio = options?.stopAudio !== false;

      if (shouldStopAudio) {
        speechRecognitionService.cancel();
        speechSynthesisService.stop();
        setIsSpeechPlaying(false);
        setIsSpeechPaused(false);
        setInterimTranscript('');
        setVoiceErrorMessage(null);
        setVoiceState((prev) => (prev === 'idle' ? prev : 'idle'));
      }

      writeStoredUiLanguage(safe);
      setSettings((prev) => ({ ...prev, language: safe, conversationStyle: nextStyle }));
      setTutorMessages((prev) =>
        prev.length === 1 && prev[0].id === 'msg-welcome' ? [getInitialTutorWelcome(safe)] : prev
      );
      setActiveQuiz((prev) =>
        isStarterQuizId(prev.id) ? getStarterQuizById(prev.id, safe) : prev
      );
      persistSettingsPatchToCloud({ language: safe, conversationStyle: nextStyle });
    },
    [persistSettingsPatchToCloud]
  );

  const completeProfileSetup = useCallback(
    async (payload: ProfileSetupPayload) => {
      const uid = loadedUidRef.current || account?.uid;
      const safeLang = normalizeLanguageCode(payload.language);
      if (uid) {
        await userDataService.saveUserProfile(uid, {
          learnerName: payload.learnerName,
          gradeLevel: payload.gradeLevel,
          photoURL: account?.photoURL ?? null,
          language: safeLang,
          conversationStyle: payload.conversationStyle ?? 'auto',
          learningGoals: payload.learningGoals,
          interests: payload.interests,
          accessibilityMode: payload.accessibilityMode,
          largeText: payload.largeText,
          highContrast: payload.highContrast,
          profileCompleted: true,
          onboardingCompleted: true,
        });
      }
      setSettings((prev) => ({
        ...prev,
        learnerName: payload.learnerName,
        gradeLevel: payload.gradeLevel,
        language: safeLang,
        conversationStyle: payload.conversationStyle ?? 'auto',
        learningGoals: payload.learningGoals,
        interests: payload.interests,
        accessibilityMode: payload.accessibilityMode,
        largeText: payload.largeText,
        highContrast: payload.highContrast,
        profileCompleted: true,
        onboardingCompleted: true,
      }));
      setTutorMessages([getInitialTutorWelcome(safeLang)]);
      setActiveQuiz(getStarterQuizzesForLanguage(safeLang)[0]);
      setHistory([payload.accessibilityMode ? 'accessibility' : 'dashboard']);
      showToast(`Welcome to Speak2Learn, ${payload.learnerName}!`);
    },
    [account?.photoURL, account?.uid, showToast]
  );

  const completeOnboarding = useCallback(() => {
    setSettings((prev) => ({ ...prev, onboardingCompleted: true }));
    persistSettingsPatchToCloud({ onboardingCompleted: true });
    setHistory((prev) => {
      const target = settings.accessibilityMode ? 'accessibility' : 'dashboard';
      return prev[prev.length - 1] === target ? prev : [target];
    });
  }, [persistSettingsPatchToCloud, settings.accessibilityMode]);

  const toggleAccessibilityMode = useCallback(
    (enable?: boolean) => {
      const nextVal = typeof enable === 'boolean' ? enable : !settings.accessibilityMode;
      const nextLargeText = nextVal ? true : settings.largeText;
      const nextHighContrast = nextVal ? true : settings.highContrast;
      setSettings((prev) => ({
        ...prev,
        accessibilityMode: nextVal,
        largeText: nextLargeText,
        highContrast: nextHighContrast,
      }));
      persistSettingsPatchToCloud({
        accessibilityMode: nextVal,
        largeText: nextLargeText,
        highContrast: nextHighContrast,
      });
      if (nextVal) {
        navigate('accessibility');
      } else if (currentPage === 'accessibility') {
        navigate('dashboard');
      }
    },
    [
      currentPage,
      navigate,
      persistSettingsPatchToCloud,
      settings.accessibilityMode,
      settings.highContrast,
      settings.largeText,
    ]
  );

  const signOutAccount = useCallback(async () => {
    resetInMemorySessionState();
    setUserDataError(null);
    if (isDemoMode && !account) {
      exitDemoMode();
      return;
    }
    await signOutUser();
  }, [account, exitDemoMode, isDemoMode, resetInMemorySessionState, signOutUser]);

  // Speech Output Controls
  const speakText = useCallback(
    async (
      text: string,
      languageOverride?: LanguageCode,
      options?: {
        onStarted?: () => void;
        onFinished?: () => void;
        onError?: (message: string) => void;
        isThanglish?: boolean;
        requestId?: string;
        bypassQuotaCooldown?: boolean;
      }
    ) => {
      const lang = languageOverride ?? settings.language;
      // Enforce strict mic/speaker mutual exclusion so speaker audio never feeds into an open mic
      speechRecognitionService.cancel();
      setInterimTranscript('');
      setVoiceErrorMessage(null);
      await speechSynthesisService.speak(
        text,
        lang,
        settings.speechSpeed,
        {
          onStart: () => {
            setIsSpeechPlaying(true);
            setIsSpeechPaused(false);
            setVoiceState('speaking');
            options?.onStarted?.();
          },
          onPause: () => {
            setIsSpeechPaused(true);
            setVoiceState('paused');
          },
          onResume: () => {
            setIsSpeechPaused(false);
            setVoiceState('speaking');
          },
          onEnd: () => {
            setIsSpeechPlaying(false);
            setIsSpeechPaused(false);
            setVoiceState((prev) => (prev === 'speaking' || prev === 'paused' ? 'idle' : prev));
            options?.onFinished?.();
          },
          onError: (msg) => {
            setIsSpeechPlaying(false);
            setIsSpeechPaused(false);
            setVoiceState('error');
            setVoiceErrorMessage(msg);
            showToast(msg);
            options?.onError?.(msg);
          },
        },
        {
          isThanglish: options?.isThanglish,
          requestId: options?.requestId,
          bypassQuotaCooldown: options?.bypassQuotaCooldown,
        }
      );
    },
    [settings.language, settings.speechSpeed, showToast]
  );

  const createStreamingSpeechSession = useCallback(
    (
      languageOverride?: LanguageCode,
      options?: { onStarted?: () => void; onFinished?: () => void; isThanglish?: boolean }
    ): StreamingSpeechSession => {
      const lang = languageOverride ?? settings.language;
      speechRecognitionService.cancel();
      setInterimTranscript('');
      setVoiceErrorMessage(null);
      return speechSynthesisService.createStreamingSpeechSession({
        language: lang,
        rate: settings.speechSpeed,
        isThanglish: options?.isThanglish,
        callbacks: {
          onStart: () => {
            setIsSpeechPlaying(true);
            setIsSpeechPaused(false);
            setVoiceState('speaking');
            options?.onStarted?.();
          },
          onPause: () => {
            setIsSpeechPaused(true);
            setVoiceState('paused');
          },
          onResume: () => {
            setIsSpeechPaused(false);
            setVoiceState('speaking');
          },
          onEnd: () => {
            setIsSpeechPlaying(false);
            setIsSpeechPaused(false);
            setVoiceState((prev) => (prev === 'speaking' || prev === 'paused' ? 'idle' : prev));
            options?.onFinished?.();
          },
          onError: (msg) => {
            setIsSpeechPlaying(false);
            setIsSpeechPaused(false);
            setVoiceState('error');
            setVoiceErrorMessage(msg);
            showToast(msg);
          },
        },
      });
    },
    [settings.language, settings.speechSpeed, showToast]
  );

  const stopSpeaking = useCallback(() => {
    speechSynthesisService.stop();
    setIsSpeechPlaying(false);
    setIsSpeechPaused(false);
    setVoiceState((prev) => (prev === 'speaking' || prev === 'paused' ? 'stopped' : prev));
  }, []);

  const pauseSpeaking = useCallback(() => {
    if (speechSynthesisService.pause()) {
      setIsSpeechPaused(true);
      setVoiceState('paused');
    }
  }, []);

  const resumeSpeaking = useCallback(() => {
    if (speechSynthesisService.resume()) {
      setIsSpeechPaused(false);
      setVoiceState('speaking');
    }
  }, []);

  const repeatLastSpeech = useCallback(async () => {
    speechRecognitionService.cancel();
    setInterimTranscript('');
    setVoiceErrorMessage(null);
    await speechSynthesisService.repeat(
      {
        onStart: () => {
          setIsSpeechPlaying(true);
          setIsSpeechPaused(false);
          setVoiceState('speaking');
        },
        onPause: () => {
          setIsSpeechPaused(true);
          setVoiceState('paused');
        },
        onResume: () => {
          setIsSpeechPaused(false);
          setVoiceState('speaking');
        },
        onEnd: () => {
          setIsSpeechPlaying(false);
          setIsSpeechPaused(false);
          setVoiceState((prev) => (prev === 'speaking' || prev === 'paused' ? 'idle' : prev));
        },
        onError: (msg) => {
          setIsSpeechPlaying(false);
          setIsSpeechPaused(false);
          setVoiceState('error');
          setVoiceErrorMessage(msg);
          showToast(msg);
        },
      },
      settings.speechSpeed
    );
  }, [settings.speechSpeed, showToast]);

  const ensureLessonInLanguage = useCallback(
    async (lessonId: string, lang: LanguageCode, options?: { autoSpeak?: boolean }) => {
      const target = getLessonById(lessonId, customLessons);
      const existingChunk = target.content[lang];
      if (existingChunk) {
        if (options?.autoSpeak && settings.voiceOutputEnabled) {
          void speakText(
            `${existingChunk.title || target.title}. ${existingChunk.beginnerExplanation}`,
            lang
          );
        }
        return;
      }

      setLessonGenerating(true);
      setLessonGenerationError(null);
      try {
        const generated = await aiService.generateLesson({
          topic: target.title,
          subject: target.subject,
          language: lang,
          difficulty: target.difficulty,
          gradeLevel: settings.gradeLevel,
          existingLessonId: target.id,
        });

        const localizedChunk = generated.content[lang];
        if (!localizedChunk) return;

        const enrichedLesson: Lesson = {
          ...target,
          content: { ...target.content, [lang]: localizedChunk },
        };

        setCustomLessons((prev) => {
          const exists = prev.some((l) => l.id === target.id);
          if (exists) {
            return prev.map((l) =>
              l.id === target.id
                ? { ...l, content: { ...l.content, [lang]: localizedChunk } }
                : l
            );
          }
          return [enrichedLesson, ...prev];
        });

        if (loadedUidRef.current) {
          runCloudSync(userDataService.upsertCustomLesson(loadedUidRef.current, enrichedLesson));
        }

        if (options?.autoSpeak && settings.voiceOutputEnabled) {
          void speakText(
            `${localizedChunk.title || target.title}. ${localizedChunk.beginnerExplanation}`,
            lang
          );
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unable to translate this lesson right now.';
        setLessonGenerationError(msg);
        showToast(msg);
      } finally {
        setLessonGenerating(false);
      }
    },
    [customLessons, runCloudSync, settings.gradeLevel, settings.voiceOutputEnabled, showToast, speakText]
  );

  // Lesson operations
  const openLesson = useCallback(
    (lessonId: string, options?: { autoSpeak?: boolean }) => {
      const lesson = getLessonById(lessonId, customLessons);
      setActiveLessonId(lesson.id);
      setLessonGenerationError(null);
      setProgress((prev) => {
        const alreadyDone = prev.completedLessonIds.includes(lesson.id);
        const inProgress =
          alreadyDone || prev.inProgressLessonIds.includes(lesson.id)
            ? prev.inProgressLessonIds
            : [lesson.id, ...prev.inProgressLessonIds];
        const next: LearningProgressState = {
          ...prev,
          lastLessonId: lesson.id,
          inProgressLessonIds: inProgress,
        };
        if (loadedUidRef.current) {
          runCloudSync(userDataService.saveProgressSummary(loadedUidRef.current, next));
        }
        return next;
      });
      navigate('lesson');

      if (options?.autoSpeak && settings.voiceOutputEnabled) {
        const nativeLoc = lesson.content[settings.language];
        if (nativeLoc) {
          void speakText(
            `${nativeLoc.title || lesson.title}. ${nativeLoc.beginnerExplanation}`,
            settings.language
          );
        } else {
          // Translate first so Tamil/Hindi learners hear authentic localized speech instead of English
          void ensureLessonInLanguage(lesson.id, settings.language, { autoSpeak: true });
        }
      }
    },
    [
      customLessons,
      ensureLessonInLanguage,
      navigate,
      runCloudSync,
      settings.language,
      settings.voiceOutputEnabled,
      speakText,
    ]
  );

  const generateAndOpenLesson = useCallback(
    async (params: {
      topic: string;
      subject: SubjectCategory;
      difficulty?: DifficultyLevel;
      languageOverride?: LanguageCode;
      autoSpeak?: boolean;
    }) => {
      const lang = params.languageOverride ?? settings.language;
      if (params.languageOverride && params.languageOverride !== settings.language) {
        setLanguage(params.languageOverride);
      }

      navigate('lesson');
      setLessonGenerating(true);
      setLessonGenerationError(null);

      try {
        const generated = await aiService.generateLesson({
          topic: params.topic,
          subject: params.subject,
          language: lang,
          difficulty: params.difficulty ?? 'Beginner',
          gradeLevel: settings.gradeLevel,
        });

        setCustomLessons((prev) => [generated, ...prev.filter((l) => l.id !== generated.id)].slice(0, 15));
        setActiveLessonId(generated.id);
        if (loadedUidRef.current) {
          runCloudSync(userDataService.upsertCustomLesson(loadedUidRef.current, generated));
        }
        setProgress((prev) => {
          const next: LearningProgressState = {
            ...prev,
            lastLessonId: generated.id,
            inProgressLessonIds: [
              generated.id,
              ...prev.inProgressLessonIds.filter((id) => id !== generated.id),
            ],
            recentActivities: [
              {
                id: `act-${Date.now()}`,
                type: 'lesson' as const,
                title: `Started AI Lesson: ${generated.title}`,
                subject: generated.subject,
                timestamp: 'Just now',
                detail: `${generated.difficulty} · ${getLanguageOption(lang).name}`,
              },
              ...prev.recentActivities,
            ].slice(0, 15),
          };
          if (loadedUidRef.current) {
            runCloudSync(userDataService.saveProgressSummary(loadedUidRef.current, next));
          }
          return next;
        });

        if (params.autoSpeak && settings.voiceOutputEnabled) {
          const loc = generated.content[lang];
          if (loc) {
            void speakText(`${generated.title}. ${loc.beginnerExplanation}`, lang);
          }
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Could not generate lesson. Please try again.';
        setLessonGenerationError(msg);
        showToast(msg);
      } finally {
        setLessonGenerating(false);
      }
    },
    [
      navigate,
      runCloudSync,
      setLanguage,
      settings.gradeLevel,
      settings.language,
      settings.voiceOutputEnabled,
      showToast,
      speakText,
    ]
  );

  const openNextLesson = useCallback(() => {
    const idx = allLessons.findIndex((l) => l.id === activeLessonId);
    const next = allLessons[(idx + 1) % allLessons.length];
    openLesson(next.id);
  }, [activeLessonId, allLessons, openLesson]);

  const openPreviousLesson = useCallback(() => {
    const idx = allLessons.findIndex((l) => l.id === activeLessonId);
    const prevIdx = (idx - 1 + allLessons.length) % allLessons.length;
    openLesson(allLessons[prevIdx].id);
  }, [activeLessonId, allLessons, openLesson]);

  const openQuiz = useCallback(
    (quizId?: string) => {
      if (quizId) {
        setActiveQuiz(getStarterQuizById(quizId, settings.language));
      } else {
        setActiveQuiz((prev) =>
          isStarterQuizId(prev.id) ? getStarterQuizById(prev.id, settings.language) : prev
        );
      }
      navigate('quiz');
    },
    [navigate, settings.language]
  );

  const launchAiQuizForTopic = useCallback(
    (params: {
      topic: string;
      subject: SubjectCategory;
      difficulty?: DifficultyLevel;
      lessonId?: string;
      lessonSummary?: string;
    }) => {
      setQuizRequestDraft({
        topic: params.topic,
        subject: params.subject,
        difficulty: params.difficulty ?? 'Beginner',
        lessonId: params.lessonId,
        lessonSummary: params.lessonSummary,
        autoGenerate: true,
        nonce: Date.now(),
      });
      navigate('quiz');
    },
    [navigate]
  );

  const consumeQuizRequestDraft = useCallback(() => setQuizRequestDraft(null), []);
  const consumeLessonVoiceAction = useCallback(() => setPendingLessonVoiceAction(null), []);
  const consumeQuizVoiceAction = useCallback(() => setPendingQuizVoiceAction(null), []);

  const openExploreWithSubject = useCallback(
    (subject: SubjectCategory | 'All') => {
      setExploreSelectedSubject(subject);
      navigate('explore');
    },
    [navigate]
  );

  const askDoubtInTutor = useCallback(
    (topicPrompt: string, subject: SubjectCategory) => {
      setTutorSubject(subject);
      setPendingTutorPrompt({ prompt: topicPrompt, nonce: Date.now() });
      navigate('tutor');
    },
    [navigate]
  );

  const consumePendingTutorPrompt = useCallback(() => {
    const val = pendingTutorPrompt?.prompt ?? null;
    setPendingTutorPrompt(null);
    return val;
  }, [pendingTutorPrompt]);

  // Progress Mutations
  const logStudyMinutes = useCallback(
    (minutes: number) => {
      if (minutes <= 0) return;
      setProgress((prev) => {
        const updatedWeekly = prev.weeklyMinutes.map((d, i) =>
          i === prev.weeklyMinutes.length - 1 ? { ...d, minutes: d.minutes + minutes } : d
        );
        const next: LearningProgressState = {
          ...prev,
          todayMinutes: prev.todayMinutes + minutes,
          totalMinutes: prev.totalMinutes + minutes,
          weeklyMinutes: updatedWeekly,
        };
        if (loadedUidRef.current) {
          runCloudSync(userDataService.saveProgressSummary(loadedUidRef.current, next));
        }
        return next;
      });
    },
    [runCloudSync]
  );

  const markLessonComplete = useCallback(
    (lessonId: string) => {
      const lesson = getLessonById(lessonId, customLessons);
      setProgress((prev) => {
        if (prev.completedLessonIds.includes(lesson.id)) return prev;
        const newActivity: ActivityItem = {
          id: `act-${Date.now()}`,
          type: 'lesson',
          title: `Completed ${lesson.title}`,
          subject: lesson.subject,
          timestamp: 'Just now',
          detail: `${lesson.estimatedMinutes} min · ${lesson.topic}`,
        };
        const updatedWeekly = prev.weeklyMinutes.map((d, i) =>
          i === prev.weeklyMinutes.length - 1
            ? { ...d, minutes: d.minutes + lesson.estimatedMinutes }
            : d
        );
        const next: LearningProgressState = {
          ...prev,
          completedLessonIds: [...prev.completedLessonIds, lesson.id],
          inProgressLessonIds: prev.inProgressLessonIds.filter((id) => id !== lesson.id),
          todayMinutes: prev.todayMinutes + lesson.estimatedMinutes,
          totalMinutes: prev.totalMinutes + lesson.estimatedMinutes,
          dailyStreak: Math.max(1, prev.dailyStreak),
          weeklyMinutes: updatedWeekly,
          recentActivities: [newActivity, ...prev.recentActivities].slice(0, 15),
        };
        if (loadedUidRef.current) {
          runCloudSync(userDataService.saveProgressSummary(loadedUidRef.current, next));
        }
        return next;
      });
      showToast(`Marked "${lesson.title}" as completed.`);
    },
    [customLessons, runCloudSync, showToast]
  );

  const recordQuizResult = useCallback(
    (result: QuizResult) => {
      if (loadedUidRef.current) {
        runCloudSync(userDataService.addQuizResult(loadedUidRef.current, result));
      }
      setProgress((prev) => {
        const newActivity: ActivityItem = {
          id: `act-${Date.now()}`,
          type: 'quiz',
          title: `Completed ${result.quizTitle}`,
          subject: result.subject,
          timestamp: 'Just now',
          detail: `Scored ${result.score}/${result.total} (${result.percentage}%)`,
        };
        const updatedWeekly = prev.weeklyMinutes.map((d, i) =>
          i === prev.weeklyMinutes.length - 1 ? { ...d, minutes: d.minutes + 5 } : d
        );
        const next: LearningProgressState = {
          ...prev,
          quizResults: [result, ...prev.quizResults].slice(0, 20),
          todayMinutes: prev.todayMinutes + 5,
          totalMinutes: prev.totalMinutes + 5,
          dailyStreak: Math.max(1, prev.dailyStreak),
          weeklyMinutes: updatedWeekly,
          recentActivities: [newActivity, ...prev.recentActivities].slice(0, 15),
        };
        if (loadedUidRef.current) {
          runCloudSync(userDataService.saveProgressSummary(loadedUidRef.current, next));
        }
        return next;
      });
    },
    [runCloudSync]
  );

  const clearLearningHistory = useCallback(() => {
    setCustomLessons([]);
    setProgress({ ...FRESH_USER_PROGRESS });
    if (loadedUidRef.current) {
      runCloudSync(userDataService.clearUserLearningHistory(loadedUidRef.current));
    }
    showToast('Learning history cleared.');
  }, [runCloudSync, showToast]);

  const addTutorMessage = useCallback(
    (msg: TutorMessage, options?: { persist?: boolean }) => {
      setTutorMessages((prev) => [...prev, msg]);
      const shouldPersist = options?.persist ?? true;
      if (shouldPersist && loadedUidRef.current && !msg.error && msg.id !== 'msg-welcome' && msg.text.trim()) {
        runCloudSync(userDataService.addChatMessage(loadedUidRef.current, msg));
      }
    },
    [runCloudSync]
  );

  const updateTutorMessage = useCallback(
    (id: string, patch: Partial<TutorMessage>, options?: { persist?: boolean }) => {
      let finalizedMessage: TutorMessage | null = null;
      setTutorMessages((prev) =>
        prev.map((m) => {
          if (m.id !== id) return m;
          const updated: TutorMessage = { ...m, ...patch };
          finalizedMessage = updated;
          return updated;
        })
      );
      if (options?.persist && loadedUidRef.current && finalizedMessage) {
        const msgToSave = finalizedMessage as TutorMessage;
        if (!msgToSave.error && msgToSave.id !== 'msg-welcome' && msgToSave.text.trim()) {
          runCloudSync(userDataService.addChatMessage(loadedUidRef.current, msgToSave));
        }
      }
    },
    [runCloudSync]
  );

  const clearTutorConversation = useCallback(() => {
    speechRecognitionService.cancel();
    stopSpeaking();
    setInterimTranscript('');
    setVoiceErrorMessage(null);
    setTutorMessages([getInitialTutorWelcome(settings.language)]);
    if (loadedUidRef.current) {
      runCloudSync(userDataService.clearChatMessages(loadedUidRef.current));
    }
  }, [runCloudSync, settings.language, stopSpeaking]);

  const readProgressSummary = useCallback(async () => {
    const avg =
      progress.quizResults.length > 0
        ? Math.round(
            progress.quizResults.reduce((acc, q) => acc + q.percentage, 0) /
              progress.quizResults.length
          )
        : 0;
    const summaryText = formatSpokenProgress(settings.language, {
      lessons: progress.completedLessonIds.length,
      quizzes: progress.quizResults.length,
      avg,
      streak: progress.dailyStreak,
      minutes: progress.todayMinutes,
      goal: progress.dailyGoalMinutes,
    });
    showToast(summaryText);
    await speakText(summaryText, settings.language);
  }, [
    progress.completedLessonIds.length,
    progress.dailyGoalMinutes,
    progress.dailyStreak,
    progress.quizResults,
    progress.todayMinutes,
    settings.language,
    showToast,
    speakText,
  ]);

  const readCurrentPage = useCallback(async () => {
    const t = getTranslations(settings.language);
    if (currentPage === 'lesson') {
      setPendingLessonVoiceAction({ action: 'read-aloud', nonce: Date.now() });
      return;
    }
    if (currentPage === 'quiz') {
      setPendingQuizVoiceAction({ action: 'read-question', nonce: Date.now() });
      return;
    }
    if (currentPage === 'progress') {
      await readProgressSummary();
      return;
    }
    if (currentPage === 'tutor') {
      const lastAssistant = [...tutorMessages].reverse().find((m) => m.role === 'assistant');
      const textToRead = lastAssistant?.text || `${t.tutor.title}. ${t.tutor.subtitle}`;
      await speakText(textToRead, lastAssistant?.language ?? settings.language, {
        isThanglish: lastAssistant?.responseStyle === 'thanglish',
      });
      return;
    }

    const localizedLessonTitle =
      activeLesson.content[settings.language]?.title || activeLesson.title;
    const summary = formatPageSummaryForSpeech(currentPage, settings.language, localizedLessonTitle);
    await speakText(summary, settings.language);
  }, [
    activeLesson.content,
    activeLesson.title,
    currentPage,
    readProgressSummary,
    settings.language,
    speakText,
    tutorMessages,
  ]);

  // Shared App Command Executor (used by BOTH Global Voice Drawer and AI Tutor Chat)
  const executeAppCommand = useCallback(
    async (
      rawAction: VoiceCommandAction,
      options?: { keepDrawerOpen?: boolean; speakConfirmation?: boolean }
    ) => {
      const action = normalizeVoiceAction(rawAction, '');
      const confirmationLang = action.language ?? settings.language;
      const confirmationText = localizeVoiceActionConfirmation(action, confirmationLang);

      setVoiceState('responding');
      setLastVoiceResponse(confirmationText);

      let shouldAutoSpeakConfirmation = Boolean(options?.speakConfirmation);

      switch (action.type) {
        case 'STOP_SPEAKING':
          stopSpeaking();
          setVoiceState('stopped');
          shouldAutoSpeakConfirmation = false;
          break;

        case 'PAUSE_SPEAKING':
          pauseSpeaking();
          shouldAutoSpeakConfirmation = false;
          break;

        case 'RESUME_SPEAKING':
          resumeSpeaking();
          shouldAutoSpeakConfirmation = false;
          break;

        case 'REPEAT_EXPLANATION':
          shouldAutoSpeakConfirmation = false;
          await repeatLastSpeech();
          break;

        case 'NAVIGATE':
          if (action.subject) setExploreSelectedSubject(action.subject);
          if (action.targetPage) navigate(action.targetPage);
          shouldAutoSpeakConfirmation = settings.accessibilityMode || Boolean(options?.speakConfirmation);
          break;

        case 'GO_BACK':
          goBack();
          shouldAutoSpeakConfirmation = settings.accessibilityMode || Boolean(options?.speakConfirmation);
          break;

        case 'OPEN_LESSON':
          if (action.language) setLanguage(action.language);
          if (action.lessonId) {
            openLesson(action.lessonId, { autoSpeak: true });
          }
          shouldAutoSpeakConfirmation = false;
          break;

        case 'GENERATE_LESSON':
          shouldAutoSpeakConfirmation = false;
          await generateAndOpenLesson({
            topic: action.topic || 'General Topic',
            subject: action.subject || 'Science',
            languageOverride: action.language,
            autoSpeak: true,
          });
          break;

        case 'NEXT_LESSON':
          openNextLesson();
          shouldAutoSpeakConfirmation = settings.accessibilityMode;
          break;

        case 'PREVIOUS_LESSON':
          openPreviousLesson();
          shouldAutoSpeakConfirmation = settings.accessibilityMode;
          break;

        case 'LESSON_ACTION':
          shouldAutoSpeakConfirmation = false;
          if (action.lessonAction) {
            if (currentPage !== 'lesson') navigate('lesson');
            setPendingLessonVoiceAction({ action: action.lessonAction, nonce: Date.now() });
          }
          break;

        case 'START_QUIZ': {
          const isContextual = action.topic === '__CONTEXT__';
          if (isContextual) {
            const recentTopic = extractRecentTutorTopic(tutorMessages);
            if (recentTopic) {
              launchAiQuizForTopic({
                topic: recentTopic.topic,
                subject: action.subject || recentTopic.subject,
              });
            } else {
              const loc = activeLesson.content[settings.language] ?? activeLesson.content.en;
              launchAiQuizForTopic({
                topic: activeLesson.title,
                subject: activeLesson.subject,
                difficulty: activeLesson.difficulty,
                lessonId: activeLesson.id,
                lessonSummary: loc?.summary,
              });
            }
          } else if (action.topic) {
            launchAiQuizForTopic({
              topic: action.topic,
              subject: action.subject || activeLesson.subject,
            });
          } else if (currentPage === 'lesson') {
            const loc = activeLesson.content[settings.language] ?? activeLesson.content.en;
            launchAiQuizForTopic({
              topic: activeLesson.title,
              subject: activeLesson.subject,
              difficulty: activeLesson.difficulty,
              lessonId: activeLesson.id,
              lessonSummary: loc?.summary,
            });
          } else {
            openQuiz(action.quizId);
          }
          shouldAutoSpeakConfirmation = settings.accessibilityMode || Boolean(options?.speakConfirmation);
          break;
        }

        case 'QUIZ_ACTION':
          shouldAutoSpeakConfirmation = false;
          if (action.quizAction) {
            setPendingQuizVoiceAction({ action: action.quizAction, nonce: Date.now() });
          }
          break;

        case 'SET_LANGUAGE':
          if (action.language) {
            setLanguage(action.language);
            shouldAutoSpeakConfirmation = settings.voiceOutputEnabled;
          }
          break;

        case 'OPEN_LANGUAGE_PICKER':
          setLanguagePickerOpen(true);
          shouldAutoSpeakConfirmation = settings.accessibilityMode || Boolean(options?.speakConfirmation);
          break;

        case 'READ_PAGE':
          shouldAutoSpeakConfirmation = false;
          await readCurrentPage();
          break;

        case 'HELP': {
          shouldAutoSpeakConfirmation = false;
          const helpMsg = getTranslations(settings.language).voice.helpSpeech;
          setLastVoiceResponse(helpMsg);
          showToast(helpMsg);
          await speakText(helpMsg, settings.language);
          break;
        }

        case 'PROGRESS_SUMMARY':
          shouldAutoSpeakConfirmation = false;
          await readProgressSummary();
          break;

        case 'ADJUST_SPEECH_SPEED': {
          const delta = action.speedDelta ?? 0.25;
          const nextSpeed = Math.min(1.5, Math.max(0.75, Number((settings.speechSpeed + delta).toFixed(2))));
          updateSettings({ speechSpeed: nextSpeed });
          showToast(`Speech speed set to ${nextSpeed.toFixed(2)}x.`);
          shouldAutoSpeakConfirmation = settings.voiceOutputEnabled;
          break;
        }

        case 'TOGGLE_ACCESSIBILITY': {
          const enable = action.accessibilityEnabled ?? true;
          toggleAccessibilityMode(enable);
          shouldAutoSpeakConfirmation = settings.voiceOutputEnabled || enable;
          break;
        }

        case 'TOGGLE_TEXT_SIZE':
          updateSettings({ largeText: action.largeTextEnabled ?? true });
          shouldAutoSpeakConfirmation = settings.accessibilityMode || Boolean(options?.speakConfirmation);
          break;

        case 'TOGGLE_VOICE_OUTPUT': {
          const enabled = action.voiceOutputEnabled ?? true;
          updateSettings({ voiceOutputEnabled: enabled });
          if (!enabled) {
            stopSpeaking();
            shouldAutoSpeakConfirmation = false;
          }
          break;
        }

        case 'SEARCH_TOPIC':
          setExploreSelectedSubject('All');
          setExploreSearchQuery(action.topic || '');
          navigate('explore');
          shouldAutoSpeakConfirmation = settings.accessibilityMode;
          break;

        case 'ASK_TUTOR':
          shouldAutoSpeakConfirmation = false;
          if (action.tutorPrompt) {
            askDoubtInTutor(action.tutorPrompt, action.subject || tutorSubject);
          } else {
            navigate('tutor');
          }
          break;

        case 'SIGN_OUT':
          shouldAutoSpeakConfirmation = false;
          await signOutAccount();
          return;

        case 'CLARIFY':
          shouldAutoSpeakConfirmation = settings.voiceOutputEnabled;
          break;
      }

      if (action.type !== 'HELP' && action.type !== 'PROGRESS_SUMMARY') {
        showToast(confirmationText);
      }

      const preservesPlaybackState =
        action.type === 'STOP_SPEAKING' ||
        action.type === 'PAUSE_SPEAKING' ||
        action.type === 'RESUME_SPEAKING' ||
        action.type === 'REPEAT_EXPLANATION' ||
        action.type === 'READ_PAGE' ||
        action.type === 'HELP' ||
        action.type === 'PROGRESS_SUMMARY' ||
        action.type === 'OPEN_LESSON' ||
        action.type === 'GENERATE_LESSON' ||
        action.type === 'LESSON_ACTION' ||
        action.type === 'QUIZ_ACTION';

      if (shouldAutoSpeakConfirmation) {
        await speakText(confirmationText, action.language ?? settings.language);
      } else if (!preservesPlaybackState) {
        setVoiceState((prev) =>
          prev === 'speaking' || prev === 'paused' || prev === 'stopped' ? prev : 'idle'
        );
      }

      if (!options?.keepDrawerOpen && action.type !== 'CLARIFY') {
        setVoiceDrawerOpen(false);
      }
    },
    [
      activeLesson,
      askDoubtInTutor,
      currentPage,
      generateAndOpenLesson,
      goBack,
      launchAiQuizForTopic,
      navigate,
      openLesson,
      openNextLesson,
      openPreviousLesson,
      openQuiz,
      pauseSpeaking,
      readCurrentPage,
      readProgressSummary,
      repeatLastSpeech,
      resumeSpeaking,
      setLanguage,
      settings.accessibilityMode,
      settings.language,
      settings.speechSpeed,
      settings.voiceOutputEnabled,
      showToast,
      signOutAccount,
      speakText,
      stopSpeaking,
      toggleAccessibilityMode,
      tutorMessages,
      tutorSubject,
      updateSettings,
    ]
  );

  // Global Voice Command Execution Pipeline
  const submitVoiceTranscript = useCallback(
    async (transcript: string, options?: { keepDrawerOpen?: boolean }) => {
      const clean = transcript.trim();
      if (!clean || submittingVoiceRef.current) return;

      // Prevent accidental duplicate command execution within 1.5s
      const now = Date.now();
      if (
        lastSubmittedRef.current.text.toLowerCase() === clean.toLowerCase() &&
        now - lastSubmittedRef.current.at < 1500
      ) {
        return;
      }
      lastSubmittedRef.current = { text: clean, at: now };

      submittingVoiceRef.current = true;
      setVoiceErrorMessage(null);
      setInterimTranscript('');
      setDraftTranscript('');
      setLastTranscript(clean);
      setVoiceState('processing');

      if (intentAbortRef.current) {
        intentAbortRef.current.abort();
      }
      const abortController = new AbortController();
      intentAbortRef.current = abortController;

      try {
        const resolved = await resolveVoiceIntent({
          transcript: clean,
          currentPage,
          language: settings.language,
          customLessons,
          recentContext: buildRecentTutorContext(tutorMessages),
          signal: abortController.signal,
        });

        const safeAction = normalizeVoiceAction(resolved, clean);
        await executeAppCommand(safeAction, options);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Could not process your voice command. Please try again.';
        setVoiceState('error');
        setVoiceErrorMessage(msg);
        showToast(msg);
      } finally {
        submittingVoiceRef.current = false;
        intentAbortRef.current = null;
      }
    },
    [currentPage, customLessons, executeAppCommand, settings.language, showToast, tutorMessages]
  );

  // Real Microphone Listening Starter
  const startVoiceListening = useCallback(
    (onDirectTranscript?: (text: string) => void) => {
      // Unlock browser Web Audio / HTMLAudioElement synchronously inside user gesture
      speechSynthesisService.primeAudioPlayback();
      // Stop any active TTS playback before opening mic so speaker doesn't feed into mic
      speechSynthesisService.stop();
      setIsSpeechPlaying(false);
      setIsSpeechPaused(false);
      setVoiceErrorMessage(null);
      setInterimTranscript('');

      void speechRecognitionService.start(settings.language, {
        onListeningStart: () => {
          setVoiceState('listening');
        },
        onSpeechDetected: () => {
          setVoiceState('speech-detected');
        },
        onInterimTranscript: (text) => {
          setInterimTranscript(text);
        },
        onTranscribing: () => {
          setVoiceState('transcribing');
        },
        onFinalTranscript: (finalText) => {
          setInterimTranscript('');
          if (onDirectTranscript) {
            setLastTranscript(finalText);
            setVoiceState('idle');
            onDirectTranscript(finalText);
            return;
          }
          if (settings.reviewTranscriptBeforeSend) {
            setDraftTranscript(finalText);
            setLastTranscript(finalText);
            setVoiceState('idle');
          } else {
            void submitVoiceTranscript(finalText);
          }
        },
        onError: (friendlyMessage) => {
          setInterimTranscript('');
          setVoiceState('error');
          setVoiceErrorMessage(friendlyMessage);
        },
        onStopped: () => {
          setInterimTranscript('');
          setVoiceState('stopped');
        },
      });
    },
    [settings.language, settings.reviewTranscriptBeforeSend, submitVoiceTranscript]
  );

  const stopVoiceListening = useCallback(() => {
    speechRecognitionService.stop();
  }, []);

  const cancelVoiceInteraction = useCallback(() => {
    speechRecognitionService.cancel();
    if (intentAbortRef.current) {
      intentAbortRef.current.abort();
      intentAbortRef.current = null;
    }
    submittingVoiceRef.current = false;
    setInterimTranscript('');
    setDraftTranscript('');
    setVoiceState('stopped');
  }, []);

  const openVoiceDrawer = useCallback(() => {
    setVoiceDrawerOpen(true);
  }, []);

  const closeVoiceDrawer = useCallback(() => {
    speechRecognitionService.cancel();
    setVoiceDrawerOpen(false);
    setInterimTranscript('');
    setVoiceState((prev) => (prev === 'speaking' ? 'speaking' : 'idle'));
  }, []);

  const resetVoiceSession = useCallback(() => {
    speechRecognitionService.cancel();
    stopSpeaking();
    setVoiceState('idle');
    setInterimTranscript('');
    setDraftTranscript('');
    setLastTranscript('');
    setLastVoiceResponse('');
    setVoiceErrorMessage(null);
  }, [stopSpeaking]);

  return (
    <AppContext.Provider
      value={{
        aiConfigured,
        speechInputBackend,
        currentPage,
        history,
        canGoBack: history.length > 1,
        navigate,
        goBack,
        allLessons,
        customLessons,
        activeLessonId,
        activeLesson,
        lessonGenerating,
        lessonGenerationError,
        openLesson,
        generateAndOpenLesson,
        ensureLessonInLanguage,
        openNextLesson,
        openPreviousLesson,
        pendingLessonVoiceAction,
        consumeLessonVoiceAction,
        activeQuiz,
        setActiveQuiz,
        quizRequestDraft,
        consumeQuizRequestDraft,
        openQuiz,
        launchAiQuizForTopic,
        pendingQuizVoiceAction,
        consumeQuizVoiceAction,
        exploreSelectedSubject,
        setExploreSelectedSubject,
        exploreSearchQuery,
        setExploreSearchQuery,
        openExploreWithSubject,
        userDataLoading:
          userDataLoading || (account !== null && loadedUid !== account.uid && !userDataError),
        userDataError,
        retryLoadUserData,
        completeProfileSetup,
        signOutAccount,
        settings,
        updateSettings,
        setLanguage,
        languagePickerOpen,
        openLanguagePicker,
        closeLanguagePicker,
        completeOnboarding,
        toggleAccessibilityMode,
        progress,
        markLessonComplete,
        recordQuizResult,
        logStudyMinutes,
        clearLearningHistory,
        readProgressSummary,
        readCurrentPage,
        tutorMessages,
        tutorSubject,
        setTutorSubject,
        pendingTutorPrompt,
        consumePendingTutorPrompt,
        askDoubtInTutor,
        addTutorMessage,
        updateTutorMessage,
        clearTutorConversation,
        voiceState,
        voiceDrawerOpen,
        openVoiceDrawer,
        closeVoiceDrawer,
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
        executeAppCommand,
        submitVoiceTranscript,
        speakText,
        createStreamingSpeechSession,
        stopSpeaking,
        pauseSpeaking,
        resumeSpeaking,
        repeatLastSpeech,
        resetVoiceSession,
        toastMessage,
        showToast,
        srAnnouncement,
        announce,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
