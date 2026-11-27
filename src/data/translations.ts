import type { LanguageCode } from '../../shared/languages';

export interface UiTranslations {
  appTagline: string;
  skipToContent: string;
  greetingMorning: string;
  greetingAfternoon: string;
  greetingEvening: string;
  voicePromptPlaceholder: string;
  listenButton: string;
  stopListeningButton: string;
  voiceNavHint: string;
  nav: {
    dashboard: string;
    tutor: string;
    explore: string;
    lesson: string;
    quiz: string;
    progress: string;
    settings: string;
    accessibility: string;
  };
  common: {
    back: string;
    close: string;
    cancel: string;
    save: string;
    reset: string;
    retry: string;
    search: string;
    loading: string;
    readPage: string;
    readAloud: string;
    stopSpeaking: string;
    pause: string;
    resume: string;
    repeat: string;
    openVoice: string;
    changeLanguage: string;
    currentLanguage: string;
    minutesShort: string;
    completed: string;
    inProgress: string;
    start: string;
    continue: string;
    send: string;
    clear: string;
    all: string;
  };
  languagePicker: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    noResults: string;
    groupMajorIndian: string;
    groupAdditionalIndian: string;
    groupInternational: string;
    badgeFullUi: string;
    badgeAiNative: string;
    badgeVoiceWeb: string;
    badgeVoiceAi: string;
    badgeRtl: string;
    voiceTip: string;
    switchedToast: string;
    currentLabel: string;
    openButtonAria: string;
  };
  voice: {
    drawerTitle: string;
    drawerSubtitle: string;
    idleTitle: string;
    listeningTitle: string;
    processingTitle: string;
    speakingTitle: string;
    pausedTitle: string;
    errorTitle: string;
    tapToSpeak: string;
    listeningHint: string;
    typeCommandPlaceholder: string;
    sampleCommandsLabel: string;
    sampleExamples: string[];
    helpSpeech: string;
  };
  onboarding: {
    heroTitle: string;
    heroSubtitle: string;
    ctaStart: string;
    skip: string;
    stepLanguageTitle: string;
    stepLanguageDesc: string;
    chooseFromAllBtn: string;
    voicePreviewTitle: string;
    voicePreviewDesc: string;
    readyTitle: string;
  };
  dashboard: {
    subtitle: string;
    continueLearning: string;
    quickActions: string;
    askAiTutor: string;
    takeQuiz: string;
    exploreSubjects: string;
    accessibilityMode: string;
    recommendedLessons: string;
    recentActivity: string;
    kpiCompletedLessons: string;
    kpiQuizAverage: string;
    kpiDailyStreak: string;
    kpiStudyGoal: string;
    daysUnit: string;
    noActivityYet: string;
  };
  tutor: {
    title: string;
    subtitle: string;
    explanationLanguageLabel: string;
    targetLearningLabel: string;
    sameAsExplanation: string;
    subjectLabel: string;
    inputPlaceholder: string;
    clearChat: string;
    emptyTitle: string;
    emptySubtitle: string;
    dualModeHint: string;
    suggestedPromptsTitle: string;
  };
  explore: {
    title: string;
    subtitle: string;
    generateTitle: string;
    generatePlaceholder: string;
    generateButton: string;
    generatingButton: string;
    searchPlaceholder: string;
    allSubjects: string;
    allLevels: string;
    noLessonsFound: string;
    clearFilters: string;
    openLesson: string;
    aiGeneratedBadge: string;
  };
  lesson: {
    backToExplore: string;
    readLesson: string;
    simplify: string;
    explainDifferently: string;
    moreExamples: string;
    summarize: string;
    askDoubt: string;
    takeQuiz: string;
    markComplete: string;
    markedComplete: string;
    objectivesTitle: string;
    summaryTitle: string;
    beginnerTitle: string;
    detailedTitle: string;
    stepByStepTitle: string;
    realWorldTitle: string;
    keyPointsTitle: string;
    keyTermsTitle: string;
    practiceQuestionsTitle: string;
    previousLesson: string;
    nextLesson: string;
    aiNoteTitle: string;
  };
  quiz: {
    title: string;
    subtitle: string;
    generateCustomTitle: string;
    generateTopicPlaceholder: string;
    generateQuizBtn: string;
    questionOf: string;
    readQuestion: string;
    submitAnswer: string;
    nextQuestion: string;
    previousQuestion: string;
    finishQuiz: string;
    correctFeedback: string;
    incorrectFeedback: string;
    resultsTitle: string;
    scoreLabel: string;
    accuracyLabel: string;
    missedQuestionsTitle: string;
    aiCoachTitle: string;
    retryQuiz: string;
    chooseAnotherQuiz: string;
    voiceQuizHint: string;
  };
  progress: {
    title: string;
    subtitle: string;
    readProgressSummary: string;
    lessonsCompleted: string;
    quizzesTaken: string;
    averageScore: string;
    currentStreak: string;
    weeklyActivityTitle: string;
    subjectMasteryTitle: string;
    quizHistoryTitle: string;
    noQuizzesYet: string;
    startFirstQuiz: string;
    spokenSummaryTemplate: string;
  };
  settings: {
    title: string;
    subtitle: string;
    profileSection: string;
    learnerNameLabel: string;
    gradeLevelLabel: string;
    languageSection: string;
    languageSectionDesc: string;
    voiceSection: string;
    speechSpeedLabel: string;
    voiceOutputLabel: string;
    autoListenLabel: string;
    reviewTranscriptLabel: string;
    appearanceSection: string;
    darkModeLabel: string;
    largeTextLabel: string;
    highContrastLabel: string;
    accessibilityModeLabel: string;
    dataSection: string;
    clearHistoryBtn: string;
    confirmClearTitle: string;
    confirmClearDesc: string;
    confirmClearYes: string;
    savedNotice: string;
  };
  accessibility: {
    title: string;
    subtitle: string;
    activeBanner: string;
    enableModeBtn: string;
    disableModeBtn: string;
    voiceFirstHubTitle: string;
    hearProgressBtn: string;
    readScreenBtn: string;
    languageCardTitle: string;
    speechControlsTitle: string;
    slowerBtn: string;
    fasterBtn: string;
    quickNavTitle: string;
  };
}

const EN_TRANSLATIONS: UiTranslations = {
  appTagline: 'Voice-First Multilingual AI Learning',
  skipToContent: 'Skip to main content',
  greetingMorning: 'Good morning',
  greetingAfternoon: 'Good afternoon',
  greetingEvening: 'Good evening',
  voicePromptPlaceholder: 'Tap the mic and ask anything in your language...',
  listenButton: 'Tap to Speak',
  stopListeningButton: 'Stop Listening',
  voiceNavHint: 'Try: "Open AI Tutor", "Change language to Malayalam", or "Read this page"',
  nav: {
    dashboard: 'Dashboard',
    tutor: 'AI Tutor',
    explore: 'Explore',
    lesson: 'Lesson',
    quiz: 'Quiz',
    progress: 'Progress',
    settings: 'Settings',
    accessibility: 'Accessibility',
  },
  common: {
    back: 'Back',
    close: 'Close',
    cancel: 'Cancel',
    save: 'Save',
    reset: 'Reset',
    retry: 'Retry',
    search: 'Search',
    loading: 'Loading...',
    readPage: 'Read Page',
    readAloud: 'Read Aloud',
    stopSpeaking: 'Stop',
    pause: 'Pause',
    resume: 'Resume',
    repeat: 'Repeat',
    openVoice: 'Voice Assistant',
    changeLanguage: 'Change Language',
    currentLanguage: 'Current Language',
    minutesShort: 'min',
    completed: 'Completed',
    inProgress: 'In Progress',
    start: 'Start',
    continue: 'Continue',
    send: 'Send',
    clear: 'Clear',
    all: 'All',
  },
  languagePicker: {
    title: 'Choose Your Language',
    subtitle: '32 Indian and international languages with instant switching and preserved progress.',
    searchPlaceholder: 'Search by name, native script, or code (e.g., Telugu, বাংলা, es)...',
    noResults: 'No matching language found. Try another spelling or language code.',
    groupMajorIndian: 'Major Indian Languages',
    groupAdditionalIndian: 'Additional Indian Languages',
    groupInternational: 'International Languages',
    badgeFullUi: 'Full UI',
    badgeAiNative: 'AI Native',
    badgeVoiceWeb: 'Voice',
    badgeVoiceAi: 'AI Audio',
    badgeRtl: 'RTL',
    voiceTip: 'Voice tip: Say "Change language to Telugu" or "Switch to Spanish" anytime.',
    switchedToast: 'Language changed to',
    currentLabel: 'Selected',
    openButtonAria: 'Open language selector',
  },
  voice: {
    drawerTitle: 'Speak2Learn Voice Control',
    drawerSubtitle: 'Control the app, switch languages, take quizzes, or ask your AI tutor.',
    idleTitle: 'Ready to listen',
    listeningTitle: 'Listening...',
    processingTitle: 'Understanding your request...',
    speakingTitle: 'Speaking aloud',
    pausedTitle: 'Speech paused',
    errorTitle: 'Voice input issue',
    tapToSpeak: 'Tap to Speak',
    listeningHint: 'Speak naturally in your chosen language.',
    typeCommandPlaceholder: 'Or type a voice command or question...',
    sampleCommandsLabel: 'Try saying',
    sampleExamples: [
      'Open AI Tutor',
      'Teach me Photosynthesis',
      'Start a Science quiz',
      'Change language to Hindi',
      'Read this page',
      'Show my learning progress',
    ],
    helpSpeech:
      'You can say Open Dashboard, Open AI Tutor, Open Explore, Start a quiz, Read this page, How am I doing, Change language to Tamil or Spanish, Slower, Faster, or ask any study question.',
  },
  onboarding: {
    heroTitle: 'Learn anything by speaking naturally in your own language.',
    heroSubtitle: 'Your voice-first multilingual AI learning companion for lessons, doubts, quizzes, and accessible study.',
    ctaStart: 'Start Learning',
    skip: 'Skip',
    stepLanguageTitle: 'Select Your Preferred Language',
    stepLanguageDesc: 'Choose from 32 Indian and international languages. You can switch anytime by voice or from the top bar.',
    chooseFromAllBtn: 'Browse All 32 Languages',
    voicePreviewTitle: 'Voice-First Ready',
    voicePreviewDesc: 'Navigate screens, listen to explanations, answer quizzes, and switch languages hands-free.',
    readyTitle: 'Ready to begin?',
  },
  dashboard: {
    subtitle: 'Speak a command or continue your personalized learning path.',
    continueLearning: 'Continue Learning',
    quickActions: 'Quick Actions',
    askAiTutor: 'Ask AI Tutor',
    takeQuiz: 'Take a Quiz',
    exploreSubjects: 'Explore Lessons',
    accessibilityMode: 'Voice & Accessibility',
    recommendedLessons: 'Recommended Lessons',
    recentActivity: 'Recent Activity',
    kpiCompletedLessons: 'Lessons Done',
    kpiQuizAverage: 'Quiz Average',
    kpiDailyStreak: 'Daily Streak',
    kpiStudyGoal: 'Today’s Goal',
    daysUnit: 'days',
    noActivityYet: 'Your completed lessons, quizzes, and tutor sessions will appear here.',
  },
  tutor: {
    title: 'Multilingual AI Tutor',
    subtitle: 'Ask doubts by voice or text. Separate your explanation language from any language you want to learn.',
    explanationLanguageLabel: 'Explanation Language',
    targetLearningLabel: 'Language to Learn (Optional)',
    sameAsExplanation: 'General Subjects (Same Language)',
    subjectLabel: 'Subject',
    inputPlaceholder: 'Ask a question or say "Teach me English using Tamil"...',
    clearChat: 'Clear Chat',
    emptyTitle: 'Ask your AI Tutor anything',
    emptySubtitle: 'Tap the microphone or type a question. You can also ask to learn one language using another.',
    dualModeHint: 'Dual-language mode active: explaining in your chosen language while teaching your target language.',
    suggestedPromptsTitle: 'Try asking',
  },
  explore: {
    title: 'Explore Lessons',
    subtitle: 'Browse structured lessons or generate a custom AI lesson on any topic in your language.',
    generateTitle: 'Generate Any Lesson with AI',
    generatePlaceholder: 'Enter any topic (e.g., Fractions, DNA, French Greetings, Ohm’s Law)...',
    generateButton: 'Generate Lesson',
    generatingButton: 'Creating Lesson...',
    searchPlaceholder: 'Search lessons or topics...',
    allSubjects: 'All Subjects',
    allLevels: 'All Levels',
    noLessonsFound: 'No lessons match your filter.',
    clearFilters: 'Clear Filters',
    openLesson: 'Open Lesson',
    aiGeneratedBadge: 'AI Lesson',
  },
  lesson: {
    backToExplore: 'Back to Explore',
    readLesson: 'Read Lesson',
    simplify: 'Simplify',
    explainDifferently: 'Explain Differently',
    moreExamples: 'More Examples',
    summarize: 'Summarize',
    askDoubt: 'Ask a Doubt',
    takeQuiz: 'Take Lesson Quiz',
    markComplete: 'Mark Complete',
    markedComplete: 'Completed',
    objectivesTitle: 'Learning Objectives',
    summaryTitle: 'Quick Summary',
    beginnerTitle: 'Simple Explanation',
    detailedTitle: 'Detailed Concept',
    stepByStepTitle: 'Step-by-Step Breakdown',
    realWorldTitle: 'Real-World Example',
    keyPointsTitle: 'Key Takeaways',
    keyTermsTitle: 'Key Terms',
    practiceQuestionsTitle: 'Practice Questions',
    previousLesson: 'Previous Lesson',
    nextLesson: 'Next Lesson',
    aiNoteTitle: 'AI Study Adaptation',
  },
  quiz: {
    title: 'Voice-Interactive Quiz',
    subtitle: 'Practice with voice commands ("Option A", "Submit", "Next") or touch controls.',
    generateCustomTitle: 'Generate Custom AI Quiz',
    generateTopicPlaceholder: 'Enter a topic for a quick quiz...',
    generateQuizBtn: 'Create Quiz',
    questionOf: 'Question',
    readQuestion: 'Read Question',
    submitAnswer: 'Submit Answer',
    nextQuestion: 'Next Question',
    previousQuestion: 'Previous',
    finishQuiz: 'Finish Quiz',
    correctFeedback: 'Correct!',
    incorrectFeedback: 'Not quite right',
    resultsTitle: 'Quiz Complete',
    scoreLabel: 'Score',
    accuracyLabel: 'Accuracy',
    missedQuestionsTitle: 'Review Missed Questions',
    aiCoachTitle: 'AI Study Recommendation',
    retryQuiz: 'Retry Quiz',
    chooseAnotherQuiz: 'Browse Quizzes',
    voiceQuizHint: 'Voice controls: "Option A/B/C/D", "Submit", "Next", "Read question"',
  },
  progress: {
    title: 'Learning Progress',
    subtitle: 'Track completed lessons, quiz accuracy, study time, and daily momentum.',
    readProgressSummary: 'Read Progress Aloud',
    lessonsCompleted: 'Lessons Completed',
    quizzesTaken: 'Quizzes Taken',
    averageScore: 'Average Score',
    currentStreak: 'Day Streak',
    weeklyActivityTitle: 'Weekly Study Minutes',
    subjectMasteryTitle: 'Subject Coverage',
    quizHistoryTitle: 'Recent Quiz Results',
    noQuizzesYet: 'No quizzes completed yet. Take your first quiz to track your mastery!',
    startFirstQuiz: 'Start a Quiz',
    spokenSummaryTemplate:
      'You have completed {lessons} lessons, finished {quizzes} quizzes with an average score of {avg} percent, have a {streak} day streak, and studied {minutes} of your {goal} minute daily goal today.',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Personalize your language, voice speed, accessibility, and learner profile.',
    profileSection: 'Learner Profile',
    learnerNameLabel: 'Learner Name',
    gradeLevelLabel: 'Grade / Level',
    languageSection: 'Language & Script',
    languageSectionDesc: 'Switch between 32 Indian and international languages without losing any progress.',
    voiceSection: 'Voice & Speech',
    speechSpeedLabel: 'Speech Speed',
    voiceOutputLabel: 'Spoken Voice Responses',
    autoListenLabel: 'Auto-Listen After Replies',
    reviewTranscriptLabel: 'Review Transcript Before Sending',
    appearanceSection: 'Appearance & Accessibility',
    darkModeLabel: 'Dark Theme',
    largeTextLabel: 'Large Text',
    highContrastLabel: 'High Contrast',
    accessibilityModeLabel: 'Voice-First Accessibility Mode',
    dataSection: 'Learning Data',
    clearHistoryBtn: 'Reset Learning Progress',
    confirmClearTitle: 'Reset all saved learning progress?',
    confirmClearDesc: 'This clears completed lessons, quiz scores, and chat history on this device.',
    confirmClearYes: 'Yes, Reset Data',
    savedNotice: 'Settings saved automatically.',
  },
  accessibility: {
    title: 'Voice-First Accessibility Hub',
    subtitle: 'Large controls, high contrast, screen-reader announcements, and full hands-free voice navigation.',
    activeBanner: 'Accessibility Mode is Active',
    enableModeBtn: 'Enable Accessibility Mode',
    disableModeBtn: 'Exit Accessibility Mode',
    voiceFirstHubTitle: 'Hands-Free Voice Controls',
    hearProgressBtn: 'Hear My Progress Summary',
    readScreenBtn: 'Read This Screen Aloud',
    languageCardTitle: 'App & Voice Language',
    speechControlsTitle: 'Speech Rate Controls',
    slowerBtn: 'Speak Slower',
    fasterBtn: 'Speak Faster',
    quickNavTitle: 'Large Quick Navigation',
  },
};

