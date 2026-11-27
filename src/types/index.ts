import type { ConversationStyle, LanguageCode } from '../../shared/languages';

export type { ConversationStyle, LanguageCode };


export type PageId =
  | 'onboarding'
  | 'dashboard'
  | 'tutor'
  | 'explore'
  | 'lesson'
  | 'quiz'
  | 'progress'
  | 'settings'
  | 'accessibility';

export type VoiceAssistantState =
  | 'idle'
  | 'listening'
  | 'speech-detected'
  | 'transcribing'
  | 'processing'
  | 'responding'
  | 'speaking'
  | 'paused'
  | 'stopped'
  | 'error';

export type SubjectCategory =
  | 'Mathematics'
  | 'Science'
  | 'Physics'
  | 'Chemistry'
  | 'Biology'
  | 'Computer Science'
  | 'English'
  | 'General Knowledge';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface KeyTerm {
  term: string;
  definition: string;
}

export interface LocalizedLessonContent {
  title?: string;
  summary: string;
  beginnerExplanation: string;
  explanation: string[];
  stepByStep: string[];
  realWorldExampleTitle: string;
  realWorldExample: string;
  keyPoints: string[];
  keyTerms: KeyTerm[];
  practiceQuestions: string[];
  followUpSuggestions: string[];
}

export interface Lesson {
  id: string;
  title: string;
  subject: SubjectCategory;
  topic: string;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  image?: string;
  objectives: string[];
  quizId: string;
  recommended?: boolean;
  isAiGenerated?: boolean;
  content: Partial<Record<LanguageCode, LocalizedLessonContent>>;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: {
    label: 'A' | 'B' | 'C' | 'D';
    text: string;
  }[];
  correctLabel: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  voiceHint: string;
}

export interface Quiz {
  id: string;
  title: string;
  subject: SubjectCategory;
  topic: string;
  difficulty: DifficultyLevel;
  lessonId?: string;
  language: LanguageCode;
  estimatedMinutes: number;
  isAiGenerated?: boolean;
  questions: QuizQuestion[];
}

export interface QuizResult {
  quizId: string;
  quizTitle: string;
  subject: SubjectCategory;
  score: number;
  incorrectCount: number;
  total: number;
  percentage: number;
  completedAt: string;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language: LanguageCode;
  responseStyle?: ConversationStyle;
  subject?: SubjectCategory;
  timestamp: string;
  inputMethod?: 'text' | 'voice' | 'suggestion';
  error?: boolean;
}

export interface ActivityItem {
  id: string;
  type: 'lesson' | 'quiz' | 'tutor';
  title: string;
  subject: SubjectCategory;
  timestamp: string;
  detail: string;
}

export interface AuthenticatedAccountProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  emailVerified: boolean;
}

export interface UserSettings {
  learnerName: string;
  gradeLevel: string;
  language: LanguageCode;
  conversationStyle?: ConversationStyle;
  targetLearningLanguage?: LanguageCode | null;
  learningGoals: string[];
  interests: string[];
  speechSpeed: number;
  voiceOutputEnabled: boolean;
  autoListenEnabled: boolean;
  reviewTranscriptBeforeSend: boolean;
  accessibilityMode: boolean;
  highContrast: boolean;
  largeText: boolean;
  theme: 'light' | 'dark';
  profileCompleted: boolean;
  onboardingCompleted: boolean;
}

export interface LearningProgressState {
  completedLessonIds: string[];
  inProgressLessonIds: string[];
  lastLessonId: string;
  quizResults: QuizResult[];
  dailyStreak: number;
  todayMinutes: number;
  dailyGoalMinutes: number;
  totalMinutes: number;
  weeklyMinutes: { day: string; minutes: number }[];
  recentActivities: ActivityItem[];
}

export type LessonVoiceAction =
  | 'simplify'
  | 'explain-differently'
  | 'more-examples'
  | 'summarize'
  | 'read-aloud'
  | 'ask-doubt'
  | 'mark-complete';

export type QuizVoiceAction =
  | 'select-A'
  | 'select-B'
  | 'select-C'
  | 'select-D'
  | 'submit'
  | 'next'
  | 'previous'
  | 'read-question'
  | 'repeat-question'
  | 'review-mistakes'
  | 'retry'
  | 'exit'
  | 'show-score';

export type VoiceCommandType =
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
  | 'SIGN_OUT'
  | 'CLARIFY';

export interface VoiceCommandAction {
  type: VoiceCommandType;
  targetPage?: PageId;
  lessonId?: string;
  topic?: string;
  subject?: SubjectCategory;
  quizId?: string;
  language?: LanguageCode;
  requestedUnsupportedLanguage?: string;
  lessonAction?: LessonVoiceAction;
  quizAction?: QuizVoiceAction;
  speedDelta?: number;
  largeTextEnabled?: boolean;
  voiceOutputEnabled?: boolean;
  accessibilityEnabled?: boolean;
  tutorPrompt?: string;
  confirmationText: string;
}
