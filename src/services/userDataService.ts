import {
  DocumentReference,
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { normalizeLanguageCode } from '../data/languages';
import { LESSONS } from '../data/lessons';
import {
  ActivityItem,
  AuthenticatedAccountProfile,
  LearningProgressState,
  Lesson,
  QuizResult,
  SubjectCategory,
  TutorMessage,
  UserSettings,
} from '../types';
import { OperationType, db, handleFirestoreError } from './firebase';

export const FRESH_USER_PROGRESS: LearningProgressState = {
  completedLessonIds: [],
  inProgressLessonIds: [],
  lastLessonId: LESSONS[0].id,
  quizResults: [],
  dailyStreak: 0,
  todayMinutes: 0,
  dailyGoalMinutes: 30,
  totalMinutes: 0,
  weeklyMinutes: [
    { day: 'Mon', minutes: 0 },
    { day: 'Tue', minutes: 0 },
    { day: 'Wed', minutes: 0 },
    { day: 'Thu', minutes: 0 },
    { day: 'Fri', minutes: 0 },
    { day: 'Sat', minutes: 0 },
    { day: 'Sun', minutes: 0 },
  ],
  recentActivities: [],
};

export function createDefaultUserSettings(account?: AuthenticatedAccountProfile | null): UserSettings {
  return {
    learnerName: (account?.displayName || 'Learner').trim().slice(0, 80) || 'Learner',
    gradeLevel: 'Class 10 · CBSE / State Board',
    language: 'en',
    conversationStyle: 'auto',
    targetLearningLanguage: null,
    learningGoals: [],
    interests: [],
    speechSpeed: 1.0,
    voiceOutputEnabled: true,
    autoListenEnabled: false,
    reviewTranscriptBeforeSend: false,
    accessibilityMode: false,
    highContrast: false,
    largeText: false,
    theme: 'light',
    profileCompleted: false,
    onboardingCompleted: false,
  };
}

export function sanitizeDocId(raw: string, fallbackPrefix = 'doc'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

function assertValidUid(uid: string): string {
  const trimmed = uid.trim();
  if (!trimmed || trimmed.length > 128 || !/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    throw new Error('Invalid authenticated user identifier.');
  }
  return trimmed;
}

async function deleteRefsInChunks(refs: DocumentReference[], chunkSize = 400): Promise<void> {
  for (let i = 0; i < refs.length; i += chunkSize) {
    const batch = writeBatch(db);
    refs.slice(i, i + chunkSize).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.min(max, Math.max(min, num));
}

function clampSpeed(value: unknown): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? value : 1.0;
  return Math.min(1.5, Math.max(0.75, Number(num.toFixed(2))));
}

function sanitizeStringList(list: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(list)) return [];
  return Array.from(
    new Set(
      list
        .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
        .map((v) => v.trim().slice(0, maxLen))
    )
  ).slice(0, maxItems);
}

function getCreatedAtMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'seconds' in val && typeof (val as { seconds: unknown }).seconds === 'number') {
    return (val as { seconds: number }).seconds * 1000;
  }
  return 0;
}

export interface LoadedUserBundle {
  exists: boolean;
  settings: UserSettings;
  progress: LearningProgressState;
  customLessons: Lesson[];
  tutorMessages: TutorMessage[];
}

function parseSettingsFromDoc(
  data: Record<string, unknown>,
  account: AuthenticatedAccountProfile
): UserSettings {
  const defaults = createDefaultUserSettings(account);
  return {
    learnerName:
      typeof data.learnerName === 'string' && data.learnerName.trim()
        ? data.learnerName.trim().slice(0, 80)
        : defaults.learnerName,
    gradeLevel:
      typeof data.gradeLevel === 'string' && data.gradeLevel.trim()
        ? data.gradeLevel.trim().slice(0, 100)
        : defaults.gradeLevel,
    language: normalizeLanguageCode(data.language),
    conversationStyle: data.conversationStyle === 'thanglish' ? 'thanglish' : 'auto',
    targetLearningLanguage:
      typeof data.targetLearningLanguage === 'string' && data.targetLearningLanguage.trim()
        ? normalizeLanguageCode(data.targetLearningLanguage)
        : null,
    learningGoals: sanitizeStringList(data.learningGoals, 10, 80),
    interests: sanitizeStringList(data.interests, 12, 60),
    speechSpeed: clampSpeed(data.speechSpeed),
    voiceOutputEnabled:
      typeof data.voiceOutputEnabled === 'boolean'
        ? data.voiceOutputEnabled
        : defaults.voiceOutputEnabled,
    autoListenEnabled:
      typeof data.autoListenEnabled === 'boolean'
        ? data.autoListenEnabled
        : defaults.autoListenEnabled,
    reviewTranscriptBeforeSend:
      typeof data.reviewTranscriptBeforeSend === 'boolean'
        ? data.reviewTranscriptBeforeSend
        : defaults.reviewTranscriptBeforeSend,
    accessibilityMode:
      typeof data.accessibilityMode === 'boolean'
        ? data.accessibilityMode
        : defaults.accessibilityMode,
    highContrast:
      typeof data.highContrast === 'boolean' ? data.highContrast : defaults.highContrast,
    largeText: typeof data.largeText === 'boolean' ? data.largeText : defaults.largeText,
    theme: data.theme === 'dark' ? 'dark' : 'light',
    profileCompleted: typeof data.profileCompleted === 'boolean' ? data.profileCompleted : false,
    onboardingCompleted:
      typeof data.onboardingCompleted === 'boolean' ? data.onboardingCompleted : false,
  };
}