type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? (T[K] extends Array<unknown> ? T[K] : DeepPartial<T[K]>) : T[K];
};

function mergeTranslations(base: UiTranslations, override?: DeepPartial<UiTranslations>): UiTranslations {
  if (!override) return base;
  return {
    ...base,
    ...override,
    nav: { ...base.nav, ...(override.nav ?? {}) },
    common: { ...base.common, ...(override.common ?? {}) },
    languagePicker: { ...base.languagePicker, ...(override.languagePicker ?? {}) },
    voice: {
      ...base.voice,
      ...(override.voice ?? {}),
      sampleExamples: override.voice?.sampleExamples ?? base.voice.sampleExamples,
    },
    onboarding: { ...base.onboarding, ...(override.onboarding ?? {}) },
    dashboard: { ...base.dashboard, ...(override.dashboard ?? {}) },
    tutor: { ...base.tutor, ...(override.tutor ?? {}) },
    explore: { ...base.explore, ...(override.explore ?? {}) },
    lesson: { ...base.lesson, ...(override.lesson ?? {}) },
    quiz: { ...base.quiz, ...(override.quiz ?? {}) },
    progress: { ...base.progress, ...(override.progress ?? {}) },
    settings: { ...base.settings, ...(override.settings ?? {}) },
    accessibility: { ...base.accessibility, ...(override.accessibility ?? {}) },
  };
}

const PARTIAL_TRANSLATIONS: Partial<Record<LanguageCode, DeepPartial<UiTranslations>>> = {
  // ── Hindi (हिन्दी) ────────────────────────────────────────────────────────
  hi: {
    appTagline: 'वॉइस-फर्स्ट बहुभाषी AI शिक्षा',
    skipToContent: 'मुख्य सामग्री पर जाएँ',
    greetingMorning: 'सुप्रभात',
    greetingAfternoon: 'नमस्कार',
    greetingEvening: 'शुभ संध्या',
    voicePromptPlaceholder: 'माइक दबाएँ और हिन्दी में कोई भी प्रश्न पूछें...',
    listenButton: 'बोलने के लिए दबाएँ',
    stopListeningButton: 'सुनना बंद करें',
    voiceNavHint: 'बोलें: "AI ट्यूटर खोलो", "भाषा तमिल करो", या "यह पेज पढ़ो"',
    nav: {
      dashboard: 'डैशबोर्ड',
      tutor: 'AI ट्यूटर',
      explore: 'विषय खोजें',
      lesson: 'पाठ',
      quiz: 'क्विज़',
      progress: 'प्रगति',
      settings: 'सेटिंग्स',
      accessibility: 'सुगम्यता',
    },
    common: {
      back: 'वापस',
      close: 'बंद करें',
      cancel: 'रद्द करें',
      save: 'सहेजें',
      reset: 'रीसेट',
      retry: 'पुनः प्रयास',
      search: 'खोजें',
      loading: 'लोड हो रहा है...',
      readPage: 'पेज पढ़ें',
      readAloud: 'सुनें',
      stopSpeaking: 'रोकें',
      pause: 'विराम',
      resume: 'जारी रखें',
      repeat: 'दोहराएँ',
      openVoice: 'वॉइस सहायक',
      changeLanguage: 'भाषा बदलें',
      currentLanguage: 'वर्तमान भाषा',
      minutesShort: 'मिनट',
      completed: 'पूर्ण',
      inProgress: 'जारी',
      start: 'शुरू करें',
      continue: 'जारी रखें',
      send: 'भेजें',
      clear: 'साफ़ करें',
      all: 'सभी',
    },
    languagePicker: {
      title: 'अपनी भाषा चुनें',
      subtitle: '32 भारतीय और अंतर्राष्ट्रीय भाषाएँ — प्रगति सुरक्षित रहती है।',
      searchPlaceholder: 'नाम, लिपि या कोड से खोजें (जैसे: हिन्दी, Tamil, es)...',
      noResults: 'कोई मिलती भाषा नहीं मिली।',
      groupMajorIndian: 'प्रमुख भारतीय भाषाएँ',
      groupAdditionalIndian: 'अन्य भारतीय भाषाएँ',
      groupInternational: 'अंतर्राष्ट्रीय भाषाएँ',
      voiceTip: 'वॉइस टिप: बोलें "भाषा तमिल करो" या "Change language to Telugu"।',
      switchedToast: 'भाषा बदली गई:',
      currentLabel: 'चयनित',
      openButtonAria: 'भाषा चयनकर्ता खोलें',
    },
    voice: {
      drawerTitle: 'Speak2Learn वॉइस नियंत्रण',
      drawerSubtitle: 'ऐप चलाएँ, भाषा बदलें, क्विज़ दें या AI ट्यूटर से पूछें।',
      idleTitle: 'सुनने के लिए तैयार',
      listeningTitle: 'सुन रहा है...',
      processingTitle: 'आपका अनुरोध समझा जा रहा है...',
      speakingTitle: 'पढ़कर सुना रहा है',
      pausedTitle: 'आवाज़ रुकी हुई है',
      errorTitle: 'वॉइस इनपुट समस्या',
      tapToSpeak: 'बोलने के लिए दबाएँ',
      listeningHint: 'अपनी भाषा में स्वाभाविक रूप से बोलें।',
      typeCommandPlaceholder: 'या वॉइस कमांड या प्रश्न टाइप करें...',
      sampleCommandsLabel: 'यह बोलकर देखें',
      sampleExamples: [
        'AI ट्यूटर खोलो',
        'प्रकाश संश्लेषण समझाओ',
        'विज्ञान क्विज़ शुरू करो',
        'यह पेज पढ़ो',
        'मेरी प्रगति दिखाओ',
      ],
    },
    onboarding: {
      heroTitle: 'अपनी भाषा में बोलकर हर विषय आसानी से सीखें।',
      heroSubtitle: 'पाठ, शंका समाधान, क्विज़ और सुगम अध्ययन के लिए आपका बहुभाषी वॉइस-फर्स्ट AI साथी।',
      ctaStart: 'सीखना शुरू करें',
      skip: 'छोड़ें',
      stepLanguageTitle: 'अपनी पसंदीदा भाषा चुनें',
      stepLanguageDesc: '32 भारतीय और अंतर्राष्ट्रीय भाषाओं में से चुनें। आप कभी भी आवाज़ या ऊपर दिए बटन से भाषा बदल सकते हैं।',
      chooseFromAllBtn: 'सभी 32 भाषाएँ देखें',
      voicePreviewTitle: 'वॉइस-फर्स्ट तैयार',
      voicePreviewDesc: 'बिना टाइप किए पेज बदलें, व्याख्या सुनें और क्विज़ हल करें।',
      readyTitle: 'शुरू करने के लिए तैयार?',
    },
    dashboard: {
      subtitle: 'आवाज़ से कमांड दें या अपनी पढ़ाई जारी रखें।',
      continueLearning: 'सीखना जारी रखें',
      quickActions: 'त्वरित कार्य',
      askAiTutor: 'AI ट्यूटर से पूछें',
      takeQuiz: 'क्विज़ दें',
      exploreSubjects: 'पाठ खोजें',
      accessibilityMode: 'वॉइस और सुगम्यता',
      recommendedLessons: 'सुझाए गए पाठ',
      recentActivity: 'हाल की गतिविधि',
      kpiCompletedLessons: 'पूर्ण पाठ',
      kpiQuizAverage: 'क्विज़ औसत',
      kpiDailyStreak: 'दैनिक स्ट्रीक',
      kpiStudyGoal: 'आज का लक्ष्य',
      daysUnit: 'दिन',
      noActivityYet: 'आपके पूर्ण पाठ और क्विज़ यहाँ दिखाई देंगे।',
    },
    tutor: {
      title: 'बहुभाषी AI ट्यूटर',
      subtitle: 'बोलकर या लिखकर प्रश्न पूछें। समझाने की भाषा और सीखने की भाषा अलग चुन सकते हैं।',
      explanationLanguageLabel: 'व्याख्या की भाषा',
      targetLearningLabel: 'सीखने की भाषा (वैकल्पिक)',
      sameAsExplanation: 'सामान्य विषय (समान भाषा)',
      subjectLabel: 'विषय',
      inputPlaceholder: 'प्रश्न पूछें या कहें "हिन्दी में अंग्रेज़ी सिखाओ"...',
      clearChat: 'चैट साफ़ करें',
      emptyTitle: 'अपने AI ट्यूटर से कुछ भी पूछें',
      emptySubtitle: 'माइक दबाएँ या प्रश्न लिखें।',
      dualModeHint: 'द्विभाषी मोड सक्रिय: आपकी चुनी भाषा में दूसरी भाषा सिखाई जा रही है।',
      suggestedPromptsTitle: 'यह पूछकर देखें',
    },
    explore: {
      title: 'पाठ खोजें',
      subtitle: 'विषय के अनुसार पाठ पढ़ें या किसी भी विषय पर AI से नया पाठ बनाएँ।',
      generateTitle: 'AI से कोई भी पाठ बनाएँ',
      generatePlaceholder: 'कोई भी विषय लिखें (जैसे: प्रकाश संश्लेषण, भिन्न, न्यूटन के नियम)...',
      generateButton: 'पाठ बनाएँ',
      generatingButton: 'पाठ बन रहा है...',
      searchPlaceholder: 'पाठ या विषय खोजें...',
      allSubjects: 'सभी विषय',
      allLevels: 'सभी स्तर',
      noLessonsFound: 'कोई पाठ नहीं मिला।',
      clearFilters: 'फ़िल्टर हटाएँ',
      openLesson: 'पाठ खोलें',
      aiGeneratedBadge: 'AI पाठ',
    },
    lesson: {
      backToExplore: 'विषय सूची पर वापस',
      readLesson: 'पाठ सुनें',
      simplify: 'सरल बनाएँ',
      explainDifferently: 'अलग तरीके से समझाएँ',
      moreExamples: 'और उदाहरण',
      summarize: 'सारांश',
      askDoubt: 'शंका पूछें',
      takeQuiz: 'पाठ क्विज़ दें',
      markComplete: 'पूर्ण चिह्नित करें',
      markedComplete: 'पूर्ण हुआ',
      objectivesTitle: 'सीखने के उद्देश्य',
      summaryTitle: 'संक्षिप्त सारांश',
      beginnerTitle: 'सरल व्याख्या',
      detailedTitle: 'विस्तृत अवधारणा',
      stepByStepTitle: 'चरण-दर-चरण समझ',
      realWorldTitle: 'दैनिक जीवन का उदाहरण',
      keyPointsTitle: 'मुख्य बिंदु',
      keyTermsTitle: 'प्रमुख शब्द',
      practiceQuestionsTitle: 'अभ्यास प्रश्न',
      previousLesson: 'पिछला पाठ',
      nextLesson: 'अगला पाठ',
      aiNoteTitle: 'AI अध्ययन रूपांतरण',
    },
    quiz: {
      title: 'वॉइस-इंटरैक्टिव क्विज़',
      subtitle: 'आवाज़ ("विकल्प A", "सबमिट", "अगला") या बटन से उत्तर दें।',
      generateCustomTitle: 'AI से नया क्विज़ बनाएँ',
      generateTopicPlaceholder: 'क्विज़ का विषय लिखें...',
      generateQuizBtn: 'क्विज़ बनाएँ',
      questionOf: 'प्रश्न',
      readQuestion: 'प्रश्न सुनें',
      submitAnswer: 'उत्तर सबमिट करें',
      nextQuestion: 'अगला प्रश्न',
      previousQuestion: 'पिछला',
      finishQuiz: 'क्विज़ समाप्त करें',
      correctFeedback: 'सही उत्तर!',
      incorrectFeedback: 'थोड़ा और प्रयास करें',
      resultsTitle: 'क्विज़ पूर्ण',
      scoreLabel: 'अंक',
      accuracyLabel: 'सटीकता',
      missedQuestionsTitle: 'गलत प्रश्नों की समीक्षा',
      aiCoachTitle: 'AI अध्ययन सुझाव',
      retryQuiz: 'फिर से प्रयास करें',
      chooseAnotherQuiz: 'अन्य क्विज़ चुनें',
      voiceQuizHint: 'वॉइस कमांड: "Option A/B/C/D", "Submit", "Next"',
    },
    progress: {
      title: 'सीखने की प्रगति',
      subtitle: 'पूर्ण पाठ, क्विज़ स्कोर, अध्ययन समय और दैनिक स्ट्रीक देखें।',
      readProgressSummary: 'प्रगति सुनें',
      lessonsCompleted: 'पूर्ण पाठ',
      quizzesTaken: 'दिए गए क्विज़',
      averageScore: 'औसत स्कोर',
      currentStreak: 'दिनों की स्ट्रीक',
      weeklyActivityTitle: 'साप्ताहिक अध्ययन मिनट',
      subjectMasteryTitle: 'विषय कवरेज',
      quizHistoryTitle: 'हाल के क्विज़ परिणाम',
      noQuizzesYet: 'अभी कोई क्विज़ पूरा नहीं हुआ है।',
      startFirstQuiz: 'क्विज़ शुरू करें',
      spokenSummaryTemplate:
        'आपने {lessons} पाठ पूरे किए हैं, {quizzes} क्विज़ में औसत {avg} प्रतिशत अंक पाए हैं, आपकी स्ट्रीक {streak} दिन की है और आज आपने {goal} मिनट के लक्ष्य में से {minutes} मिनट पढ़ाई की है।',
    },
    settings: {
      title: 'सेटिंग्स',
      subtitle: 'अपनी भाषा, आवाज़ की गति, सुगम्यता और प्रोफ़ाइल सेट करें।',
      profileSection: 'विद्यार्थी प्रोफ़ाइल',
      learnerNameLabel: 'नाम',
      gradeLevelLabel: 'कक्षा / स्तर',
      languageSection: 'भाषा और लिपि',
      languageSectionDesc: 'बिना प्रगति खोए 32 भारतीय और अंतर्राष्ट्रीय भाषाओं में स्विच करें।',
      voiceSection: 'आवाज़ और स्पीच',
      speechSpeedLabel: 'बोलने की गति',
      voiceOutputLabel: 'वॉइस उत्तर सुनें',
      autoListenLabel: 'उत्तर के बाद स्वतः सुनें',
      reviewTranscriptLabel: 'भेजने से पहले टेक्स्ट जांचें',
      appearanceSection: 'दिखावट और सुगम्यता',
      darkModeLabel: 'डार्क थीम',
      largeTextLabel: 'बड़ा टेक्स्ट',
      highContrastLabel: 'उच्च कंट्रास्ट',
      accessibilityModeLabel: 'वॉइस-फर्स्ट सुगम्यता मोड',
      dataSection: 'अध्ययन डेटा',
      clearHistoryBtn: 'सीखने की प्रगति रीसेट करें',
      confirmClearTitle: 'क्या सभी प्रगति रीसेट करें?',
      confirmClearDesc: 'इससे इस डिवाइस पर पूर्ण पाठ, क्विज़ अंक और चैट इतिहास मिट जाएगा।',
      confirmClearYes: 'हाँ, डेटा रीसेट करें',
      savedNotice: 'सेटिंग्स स्वतः सहेजी गईं।',
    },
    accessibility: {
      title: 'वॉइस-फर्स्ट सुगम्यता केंद्र',
      subtitle: 'बड़े बटन, उच्च कंट्रास्ट, स्क्रीन-रीडर घोषणाएँ और संपूर्ण वॉइस नियंत्रण।',
      activeBanner: 'सुगम्यता मोड सक्रिय है',
      enableModeBtn: 'सुगम्यता मोड चालू करें',
      disableModeBtn: 'सुगम्यता मोड बंद करें',
      voiceFirstHubTitle: 'हैंड्स-फ़्री वॉइस नियंत्रण',
      hearProgressBtn: 'मेरी प्रगति सुनें',
      readScreenBtn: 'इस स्क्रीन को सुनें',
      languageCardTitle: 'ऐप और वॉइस भाषा',
      speechControlsTitle: 'बोलने की गति नियंत्रण',
      slowerBtn: 'धीमा बोलें',
      fasterBtn: 'तेज़ बोलें',
      quickNavTitle: 'बड़ा त्वरित नेविगेशन',
    },
  },

  // ── Tamil (தமிழ்) ─────────────────────────────────────────────────────────
  ta: {
    appTagline: 'குரல்-முதன்மை பன்மொழி AI கல்வி',
    skipToContent: 'முக்கிய உள்ளடக்கத்திற்குச் செல்லவும்',
    greetingMorning: 'காலை வணக்கம்',
    greetingAfternoon: 'மதிய வணக்கம்',
    greetingEvening: 'மாலை வணக்கம்',
    voicePromptPlaceholder: 'மைக்கை அழுத்தி தமிழில் எதை வேண்டுமானாலும் கேளுங்கள்...',
    listenButton: 'பேச அழுத்தவும்',
    stopListeningButton: 'கேட்பதை நிறுத்து',
    voiceNavHint: 'சொல்லுங்கள்: "AI ஆசிரியரை திற", "மொழியை தெலுங்கு மாற்று", "இந்த பக்கத்தை படி"',
    nav: {
      dashboard: 'முகப்பு',
      tutor: 'AI ஆசிரியர்',
      explore: 'பாடங்கள்',
      lesson: 'பாடம்',
      quiz: 'வினாடி வினா',
      progress: 'முன்னேற்றம்',
      settings: 'அமைப்புகள்',
      accessibility: 'அணுகல்தன்மை',
    },
    common: {
      back: 'பின்செல்',
      close: 'மூடு',
      cancel: 'ரத்து செய்',
      save: 'சேமி',
      reset: 'மீட்டமை',
      retry: 'மீண்டும் முயற்சி',
      search: 'தேடு',
      loading: 'ஏற்றுகிறது...',
      readPage: 'பக்கத்தை படி',
      readAloud: 'சத்தமாகப் படி',
      stopSpeaking: 'நிறுத்து',
      pause: 'இடைநிறுத்து',
      resume: 'தொடரவும்',
      repeat: 'மீண்டும் கேள்',
      openVoice: 'குரல் உதவியாளர்',
      changeLanguage: 'மொழியை மாற்று',
      currentLanguage: 'தற்போதைய மொழி',
      minutesShort: 'நிமிடம்',
      completed: 'முடிந்தது',
      inProgress: 'நடைபெறுகிறது',
      start: 'தொடங்கு',
      continue: 'தொடரவும்',
      send: 'அனுப்பு',
      clear: 'அழி',
      all: 'அனைத்தும்',
    },
    languagePicker: {
      title: 'உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்',
      subtitle: '32 இந்திய மற்றும் உலக மொழிகள் — உங்கள் முன்னேற்றம் பாதுகாப்பாக இருக்கும்.',
      searchPlaceholder: 'மொழி பெயர், எழுத்து அல்லது குறியீட்டைத் தேடுங்கள் (தமிழ், Telugu, es)...',
      noResults: 'பொருத்தமான மொழி கிடைக்கவில்லை.',
      groupMajorIndian: 'முக்கிய இந்திய மொழிகள்',
      groupAdditionalIndian: 'கூடுதல் இந்திய மொழிகள்',
      groupInternational: 'சர்வதேச மொழிகள்',
      voiceTip: 'குரல் குறிப்பு: "Change language to Malayalam" அல்லது "மொழியை ஆங்கிலம் மாற்று" எனச் சொல்லுங்கள்.',
      switchedToast: 'மொழி மாற்றப்பட்டது:',
      currentLabel: 'தேர்ந்தெடுக்கப்பட்டது',
      openButtonAria: 'மொழித் தேர்வியைத் திற',
    },
    voice: {
      drawerTitle: 'Speak2Learn குரல் கட்டுப்பாடு',
      drawerSubtitle: 'பக்கங்களைத் திறக்க, மொழி மாற்ற, வினாடி வினா எழுத அல்லது கேள்வி கேட்கப் பேசுங்கள்.',
      idleTitle: 'கேட்கத் தயாராக உள்ளது',
      listeningTitle: 'கேட்கிறது...',
      processingTitle: 'உங்கள் கட்டளையைப் புரிந்துகொள்கிறது...',
      speakingTitle: 'படித்துக் காட்டுகிறது',
      pausedTitle: 'பேச்சு இடைநிறுத்தப்பட்டது',
      errorTitle: 'குரல் உள்ளீட்டுப் பிழை',
      tapToSpeak: 'பேச அழுத்தவும்',
      listeningHint: 'உங்கள் மொழியில் இயல்பாகப் பேசுங்கள்.',
      typeCommandPlaceholder: 'அல்லது கட்டளை அல்லது கேள்வியை தட்டச்சு செய்க...',
      sampleCommandsLabel: 'இதைச் சொல்லிப் பாருங்கள்',
      sampleExamples: [
        'AI ஆசிரியரை திற',
        'ஒளிச்சேர்க்கையை விளக்கு',
        'அறிவியல் வினாடி வினா தொடங்கு',
        'இந்த பக்கத்தை படி',
        'என் முன்னேற்றத்தைக் காட்டு',
      ],
    },
    onboarding: {
      heroTitle: 'உங்கள் சொந்த மொழியில் பேசி எதையும் எளிதாகக் கற்றுக்கொள்ளுங்கள்.',
      heroSubtitle: 'பாடங்கள், சந்தேகங்கள், வினாடி வினா மற்றும் அணுகல்தன்மைக்கான குரல்-முதன்மை AI கல்வித் துணைவன்.',
      ctaStart: 'கற்றலைத் தொடங்கு',
      skip: 'தவிர்',
      stepLanguageTitle: 'உங்கள் விருப்ப மொழியைத் தேர்ந்தெடுக்கவும்',
      stepLanguageDesc: '32 இந்திய மற்றும் சர்வதேச மொழிகளில் இருந்து தேர்வு செய்யுங்கள்.',
      chooseFromAllBtn: 'அனைத்து 32 மொழிகளையும் காண்க',
      voicePreviewTitle: 'குரல்-முதன்மை தயாராக உள்ளது',
      voicePreviewDesc: 'பேசுவதன் மூலம் பாடங்களைத் திறந்து, விளக்கங்களைக் கேட்டு, வினாடி வினாவுக்குப் பதிலளிக்கலாம்.',
      readyTitle: 'தொடங்கத் தயாரா?',
    },
    dashboard: {
      subtitle: 'குரல் கட்டளை கொடுங்கள் அல்லது உங்கள் கற்றலைத் தொடருங்கள்.',
      continueLearning: 'கற்றலைத் தொடரவும்',
      quickActions: 'விரைவு செயல்கள்',
      askAiTutor: 'AI ஆசிரியரிடம் கேள்',
      takeQuiz: 'வினாடி வினா',
      exploreSubjects: 'பாடங்களை ஆராய்',
      accessibilityMode: 'குரல் & அணுகல்தன்மை',
      recommendedLessons: 'பரிந்துரைக்கப்பட்ட பாடங்கள்',
      recentActivity: 'சமீபத்திய செயல்பாடு',
      kpiCompletedLessons: 'முடித்த பாடங்கள்',
      kpiQuizAverage: 'வினாடி வினா சராசரி',
      kpiDailyStreak: 'தினசரி தொடர்ச்சி',
      kpiStudyGoal: 'இன்றைய இலக்கு',
      daysUnit: 'நாட்கள்',
      noActivityYet: 'நீங்கள் முடித்த பாடங்கள் மற்றும் வினாடி வினாக்கள் இங்கே தோன்றும்.',
    },
    tutor: {
      title: 'பன்மொழி AI ஆசிரியர்',
      subtitle: 'குரல் அல்லது எழுத்து மூலம் கேள்வி கேளுங்கள். விளக்க மொழியையும் கற்கும் மொழியையும் தனித்தனியே தேர்ந்தெடுக்கலாம்.',
      explanationLanguageLabel: 'விளக்க மொழி',
      targetLearningLabel: 'கற்க விரும்பும் மொழி (விருப்பம்)',
      sameAsExplanation: 'பொதுப் பாடங்கள் (அதே மொழி)',
      subjectLabel: 'பாடம்',
      inputPlaceholder: 'கேள்வி கேளுங்கள் அல்லது "தமிழில் ஆங்கிலம் கற்றுக்கொடு" என எழுதுங்கள்...',
      clearChat: 'உரையாடலை அழி',
      emptyTitle: 'AI ஆசிரியரிடம் எதை வேண்டுமானாலும் கேளுங்கள்',
      emptySubtitle: 'மைக்கை அழுத்துங்கள் அல்லது உங்கள் சந்தேகத்தை தட்டச்சு செய்யுங்கள்.',
      dualModeHint: 'இருமொழி கற்றல் முறை: உங்கள் மொழியில் விளக்கி, இலக்கு மொழியைக் கற்பிக்கிறது.',
      suggestedPromptsTitle: 'இவற்றைக் கேட்டுப் பாருங்கள்',
    },
    explore: {
      title: 'பாடங்களை ஆராய்',
      subtitle: 'பாடங்களைப் படிக்கவும் அல்லது எந்தத் தலைப்பிலும் AI பாடம் உருவாக்கவும்.',
      generateTitle: 'AI மூலம் புதிய பாடம் உருவாக்கு',
      generatePlaceholder: 'தலைப்பை உள்ளிடவும் (எ.கா: ஒளிச்சேர்க்கை, பின்னங்கள், நியூட்டன் விதிகள்)...',
      generateButton: 'பாடம் உருவாக்கு',
      generatingButton: 'பாடம் உருவாகிறது...',
      searchPlaceholder: 'பாடங்கள் அல்லது தலைப்புகளைத் தேடுங்கள்...',
      allSubjects: 'அனைத்து பாடங்கள்',
      allLevels: 'அனைத்து நிலைகள்',
      noLessonsFound: 'பொருத்தமான பாடங்கள் இல்லை.',
      clearFilters: 'வடிகட்டிகளை அழி',
      openLesson: 'பாடத்தைத் திற',
      aiGeneratedBadge: 'AI பாடம்',
    },
    lesson: {
      backToExplore: 'பாடங்களுக்குத் திரும்பு',
      readLesson: 'பாடத்தைக் கேள்',
      simplify: 'எளிமைப்படுத்து',
      explainDifferently: 'வேறு விதமாக விளக்கு',
      moreExamples: 'மேலும் உதாரணங்கள்',
      summarize: 'சுருக்கம்',
      askDoubt: 'சந்தேகம் கேள்',
      takeQuiz: 'பாட வினாடி வினா',
      markComplete: 'முடிந்ததாகக் குறி',
      markedComplete: 'முடிந்தது',
      objectivesTitle: 'கற்றல் நோக்கங்கள்',
      summaryTitle: 'விரைவுச் சுருக்கம்',
      beginnerTitle: 'எளிமையான விளக்கம்',
      detailedTitle: 'விரிவான விளக்கம்',
      stepByStepTitle: 'படிப்படியான விளக்கம்',
      realWorldTitle: 'நடைமுறை உதாரணம்',
      keyPointsTitle: 'முக்கிய குறிப்புகள்',
      keyTermsTitle: 'முக்கிய சொற்கள்',
      practiceQuestionsTitle: 'பயிற்சி கேள்விகள்',
      previousLesson: 'முந்தைய பாடம்',
      nextLesson: 'அடுத்த பாடம்',
      aiNoteTitle: 'AI கற்றல் விளக்கம்',
    },
    quiz: {
      title: 'குரல் வினாடி வினா',
      subtitle: 'குரல் கட்டளை ("Option A", "Submit", "Next") அல்லது பொத்தான்களால் பதிலளிக்கவும்.',
      generateCustomTitle: 'புதிய AI வினாடி வினா உருவாக்கு',
      generateTopicPlaceholder: 'வினாடி வினா தலைப்பை உள்ளிடவும்...',
      generateQuizBtn: 'வினாடி வினா உருவாக்கு',
      questionOf: 'கேள்வி',
      readQuestion: 'கேள்வியைப் படி',
      submitAnswer: 'பதிலைச் சமர்ப்பி',
      nextQuestion: 'அடுத்த கேள்வி',
      previousQuestion: 'முந்தையது',
      finishQuiz: 'வினாடி வினாவை முடி',
      correctFeedback: 'சரியான பதில்!',
      incorrectFeedback: 'சரியில்லை, விளக்கத்தைப் பாருங்கள்',
      resultsTitle: 'வினாடி வினா முடிந்தது',
      scoreLabel: 'மதிப்பெண்',
      accuracyLabel: 'துல்லியம்',
      missedQuestionsTitle: 'தவறிய கேள்விகளைப் பார்வையிடு',
      aiCoachTitle: 'AI படிப்பு ஆலோசனை',
      retryQuiz: 'மீண்டும் முயற்சி',
      chooseAnotherQuiz: 'மற்ற வினாடி வினாக்கள்',
      voiceQuizHint: 'குரல் கட்டளை: "Option A/B/C/D", "Submit", "Next"',
    },
    progress: {
      title: 'கற்றல் முன்னேற்றம்',
      subtitle: 'முடித்த பாடங்கள், வினாடி வினா மதிப்பெண்கள் மற்றும் தினசரி தொடர்ச்சியைப் பாருங்கள்.',
      readProgressSummary: 'முன்னேற்றத்தைக் கேள்',
      lessonsCompleted: 'முடித்த பாடங்கள்',
      quizzesTaken: 'எழுதிய வினாடி வினாக்கள்',
      averageScore: 'சராசரி மதிப்பெண்',
      currentStreak: 'நாள் தொடர்ச்சி',
      weeklyActivityTitle: 'வாராந்திர படிப்பு நிமிடங்கள்',
      subjectMasteryTitle: 'பாடப் பயிற்சி',
      quizHistoryTitle: 'சமீபத்திய வினாடி வினா முடிவுகள்',
      noQuizzesYet: 'இன்னும் எந்த வினாடி வினாவும் முடிக்கவில்லை.',
      startFirstQuiz: 'வினாடி வினா தொடங்கு',
      spokenSummaryTemplate:
        'நீங்கள் {lessons} பாடங்களை முடித்துள்ளீர்கள், {quizzes} வினாடி வினாக்களில் சராசரியாக {avg} சதவீதம் பெற்றுள்ளீர்கள், உங்கள் தொடர்ச்சி {streak} நாட்கள், இன்று {goal} நிமிட இலக்கில் {minutes} நிமிடங்கள் படித்துள்ளீர்கள்.',
    },
    settings: {
      title: 'அமைப்புகள்',
      subtitle: 'மொழி, குரல் வேகம், அணுகல்தன்மை மற்றும் மாணவர் விவரங்களை மாற்றவும்.',
      profileSection: 'மாணவர் விவரம்',
      learnerNameLabel: 'பெயர்',
      gradeLevelLabel: 'வகுப்பு / நிலை',
      languageSection: 'மொழி மற்றும் எழுத்து',
      languageSectionDesc: 'முன்னேற்றத்தை இழக்காமல் 32 இந்திய மற்றும் உலக மொழிகளுக்கு மாறலாம்.',
      voiceSection: 'குரல் & பேச்சு',
      speechSpeedLabel: 'பேச்சு வேகம்',
      voiceOutputLabel: 'குரல் பதில்கள்',
      autoListenLabel: 'பதிலுக்குப் பின் தானாகக் கேள்',
      reviewTranscriptLabel: 'அனுப்பும் முன் உரையைச் சரிபார்',
      appearanceSection: 'தோற்றம் & அணுகல்தன்மை',
      darkModeLabel: 'இருள் தோற்றம்',
      largeTextLabel: 'பெரிய எழுத்து',
      highContrastLabel: 'அதிக மாறுபாடு',
      accessibilityModeLabel: 'குரல்-முதன்மை அணுகல்தன்மை முறை',
      dataSection: 'கற்றல் தரவு',
      clearHistoryBtn: 'கற்றல் முன்னேற்றத்தை மீட்டமை',
      confirmClearTitle: 'அனைத்து கற்றல் முன்னேற்றத்தையும் அழிக்கவா?',
      confirmClearDesc: 'இது முடித்த பாடங்கள், வினாடி வினா மதிப்பெண்கள் மற்றும் உரையாடல்களை அழிக்கும்.',
      confirmClearYes: 'ஆம், அழிக்கவும்',
      savedNotice: 'அமைப்புகள் தானாகச் சேமிக்கப்பட்டன.',
    },
    accessibility: {
      title: 'குரல்-முதன்மை அணுகல்தன்மை மையம்',
      subtitle: 'பெரிய பொத்தான்கள், அதிக மாறுபாடு, திரை-வாசிப்பான் மற்றும் முழுமையான குரல் வழிசெலுத்தல்.',
      activeBanner: 'அணுகல்தன்மை முறை செயலில் உள்ளது',
      enableModeBtn: 'அணுகல்தன்மை முறையை இயக்கு',
      disableModeBtn: 'அணுகல்தன்மை முறையை நிறுத்து',
      voiceFirstHubTitle: 'கைகளற்ற குரல் கட்டுப்பாடு',
      hearProgressBtn: 'என் முன்னேற்றத்தைக் கேள்',
      readScreenBtn: 'இந்தத் திரையைப் படி',
      languageCardTitle: 'பயன்பாடு & குரல் மொழி',
      speechControlsTitle: 'பேச்சு வேகக் கட்டுப்பாடு',
      slowerBtn: 'மெதுவாகப் பேசு',
      fasterBtn: 'வேகமாகப் பேசு',
      quickNavTitle: 'பெரிய விரைவு வழிசெலுத்தல்',
    },
  },

  // ── Telugu (తెలుగు) ───────────────────────────────────────────────────────
  te: {
    appTagline: 'వాయిస్-ఫస్ట్ బహుభాషా AI విద్య',
    skipToContent: 'ప్రధాన కంటెంట్‌కు వెళ్ళండి',
    greetingMorning: 'శుభోదయం',
    greetingAfternoon: 'శుభ మధ్యాహ్నం',
    greetingEvening: 'శుభ సాయంత్రం',
    voicePromptPlaceholder: 'మైక్ నొక్కి తెలుగులో ఏదైనా అడగండి...',
    listenButton: 'మాట్లాడటానికి నొక్కండి',
    stopListeningButton: 'వినడం ఆపండి',
    nav: {
      dashboard: 'డాష్‌బోర్డ్',
      tutor: 'AI ట్యూటర్',
      explore: 'పాఠాలు',
      lesson: 'పాఠం',
      quiz: 'క్విజ్',
      progress: 'పురోగతి',
      settings: 'సెట్టింగ్‌లు',
      accessibility: 'యాక్సెసిబిలిటీ',
    },
    common: {
      back: 'వెనక్కి',
      close: 'మూసివేయి',
      cancel: 'రద్దు',
      save: 'సేవ్ చేయి',
      retry: 'మళ్ళీ ప్రయత్నించు',
      search: 'శోధించు',
      loading: 'లోడ్ అవుతోంది...',
      readPage: 'పేజీ చదువు',
      readAloud: 'బిగ్గరగా చదువు',
      stopSpeaking: 'ఆపు',
      openVoice: 'వాయిస్ అసిస్టెంట్',
      changeLanguage: 'భాష మార్చండి',
      currentLanguage: 'ప్రస్తుత భాష',
      completed: 'పూర్తయింది',
      start: 'ప్రారంభించు',
      continue: 'కొనసాగించు',
      send: 'పంపు',
      all: 'అన్నీ',
    },
    languagePicker: {
      title: 'మీ భాషను ఎంచుకోండి',
      subtitle: '32 భారతీయ మరియు అంతర్జాతీయ భాషలు — మీ పురోగతి సురక్షితంగా ఉంటుంది.',
      searchPlaceholder: 'భాష పేరు లేదా కోడ్‌తో శోధించండి (తెలుగు, Hindi, es)...',
      groupMajorIndian: 'ప్రధాన భారతీయ భాషలు',
      groupAdditionalIndian: 'అదనపు భారతీయ భాషలు',
      groupInternational: 'అంతర్జాతీయ భాషలు',
      switchedToast: 'భాష మార్చబడింది:',
      currentLabel: 'ఎంచుకోబడింది',
    },
    onboarding: {
      heroTitle: 'మీ స్వంత భాషలో సహజంగా మాట్లాడుతూ ఏదైనా నేర్చుకోండి.',
      ctaStart: 'నేర్చుకోవడం ప్రారంభించండి',
      skip: 'దాటవేయి',
      chooseFromAllBtn: 'అన్ని 32 భాషలను చూడండి',
    },
    dashboard: {
      continueLearning: 'నేర్చుకోవడం కొనసాగించండి',
      quickActions: 'త్వరిత చర్యలు',
      askAiTutor: 'AI ట్యూటర్‌ను అడగండి',
      takeQuiz: 'క్విజ్ రాయండి',
      exploreSubjects: 'పాఠాలను అన్వేషించండి',
      recommendedLessons: 'సిఫార్సు చేసిన పాఠాలు',
      recentActivity: 'ఇటీవలి కార్యకలాపాలు',
      kpiCompletedLessons: 'పూర్తయిన పాఠాలు',
      kpiQuizAverage: 'క్విజ్ సగటు',
      kpiDailyStreak: 'రోజువారీ స్ట్రీక్',
      kpiStudyGoal: 'నేటి లక్ష్యం',
    },
    tutor: {
      title: 'బహుభాషా AI ట్యూటర్',
      explanationLanguageLabel: 'వివరణ భాష',
      targetLearningLabel: 'నేర్చుకునే భాష (ఐచ్ఛికం)',
      inputPlaceholder: 'తెలుగులో ప్రశ్న అడగండి...',
    },
    explore: { title: 'పాఠాలను అన్వేషించండి', generateButton: 'పాఠం సృష్టించు', openLesson: 'పాఠం తెరువు' },
    quiz: { title: 'వాయిస్ క్విజ్', submitAnswer: 'సమాధానం సమర్పించు', nextQuestion: 'తదుపరి ప్రశ్న', resultsTitle: 'క్విజ్ పూర్తయింది' },
    progress: { title: 'నేర్చుకునే పురోగతి', readProgressSummary: 'పురోగతిని వినండి' },
    settings: { title: 'సెట్టింగ్‌లు', languageSection: 'భాష & లిపి', voiceSection: 'వాయిస్ & స్పీచ్' },
    accessibility: { title: 'వాయిస్-ఫస్ట్ యాక్సెసిబిలిటీ', hearProgressBtn: 'నా పురోగతిని వినండి', readScreenBtn: 'ఈ పేజీని చదవండి' },
  },

  // ── Malayalam (മലയാളം) ────────────────────────────────────────────────────
  ml: {
    appTagline: 'വോയ്‌സ്-ഫസ്റ്റ് ബഹുഭാഷാ AI പഠനം',
    skipToContent: 'പ്രധാന ഉള്ളടക്കത്തിലേക്ക് പോകുക',
    greetingMorning: 'സുപ്രഭാതം',
    greetingAfternoon: 'ശുഭ ഉച്ച',
    greetingEvening: 'ശുഭ സന്ധ്യ',
    voicePromptPlaceholder: 'മൈക്ക് അമർത്തി മലയാളത്തിൽ എന്തും ചോദിക്കൂ...',
    listenButton: 'സംസാരിക്കാൻ അമർത്തുക',
    stopListeningButton: 'കേൾക്കുന്നത് നിർത്തുക',
    nav: {
      dashboard: 'ഡാഷ്‌ബോർഡ്',
      tutor: 'AI ട്യൂട്ടർ',
      explore: 'പാഠങ്ങൾ',
      lesson: 'പാഠം',
      quiz: 'ക്വിസ്',
      progress: 'പുരോഗതി',
      settings: 'ക്രമീകരണങ്ങൾ',
      accessibility: 'ആക്സസിബിലിറ്റി',
    },
    common: {
      back: 'തിരികെ',
      close: 'അടയ്ക്കുക',
      cancel: 'റദ്ദാക്കുക',
      save: 'സേവ് ചെയ്യുക',
      search: 'തിരയുക',
      readPage: 'പേജ് വായിക്കുക',
      readAloud: 'ഉറക്കെ വായിക്കുക',
      stopSpeaking: 'നിർത്തുക',
      openVoice: 'വോയ്‌സ് അസിസ്റ്റന്റ്',
      changeLanguage: 'ഭാഷ മാറ്റുക',
      currentLanguage: 'നിലവിലെ ഭാഷ',
      completed: 'പൂർത്തിയായി',
      start: 'ആരംഭിക്കുക',
      continue: 'തുടരുക',
      send: 'അയയ്ക്കുക',
      all: 'എല്ലാം',
    },
    languagePicker: {
      title: 'നിങ്ങളുടെ ഭാഷ തിരഞ്ഞെടുക്കുക',
      subtitle: '32 ഇന്ത്യൻ, അന്താരാഷ്ട്ര ഭാഷകൾ — നിങ്ങളുടെ പുരോഗതി സുരക്ഷിതമായി തുടരും.',
      searchPlaceholder: 'ഭാഷയുടെ പേര് അല്ലെങ്കിൽ കോഡ് തിരയുക...',
      groupMajorIndian: 'പ്രധാന ഇന്ത്യൻ ഭാഷകൾ',
      groupAdditionalIndian: 'മറ്റ് ഇന്ത്യൻ ഭാഷകൾ',
      groupInternational: 'അന്താരാഷ്ട്ര ഭാഷകൾ',
      switchedToast: 'ഭാഷ മാറ്റി:',
      currentLabel: 'തിരഞ്ഞെടുത്തു',
    },
    onboarding: {
      heroTitle: 'നിങ്ങളുടെ സ്വന്തം ഭാഷയിൽ സംസാരിച്ച് എന്തും എളുപ്പത്തിൽ പഠിക്കൂ.',
      ctaStart: 'പഠനം ആരംഭിക്കുക',
      skip: 'ഒഴിവാക്കുക',
      chooseFromAllBtn: 'എല്ലാ 32 ഭാഷകളും കാണുക',
    },
    dashboard: {
      continueLearning: 'പഠനം തുടരുക',
      quickActions: 'വേഗത്തിലുള്ള പ്രവർത്തനങ്ങൾ',
      askAiTutor: 'AI ട്യൂട്ടറോട് ചോദിക്കുക',
      takeQuiz: 'ക്വിസ് എഴുതുക',
      exploreSubjects: 'പാഠങ്ങൾ കാണുക',
      recommendedLessons: 'ശുപാർശ ചെയ്യുന്ന പാഠങ്ങൾ',
      recentActivity: 'സമീപകാല പ്രവർത്തനം',
      kpiCompletedLessons: 'പൂർത്തിയാക്കിയ പാഠങ്ങൾ',
      kpiQuizAverage: 'ക്വിസ് ശരാശരി',
      kpiDailyStreak: 'ദൈനംദിന സ്ട്രീക്ക്',
      kpiStudyGoal: 'ഇന്നത്തെ ലക്ഷ്യം',
    },
    tutor: { title: 'ബഹുഭാഷാ AI ട്യൂട്ടർ', explanationLanguageLabel: 'വിശദീകരണ ഭാഷ', targetLearningLabel: 'പഠിക്കേണ്ട ഭാഷ (ഐച്ഛികം)', inputPlaceholder: 'മലയാളത്തിൽ ചോദ്യം ചോദിക്കൂ...' },
    explore: { title: 'പാഠങ്ങൾ കണ്ടെത്തുക', generateButton: 'പാഠം സൃഷ്ടിക്കുക', openLesson: 'പാഠം തുറക്കുക' },
    quiz: { title: 'വോയ്‌സ് ക്വിസ്', submitAnswer: 'ഉത്തരം സമർപ്പിക്കുക', nextQuestion: 'അടുത്ത ചോദ്യം', resultsTitle: 'ക്വിസ് പൂർത്തിയായി' },
    progress: { title: 'പഠന പുരോഗതി', readProgressSummary: 'പുരോഗതി കേൾക്കുക' },
    settings: { title: 'ക്രമീകരണങ്ങൾ', languageSection: 'ഭാഷയും ലിപിയും', voiceSection: 'വോയ്‌സും സ്പീച്ചും' },
    accessibility: { title: 'വോയ്‌സ്-ഫസ്റ്റ് ആക്സസിബിലിറ്റി', hearProgressBtn: 'എന്റെ പുരോഗതി കേൾക്കുക', readScreenBtn: 'ഈ പേജ് വായിക്കുക' },
  },

  // ── Kannada (ಕನ್ನಡ) ───────────────────────────────────────────────────────
  kn: {
    appTagline: 'ಧ್ವನಿ-ಆಧಾರಿತ ಬಹುಭಾಷಾ AI ಶಿಕ್ಷಣ',
    skipToContent: 'ಮುಖ್ಯ ವಿಷಯಕ್ಕೆ ಹೋಗಿ',
    greetingMorning: 'ಶುಭೋದಯ',
    greetingAfternoon: 'ಶುಭ ಮಧ್ಯಾಹ್ನ',
    greetingEvening: 'ಶುಭ ಸಂಜೆ',
    listenButton: 'ಮಾತನಾಡಲು ಒತ್ತಿರಿ',
    stopListeningButton: 'ಕೇಳುವುದನ್ನು ನಿಲ್ಲಿಸಿ',
    nav: { dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', tutor: 'AI ಟ್ಯೂಟರ್', explore: 'ಪಾಠಗಳು', lesson: 'ಪಾಠ', quiz: 'ರಸಪ್ರಶ್ನೆ', progress: 'ಪ್ರಗತಿ', settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು', accessibility: 'ಪ್ರವೇಶಸಾಧ್ಯತೆ' },
    common: { back: 'ಹಿಂದೆ', close: 'ಮುಚ್ಚಿ', cancel: 'ರದ್ದು', save: 'ಉಳಿಸಿ', search: 'ಹುಡುಕಿ', readPage: 'ಪುಟ ಓದಿ', readAloud: 'ಜೋರಾಗಿ ಓದಿ', stopSpeaking: 'ನಿಲ್ಲಿಸಿ', openVoice: 'ಧ್ವನಿ ಸಹಾಯಕ', changeLanguage: 'ಭಾಷೆ ಬದಲಿಸಿ', currentLanguage: 'ಪ್ರಸ್ತುತ ಭಾಷೆ', completed: 'ಪೂರ್ಣಗೊಂಡಿದೆ', start: 'ಪ್ರಾರಂಭಿಸಿ', continue: 'ಮುಂದುವರಿಸಿ', send: 'ಕಳುಹಿಸಿ', all: 'ಎಲ್ಲಾ' },
    languagePicker: { title: 'ನಿಮ್ಮ ಭಾಷೆಯನ್ನು ಆರಿಸಿ', subtitle: '32 ಭಾರತೀಯ ಮತ್ತು ಅಂತರಾಷ್ಟ್ರೀಯ ಭಾഷೆಗಳು.', searchPlaceholder: 'ಭಾಷೆ ಅಥವಾ ಕೋಡ್ ಹುಡುಕಿ...', groupMajorIndian: 'ಪ್ರಮುಖ ಭಾರತೀಯ ಭಾಷೆಗಳು', groupAdditionalIndian: 'ಇತರ ಭಾರತೀಯ ಭಾಷೆಗಳು', groupInternational: 'ಅಂತರಾಷ್ಟ್ರೀಯ ಭಾಷೆಗಳು', switchedToast: 'ಭಾಷೆ ಬದಲಾಗಿದೆ:', currentLabel: 'ಆಯ್ಕೆಯಾಗಿದೆ' },
    onboarding: { heroTitle: 'ನಿಮ್ಮ ಮಾತೃಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಿ ಏನನ್ನಾದರೂ ಸುಲಭವಾಗಿ ಕಲಿಯಿರಿ.', ctaStart: 'ಕಲಿಕೆ ಪ್ರಾರಂಭಿಸಿ', skip: 'ಬಿಟ್ಟುಬಿಡಿ', chooseFromAllBtn: 'ಎಲ್ಲಾ 32 ಭಾಷೆಗಳನ್ನು ನೋಡಿ' },
    dashboard: { continueLearning: 'ಕಲಿಕೆ ಮುಂದುವರಿಸಿ', quickActions: 'ತ್ವರಿತ ಕ್ರಿಯೆಗಳು', askAiTutor: 'AI ಟ್ಯೂಟರ್ ಕೇಳಿ', takeQuiz: 'ರಸಪ್ರಶ್ನೆ', exploreSubjects: 'ಪಾಠಗಳನ್ನು ನೋಡಿ', recommendedLessons: 'ಶಿಫಾರಸು ಮಾಡಿದ ಪಾಠಗಳು', recentActivity: 'ಇತ್ತೀಚಿನ ಚಟುವಟಿಕೆ', kpiCompletedLessons: 'ಪೂರ್ಣಗೊಂಡ ಪಾಠಗಳು', kpiQuizAverage: 'ಸರಾಸರಿ ಅಂಕ', kpiDailyStreak: 'ದೈನಂದಿನ ಸ್ಟ್ರೀಕ್', kpiStudyGoal: 'ಇಂದಿನ ಗುರಿ' },
    tutor: { title: 'ಬಹುಭಾಷಾ AI ಟ್ಯೂಟರ್', explanationLanguageLabel: 'ವಿವರಣಾ ಭಾಷೆ', targetLearningLabel: 'ಕಲಿಯುವ ಭಾಷೆ (ಐಚ್ಛಿಕ)', inputPlaceholder: 'ಕನ್ನಡದಲ್ಲಿ ಪ್ರಶ್ನೆ ಕೇಳಿ...' },
    explore: { title: 'ಪಾಠಗಳನ್ನು ಅನ್ವೇಷಿಸಿ', generateButton: 'ಪಾಠ ರಚಿಸಿ', openLesson: 'ಪಾಠ ತೆರೆಯಿರಿ' },
    quiz: { title: 'ಧ್ವನಿ ರಸಪ್ರಶ್ನೆ', submitAnswer: 'ಉತ್ತರ ಸಲ್ಲಿಸಿ', nextQuestion: 'ಮುಂದಿನ ಪ್ರಶ್ನೆ', resultsTitle: 'ರಸಪ್ರಶ್ನೆ ಪೂರ್ಣಗೊಂಡಿದೆ' },
    progress: { title: 'ಕಲಿಕೆಯ ಪ್ರಗತಿ', readProgressSummary: 'ಪ್ರಗತಿ ಕೇಳಿ' },
    settings: { title: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು', languageSection: 'ಭಾಷೆ ಮತ್ತು ಲಿಪಿ', voiceSection: 'ಧ್ವನಿ ಮತ್ತು ಮಾತು' },
    accessibility: { title: 'ಧ್ವನಿ-ಆಧಾರಿತ ಪ್ರವೇಶಸಾಧ್ಯತೆ', hearProgressBtn: 'ನನ್ನ ಪ್ರಗತಿ ಕೇಳಿ', readScreenBtn: 'ಈ ಪುಟವನ್ನು ಓದಿ' },
  },

  // ── Bengali (বাংলা) ───────────────────────────────────────────────────────
  bn: {
    appTagline: 'ভয়েস-ফার্স্ট বহুভাষিক AI শিক্ষা',
    skipToContent: 'মূল বিষয়বস্তুতে যান',
    greetingMorning: 'সুপ্রভাত',
    greetingAfternoon: 'শুভ অপরাহ্ণ',
    greetingEvening: 'শুভ সন্ধ্যা',
    listenButton: 'বলতে ট্যাপ করুন',
    stopListeningButton: 'শোনা বন্ধ করুন',
    nav: { dashboard: 'ড্যাশবোর্ড', tutor: 'AI টিউটর', explore: 'পাঠসমূহ', lesson: 'পাঠ', quiz: 'কুইজ', progress: 'অগ্রগতি', settings: 'সেটিংস', accessibility: 'অ্যাক্সেসিবিলিটি' },
    common: { back: 'পিছনে', close: 'বন্ধ করুন', cancel: 'বাতিল', save: 'সংরক্ষণ', search: 'খুঁজুন', readPage: 'পৃষ্ঠা পড়ুন', readAloud: 'শুনুন', stopSpeaking: 'থামান', openVoice: 'ভয়েস সহকারী', changeLanguage: 'ভাষা পরিবর্তন', currentLanguage: 'বর্তমান ভাষা', completed: 'সম্পন্ন', start: 'শুরু করুন', continue: 'চালিয়ে যান', send: 'পাঠান', all: 'সব' },
    languagePicker: { title: 'আপনার ভাষা বেছে নিন', subtitle: '৩২টি ভারতীয় ও আন্তর্জাতিক ভাষা।', searchPlaceholder: 'ভাষার নাম বা কোড খুঁজুন...', groupMajorIndian: 'প্রধান ভারতীয় ভাষা', groupAdditionalIndian: 'অন্যান্য ভারতীয় ভাষা', groupInternational: 'আন্তর্জাতিক ভাষা', switchedToast: 'ভাষা পরিবর্তিত হয়েছে:', currentLabel: 'নির্বাচিত' },
    onboarding: { heroTitle: 'নিজের ভাষায় কথা বলে সহজেই যেকোনো বিষয় শিখুন।', ctaStart: 'শেখা শুরু করুন', skip: 'এড়িয়ে যান', chooseFromAllBtn: 'সব ৩২টি ভাষা দেখুন' },
    dashboard: { continueLearning: 'শেখা চালিয়ে যান', quickActions: 'দ্রুত কাজ', askAiTutor: 'AI টিউটরকে জিজ্ঞাসা করুন', takeQuiz: 'কুইজ দিন', exploreSubjects: 'পাঠ দেখুন', recommendedLessons: 'প্রস্তাবিত পাঠ', recentActivity: 'সাম্প্রতিক কার্যকলাপ', kpiCompletedLessons: 'সম্পন্ন পাঠ', kpiQuizAverage: 'কুইজ গড়', kpiDailyStreak: 'দৈনিক স্ট্রিক', kpiStudyGoal: 'আজকের লক্ষ্য' },
    tutor: { title: 'বহুভাষিক AI টিউটর', explanationLanguageLabel: 'ব্যাখ্যার ভাষা', targetLearningLabel: 'শেখার ভাষা (ঐচ্ছিক)', inputPlaceholder: 'বাংলায় প্রশ্ন জিজ্ঞাসা করুন...' },
    explore: { title: 'পাঠ অন্বেষণ করুন', generateButton: 'পাঠ তৈরি করুন', openLesson: 'পাঠ খুলুন' },
    quiz: { title: 'ভয়েস কুইজ', submitAnswer: 'উত্তর জমা দিন', nextQuestion: 'পরবর্তী প্রশ্ন', resultsTitle: 'কুইজ সম্পন্ন' },
    progress: { title: 'শেখার অগ্রগতি', readProgressSummary: 'অগ্রগতি শুনুন' },
    settings: { title: 'সেটিংস', languageSection: 'ভাষা ও লিপি', voiceSection: 'ভয়েস ও স্পিচ' },
    accessibility: { title: 'ভয়েস-ফার্স্ট অ্যাক্সেসিবিলিটি', hearProgressBtn: 'আমার অগ্রগতি শুনুন', readScreenBtn: 'এই পৃষ্ঠা পড়ুন' },
  },

  // ── Marathi (मराठी) ───────────────────────────────────────────────────────
  mr: {
    appTagline: 'व्हॉइस-फर्स्ट बहुभाषिक AI शिक्षण',
    skipToContent: 'मुख्य मजकुरावर जा',
    greetingMorning: 'सुप्रभात',
    greetingAfternoon: 'शुभ दुपार',
    greetingEvening: 'शुभ संध्याकाळ',
    listenButton: 'बोलण्यासाठी दाबा',
    stopListeningButton: 'ऐकणे थांबवा',
    nav: { dashboard: 'डॅशबोर्ड', tutor: 'AI शिक्षक', explore: 'धडे', lesson: 'धडा', quiz: 'प्रश्नमंजुषा', progress: 'प्रगती', settings: 'सेटिंग्ज', accessibility: 'सुलभता' },
    common: { back: 'मागे', close: 'बंद करा', cancel: 'रद्द करा', save: 'जतन करा', search: 'शोधा', readPage: 'पान वाचा', readAloud: 'मोठ्याने वाचा', stopSpeaking: 'थांबवा', openVoice: 'व्हॉइस सहाय्यक', changeLanguage: 'भाषा बदला', currentLanguage: 'सध्याची भाषा', completed: 'पूर्ण', start: 'सुरू करा', continue: 'पुढे चालू ठेवा', send: 'पाठवा', all: 'सर्व' },
    languagePicker: { title: 'तुमची भाषा निवडा', subtitle: '३२ भारतीय आणि आंतरराष्ट्रीय भाषा.', searchPlaceholder: 'भाषेचे नाव किंवा कोड शोधा...', groupMajorIndian: 'प्रमुख भारतीय भाषा', groupAdditionalIndian: 'इतर भारतीय भाषा', groupInternational: 'आंतरराष्ट्रीय भाषा', switchedToast: 'भाषा बदलली:', currentLabel: 'निवडलेली' },
    onboarding: { heroTitle: 'तुमच्या भाषेत बोलून कोणताही विषय सहज शिका.', ctaStart: 'शिकणे सुरू करा', skip: 'वगळा', chooseFromAllBtn: 'सर्व ३२ भाषा पहा' },
    dashboard: { continueLearning: 'शिकणे सुरू ठेवा', quickActions: 'त्वरित कृती', askAiTutor: 'AI शिक्षकाला विचारा', takeQuiz: 'प्रश्नमंजुषा द्या', exploreSubjects: 'धडे पहा', recommendedLessons: 'शिफारस केलेले धडे', recentActivity: 'अलीकडील क्रियाकलाप', kpiCompletedLessons: 'पूर्ण धडे', kpiQuizAverage: 'सरासरी गुण', kpiDailyStreak: 'दैनिक स्ट्रीक', kpiStudyGoal: 'आजचे ध्येय' },
    tutor: { title: 'बहुभाषिक AI शिक्षक', explanationLanguageLabel: 'स्पष्टीकरण भाषा', targetLearningLabel: 'शिकण्याची भाषा (पर्यायी)', inputPlaceholder: 'मराठीत प्रश्न विचारा...' },
    explore: { title: 'धडे शोधा', generateButton: 'धडा तयार करा', openLesson: 'धडा उघडा' },
    quiz: { title: 'व्हॉइस प्रश्नमंजुषा', submitAnswer: 'उत्तर सबमिट करा', nextQuestion: 'पुढील प्रश्न', resultsTitle: 'प्रश्नमंजुषा पूर्ण' },
    progress: { title: 'शिक्षण प्रगती', readProgressSummary: 'प्रगती ऐका' },
    settings: { title: 'सेटिंग्ज', languageSection: 'भाषा आणि लिपी', voiceSection: 'आवाज आणि स्पीच' },
    accessibility: { title: 'व्हॉइस-फर्स्ट सुलभता', hearProgressBtn: 'माझी प्रगती ऐका', readScreenBtn: 'हे पान वाचा' },
  },

  // ── Gujarati (ગુજરાતી) ────────────────────────────────────────────────────
  gu: {
    appTagline: 'વોઇસ-ફર્સ્ટ બહુભાષી AI શિક્ષણ',
    greetingMorning: 'સુપ્રભાત',
    greetingAfternoon: 'શુભ બપોર',
    greetingEvening: 'શુભ સાંજ',
    listenButton: 'બોલવા માટે દબાવો',
    stopListeningButton: 'સાંભળવાનું બંધ કરો',
    nav: { dashboard: 'ડેશબોર્ડ', tutor: 'AI શિક્ષક', explore: 'પાઠ', lesson: 'પાઠ', quiz: 'ક્વિઝ', progress: 'પ્રગતિ', settings: 'સેટિંગ્સ', accessibility: 'સુગમતા' },
    common: { back: 'પાછા', close: 'બંધ કરો', cancel: 'રદ કરો', save: 'સાચવો', search: 'શોધો', readPage: 'પેજ વાંચો', readAloud: 'સાંભળો', stopSpeaking: 'રોકો', openVoice: 'વોઇસ સહાયક', changeLanguage: 'ભાષા બદલો', currentLanguage: 'વર્તમાન ભાષા', completed: 'પૂર્ણ', start: 'શરૂ કરો', continue: 'ચાલુ રાખો', send: 'મોકલો', all: 'બધા' },
    languagePicker: { title: 'તમારી ભાષા પસંદ કરો', subtitle: '૩૨ ભારતીય અને આંતરરાષ્ટ્રીય ભાષાઓ.', searchPlaceholder: 'ભાષાનું નામ અથવા કોડ શોધો...', groupMajorIndian: 'મુખ્ય ભારતીય ભાષાઓ', groupAdditionalIndian: 'અન્ય ભારતીય ભાષાઓ', groupInternational: 'આંતરરાષ્ટ્રીય ભાષાઓ', switchedToast: 'ભાષા બદલાઈ:', currentLabel: 'પસંદ કરેલ' },
    onboarding: { heroTitle: 'તમારી પોતાની ભાષામાં બોલીને સરળતાથી કંઈપણ શીખો.', ctaStart: 'શીખવાનું શરૂ કરો', skip: 'છોડો', chooseFromAllBtn: 'બધી ૩૨ ભાષાઓ જુઓ' },
    dashboard: { continueLearning: 'શીખવાનું ચાલુ રાખો', quickActions: 'ઝડપી ક્રિયાઓ', askAiTutor: 'AI શિક્ષકને પૂછો', takeQuiz: 'ક્વિઝ આપો', exploreSubjects: 'પાઠ જુઓ', recommendedLessons: 'સૂચવેલા પાઠ', recentActivity: 'તાજેતરની પ્રવૃત્તિ', kpiCompletedLessons: 'પૂર્ણ પાઠ', kpiQuizAverage: 'ક્વિઝ સરેરાશ', kpiDailyStreak: 'દૈનિક સ્ટ્રીક', kpiStudyGoal: 'આજનું લક્ષ્ય' },
    tutor: { title: 'બહુભાષી AI શિક્ષક', explanationLanguageLabel: 'સમજૂતીની ભાષા', targetLearningLabel: 'શીખવાની ભાષા (વૈકલ્પિક)', inputPlaceholder: 'ગુજરાતીમાં પ્રશ્ન પૂછો...' },
    explore: { title: 'પાઠ શોધો', generateButton: 'પાઠ બનાવો', openLesson: 'પાઠ ખોલો' },
    quiz: { title: 'વોઇસ ક્વિઝ', submitAnswer: 'જવાબ સબમિટ કરો', nextQuestion: 'આગળનો પ્રશ્ન', resultsTitle: 'ક્વિઝ પૂર્ણ' },
    progress: { title: 'શીખવાની પ્રગતિ', readProgressSummary: 'પ્રગતિ સાંભળો' },
    settings: { title: 'સેટિંગ્સ', languageSection: 'ભાષા અને લિપિ', voiceSection: 'વોઇસ અને સ્પીચ' },
    accessibility: { title: 'વોઇસ-ફર્સ્ટ સુગમતા', hearProgressBtn: 'મારી પ્રગતિ સાંભળો', readScreenBtn: 'આ પેજ વાંચો' },
  },

  // ── Punjabi (ਪੰਜਾਬੀ) ──────────────────────────────────────────────────────
  pa: {
    appTagline: 'ਵੌਇਸ-ਫਰਸਟ ਬਹੁਭਾਸ਼ੀ AI ਸਿੱਖਿਆ',
    greetingMorning: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ',
    greetingAfternoon: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ',
    greetingEvening: 'ਸ਼ੁਭ ਸ਼ਾਮ',
    listenButton: 'ਬੋਲਣ ਲਈ ਦਬਾਓ',
    stopListeningButton: 'ਸੁਣਨਾ ਬੰਦ ਕਰੋ',
    nav: { dashboard: 'ਡੈਸ਼ਬੋਰਡ', tutor: 'AI ਅਧਿਆਪਕ', explore: 'ਪਾਠ', lesson: 'ਪਾਠ', quiz: 'ਕੁਇਜ਼', progress: 'ਤਰੱਕੀ', settings: 'ਸੈਟਿੰਗਾਂ', accessibility: 'ਪਹੁੰਚਯੋਗਤਾ' },
    common: { back: 'ਪਿੱਛੇ', close: 'ਬੰਦ ਕਰੋ', cancel: 'ਰੱਦ ਕਰੋ', save: 'ਸੰਭਾਲੋ', search: 'ਖੋਜੋ', readPage: 'ਪੰਨਾ ਪੜ੍ਹੋ', readAloud: 'ਸੁਣੋ', stopSpeaking: 'ਰੋਕੋ', openVoice: 'ਵੌਇਸ ਸਹਾਇਕ', changeLanguage: 'ਭਾਸ਼ਾ ਬਦਲੋ', currentLanguage: 'ਮੌਜੂਦਾ ਭਾਸ਼ਾ', completed: 'ਪੂਰਾ', start: 'ਸ਼ੁਰੂ ਕਰੋ', continue: 'ਜਾਰੀ ਰੱਖੋ', send: 'ਭੇਜੋ', all: 'ਸਭ' },
    languagePicker: { title: 'ਆਪਣੀ ਭਾਸ਼ਾ ਚੁਣੋ', subtitle: '32 ਭਾਰਤੀ ਅਤੇ ਅੰਤਰਰਾਸ਼ਟਰੀ ਭਾਸ਼ਾਵਾਂ।', searchPlaceholder: 'ਭਾਸ਼ਾ ਦਾ ਨਾਮ ਜਾਂ ਕੋਡ ਖੋਜੋ...', groupMajorIndian: 'ਮੁੱਖ ਭਾਰਤੀ ਭਾਸ਼ਾਵਾਂ', groupAdditionalIndian: 'ਹੋਰ ਭਾਰਤੀ ਭਾਸ਼ਾਵਾਂ', groupInternational: 'ਅੰਤਰਰਾਸ਼ਟਰੀ ਭਾਸ਼ਾਵਾਂ', switchedToast: 'ਭਾਸ਼ਾ ਬਦਲੀ ਗਈ:', currentLabel: 'ਚੁਣੀ ਹੋਈ' },
    onboarding: { heroTitle: 'ਆਪਣੀ ਭਾਸ਼ਾ ਵਿੱਚ ਬੋਲ ਕੇ ਕੁਝ ਵੀ ਆਸਾਨੀ ਨਾਲ ਸਿੱਖੋ।', ctaStart: 'ਸਿੱਖਣਾ ਸ਼ੁਰੂ ਕਰੋ', skip: 'ਛੱਡੋ', chooseFromAllBtn: 'ਸਾਰੀਆਂ 32 ਭਾਸ਼ਾਵਾਂ ਵੇਖੋ' },
    dashboard: { continueLearning: 'ਸਿੱਖਣਾ ਜਾਰੀ ਰੱਖੋ', quickActions: 'ਤੇਜ਼ ਕਾਰਵਾਈਆਂ', askAiTutor: 'AI ਅਧਿਆਪਕ ਨੂੰ ਪੁੱਛੋ', takeQuiz: 'ਕੁਇਜ਼ ਦਿਓ', exploreSubjects: 'ਪਾਠ ਵੇਖੋ', recommendedLessons: 'ਸਿਫ਼ਾਰਸ਼ ਕੀਤੇ ਪਾਠ', recentActivity: 'ਤਾਜ਼ਾ ਗਤੀਵਿਧੀ', kpiCompletedLessons: 'ਪੂਰੇ ਪਾਠ', kpiQuizAverage: 'ਕੁਇਜ਼ ਔਸਤ', kpiDailyStreak: 'ਰੋਜ਼ਾਨਾ ਸਟ੍ਰੀਕ', kpiStudyGoal: 'ਅੱਜ ਦਾ ਟੀਚਾ' },
    tutor: { title: 'ਬਹੁਭਾਸ਼ੀ AI ਅਧਿਆਪਕ', explanationLanguageLabel: 'ਵਿਆਖਿਆ ਭਾਸ਼ਾ', targetLearningLabel: 'ਸਿੱਖਣ ਵਾਲੀ ਭਾਸ਼ਾ (ਵਿਕਲਪਿਕ)', inputPlaceholder: 'ਪੰਜਾਬੀ ਵਿੱਚ ਸਵਾਲ ਪੁੱਛੋ...' },
    explore: { title: 'ਪਾਠ ਖੋਜੋ', generateButton: 'ਪਾਠ ਬਣਾਓ', openLesson: 'ਪਾਠ ਖੋਲ੍ਹੋ' },
    quiz: { title: 'ਵੌਇਸ ਕੁਇਜ਼', submitAnswer: 'ਜਵਾਬ ਜਮ੍ਹਾਂ ਕਰੋ', nextQuestion: 'ਅਗਲਾ ਸਵਾਲ', resultsTitle: 'ਕੁਇਜ਼ ਪੂਰਾ ਹੋਇਆ' },
    progress: { title: 'ਸਿੱਖਣ ਦੀ ਤਰੱਕੀ', readProgressSummary: 'ਤਰੱਕੀ ਸੁਣੋ' },
    settings: { title: 'ਸੈਟਿੰਗਾਂ', languageSection: 'ਭਾਸ਼ਾ ਅਤੇ ਲਿਪੀ', voiceSection: 'ਵੌਇਸ ਅਤੇ ਸਪੀਚ' },
    accessibility: { title: 'ਵੌਇਸ-ਫਰਸਟ ਪਹੁੰਚਯੋਗਤਾ', hearProgressBtn: 'ਮੇਰੀ ਤਰੱਕੀ ਸੁਣੋ', readScreenBtn: 'ਇਹ ਪੰਨਾ ਪੜ੍ਹੋ' },
  },

  // ── Odia (ଓଡ଼ିଆ) ──────────────────────────────────────────────────────────
  or: {
    appTagline: 'ଭଏସ୍-ଫାଷ୍ଟ ବହୁଭାଷୀ AI ଶିକ୍ଷା',
    greetingMorning: 'ସୁପ୍ରଭାତ',
    greetingAfternoon: 'ଶୁଭ ଅପରାହ୍ନ',
    greetingEvening: 'ଶୁଭ ସନ୍ଧ୍ୟା',
    listenButton: 'କହିବା ପାଇଁ ଦବାନ୍ତୁ',
    stopListeningButton: 'ଶୁଣିବା ବନ୍ଦ କରନ୍ତୁ',
    nav: { dashboard: 'ଡ୍ୟାସବୋର୍ଡ', tutor: 'AI ଶିକ୍ଷକ', explore: 'ପାଠ', lesson: 'ପାଠ', quiz: 'କୁଇଜ୍', progress: 'ଅଗ୍ରଗତି', settings: 'ସେଟିଂସ୍', accessibility: 'ସୁଗମତା' },
    common: { back: 'ପଛକୁ', close: 'ବନ୍ଦ', cancel: 'ବାତିଲ୍', save: 'ସେଭ୍', search: 'ଖୋଜନ୍ତୁ', readPage: 'ପୃଷ୍ଠା ପଢ଼ନ୍ତୁ', readAloud: 'ଶୁଣନ୍ତୁ', stopSpeaking: 'ରୋକନ୍ତୁ', openVoice: 'ଭଏସ୍ ସହାୟକ', changeLanguage: 'ଭାଷା ବଦଳାନ୍ତୁ', currentLanguage: 'ବର୍ତ୍ତମାନ ଭାଷା', completed: 'ସମ୍ପୂର୍ଣ୍ଣ', start: 'ଆରମ୍ଭ', continue: 'ଜାରି ରଖନ୍ତୁ', send: 'ପଠାନ୍ତୁ', all: 'ସବୁ' },
    languagePicker: { title: 'ଆପଣଙ୍କ ଭାଷା ବାଛନ୍ତୁ', subtitle: '୩୨ଟି ଭାରତୀୟ ଏବଂ ଆନ୍ତର୍ଜାତୀୟ ଭାଷା।', groupMajorIndian: 'ପ୍ରମୁଖ ଭାରତୀୟ ଭାଷା', groupAdditionalIndian: 'ଅନ୍ୟାନ୍ୟ ଭାରତୀୟ ଭାଷା', groupInternational: 'ଆନ୍ତର୍ଜାତୀୟ ଭାଷା', switchedToast: 'ଭାଷା ବଦଳାଗଲା:', currentLabel: 'ବଚ୍ଛିତ' },
    onboarding: { heroTitle: 'ନିଜ ଭାଷାରେ କଥା ହୋଇ ସହଜରେ ଯେକୌଣସି ବିଷୟ ଶିଖନ୍ତୁ।', ctaStart: 'ଶିଖିବା ଆରମ୍ଭ କରନ୍ତୁ', skip: 'ଛାଡ଼ନ୍ତୁ', chooseFromAllBtn: 'ସମସ୍ତ ୩୨ ଭାଷା ଦେଖନ୍ତୁ' },
    dashboard: { continueLearning: 'ଶିଖିବା ଜାରି ରଖନ୍ତୁ', quickActions: 'ତ୍ୱରିତ କାର୍ଯ୍ୟ', askAiTutor: 'AI ଶିକ୍ଷକଙ୍କୁ ପଚାରନ୍ତୁ', takeQuiz: 'କୁଇଜ୍ ଦିଅନ୍ତୁ', exploreSubjects: 'ପାଠ ଦେଖନ୍ତୁ' },
    tutor: { title: 'ବହୁଭାଷୀ AI ଶିକ୍ଷକ', inputPlaceholder: 'ଓଡ଼ିଆରେ ପ୍ରଶ୍ନ ପଚାରନ୍ତୁ...' },
    explore: { title: 'ପାଠ ଖୋଜନ୍ତୁ', generateButton: 'ପାଠ ତିଆରି କରନ୍ତୁ', openLesson: 'ପାଠ ଖୋଲନ୍ତୁ' },
    quiz: { title: 'ଭଏସ୍ କୁଇଜ୍', submitAnswer: 'ଉତ୍ତର ଦାଖଲ କରନ୍ତୁ', nextQuestion: 'ପରବର୍ତ୍ତୀ ପ୍ରଶ୍ନ' },
    progress: { title: 'ଶିକ୍ଷା ଅଗ୍ରଗତି', readProgressSummary: 'ଅଗ୍ରଗତି ଶୁଣନ୍ତୁ' },
    settings: { title: 'ସେଟିଂସ୍', languageSection: 'ଭାଷା ଏବଂ ଲିପି' },
    accessibility: { title: 'ଭଏସ୍-ଫାଷ୍ଟ ସୁଗମତା', hearProgressBtn: 'ମୋର ଅଗ୍ରଗତି ଶୁଣନ୍ତୁ', readScreenBtn: 'ଏହି ପୃଷ୍ଠା ପଢ଼ନ୍ତୁ' },
  },

  // ── Assamese (অসমীয়া) ───────────────────────────────────────────────────
  as: {
    appTagline: 'ভইচ-ফাৰ্ষ্ট বহুভাষিক AI শিক্ষা',
    greetingMorning: 'সুপ্ৰভাত',
    greetingAfternoon: 'শুভ বিয়লি',
    greetingEvening: 'শুভ সন্ধিয়া',
    listenButton: 'ক’বলৈ টিপক',
    stopListeningButton: 'শুনা বন্ধ কৰক',
    nav: { dashboard: 'ডেছব’ৰ্ড', tutor: 'AI শিক্ষক', explore: 'পাঠ', lesson: 'পাঠ', quiz: 'কুইজ', progress: 'অগ্ৰগতি', settings: 'ছেটিংছ', accessibility: 'অভিগম্যতা' },
    common: { back: 'পিছলৈ', close: 'বন্ধ কৰক', cancel: 'বাতিল', save: 'সংৰক্ষণ', search: 'বিচাৰক', readPage: 'পৃষ্ঠা পঢ়ক', readAloud: 'শুনক', stopSpeaking: 'ৰখাওক', openVoice: 'ভইচ সহায়ক', changeLanguage: 'ভাষা সলনি কৰক', currentLanguage: 'বৰ্তমান ভাষা', completed: 'সম্পূৰ্ণ', start: 'আৰম্ভ', continue: 'অব্যাহত ৰাখক', send: 'পঠিয়াওক', all: 'সকলো' },
    languagePicker: { title: 'আপোনাৰ ভাষা বাছনি কৰক', subtitle: '৩২টা ভাৰতীয় আৰু আন্তৰ্জাতিক ভাষা।', groupMajorIndian: 'মুখ্য ভাৰতীয় ভাষা', groupAdditionalIndian: 'অন্যান্য ভাৰতীয় ভাষা', groupInternational: 'আন্তৰ্জাতিক ভাষা', switchedToast: 'ভাষা সলনি কৰা হ’ল:', currentLabel: 'নিৰ্বাচিত' },
    onboarding: { heroTitle: 'নিজৰ ভাষাত কথা পাতি সহজতে যিকোনো বিষয় শিকক।', ctaStart: 'শিকা আৰম্ভ কৰক', skip: 'এৰি যাওক', chooseFromAllBtn: 'সকলো ৩২টা ভাষা চাওক' },
    dashboard: { continueLearning: 'শিকা অব্যাহত ৰাখক', quickActions: 'দ্ৰুত কাৰ্য্য', askAiTutor: 'AI শিক্ষকক সোধক', takeQuiz: 'কুইজ দিয়ক', exploreSubjects: 'পাঠ চাওক' },
    tutor: { title: 'বহুভাষিক AI শিক্ষক', inputPlaceholder: 'অসমীয়াত প্ৰশ্ন সোধক...' },
    explore: { title: 'পাঠ অন্বেষণ কৰক', generateButton: 'পাঠ তৈয়াৰ কৰক', openLesson: 'পাঠ খোলক' },
    quiz: { title: 'ভইচ কুইজ', submitAnswer: 'উত্তৰ জমা দিয়ক', nextQuestion: 'পৰৱৰ্তী প্ৰশ্ন' },
    progress: { title: 'শিকাৰ অগ্ৰগতি', readProgressSummary: 'অগ্ৰগতি শুনক' },
    settings: { title: 'ছেটিংছ', languageSection: 'ভাষা আৰু লিপি' },
    accessibility: { title: 'ভইচ-ফাৰ্ষ্ট অভিগম্যতা', hearProgressBtn: 'মোৰ অগ্ৰগতি শুনক', readScreenBtn: 'এই পৃষ্ঠা পঢ়ক' },
  },

  // ── Urdu (اردو — RTL) ─────────────────────────────────────────────────────
  ur: {
    appTagline: 'وائس فرسٹ کثیر لسانی AI تعلیم',
    skipToContent: 'مرکزی مواد پر جائیں',
    greetingMorning: 'صبح بخیر',
    greetingAfternoon: 'سہ پہر بخیر',
    greetingEvening: 'شام بخیر',
    voicePromptPlaceholder: 'مائیک دبائیں اور اردو میں کچھ بھی پوچھیں...',
    listenButton: 'بولنے کے لیے دبائیں',
    stopListeningButton: 'سننا بند کریں',
    nav: { dashboard: 'ڈیش بورڈ', tutor: 'AI ٹیوٹر', explore: 'اسباق', lesson: 'سبق', quiz: 'کوئز', progress: 'پیش رفت', settings: 'ترتیبات', accessibility: 'رسائی' },
    common: { back: 'واپس', close: 'بند کریں', cancel: 'منسوخ', save: 'محفوظ کریں', search: 'تلاش کریں', readPage: 'صفحہ پڑھیں', readAloud: 'بلند آواز میں سنیں', stopSpeaking: 'روکیں', openVoice: 'وائس اسسٹنٹ', changeLanguage: 'زبان تبدیل کریں', currentLanguage: 'موجودہ زبان', completed: 'مکمل', start: 'شروع کریں', continue: 'جاری رکھیں', send: 'بھیجیں', all: 'سب' },
    languagePicker: { title: 'اپنی زبان منتخب کریں', subtitle: '32 ہندوستانی اور بین الاقوامی زبانیں — آپ کی پیش رفت محفوظ رہتی ہے۔', searchPlaceholder: 'زبان کا نام یا کوڈ تلاش کریں...', groupMajorIndian: 'اہم ہندوستانی زبانیں', groupAdditionalIndian: 'مزید ہندوستانی زبانیں', groupInternational: 'بین الاقوامی زبانیں', switchedToast: 'زبان تبدیل ہو گئی:', currentLabel: 'منتخب شدہ' },
    onboarding: { heroTitle: 'اپنی زبان میں بول کر کچھ بھی آسانی سے سیکھیں۔', ctaStart: 'سیکھنا شروع کریں', skip: 'چھوڑیں', chooseFromAllBtn: 'تمام 32 زبانیں دیکھیں' },
    dashboard: { continueLearning: 'سیکھنا جاری رکھیں', quickActions: 'فوری اقدامات', askAiTutor: 'AI ٹیوٹر سے پوچھیں', takeQuiz: 'کوئز دیں', exploreSubjects: 'اسباق دیکھیں', recommendedLessons: 'تجویز کردہ اسباق', recentActivity: 'حالیہ سرگرمی', kpiCompletedLessons: 'مکمل اسباق', kpiQuizAverage: 'کوئز اوسط', kpiDailyStreak: 'روزانہ سلسلہ', kpiStudyGoal: 'آج کا ہدف' },
    tutor: { title: 'کثیر لسانی AI ٹیوٹر', explanationLanguageLabel: 'وضاحت کی زبان', targetLearningLabel: 'سیکھنے کی زبان (اختیاری)', inputPlaceholder: 'اردو میں سوال پوچھیں...' },
    explore: { title: 'اسباق تلاش کریں', generateButton: 'سبق بنائیں', openLesson: 'سبق کھولیں' },
    quiz: { title: 'وائس کوئز', submitAnswer: 'جواب جمع کرائیں', nextQuestion: 'اگلا سوال', resultsTitle: 'کوئز مکمل' },
    progress: { title: 'سیکھنے کی پیش رفت', readProgressSummary: 'پیش رفت سنیں' },
    settings: { title: 'ترتیبات', languageSection: 'زبان اور رسم الخط', voiceSection: 'آواز اور اسپیچ' },
    accessibility: { title: 'وائس فرسٹ رسائی مرکز', hearProgressBtn: 'میری پیش رفت سنیں', readScreenBtn: 'یہ صفحہ پڑھیں' },
  },

  // ── Spanish (Español) ─────────────────────────────────────────────────────
  es: {
    appTagline: 'Aprendizaje con IA multilingüe por voz',
    skipToContent: 'Saltar al contenido principal',
    greetingMorning: 'Buenos días',
    greetingAfternoon: 'Buenas tardes',
    greetingEvening: 'Buenas noches',
    voicePromptPlaceholder: 'Toca el micrófono y pregunta cualquier tema en español...',
    listenButton: 'Toca para hablar',
    stopListeningButton: 'Dejar de escuchar',
    nav: { dashboard: 'Inicio', tutor: 'Tutor IA', explore: 'Explorar', lesson: 'Lección', quiz: 'Cuestionario', progress: 'Progreso', settings: 'Ajustes', accessibility: 'Accesibilidad' },
    common: { back: 'Volver', close: 'Cerrar', cancel: 'Cancelar', save: 'Guardar', reset: 'Restablecer', retry: 'Reintentar', search: 'Buscar', loading: 'Cargando...', readPage: 'Leer página', readAloud: 'Leer en voz alta', stopSpeaking: 'Detener', pause: 'Pausar', resume: 'Reanudar', repeat: 'Repetir', openVoice: 'Asistente de voz', changeLanguage: 'Cambiar idioma', currentLanguage: 'Idioma actual', completed: 'Completado', start: 'Empezar', continue: 'Continuar', send: 'Enviar', clear: 'Limpiar', all: 'Todos' },
    languagePicker: { title: 'Elige tu idioma', subtitle: '32 idiomas indios e internacionales sin perder tu progreso.', searchPlaceholder: 'Busca por nombre, escritura o código...', groupMajorIndian: 'Idiomas principales de la India', groupAdditionalIndian: 'Otros idiomas de la India', groupInternational: 'Idiomas internacionales', switchedToast: 'Idioma cambiado a', currentLabel: 'Seleccionado' },
    onboarding: { heroTitle: 'Aprende cualquier tema hablando de forma natural en tu propio idioma.', ctaStart: 'Comenzar a aprender', skip: 'Omitir', chooseFromAllBtn: 'Explorar los 32 idiomas' },
    dashboard: { subtitle: 'Usa comandos de voz o continúa tu ruta de aprendizaje.', continueLearning: 'Continuar aprendiendo', quickActions: 'Acciones rápidas', askAiTutor: 'Preguntar al Tutor IA', takeQuiz: 'Hacer un cuestionario', exploreSubjects: 'Explorar lecciones', recommendedLessons: 'Lecciones recomendadas', recentActivity: 'Actividad reciente', kpiCompletedLessons: 'Lecciones listas', kpiQuizAverage: 'Promedio', kpiDailyStreak: 'Racha diaria', kpiStudyGoal: 'Meta de hoy' },
    tutor: { title: 'Tutor IA Multilingüe', explanationLanguageLabel: 'Idioma de explicación', targetLearningLabel: 'Idioma a aprender (opcional)', sameAsExplanation: 'Materias generales (mismo idioma)', inputPlaceholder: 'Haz una pregunta o di "Enséñame inglés usando español"...' },
    explore: { title: 'Explorar lecciones', generateTitle: 'Generar cualquier lección con IA', generateButton: 'Generar lección', openLesson: 'Abrir lección' },
    quiz: { title: 'Cuestionario por voz', submitAnswer: 'Enviar respuesta', nextQuestion: 'Siguiente', resultsTitle: 'Cuestionario completado' },
    progress: { title: 'Progreso de aprendizaje', readProgressSummary: 'Escuchar resumen de progreso', lessonsCompleted: 'Lecciones completadas', quizzesTaken: 'Cuestionarios', averageScore: 'Puntuación media', currentStreak: 'Racha de días' },
    settings: { title: 'Ajustes', languageSection: 'Idioma y escritura', voiceSection: 'Voz y habla', appearanceSection: 'Apariencia y accesibilidad' },
    accessibility: { title: 'Centro de accesibilidad por voz', hearProgressBtn: 'Escuchar mi progreso', readScreenBtn: 'Leer esta página' },
  },

  // ── French (Français) ─────────────────────────────────────────────────────
  fr: {
    appTagline: 'Apprentissage IA multilingue par la voix',
    skipToContent: 'Aller au contenu principal',
    greetingMorning: 'Bonjour',
    greetingAfternoon: 'Bon après-midi',
    greetingEvening: 'Bonsoir',
    listenButton: 'Appuyer pour parler',
    stopListeningButton: 'Arrêter l’écoute',
    nav: { dashboard: 'Accueil', tutor: 'Tuteur IA', explore: 'Explorer', lesson: 'Leçon', quiz: 'Quiz', progress: 'Progrès', settings: 'Paramètres', accessibility: 'Accessibilité' },
    common: { back: 'Retour', close: 'Fermer', cancel: 'Annuler', save: 'Enregistrer', search: 'Rechercher', readPage: 'Lire la page', readAloud: 'Lire à voix haute', stopSpeaking: 'Arrêter', openVoice: 'Assistant vocal', changeLanguage: 'Changer de langue', currentLanguage: 'Langue actuelle', completed: 'Terminé', start: 'Commencer', continue: 'Continuer', send: 'Envoyer', all: 'Tous' },
    languagePicker: { title: 'Choisissez votre langue', subtitle: '32 langues indiennes et internationales sans perdre vos progrès.', searchPlaceholder: 'Rechercher par nom ou code...', groupMajorIndian: 'Principales langues indiennes', groupAdditionalIndian: 'Autres langues indiennes', groupInternational: 'Langues internationales', switchedToast: 'Langue changée en', currentLabel: 'Sélectionnée' },
    onboarding: { heroTitle: 'Apprenez n’importe quel sujet en parlant naturellement dans votre langue.', ctaStart: 'Commencer à apprendre', skip: 'Passer', chooseFromAllBtn: 'Parcourir les 32 langues' },
    dashboard: { continueLearning: 'Continuer l’apprentissage', quickActions: 'Actions rapides', askAiTutor: 'Demander au Tuteur IA', takeQuiz: 'Faire un quiz', exploreSubjects: 'Explorer les leçons', recommendedLessons: 'Leçons recommandées', recentActivity: 'Activité récente', kpiCompletedLessons: 'Leçons terminées', kpiQuizAverage: 'Moyenne quiz', kpiDailyStreak: 'Série quotidienne', kpiStudyGoal: 'Objectif du jour' },
    tutor: { title: 'Tuteur IA Multilingue', explanationLanguageLabel: 'Langue d’explication', targetLearningLabel: 'Langue à apprendre (optionnel)', inputPlaceholder: 'Posez votre question en français...' },
    explore: { title: 'Explorer les leçons', generateButton: 'Générer une leçon', openLesson: 'Ouvrir la leçon' },
    quiz: { title: 'Quiz vocal interactif', submitAnswer: 'Valider la réponse', nextQuestion: 'Suivant', resultsTitle: 'Quiz terminé' },
    progress: { title: 'Progression', readProgressSummary: 'Écouter le résumé' },
    settings: { title: 'Paramètres', languageSection: 'Langue et écriture', voiceSection: 'Voix et parole' },
    accessibility: { title: 'Centre d’accessibilité vocale', hearProgressBtn: 'Écouter mes progrès', readScreenBtn: 'Lire cette page' },
  },

  // ── German (Deutsch) ──────────────────────────────────────────────────────
  de: {
    appTagline: 'Sprachgestütztes mehrsprachiges KI-Lernen',
    skipToContent: 'Zum Hauptinhalt springen',
    greetingMorning: 'Guten Morgen',
    greetingAfternoon: 'Guten Tag',
    greetingEvening: 'Guten Abend',
    listenButton: 'Zum Sprechen tippen',
    stopListeningButton: 'Zuhören beenden',
    nav: { dashboard: 'Übersicht', tutor: 'KI-Tutor', explore: 'Entdecken', lesson: 'Lektion', quiz: 'Quiz', progress: 'Fortschritt', settings: 'Einstellungen', accessibility: 'Barrierefreiheit' },
    common: { back: 'Zurück', close: 'Schließen', cancel: 'Abbrechen', save: 'Speichern', search: 'Suchen', readPage: 'Seite vorlesen', readAloud: 'Vorlesen', stopSpeaking: 'Stoppen', openVoice: 'Sprachassistent', changeLanguage: 'Sprache ändern', currentLanguage: 'Aktuelle Sprache', completed: 'Abgeschlossen', start: 'Starten', continue: 'Fortfahren', send: 'Senden', all: 'Alle' },
    languagePicker: { title: 'Sprache auswählen', subtitle: '32 indische und internationale Sprachen.', searchPlaceholder: 'Nach Sprache oder Code suchen...', groupMajorIndian: 'Wichtige indische Sprachen', groupAdditionalIndian: 'Weitere indische Sprachen', groupInternational: 'Internationale Sprachen', switchedToast: 'Sprache geändert zu', currentLabel: 'Ausgewählt' },
    onboarding: { heroTitle: 'Lerne jedes Thema ganz natürlich durch Sprechen in deiner Sprache.', ctaStart: 'Lernen starten', skip: 'Überspringen', chooseFromAllBtn: 'Alle 32 Sprachen ansehen' },
    dashboard: { continueLearning: 'Weiterlernen', quickActions: 'Schnellaktionen', askAiTutor: 'KI-Tutor fragen', takeQuiz: 'Quiz starten', exploreSubjects: 'Lektionen entdecken', recommendedLessons: 'Empfohlene Lektionen', recentActivity: 'Letzte Aktivitäten', kpiCompletedLessons: 'Lektionen fertig', kpiQuizAverage: 'Quiz-Schnitt', kpiDailyStreak: 'Tages-Serie', kpiStudyGoal: 'Tagesziel' },
    tutor: { title: 'Mehrsprachiger KI-Tutor', explanationLanguageLabel: 'Erklärungssprache', targetLearningLabel: 'Lernsprache (optional)', inputPlaceholder: 'Stelle eine Frage auf Deutsch...' },
    explore: { title: 'Lektionen entdecken', generateButton: 'Lektion erstellen', openLesson: 'Lektion öffnen' },
    quiz: { title: 'Sprach-Quiz', submitAnswer: 'Antwort absenden', nextQuestion: 'Weiter', resultsTitle: 'Quiz abgeschlossen' },
    progress: { title: 'Lernfortschritt', readProgressSummary: 'Fortschritt vorlesen' },
    settings: { title: 'Einstellungen', languageSection: 'Sprache & Schrift', voiceSection: 'Stimme & Sprache' },
    accessibility: { title: 'Sprach-Barrierefreiheit', hearProgressBtn: 'Fortschritt anhören', readScreenBtn: 'Diese Seite vorlesen' },
  },

  // ── Portuguese (Português) ────────────────────────────────────────────────
  pt: {
    appTagline: 'Aprendizado com IA multilíngue por voz',
    greetingMorning: 'Bom dia',
    greetingAfternoon: 'Boa tarde',
    greetingEvening: 'Boa noite',
    listenButton: 'Tocar para falar',
    stopListeningButton: 'Parar de ouvir',
    nav: { dashboard: 'Painel', tutor: 'Tutor IA', explore: 'Explorar', lesson: 'Lição', quiz: 'Quiz', progress: 'Progresso', settings: 'Configurações', accessibility: 'Acessibilidade' },
    common: { back: 'Voltar', close: 'Fechar', cancel: 'Cancelar', save: 'Salvar', search: 'Pesquisar', readPage: 'Ler página', readAloud: 'Ler em voz alta', stopSpeaking: 'Parar', openVoice: 'Assistente de voz', changeLanguage: 'Mudar idioma', currentLanguage: 'Idioma atual', completed: 'Concluído', start: 'Iniciar', continue: 'Continuar', send: 'Enviar', all: 'Todos' },
    languagePicker: { title: 'Escolha seu idioma', subtitle: '32 idiomas indianos e internacionais.', groupMajorIndian: 'Principais idiomas indianos', groupAdditionalIndian: 'Outros idiomas indianos', groupInternational: 'Idiomas internacionais', switchedToast: 'Idioma alterado para', currentLabel: 'Selecionado' },
    onboarding: { heroTitle: 'Aprenda qualquer assunto falando naturalmente no seu idioma.', ctaStart: 'Começar a aprender', skip: 'Pular', chooseFromAllBtn: 'Ver todos os 32 idiomas' },
    dashboard: { continueLearning: 'Continuar aprendendo', quickActions: 'Ações rápidas', askAiTutor: 'Perguntar ao Tutor IA', takeQuiz: 'Fazer um quiz', exploreSubjects: 'Explorar lições' },
    tutor: { title: 'Tutor IA Multilíngue', inputPlaceholder: 'Faça uma pergunta em português...' },
    explore: { title: 'Explorar lições', generateButton: 'Gerar lição', openLesson: 'Abrir lição' },
    quiz: { title: 'Quiz por voz', submitAnswer: 'Enviar resposta', nextQuestion: 'Próxima', resultsTitle: 'Quiz concluído' },
    progress: { title: 'Progresso de aprendizado', readProgressSummary: 'Ouvir resumo' },
    settings: { title: 'Configurações', languageSection: 'Idioma e escrita' },
    accessibility: { title: 'Acessibilidade por voz', hearProgressBtn: 'Ouvir meu progresso', readScreenBtn: 'Ler esta página' },
  },

  // ── Arabic (العربية — RTL) ────────────────────────────────────────────────
  ar: {
    appTagline: 'تعلم ذكي متعدد اللغات بالصوت أولاً',
    skipToContent: 'الانتقال إلى المحتوى الرئيسي',
    greetingMorning: 'صباح الخير',
    greetingAfternoon: 'مساء الخير',
    greetingEvening: 'مساء الخير',
    voicePromptPlaceholder: 'اضغط على الميكروفون واسأل أي شيء بالعربية...',
    listenButton: 'اضغط للتحدث',
    stopListeningButton: 'إيقاف الاستماع',
    nav: { dashboard: 'الرئيسية', tutor: 'المعلم الذكي', explore: 'استكشاف', lesson: 'الدرس', quiz: 'اختبار', progress: 'التقدم', settings: 'الإعدادات', accessibility: 'إمكانية الوصول' },
    common: { back: 'رجوع', close: 'إغلاق', cancel: 'إلغاء', save: 'حفظ', search: 'بحث', readPage: 'اقرأ الصفحة', readAloud: 'قراءة بصوت عالٍ', stopSpeaking: 'إيقاف', openVoice: 'المساعد الصوتي', changeLanguage: 'تغيير اللغة', currentLanguage: 'اللغة الحالية', completed: 'مكتمل', start: 'ابدأ', continue: 'متابعة', send: 'إرسال', all: 'الكل' },
    languagePicker: { title: 'اختر لغتك', subtitle: '32 لغة هندية وعالمية مع الحفاظ على تقدمك.', searchPlaceholder: 'ابحث باسم اللغة أو الرمز...', groupMajorIndian: 'اللغات الهندية الرئيسية', groupAdditionalIndian: 'لغات هندية إضافية', groupInternational: 'اللغات العالمية', switchedToast: 'تم تغيير اللغة إلى', currentLabel: 'المحددة' },
    onboarding: { heroTitle: 'تعلّم أي موضوع بالتحدث بشكل طبيعي بلغتك الأم.', ctaStart: 'ابدأ التعلم', skip: 'تخطي', chooseFromAllBtn: 'تصفح جميع الـ 32 لغة' },
    dashboard: { continueLearning: 'متابعة التعلم', quickActions: 'إجراءات سريعة', askAiTutor: 'اسأل المعلم الذكي', takeQuiz: 'ابدأ اختباراً', exploreSubjects: 'استكشاف الدروس', recommendedLessons: 'دروس مقترحة', recentActivity: 'النشاط الأخير', kpiCompletedLessons: 'دروس مكتملة', kpiQuizAverage: 'متوسط الاختبارات', kpiDailyStreak: 'سلسلة الأيام', kpiStudyGoal: 'هدف اليوم' },
    tutor: { title: 'المعلم الذكي متعدد اللغات', explanationLanguageLabel: 'لغة الشرح', targetLearningLabel: 'اللغة المراد تعلمها (اختياري)', inputPlaceholder: 'اسأل سؤالاً بالعربية...' },
    explore: { title: 'استكشاف الدروس', generateButton: 'إنشاء درس بالذكاء الاصطناعي', openLesson: 'فتح الدرس' },
    quiz: { title: 'اختبار تفاعلي بالصوت', submitAnswer: 'إرسال الإجابة', nextQuestion: 'السؤال التالي', resultsTitle: 'اكتمل الاختبار' },
    progress: { title: 'تقدم التعلم', readProgressSummary: 'استمع لملخص التقدم' },
    settings: { title: 'الإعدادات', languageSection: 'اللغة والخط', voiceSection: 'الصوت والنطق' },
    accessibility: { title: 'مركز إمكانية الوصول الصوتي', hearProgressBtn: 'اسمع تقدمي', readScreenBtn: 'اقرأ هذه الصفحة' },
  },

  // ── Chinese (中文) ────────────────────────────────────────────────────────
  zh: {
    appTagline: '语音优先多语言 AI 学习平台',
    greetingMorning: '早上好',
    greetingAfternoon: '下午好',
    greetingEvening: '晚上好',
    listenButton: '点击说话',
    stopListeningButton: '停止收听',
    nav: { dashboard: '主页', tutor: 'AI 导师', explore: '探索课程', lesson: '课程', quiz: '测验', progress: '学习进度', settings: '设置', accessibility: '无障碍' },
    common: { back: '返回', close: '关闭', cancel: '取消', save: '保存', search: '搜索', readPage: '朗读页面', readAloud: '朗读', stopSpeaking: '停止', openVoice: '语音助手', changeLanguage: '切换语言', currentLanguage: '当前语言', completed: '已完成', start: '开始', continue: '继续', send: '发送', all: '全部' },
    languagePicker: { title: '选择您的语言', subtitle: '支持 32 种印度及国际语言，切换不会丢失学习进度。', searchPlaceholder: '按语言名称或代码搜索...', groupMajorIndian: '主要印度语言', groupAdditionalIndian: '其他印度语言', groupInternational: '国际语言', switchedToast: '语言已切换为', currentLabel: '当前选中' },
    onboarding: { heroTitle: '用您熟悉的语言自然开口，轻松学习任何知识。', ctaStart: '开始学习', skip: '跳过', chooseFromAllBtn: '浏览全部 32 种语言' },
    dashboard: { continueLearning: '继续学习', quickActions: '快捷操作', askAiTutor: '咨询 AI 导师', takeQuiz: '开始测验', exploreSubjects: '探索课程', recommendedLessons: '推荐课程', recentActivity: '最近动态' },
    tutor: { title: '多语言 AI 导师', explanationLanguageLabel: '讲解语言', targetLearningLabel: '目标学习语言（可选）', inputPlaceholder: '用中文提问...' },
    explore: { title: '探索课程', generateButton: '生成 AI 课程', openLesson: '打开课程' },
    quiz: { title: '语音互动测验', submitAnswer: '提交答案', nextQuestion: '下一题', resultsTitle: '测验完成' },
    progress: { title: '学习进度', readProgressSummary: '朗读进度摘要' },
    settings: { title: '设置', languageSection: '语言与文字', voiceSection: '语音与朗读' },
    accessibility: { title: '语音无障碍中心', hearProgressBtn: '听取我的进度', readScreenBtn: '朗读当前页面' },
  },

  // ── Japanese (日本語) ─────────────────────────────────────────────────────
  ja: {
    appTagline: '音声ファースト多言語AI学習',
    greetingMorning: 'おはようございます',
    greetingAfternoon: 'こんにちは',
    greetingEvening: 'こんばんは',
    listenButton: 'タップして話す',
    stopListeningButton: '聞き取り停止',
    nav: { dashboard: 'ホーム', tutor: 'AIチューター', explore: 'レッスン一覧', lesson: 'レッスン', quiz: 'クイズ', progress: '学習進捗', settings: '設定', accessibility: 'アクセシビリティ' },
    common: { back: '戻る', close: '閉じる', cancel: 'キャンセル', save: '保存', search: '検索', readPage: 'ページを読み上げる', readAloud: '読み上げ', stopSpeaking: '停止', openVoice: '音声アシスタント', changeLanguage: '言語を変更', currentLanguage: '現在の言語', completed: '完了', start: '開始', continue: '続ける', send: '送信', all: 'すべて' },
    languagePicker: { title: '言語を選択', subtitle: '32のインドおよび国際言語に対応。進捗は保持されます。', searchPlaceholder: '言語名またはコードで検索...', groupMajorIndian: '主要インド言語', groupAdditionalIndian: 'その他のインド言語', groupInternational: '国際言語', switchedToast: '言語を変更しました:', currentLabel: '選択中' },
    onboarding: { heroTitle: '自分の言葉で自然に話して、何でも楽しく学ぼう。', ctaStart: '学習を始める', skip: 'スキップ', chooseFromAllBtn: '全32言語を見る' },
    dashboard: { continueLearning: '学習を続ける', quickActions: 'クイック操作', askAiTutor: 'AIチューターに質問', takeQuiz: 'クイズに挑戦', exploreSubjects: 'レッスンを探す' },
    tutor: { title: '多言語AIチューター', explanationLanguageLabel: '解説の言語', targetLearningLabel: '学びたい言語（任意）', inputPlaceholder: '日本語で質問を入力...' },
    explore: { title: 'レッスンを探す', generateButton: 'AIレッスンを作成', openLesson: 'レッスンを開く' },
    quiz: { title: '音声クイズ', submitAnswer: '回答を送信', nextQuestion: '次の問題', resultsTitle: 'クイズ完了' },
    progress: { title: '学習進捗', readProgressSummary: '進捗を読み上げる' },
    settings: { title: '設定', languageSection: '言語と文字', voiceSection: '音声と読み上げ' },
    accessibility: { title: '音声アクセシビリティ', hearProgressBtn: '進捗を聞く', readScreenBtn: 'このページを読む' },
  },

  // ── Korean (한국어) ───────────────────────────────────────────────────────
  ko: {
    appTagline: '음성 우선 다국어 AI 학습',
    greetingMorning: '좋은 아침입니다',
    greetingAfternoon: '안녕하세요',
    greetingEvening: '좋은 저녁입니다',
    listenButton: '눌러서 말하기',
    stopListeningButton: '듣기 중지',
    nav: { dashboard: '대시보드', tutor: 'AI 튜터', explore: '수업 탐색', lesson: '수업', quiz: '퀴즈', progress: '학습 진도', settings: '설정', accessibility: '접근성' },
    common: { back: '뒤로', close: '닫기', cancel: '취소', save: '저장', search: '검색', readPage: '페이지 읽기', readAloud: '소리 내어 읽기', stopSpeaking: '중지', openVoice: '음성 비서', changeLanguage: '언어 변경', currentLanguage: '현재 언어', completed: '완료', start: '시작', continue: '계속하기', send: '보내기', all: '전체' },
    languagePicker: { title: '언어 선택', subtitle: '32개 인도 및 국제 언어 지원 — 학습 기록이 유지됩니다.', searchPlaceholder: '언어 이름 또는 코드 검색...', groupMajorIndian: '주요 인도 언어', groupAdditionalIndian: '추가 인도 언어', groupInternational: '국제 언어', switchedToast: '언어가 변경되었습니다:', currentLabel: '선택됨' },
    onboarding: { heroTitle: '내 언어로 자연스럽게 말하며 무엇이든 쉽게 배우세요.', ctaStart: '학습 시작하기', skip: '건너뛰기', chooseFromAllBtn: '32개 언어 모두 보기' },
    dashboard: { continueLearning: '학습 계속하기', quickActions: '빠른 작업', askAiTutor: 'AI 튜터에게 질문', takeQuiz: '퀴즈 풀기', exploreSubjects: '수업 탐색' },
    tutor: { title: '다국어 AI 튜터', explanationLanguageLabel: '설명 언어', targetLearningLabel: '학습할 언어 (선택)', inputPlaceholder: '한국어로 질문하세요...' },
    explore: { title: '수업 탐색', generateButton: 'AI 수업 만들기', openLesson: '수업 열기' },
    quiz: { title: '음성 퀴즈', submitAnswer: '답안 제출', nextQuestion: '다음 문제', resultsTitle: '퀴즈 완료' },
    progress: { title: '학습 진도', readProgressSummary: '진도 요약 듣기' },
    settings: { title: '설정', languageSection: '언어 및 문자', voiceSection: '음성 및 말하기' },
    accessibility: { title: '음성 접근성 허브', hearProgressBtn: '내 진도 듣기', readScreenBtn: '이 페이지 읽기' },
  },

  // ── Russian (Русский) ─────────────────────────────────────────────────────
  ru: {
    appTagline: 'Голосовое многоязычное ИИ-обучение',
    greetingMorning: 'Доброе утро',
    greetingAfternoon: 'Добрый день',
    greetingEvening: 'Добрый вечер',
    listenButton: 'Нажмите, чтобы говорить',
    stopListeningButton: 'Остановить',
    nav: { dashboard: 'Главная', tutor: 'ИИ-репетитор', explore: 'Уроки', lesson: 'Урок', quiz: 'Тест', progress: 'Прогресс', settings: 'Настройки', accessibility: 'Доступность' },
    common: { back: 'Назад', close: 'Закрыть', cancel: 'Отмена', save: 'Сохранить', search: 'Поиск', readPage: 'Прочитать страницу', readAloud: 'Читать вслух', stopSpeaking: 'Стоп', openVoice: 'Голосовой помощник', changeLanguage: 'Сменить язык', currentLanguage: 'Текущий язык', completed: 'Завершено', start: 'Начать', continue: 'Продолжить', send: 'Отправить', all: 'Все' },
    languagePicker: { title: 'Выберите язык', subtitle: '32 индийских и международных языка без потери прогресса.', searchPlaceholder: 'Поиск по названию или коду...', groupMajorIndian: 'Основные индийские языки', groupAdditionalIndian: 'Дополнительные индийские языки', groupInternational: 'Международные языки', switchedToast: 'Язык изменён на', currentLabel: 'Выбран' },
    onboarding: { heroTitle: 'Изучайте любые предметы, просто говоря на своём языке.', ctaStart: 'Начать обучение', skip: 'Пропустить', chooseFromAllBtn: 'Все 32 языка' },
    dashboard: { continueLearning: 'Продолжить обучение', quickActions: 'Быстрые действия', askAiTutor: 'Спросить репетитора', takeQuiz: 'Пройти тест', exploreSubjects: 'Обзор уроков' },
    tutor: { title: 'Многоязычный ИИ-репетитор', explanationLanguageLabel: 'Язык объяснения', targetLearningLabel: 'Изучаемый язык (необяз.)', inputPlaceholder: 'Задайте вопрос на русском...' },
    explore: { title: 'Обзор уроков', generateButton: 'Создать ИИ-урок', openLesson: 'Открыть урок' },
    quiz: { title: 'Голосовой тест', submitAnswer: 'Ответить', nextQuestion: 'Далее', resultsTitle: 'Тест завершён' },
    progress: { title: 'Прогресс обучения', readProgressSummary: 'Озвучить прогресс' },
    settings: { title: 'Настройки', languageSection: 'Язык и письменность', voiceSection: 'Голос и речь' },
    accessibility: { title: 'Голосовая доступность', hearProgressBtn: 'Услышать прогресс', readScreenBtn: 'Прочитать экран' },
  },
};

const CACHE = new Map<LanguageCode, UiTranslations>();

export function getTranslations(code: LanguageCode): UiTranslations {
  const cached = CACHE.get(code);
  if (cached) return cached;
  const merged = mergeTranslations(EN_TRANSLATIONS, PARTIAL_TRANSLATIONS[code]);
  CACHE.set(code, merged);
  return merged;
}

export function formatSpokenProgress(
  code: LanguageCode,
  stats: { lessons: number; quizzes: number; avg: number; streak: number; minutes: number; goal: number }
): string {
  const tpl = getTranslations(code).progress.spokenSummaryTemplate;
  return tpl
    .replace('{lessons}', String(stats.lessons))
    .replace('{quizzes}', String(stats.quizzes))
    .replace('{avg}', String(stats.avg))
    .replace('{streak}', String(stats.streak))
    .replace('{minutes}', String(stats.minutes))
    .replace('{goal}', String(stats.goal));
}