function parseProgressFromDoc(
  data: Record<string, unknown> | null,
  quizResults: QuizResult[]
): LearningProgressState {
  if (!data) {
    return { ...FRESH_USER_PROGRESS, quizResults };
  }
  const rawWeekly = data.weeklyMinutes;
  const weeklyMinutes =
    Array.isArray(rawWeekly) && rawWeekly.length === 7
      ? rawWeekly.map((item, idx) => {
          const fallbackDay = FRESH_USER_PROGRESS.weeklyMinutes[idx].day;
          const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
          return {
            day: typeof obj.day === 'string' ? obj.day.slice(0, 12) : fallbackDay,
            minutes: clampInt(obj.minutes, 0, 1440, 0),
          };
        })
      : FRESH_USER_PROGRESS.weeklyMinutes;

  const recentActivities: ActivityItem[] = Array.isArray(data.recentActivities)
    ? data.recentActivities
        .filter((a): a is ActivityItem => Boolean(a && typeof a === 'object'))
        .slice(0, 20)
    : [];

  return {
    completedLessonIds: sanitizeStringList(data.completedLessonIds, 100, 128),
    inProgressLessonIds: sanitizeStringList(data.inProgressLessonIds, 100, 128),
    lastLessonId:
      typeof data.lastLessonId === 'string' && data.lastLessonId.trim()
        ? data.lastLessonId.trim().slice(0, 128)
        : LESSONS[0].id,
    quizResults,
    dailyStreak: clampInt(data.dailyStreak, 0, 10000, 0),
    todayMinutes: clampInt(data.todayMinutes, 0, 1440, 0),
    dailyGoalMinutes: clampInt(data.dailyGoalMinutes, 5, 600, 30),
    totalMinutes: clampInt(data.totalMinutes, 0, 1000000, 0),
    weeklyMinutes,
    recentActivities,
  };
}

export const userDataService = {
  /**
   * Loads the full user-isolated bundle for `account.uid`.
   * If this is a brand-new user, provisions their root `/users/{uid}` and
   * `/users/{uid}/progress/summary` documents with `profileCompleted: false`
   * so the First-Time Profile Setup flow opens cleanly.
   */
  async loadOrInitializeUserBundle(account: AuthenticatedAccountProfile): Promise<LoadedUserBundle> {
    const uid = assertValidUid(account.uid);
    const userPath = `users/${uid}`;
    const userRef = doc(db, 'users', uid);
    const progressPath = `users/${uid}/progress/summary`;
    const progressRef = doc(db, 'users', uid, 'progress', 'summary');

    let userSnap;
    try {
      userSnap = await getDoc(userRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }

    if (!userSnap.exists()) {
      const defaults = createDefaultUserSettings(account);
      try {
        await setDoc(userRef, {
          uid,
          email: account.email.slice(0, 254),
          photoURL: account.photoURL ? account.photoURL.slice(0, 500) : null,
          learnerName: defaults.learnerName,
          gradeLevel: defaults.gradeLevel,
          language: defaults.language,
          conversationStyle: defaults.conversationStyle ?? 'auto',
          targetLearningLanguage: defaults.targetLearningLanguage ?? null,
          learningGoals: defaults.learningGoals,
          interests: defaults.interests,
          speechSpeed: defaults.speechSpeed,
          voiceOutputEnabled: defaults.voiceOutputEnabled,
          autoListenEnabled: defaults.autoListenEnabled,
          reviewTranscriptBeforeSend: defaults.reviewTranscriptBeforeSend,
          accessibilityMode: defaults.accessibilityMode,
          highContrast: defaults.highContrast,
          largeText: defaults.largeText,
          theme: defaults.theme,
          profileCompleted: false,
          onboardingCompleted: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, userPath);
      }

      try {
        await setDoc(progressRef, {
          uid,
          completedLessonIds: [],
          inProgressLessonIds: [],
          lastLessonId: LESSONS[0].id,
          dailyStreak: 0,
          todayMinutes: 0,
          dailyGoalMinutes: 30,
          totalMinutes: 0,
          weeklyMinutes: FRESH_USER_PROGRESS.weeklyMinutes,
          recentActivities: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, progressPath);
      }

      return {
        exists: false,
        settings: defaults,
        progress: { ...FRESH_USER_PROGRESS },
        customLessons: [],
        tutorMessages: [],
      };
    }

    const userData = userSnap.data() as Record<string, unknown>;
    const settings = parseSettingsFromDoc(userData, account);

    // Fetch subcollections in parallel with strict `where('uid', '==', uid)` matching firestore.rules
    const quizPath = `users/${uid}/quizResults`;
    const lessonPath = `users/${uid}/customLessons`;
    const chatPath = `users/${uid}/chatMessages`;

    const [progressSnap, quizSnap, lessonSnap, chatSnap] = await Promise.all([
      getDoc(progressRef).catch((err) => handleFirestoreError(err, OperationType.GET, progressPath)),
      getDocs(query(collection(db, 'users', uid, 'quizResults'), where('uid', '==', uid))).catch(
        (err) => handleFirestoreError(err, OperationType.LIST, quizPath)
      ),
      getDocs(query(collection(db, 'users', uid, 'customLessons'), where('uid', '==', uid))).catch(
        (err) => handleFirestoreError(err, OperationType.LIST, lessonPath)
      ),
      getDocs(query(collection(db, 'users', uid, 'chatMessages'), where('uid', '==', uid))).catch(
        (err) => handleFirestoreError(err, OperationType.LIST, chatPath)
      ),
    ]);

    const quizResults: QuizResult[] = quizSnap.docs
      .map((d) => ({ data: d.data() as Record<string, unknown> }))
      .sort((a, b) => getCreatedAtMillis(b.data.createdAt) - getCreatedAtMillis(a.data.createdAt))
      .slice(0, 25)
      .map(({ data }) => ({
        quizId: String(data.quizId ?? ''),
        quizTitle: String(data.quizTitle ?? 'Quiz'),
        subject: (data.subject as SubjectCategory) || 'Science',
        score: clampInt(data.score, 0, 200, 0),
        incorrectCount: clampInt(data.incorrectCount, 0, 200, 0),
        total: clampInt(data.total, 1, 200, 1),
        percentage: clampInt(data.percentage, 0, 100, 0),
        completedAt: String(data.completedAt ?? 'Recently'),
      }));

    const customLessons: Lesson[] = lessonSnap.docs
      .map((d) => ({ data: d.data() as Record<string, unknown> }))
      .sort((a, b) => getCreatedAtMillis(b.data.updatedAt) - getCreatedAtMillis(a.data.updatedAt))
      .slice(0, 20)
      .map(({ data }): Lesson => ({
        id: String(data.id ?? ''),
        title: String(data.title ?? 'Lesson'),
        subject: (data.subject as SubjectCategory) || 'Science',
        topic: String(data.topic ?? ''),
        difficulty:
          data.difficulty === 'Intermediate'
            ? 'Intermediate'
            : data.difficulty === 'Advanced'
            ? 'Advanced'
            : 'Beginner',
        estimatedMinutes: clampInt(data.estimatedMinutes, 1, 120, 10),
        objectives: sanitizeStringList(data.objectives, 10, 200),
        quizId: String(data.quizId ?? ''),
        isAiGenerated: typeof data.isAiGenerated === 'boolean' ? data.isAiGenerated : true,
        recommended: typeof data.recommended === 'boolean' ? data.recommended : false,
        image: typeof data.image === 'string' ? data.image : undefined,
        content: (data.content && typeof data.content === 'object' ? data.content : {}) as Lesson['content'],
      }))
      .filter((l) => l.id && Object.keys(l.content).length > 0);

    const tutorMessages: TutorMessage[] = chatSnap.docs
      .map((d) => ({ data: d.data() as Record<string, unknown> }))
      .sort((a, b) => getCreatedAtMillis(a.data.createdAt) - getCreatedAtMillis(b.data.createdAt))
      .slice(-40)
      .map(({ data }): TutorMessage => ({
        id: String(data.id ?? ''),
        role: data.role === 'user' ? 'user' : 'assistant',
        text: String(data.text ?? ''),
        language: normalizeLanguageCode(data.language),
        responseStyle: data.responseStyle === 'thanglish' ? 'thanglish' : 'auto',
        subject: typeof data.subject === 'string' ? (data.subject as SubjectCategory) : undefined,
        timestamp: String(data.timestamp ?? 'Recently'),
        inputMethod:
          data.inputMethod === 'voice'
            ? 'voice'
            : data.inputMethod === 'suggestion'
            ? 'suggestion'
            : 'text',
      }))
      .filter((m) => m.id && m.text);

    // Ensure progress/summary exists if a returning user somehow didn't have one
    if (!progressSnap.exists()) {
      try {
        await setDoc(progressRef, {
          uid,
          completedLessonIds: [],
          inProgressLessonIds: [],
          lastLessonId: LESSONS[0].id,
          dailyStreak: 0,
          todayMinutes: 0,
          dailyGoalMinutes: 30,
          totalMinutes: 0,
          weeklyMinutes: FRESH_USER_PROGRESS.weeklyMinutes,
          recentActivities: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, progressPath);
      }
    }

    const progress = parseProgressFromDoc(
      progressSnap.exists() ? (progressSnap.data() as Record<string, unknown>) : null,
      quizResults
    );

    return {
      exists: true,
      settings,
      progress,
      customLessons,
      tutorMessages,
    };
  },

  /**
   * Matches Action 1 in firestore.rules: profile & onboarding fields update.
   */
  async saveUserProfile(
    uid: string,
    patch: {
      learnerName?: string;
      gradeLevel?: string;
      photoURL?: string | null;
      language?: UserSettings['language'];
      conversationStyle?: UserSettings['conversationStyle'];
      targetLearningLanguage?: UserSettings['targetLearningLanguage'];
      learningGoals?: string[];
      interests?: string[];
      accessibilityMode?: boolean;
      highContrast?: boolean;
      largeText?: boolean;
      profileCompleted?: boolean;
      onboardingCompleted?: boolean;
    }
  ): Promise<void> {
    const safeUid = assertValidUid(uid);
    const path = `users/${safeUid}`;
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };

    if (patch.learnerName !== undefined) {
      payload.learnerName = (patch.learnerName.trim() || 'Learner').slice(0, 80);
    }
    if (patch.gradeLevel !== undefined) {
      payload.gradeLevel = (patch.gradeLevel.trim() || 'Class 10 · CBSE / State Board').slice(0, 100);
    }
    if (patch.photoURL !== undefined) {
      payload.photoURL = patch.photoURL ? patch.photoURL.slice(0, 500) : null;
    }
    if (patch.language !== undefined) {
      payload.language = normalizeLanguageCode(patch.language);
    }
    if (patch.conversationStyle !== undefined) {
      payload.conversationStyle = patch.conversationStyle === 'thanglish' ? 'thanglish' : 'auto';
    }
    if (patch.targetLearningLanguage !== undefined) {
      payload.targetLearningLanguage = patch.targetLearningLanguage
        ? normalizeLanguageCode(patch.targetLearningLanguage)
        : null;
    }
    if (patch.learningGoals !== undefined) {
      payload.learningGoals = sanitizeStringList(patch.learningGoals, 10, 80);
    }
    if (patch.interests !== undefined) {
      payload.interests = sanitizeStringList(patch.interests, 12, 60);
    }
    if (patch.accessibilityMode !== undefined) payload.accessibilityMode = Boolean(patch.accessibilityMode);
    if (patch.highContrast !== undefined) payload.highContrast = Boolean(patch.highContrast);
    if (patch.largeText !== undefined) payload.largeText = Boolean(patch.largeText);
    if (patch.profileCompleted !== undefined) payload.profileCompleted = Boolean(patch.profileCompleted);
    if (patch.onboardingCompleted !== undefined) payload.onboardingCompleted = Boolean(patch.onboardingCompleted);

    try {
      await updateDoc(doc(db, 'users', safeUid), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  /**
   * Matches Action 2 in firestore.rules: voice, appearance, language, and accessibility preferences.
   */
  async saveUserPreferences(
    uid: string,
    patch: {
      language?: UserSettings['language'];
      conversationStyle?: UserSettings['conversationStyle'];
      targetLearningLanguage?: UserSettings['targetLearningLanguage'];
      speechSpeed?: number;
      voiceOutputEnabled?: boolean;
      autoListenEnabled?: boolean;
      reviewTranscriptBeforeSend?: boolean;
      accessibilityMode?: boolean;
      highContrast?: boolean;
      largeText?: boolean;
      theme?: 'light' | 'dark';
      onboardingCompleted?: boolean;
    }
  ): Promise<void> {
    const safeUid = assertValidUid(uid);
    const path = `users/${safeUid}`;
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };

    if (patch.language !== undefined) payload.language = normalizeLanguageCode(patch.language);
    if (patch.conversationStyle !== undefined) {
      payload.conversationStyle = patch.conversationStyle === 'thanglish' ? 'thanglish' : 'auto';
    }
    if (patch.targetLearningLanguage !== undefined) {
      payload.targetLearningLanguage = patch.targetLearningLanguage
        ? normalizeLanguageCode(patch.targetLearningLanguage)
        : null;
    }
    if (patch.speechSpeed !== undefined) payload.speechSpeed = clampSpeed(patch.speechSpeed);
    if (patch.voiceOutputEnabled !== undefined) payload.voiceOutputEnabled = Boolean(patch.voiceOutputEnabled);
    if (patch.autoListenEnabled !== undefined) payload.autoListenEnabled = Boolean(patch.autoListenEnabled);
    if (patch.reviewTranscriptBeforeSend !== undefined) {
      payload.reviewTranscriptBeforeSend = Boolean(patch.reviewTranscriptBeforeSend);
    }
    if (patch.accessibilityMode !== undefined) payload.accessibilityMode = Boolean(patch.accessibilityMode);
    if (patch.highContrast !== undefined) payload.highContrast = Boolean(patch.highContrast);
    if (patch.largeText !== undefined) payload.largeText = Boolean(patch.largeText);
    if (patch.theme !== undefined) payload.theme = patch.theme === 'dark' ? 'dark' : 'light';
    if (patch.onboardingCompleted !== undefined) payload.onboardingCompleted = Boolean(patch.onboardingCompleted);

    try {
      await updateDoc(doc(db, 'users', safeUid), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async saveProgressSummary(uid: string, progress: LearningProgressState): Promise<void> {
    const safeUid = assertValidUid(uid);
    const path = `users/${safeUid}/progress/summary`;
    const payload = {
      completedLessonIds: sanitizeStringList(progress.completedLessonIds, 100, 128),
      inProgressLessonIds: sanitizeStringList(progress.inProgressLessonIds, 100, 128),
      lastLessonId: (progress.lastLessonId || LESSONS[0].id).slice(0, 128),
      dailyStreak: clampInt(progress.dailyStreak, 0, 10000, 0),
      todayMinutes: clampInt(progress.todayMinutes, 0, 1440, 0),
      dailyGoalMinutes: clampInt(progress.dailyGoalMinutes, 5, 600, 30),
      totalMinutes: clampInt(progress.totalMinutes, 0, 1000000, 0),
      weeklyMinutes: progress.weeklyMinutes.slice(0, 7).map((d, i) => ({
        day: (d.day || FRESH_USER_PROGRESS.weeklyMinutes[i].day).slice(0, 12),
        minutes: clampInt(d.minutes, 0, 1440, 0),
      })),
      recentActivities: progress.recentActivities.slice(0, 20).map((a) => ({
        id: sanitizeDocId(a.id, 'act'),
        type: a.type,
        title: a.title.slice(0, 160),
        subject: a.subject.slice(0, 60),
        timestamp: a.timestamp.slice(0, 60),
        detail: a.detail.slice(0, 160),
      })),
      updatedAt: serverTimestamp(),
    };

    try {
      await updateDoc(doc(db, 'users', safeUid, 'progress', 'summary'), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async addQuizResult(uid: string, result: QuizResult): Promise<void> {
    const safeUid = assertValidUid(uid);
    const resultId = sanitizeDocId(`qr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, 'qr');
    const path = `users/${safeUid}/quizResults/${resultId}`;

    const total = clampInt(result.total, 1, 200, 1);
    const score = clampInt(result.score, 0, total, 0);
    const incorrectCount = clampInt(result.incorrectCount, 0, 200, Math.max(0, total - score));
    const percentage = clampInt(result.percentage, 0, 100, Math.round((score / total) * 100));

    try {
      await setDoc(doc(db, 'users', safeUid, 'quizResults', resultId), {
        uid: safeUid,
        quizId: (result.quizId || 'quiz').slice(0, 128),
        quizTitle: (result.quizTitle || 'Quiz').slice(0, 160),
        subject: (result.subject || 'Science').slice(0, 60),
        score,
        incorrectCount,
        total,
        percentage,
        completedAt: (result.completedAt || 'Just now').slice(0, 60),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async upsertCustomLesson(uid: string, lesson: Lesson): Promise<void> {
    const safeUid = assertValidUid(uid);
    const safeLessonId = sanitizeDocId(lesson.id, 'lesson');
    const path = `users/${safeUid}/customLessons/${safeLessonId}`;
    const ref = doc(db, 'users', safeUid, 'customLessons', safeLessonId);

    let exists = false;
    try {
      const snap = await getDoc(ref);
      exists = snap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    if (exists) {
      try {
        await updateDoc(ref, {
          content: lesson.content,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
      return;
    }

    const createPayload: Record<string, unknown> = {
      uid: safeUid,
      id: safeLessonId,
      title: (lesson.title || 'Lesson').slice(0, 160),
      subject: (lesson.subject || 'Science').slice(0, 60),
      topic: (lesson.topic || lesson.title || 'Topic').slice(0, 160),
      difficulty:
        lesson.difficulty === 'Intermediate' || lesson.difficulty === 'Advanced'
          ? lesson.difficulty
          : 'Beginner',
      estimatedMinutes: clampInt(lesson.estimatedMinutes, 1, 120, 10),
      objectives: sanitizeStringList(lesson.objectives, 10, 200),
      quizId: (lesson.quizId || `quiz-${safeLessonId}`).slice(0, 128),
      isAiGenerated: lesson.isAiGenerated !== false,
      recommended: Boolean(lesson.recommended),
      content: lesson.content,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (lesson.image) {
      createPayload.image = lesson.image.slice(0, 300);
    }

    try {
      await setDoc(ref, createPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async addChatMessage(uid: string, msg: TutorMessage): Promise<void> {
    if (msg.error || msg.id === 'msg-welcome') return;
    const safeUid = assertValidUid(uid);
    const safeMsgId = sanitizeDocId(msg.id, 'msg');
    const path = `users/${safeUid}/chatMessages/${safeMsgId}`;

    const payload: Record<string, unknown> = {
      uid: safeUid,
      id: safeMsgId,
      role: msg.role === 'user' ? 'user' : 'assistant',
      text: msg.text.trim().slice(0, 8000),
      language: normalizeLanguageCode(msg.language),
      timestamp: (msg.timestamp || 'Just now').slice(0, 60),
      createdAt: serverTimestamp(),
    };
    if (msg.responseStyle === 'thanglish' || msg.responseStyle === 'auto') {
      payload.responseStyle = msg.responseStyle;
    }
    if (msg.subject) {
      payload.subject = msg.subject.slice(0, 60);
    }
    if (msg.inputMethod === 'text' || msg.inputMethod === 'voice' || msg.inputMethod === 'suggestion') {
      payload.inputMethod = msg.inputMethod;
    }

    if (!(payload.text as string).length) return;

    try {
      await setDoc(doc(db, 'users', safeUid, 'chatMessages', safeMsgId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async clearChatMessages(uid: string): Promise<void> {
    const safeUid = assertValidUid(uid);
    const chatPath = `users/${safeUid}/chatMessages`;
    try {
      const snap = await getDocs(
        query(collection(db, 'users', safeUid, 'chatMessages'), where('uid', '==', safeUid))
      );
      if (snap.empty) return;
      await deleteRefsInChunks(snap.docs.map((d) => d.ref));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, chatPath);
    }
  },

  async clearUserLearningHistory(uid: string): Promise<void> {
    const safeUid = assertValidUid(uid);
    const resetProgress: LearningProgressState = { ...FRESH_USER_PROGRESS };

    await this.saveProgressSummary(safeUid, resetProgress);

    for (const subcol of ['quizResults', 'customLessons'] as const) {
      const colPath = `users/${safeUid}/${subcol}`;
      try {
        const snap = await getDocs(
          query(collection(db, 'users', safeUid, subcol), where('uid', '==', safeUid))
        );
        if (!snap.empty) {
          await deleteRefsInChunks(snap.docs.map((d) => d.ref));
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, colPath);
      }
    }
  },
};
