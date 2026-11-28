import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLanguageOption, getTranslations } from '../data/languages';
import { SUBJECT_CATEGORIES } from '../data/lessons';
import { getStarterQuizzesForLanguage } from '../data/quizzes';
import { formatQuizSpokenFeedback } from '../data/spokenFeedback';
import { aiService } from '../services/aiService';
import { DifficultyLevel, LanguageCode, QuizQuestion, SubjectCategory } from '../types';

type OptionLabel = 'A' | 'B' | 'C' | 'D';

interface QuestionAnswerState {
  selected: OptionLabel | null;
  submitted: boolean;
}

const DIFFICULTIES: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

function formatQuestionForSpeech(
  question: QuizQuestion,
  index: number,
  total: number,
  lang: LanguageCode
): string {
  const t = getTranslations(lang);
  const prefix = `${t.quiz.questionOf
    .replace('{current}', String(index + 1))
    .replace('{total}', String(total))}.`;
  const optWordMap: Partial<Record<LanguageCode, string>> = {
    ta: 'விருப்பம்',
    hi: 'विकल्प',
    te: 'ఎంపిక',
    ml: 'ഓപ്ഷൻ',
    kn: 'ಆಯ್ಕೆ',
    bn: 'বিকল্প',
    mr: 'पर्याय',
    gu: 'વિકલ્પ',
    pa: 'ਵਿਕਲਪ',
    ur: 'آپشن',
    es: 'Opción',
    fr: 'Option',
    de: 'Option',
    pt: 'Opção',
    ar: 'الخيار',
    zh: '选项',
    ja: '選択肢',
    ko: '선택지',
    ru: 'Вариант',
  };
  const optWord = optWordMap[lang] ?? 'Option';
  const optionsText = question.options
    .map((o) => `${optWord} ${o.label}: ${o.text}`)
    .join('. ');
  return `${prefix} ${question.prompt}. ${optionsText}`;
}

/**
 * Maps a spoken transcript to Option A/B/C/D or returns 'ambiguous' / null.
 * Checks explicit option markers in English, Tamil, and Hindi, then checks
 * unambiguous substring matches against option texts.
 */
function parseSpokenOption(
  transcript: string,
  question: QuizQuestion
): OptionLabel | 'ambiguous' | null {
  const raw = transcript.trim();
  const norm = raw.toLowerCase().replace(/[.,!?।]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!norm) return null;

  // Explicit letter commands (English, Tamil, Hindi)
  const explicitPatterns: { label: OptionLabel; regex: RegExp }[] = [
    {
      label: 'A',
      regex:
        /^(?:option\s*|answer\s*|choice\s*|select\s*|choose\s*)?(?:a|first|1|one|விருப்பம்\s*a|ஆப்ஷன்\s*a|முதல்|विकल्प\s*a|पहला|ऑप्शन\s*a|ए)$/i,
    },
    {
      label: 'B',
      regex:
        /^(?:option\s*|answer\s*|choice\s*|select\s*|choose\s*)?(?:b|second|2|two|விருப்பம்\s*b|ஆப்ஷன்\s*b|இரண்டாவது|विकल्प\s*b|दूसरा|ऑप्शन\s*b|बी)$/i,
    },
    {
      label: 'C',
      regex:
        /^(?:option\s*|answer\s*|choice\s*|select\s*|choose\s*)?(?:c|third|3|three|விருப்பம்\s*c|ஆப்ஷன்\s*c|மூன்றாவது|विकल्प\s*c|तीसरा|ऑप्शन\s*c|सी)$/i,
    },
    {
      label: 'D',
      regex:
        /^(?:option\s*|answer\s*|choice\s*|select\s*|choose\s*)?(?:d|fourth|4|four|விருப்பம்\s*d|ஆப்ஷன்\s*d|நான்காவது|विकल्प\s*d|चौथा|ऑप्शन\s*d|डी)$/i,
    },
  ];

  for (const p of explicitPatterns) {
    if (p.regex.test(norm)) return p.label;
  }

  // Embedded explicit "option a/b/c/d" phrase inside a longer utterance
  const embedded = norm.match(/\b(?:option|choice|answer|विकल्प|விருப்பம்)\s*([abcd])\b/i);
  if (embedded) {
    return embedded[1].toUpperCase() as OptionLabel;
  }

  // Match spoken text against option texts (only accept if exactly 1 option matches clearly)
  if (norm.length >= 3) {
    const matchedOptions = question.options.filter((opt) => {
      const optNorm = opt.text.toLowerCase().replace(/[.,!?।]/g, ' ').replace(/\s+/g, ' ').trim();
      if (!optNorm) return false;
      if (optNorm === norm || optNorm.includes(norm) || norm.includes(optNorm)) {
        return true;
      }
      // Keyword overlap for multi-word answers
      const spokenWords = norm.split(' ').filter((w) => w.length >= 4);
      if (spokenWords.length >= 2) {
        const hits = spokenWords.filter((w) => optNorm.includes(w)).length;
        return hits >= Math.ceil(spokenWords.length * 0.65);
      }
      return false;
    });

    if (matchedOptions.length === 1) {
      return matchedOptions[0].label;
    }
    if (matchedOptions.length > 1) {
      return 'ambiguous';
    }
  }

  return null;
}

export const QuizPage: React.FC = () => {
  const {
    settings,
    activeQuiz,
    setActiveQuiz,
    quizRequestDraft,
    consumeQuizRequestDraft,
    pendingQuizVoiceAction,
    consumeQuizVoiceAction,
    openQuiz,
    openLesson,
    navigate,
    recordQuizResult,
    voiceState,
    startVoiceListening,
    stopVoiceListening,
    cancelVoiceInteraction,
    speakText,
    stopSpeaking,
    pauseSpeaking,
    resumeSpeaking,
    isSpeechPlaying,
    isSpeechPaused,
    showToast,
  } = useApp();

  // Generator controls
  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [topicInput, setTopicInput] = useState('');
  const [subjectInput, setSubjectInput] = useState<SubjectCategory>(activeQuiz.subject);
  const [difficultyInput, setDifficultyInput] = useState<DifficultyLevel>('Beginner');
  const [questionCount, setQuestionCount] = useState<number>(4);
  const [generatingQuiz, setGeneratingQuiz] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  // Quiz attempt state machine
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, QuestionAnswerState>>({});
  const [isFinished, setIsFinished] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);

  // Summary AI recommendation state
  const [recommendation, setRecommendation] = useState<string | null>(null);
  const [loadingRecommendation, setLoadingRecommendation] = useState(false);
  const [recommendationError, setRecommendationError] = useState<string | null>(null);

  const hasRecordedAttemptRef = useRef(false);
  const quizAbortRef = useRef<AbortController | null>(null);
  const missedSectionRef = useRef<HTMLElement | null>(null);
  const actionLockRef = useRef(false);

  const t = getTranslations(settings.language);
  const quiz = activeQuiz;
  const currentQuestion = quiz.questions[questionIndex] ?? quiz.questions[0];
  const currentAnswer: QuestionAnswerState = answers[questionIndex] ?? {
    selected: null,
    submitted: false,
  };

  // Reset attempt cleanly whenever quiz changes
  const resetAttemptState = useCallback(() => {
    stopSpeaking();
    setQuestionIndex(0);
    setAnswers({});
    setIsFinished(false);
    setVoiceFeedback(null);
    setRecommendation(null);
    setRecommendationError(null);
    hasRecordedAttemptRef.current = false;
  }, [stopSpeaking]);

  useEffect(() => {
    resetAttemptState();
    setSubjectInput(activeQuiz.subject);
  }, [activeQuiz.id, activeQuiz.subject, resetAttemptState]);

  useEffect(() => {
    return () => {
      quizAbortRef.current?.abort();
      stopSpeaking();
      cancelVoiceInteraction();
    };
  }, [cancelVoiceInteraction, stopSpeaking]);

  // Generate dynamic AI quiz via server-side Gemini endpoint
  const runGenerateQuiz = useCallback(
    async (params: {
      topic: string;
      subject: SubjectCategory;
      difficulty: DifficultyLevel;
      count?: number;
      lessonId?: string;
      lessonSummary?: string;
    }) => {
      const cleanTopic = params.topic.trim();
      if (!cleanTopic) {
        setGenerationError('Please enter a topic to generate a quiz.');
        return;
      }

      quizAbortRef.current?.abort();
      const controller = new AbortController();
      quizAbortRef.current = controller;

      setGeneratingQuiz(true);
      setGenerationError(null);
      stopSpeaking();

      try {
        const generated = await aiService.generateQuiz({
          topic: cleanTopic,
          subject: params.subject,
          difficulty: params.difficulty,
          language: settings.language,
          questionCount: params.count ?? questionCount,
          lessonId: params.lessonId,
          lessonSummary: params.lessonSummary,
          signal: controller.signal,
        });

        setActiveQuiz(generated);
        setGeneratorOpen(false);
        showToast(
          `Generated ${generated.questions.length}-question AI quiz in ${getLanguageOption(settings.language).name}.`
        );
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unable to generate quiz right now. Please try again.';
        setGenerationError(msg);
        showToast(msg);
      } finally {
        setGeneratingQuiz(false);
        quizAbortRef.current = null;
      }
    },
    [questionCount, setActiveQuiz, settings.language, showToast, stopSpeaking]
  );

  // Auto-consume quizRequestDraft launched from Lesson, Dashboard, or Global Voice Command
  useEffect(() => {
    if (!quizRequestDraft) return;
    const draft = quizRequestDraft;
    consumeQuizRequestDraft();
    setTopicInput(draft.topic);
    setSubjectInput(draft.subject);
    setDifficultyInput(draft.difficulty);
    if (draft.autoGenerate) {
      void runGenerateQuiz({
        topic: draft.topic,
        subject: draft.subject,
        difficulty: draft.difficulty,
        lessonId: draft.lessonId,
        lessonSummary: draft.lessonSummary,
      });
    } else {
      setGeneratorOpen(true);
    }
  }, [consumeQuizRequestDraft, quizRequestDraft, runGenerateQuiz]);

  // Derived score counts computed strictly from submitted answers (prevents double counting!)
  const computeScoreMetrics = useCallback(
    (ansMap: Record<number, QuestionAnswerState>) => {
      let correct = 0;
      let submittedCount = 0;
      quiz.questions.forEach((q, idx) => {
        const entry = ansMap[idx];
        if (entry?.submitted) {
          submittedCount += 1;
          if (entry.selected === q.correctLabel) {
            correct += 1;
          }
        }
      });
      const total = quiz.questions.length;
      const incorrect = Math.max(0, total - correct);
      const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
      return { correct, incorrect, total, percentage, submittedCount };
    },
    [quiz.questions]
  );

  const metrics = computeScoreMetrics(answers);
  const progressPercent = isFinished
    ? 100
    : Math.round((metrics.submittedCount / Math.max(1, quiz.questions.length)) * 100);

  const selectOption = useCallback(
    (label: OptionLabel) => {
      setAnswers((prev) => {
        const existing = prev[questionIndex];
        if (existing?.submitted) return prev;
        return {
          ...prev,
          [questionIndex]: { selected: label, submitted: false },
        };
      });
      setVoiceFeedback(null);
    },
    [questionIndex]
  );

  const handleSubmitAnswer = useCallback(() => {
    if (isFinished || actionLockRef.current) return;
    const entry = answers[questionIndex];
    if (!entry?.selected || entry.submitted) {
      if (!entry?.selected) {
        showToast('Please select an option first (A, B, C, or D).');
      }
      return;
    }

    actionLockRef.current = true;
    window.setTimeout(() => {
      actionLockRef.current = false;
    }, 180);

    const isCorrect = entry.selected === currentQuestion.correctLabel;
    setAnswers((prev) => ({
      ...prev,
      [questionIndex]: { selected: entry.selected, submitted: true },
    }));

    if (settings.voiceOutputEnabled) {
      const lang = quiz.language;
      const quizT = getTranslations(lang);
      const feedback = isCorrect
        ? `${quizT.quiz.correctFeedback} ${currentQuestion.explanation}`
        : `${quizT.quiz.incorrectFeedback} (${currentQuestion.correctLabel}). ${currentQuestion.explanation}`;
      void speakText(feedback, lang);
    }
  }, [
    answers,
    currentQuestion.correctLabel,
    currentQuestion.explanation,
    isFinished,
    questionIndex,
    quiz.language,
    settings.voiceOutputEnabled,
    showToast,
    speakText,
  ]);

  const finishQuiz = useCallback(
    async (finalAnswers: Record<number, QuestionAnswerState>) => {
      const summary = computeScoreMetrics(finalAnswers);
      setIsFinished(true);
      stopSpeaking();

      if (!hasRecordedAttemptRef.current) {
        hasRecordedAttemptRef.current = true;
        recordQuizResult({
          quizId: quiz.id,
          quizTitle: quiz.title,
          subject: quiz.subject,
          score: summary.correct,
          incorrectCount: summary.incorrect,
          total: summary.total,
          percentage: summary.percentage,
          completedAt: 'Just now',
        });
      }

      if (settings.voiceOutputEnabled) {
        const spokenSummaryMap: Partial<Record<LanguageCode, string>> = {
          ta: `வினாடி வினா முடிந்தது. நீங்கள் ${summary.total} கேள்விகளில் ${summary.correct} சரியாகப் பதிலளித்தீர்கள். மதிப்பெண் ${summary.percentage} சதவீதம்.`,
          te: `క్విజ్ పూర్తయింది. మీరు ${summary.total} ప్రశ్నలలో ${summary.correct} సరైన సమాధానాలు ఇచ్చారు. మీ స్కోర్ ${summary.percentage} శాతం.`,
          hi: `क्विज़ पूरा हुआ। आपने ${summary.total} में से ${summary.correct} सही उत्तर दिए, यानी ${summary.percentage} प्रतिशत।`,
        };
        const spoken =
          spokenSummaryMap[settings.language] ??
          `${t.quiz.resultsTitle}. ${t.quiz.scoreLabel}: ${summary.correct} / ${summary.total} (${summary.percentage}%).`;
        void speakText(spoken, settings.language);
      }

      // Fetch personalized Gemini learning recommendation
      const missedPrompts = quiz.questions
        .filter((q, idx) => finalAnswers[idx]?.selected !== q.correctLabel)
        .map((q) => q.prompt);

      setLoadingRecommendation(true);
      setRecommendationError(null);
      try {
        const rec = await aiService.getQuizRecommendation({
          topic: quiz.topic,
          subject: quiz.subject,
          score: summary.correct,
          total: summary.total,
          missedPrompts,
          language: settings.language,
        });
        setRecommendation(rec);
      } catch (err) {
        setRecommendationError(
          err instanceof Error
            ? err.message
            : 'Unable to load AI study recommendation right now.'
        );
      } finally {
        setLoadingRecommendation(false);
      }
    },
    [
      computeScoreMetrics,
      quiz.id,
      quiz.questions,
      quiz.subject,
      quiz.title,
      quiz.topic,
      recordQuizResult,
      settings.language,
      settings.voiceOutputEnabled,
      speakText,
      stopSpeaking,
    ]
  );

  const handleNextQuestion = useCallback(() => {
    if (isFinished || actionLockRef.current) return;
    const entry = answers[questionIndex];
    if (!entry?.submitted) {
      showToast('Submit your answer before moving to the next question.');
      return;
    }

    actionLockRef.current = true;
    window.setTimeout(() => {
      actionLockRef.current = false;
    }, 180);

    stopSpeaking();
    const isLast = questionIndex >= quiz.questions.length - 1;
    if (isLast) {
      void finishQuiz(answers);
    } else {
      setQuestionIndex((prev) => prev + 1);
      setVoiceFeedback(null);
    }
  }, [answers, finishQuiz, isFinished, questionIndex, quiz.questions.length, showToast, stopSpeaking]);

  const handlePreviousQuestion = useCallback(() => {
    if (isFinished || questionIndex <= 0) return;
    stopSpeaking();
    setQuestionIndex((prev) => Math.max(0, prev - 1));
    setVoiceFeedback(null);
  }, [isFinished, questionIndex, stopSpeaking]);

  const handleReadCurrentQuestion = useCallback(() => {
    if (isFinished) {
      const spokenScoreMap: Partial<Record<LanguageCode, string>> = {
        ta: `நீங்கள் ${metrics.total} கேள்விகளில் ${metrics.correct} மதிப்பெண்கள் பெற்றீர்கள், அதாவது ${metrics.percentage} சதவீதம்.`,
        te: `మీ స్కోర్ ${metrics.total} ప్రశ్నలలో ${metrics.correct}, అంటే ${metrics.percentage} శాతం.`,
        hi: `आपका स्कोर ${metrics.total} में से ${metrics.correct} है, जो ${metrics.percentage} प्रतिशत है।`,
      };
      const spoken =
        spokenScoreMap[settings.language] ??
        `${t.quiz.scoreLabel}: ${metrics.correct} / ${metrics.total} (${metrics.percentage}%).`;
      void speakText(spoken, settings.language);
      return;
    }
    const text = formatQuestionForSpeech(
      currentQuestion,
      questionIndex,
      quiz.questions.length,
      quiz.language
    );
    void speakText(text, quiz.language);
  }, [
    currentQuestion,
    isFinished,
    metrics.correct,
    metrics.percentage,
    metrics.total,
    questionIndex,
    quiz.language,
    quiz.questions.length,
    settings.language,
    speakText,
  ]);

  const missedQuestions = quiz.questions
    .map((q, idx) => ({
      question: q,
      index: idx,
      chosen: answers[idx]?.selected ?? null,
    }))
    .filter((item) => item.chosen !== item.question.correctLabel);

  const handleReviewMistakes = useCallback(() => {
    if (!isFinished) {
      const msg = 'Complete the quiz first to review your missed questions.';
      setVoiceFeedback(msg);
      showToast(msg);
      return;
    }
    if (missedQuestions.length === 0) {
      const perfectMap: Partial<Record<LanguageCode, string>> = {
        ta: 'அருமை! நீங்கள் அனைத்து கேள்விகளுக்கும் சரியாகப் பதிலளித்தீர்கள்.',
        te: 'అద్భుతం! మీరు అన్ని ప్రశ్నలకు సరైన సమాధానాలు ఇచ్చారు.',
        hi: 'बहुत बढ़िया! आपने सभी प्रश्नों के सही उत्तर दिए हैं।',
      };
      const perfectMsg =
        perfectMap[settings.language] ??
        'Great job! You answered every question correctly with zero mistakes.';
      setVoiceFeedback(perfectMsg);
      showToast(perfectMsg);
      if (settings.voiceOutputEnabled) {
        void speakText(perfectMsg, settings.language);
      }
      return;
    }

    missedSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const summaryText = missedQuestions
      .map(({ question, index }) => {
        const correctOpt = question.options.find((o) => o.label === question.correctLabel);
        if (quiz.language === 'ta') {
          return `கேள்வி ${index + 1}: ${question.prompt}. சரியான பதில்: விருப்பம் ${question.correctLabel}, ${correctOpt?.text ?? ''}. ${question.explanation}`;
        }
        if (quiz.language === 'te') {
          return `ప్రశ్న ${index + 1}: ${question.prompt}. సరైన సమాధానం: ఎంపిక ${question.correctLabel}, ${correctOpt?.text ?? ''}. ${question.explanation}`;
        }
        if (quiz.language === 'hi') {
          return `प्रश्न ${index + 1}: ${question.prompt}। सही उत्तर: विकल्प ${question.correctLabel}, ${correctOpt?.text ?? ''}। ${question.explanation}`;
        }
        return `Q${index + 1}: ${question.prompt}. Correct answer: Option ${question.correctLabel}, ${correctOpt?.text ?? ''}. ${question.explanation}`;
      })
      .join(' ');
    if (settings.voiceOutputEnabled) {
      void speakText(summaryText, quiz.language);
    }
  }, [
    isFinished,
    missedQuestions,
    quiz.language,
    settings.language,
    settings.voiceOutputEnabled,
    showToast,
    speakText,
  ]);

  // Spoken voice input handler directly on the Quiz page
  const handleSpokenQuizInput = useCallback(
    (transcript: string) => {
      const lower = transcript.toLowerCase().trim();
      if (!lower) return;

      // Quiz control phrases
      if (/\b(submit|confirm|lock|check)\b|சமர்ப்பி|जमा/.test(lower)) {
        handleSubmitAnswer();
        return;
      }
      if (/\b(next|forward)\b|அடுத்த|अगला/.test(lower)) {
        handleNextQuestion();
        return;
      }
      if (/\b(previous|back)\b|முந்தைய|पिछला/.test(lower)) {
        handlePreviousQuestion();
        return;
      }
      if (/\b(read|repeat)\b|படி|மீண்டும்|पढ़ो|दोहरा/.test(lower)) {
        handleReadCurrentQuestion();
        return;
      }
      if (/\b(retry|restart)\b|மீண்டும் தொடங்கு|फिर से/.test(lower)) {
        resetAttemptState();
        showToast('Quiz restarted.');
        return;
      }
      if (/\b(exit|quit|stop quiz)\b|வெளியேறு|बंद/.test(lower)) {
        stopSpeaking();
        navigate('dashboard');
        return;
      }
      if (/\b(mistake|mistakes|wrong answers|review)\b|தவறுகளை|गलतियों/.test(lower)) {
        handleReviewMistakes();
        return;
      }
      if (/\b(score|result)\b|மதிப்பெண்|स्कोर/.test(lower)) {
        const msg = formatQuizSpokenFeedback('current-score', settings.language, {
          correct: metrics.correct,
          submitted: metrics.submittedCount,
        });
        setVoiceFeedback(msg);
        if (settings.voiceOutputEnabled) {
          void speakText(msg, settings.language);
        }
        return;
      }

      if (isFinished) {
        setVoiceFeedback('Quiz is complete. Say "Review my mistakes" or "Retry quiz".');
        return;
      }

      if (currentAnswer.submitted) {
        setVoiceFeedback('Answer already submitted. Say "Next question" to continue.');
        return;
      }

      const parsed = parseSpokenOption(transcript, currentQuestion);
      if (parsed === 'ambiguous') {
        const clarify = formatQuizSpokenFeedback('ambiguous-option', settings.language);
        setVoiceFeedback(clarify);
        if (settings.voiceOutputEnabled) {
          void speakText(clarify, settings.language);
        }
        return;
      }

      if (parsed) {
        selectOption(parsed);
        setVoiceFeedback(`Selected Option ${parsed} from "${transcript}". Say "Submit answer" to confirm.`);
        return;
      }

      const unmatched = formatQuizSpokenFeedback('unmatched-option', settings.language, {
        transcript,
      });
      setVoiceFeedback(unmatched);
      if (settings.voiceOutputEnabled) {
        void speakText(unmatched, settings.language);
      }
    },
    [
      currentAnswer.submitted,
      currentQuestion,
      handleNextQuestion,
      handlePreviousQuestion,
      handleReadCurrentQuestion,
      handleReviewMistakes,
      handleSubmitAnswer,
      isFinished,
      metrics.correct,
      metrics.submittedCount,
      navigate,
      resetAttemptState,
      selectOption,
      settings.language,
      settings.voiceOutputEnabled,
      showToast,
      speakText,
      stopSpeaking,
    ]
  );

  // Consume global voice actions dispatched from VoiceAssistant drawer
  useEffect(() => {
    if (!pendingQuizVoiceAction) return;
    const { action } = pendingQuizVoiceAction;
    consumeQuizVoiceAction();

    switch (action) {
      case 'select-A':
        if (!isFinished && !currentAnswer.submitted) selectOption('A');
        break;
      case 'select-B':
        if (!isFinished && !currentAnswer.submitted) selectOption('B');
        break;
      case 'select-C':
        if (!isFinished && !currentAnswer.submitted) selectOption('C');
        break;
      case 'select-D':
        if (!isFinished && !currentAnswer.submitted) selectOption('D');
        break;
      case 'submit':
        handleSubmitAnswer();
        break;
      case 'next':
        handleNextQuestion();
        break;
      case 'previous':
        handlePreviousQuestion();
        break;
      case 'read-question':
      case 'repeat-question':
        handleReadCurrentQuestion();
        break;
      case 'retry':
        resetAttemptState();
        showToast('Quiz restarted.');
        break;
      case 'exit':
        stopSpeaking();
        navigate('dashboard');
        break;
      case 'review-mistakes':
        handleReviewMistakes();
        break;
      case 'show-score': {
        const msg = isFinished
          ? formatQuizSpokenFeedback('final-score', settings.language, {
              correct: metrics.correct,
              total: metrics.total,
              percentage: metrics.percentage,
            })
          : formatQuizSpokenFeedback('current-score', settings.language, {
              correct: metrics.correct,
              submitted: metrics.submittedCount,
            });
        setVoiceFeedback(msg);
        showToast(msg);
        if (settings.voiceOutputEnabled) {
          void speakText(msg, settings.language);
        }
        break;
      }
    }
  }, [
    consumeQuizVoiceAction,
    currentAnswer.submitted,
    handleNextQuestion,
    handlePreviousQuestion,
    handleReadCurrentQuestion,
    handleReviewMistakes,
    handleSubmitAnswer,
    isFinished,
    metrics.correct,
    metrics.percentage,
    metrics.submittedCount,
    metrics.total,
    navigate,
    pendingQuizVoiceAction,
    resetAttemptState,
    selectOption,
    settings.language,
    settings.voiceOutputEnabled,
    showToast,
    speakText,
    stopSpeaking,
  ]);

  const isListening =
    voiceState === 'listening' || voiceState === 'speech-detected' || voiceState === 'transcribing';

  return (
    <div className="space-y-6">
      {/* Header & Quiz Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
              {quiz.subject}
            </span>
            <span aria-hidden="true">·</span>
            <span>{quiz.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{quiz.questions.length} questions</span>
            <span aria-hidden="true">·</span>
            <span>{getLanguageOption(quiz.language).name}</span>
            {quiz.isAiGenerated && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-blue-600 dark:text-blue-400">
                  AI Generated
                </span>
              </>
            )}
          </div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white mt-1">
            {quiz.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setGeneratorOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              generatorOpen
                ? 'bg-indigo-600 text-white'
                : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {t.quiz.generateQuizBtn}
          </button>

          {getStarterQuizzesForLanguage(settings.language).map((q) => {
            const active = q.id === quiz.id;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => openQuiz(q.id)}
                className={`px-3 py-2 min-h-[38px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                }`}
              >
                {q.subject}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dynamic AI Quiz Generator Panel */}
      {generatorOpen && (
        <section className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#131926] border border-indigo-200 dark:border-indigo-900 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                {t.quiz.generateCustomTitle}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                {t.quiz.subtitle} ·{' '}
                <strong className="text-slate-900 dark:text-white">
                  {getLanguageOption(settings.language).nativeLabel}
                </strong>
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runGenerateQuiz({
                topic: topicInput,
                subject: subjectInput,
                difficulty: difficultyInput,
                count: questionCount,
              });
            }}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3"
          >
            <div className="sm:col-span-5">
              <label
                htmlFor="quiz-topic-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Topic
              </label>
              <input
                id="quiz-topic-input"
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                placeholder={t.quiz.generateTopicPlaceholder}
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                required
              />
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="quiz-subject-select"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Subject
              </label>
              <select
                id="quiz-subject-select"
                value={subjectInput}
                onChange={(e) => setSubjectInput(e.target.value as SubjectCategory)}
                className="w-full px-3 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              >
                {SUBJECT_CATEGORIES.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="quiz-difficulty-select"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Difficulty
              </label>
              <select
                id="quiz-difficulty-select"
                value={difficultyInput}
                onChange={(e) => setDifficultyInput(e.target.value as DifficultyLevel)}
                className="w-full px-3 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="quiz-count-select"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Questions
              </label>
              <select
                id="quiz-count-select"
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full px-3 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              >
                <option value={3}>3</option>
                <option value={4}>4</option>
                <option value={5}>5</option>
                <option value={6}>6</option>
              </select>
            </div>

            <div className="sm:col-span-12 flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setGeneratorOpen(false)}
                className="px-4 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                {t.common.close}
              </button>
              <button
                type="submit"
                disabled={generatingQuiz || !topicInput.trim()}
                className="inline-flex items-center gap-2 px-5 py-2 min-h-[40px] rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold cursor-pointer"
              >
                {generatingQuiz ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {t.common.loading}
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    {t.quiz.generateQuizBtn}
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Generating / Error Banner */}
      {generatingQuiz && (
        <div
          role="status"
          className="p-6 rounded-2xl bg-white dark:bg-[#131926] border border-indigo-200 dark:border-indigo-900 flex items-center gap-4"
        >
          <Loader2 className="w-6 h-6 text-indigo-600 dark:text-indigo-400 animate-spin shrink-0" />
          <div>
            <p className="font-display font-bold text-base text-slate-900 dark:text-white">
              Creating your quiz in {getLanguageOption(settings.language).name}...
            </p>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Building clear multiple-choice questions and explanations tailored to your topic.
            </p>
          </div>
        </div>
      )}

      {generationError && !generatingQuiz && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-sm text-red-800 dark:text-red-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{generationError}</span>
          </div>
          {topicInput.trim() && (
            <button
              type="button"
              onClick={() =>
                void runGenerateQuiz({
                  topic: topicInput,
                  subject: subjectInput,
                  difficulty: difficultyInput,
                })
              }
              className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Progress Bar */}
      <div>
        <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5 tabular-nums">
          <span>
            {isFinished
              ? `${t.quiz.resultsTitle} · ${metrics.correct}/${metrics.total}`
              : `${t.quiz.questionOf
                  .replace('{current}', String(questionIndex + 1))
                  .replace('{total}', String(quiz.questions.length))} · ${t.quiz.scoreLabel}: ${metrics.correct}/${metrics.submittedCount}`}
          </span>
          <span>{progressPercent}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Score Summary Screen */}
      {isFinished ? (
        <div className="space-y-6">
          <section className="p-6 sm:p-10 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 text-center">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center">
              <Award className="w-9 h-9" />
            </div>

            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 dark:text-white mt-5">
              {t.quiz.resultsTitle}
            </h2>

            <p className="font-display font-bold text-4xl text-indigo-600 dark:text-indigo-400 mt-3 tabular-nums">
              {metrics.correct} / {metrics.total}{' '}
              <span className="text-xl text-slate-500 dark:text-slate-400">
                ({metrics.percentage}%)
              </span>
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-6 text-sm tabular-nums">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                {t.quiz.scoreLabel}: {metrics.correct}
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-red-700 dark:text-red-400">
                <XCircle className="w-4 h-4" />
                {t.quiz.accuracyLabel}: {metrics.percentage}%
              </span>
            </div>

            {/* Dynamic AI Learning Recommendation */}
            <div className="mt-6 max-w-xl mx-auto p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-start">
              <p className="text-xs font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
                {t.quiz.aiCoachTitle}
              </p>
              {loadingRecommendation ? (
                <div className="mt-2 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Preparing your study recommendation...
                </div>
              ) : recommendation ? (
                <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {recommendation}
                </p>
              ) : recommendationError ? (
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  {recommendationError}
                </p>
              ) : null}
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={resetAttemptState}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                {t.quiz.retryQuiz}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTopicInput(quiz.topic);
                  setGeneratorOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                {t.quiz.generateQuizBtn}
              </button>
              <button
                type="button"
                onClick={() =>
                  quiz.lessonId ? openLesson(quiz.lessonId) : navigate('explore')
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" />
                {t.dashboard.continueLearning}
              </button>
            </div>
          </section>

          {/* Review Incorrect Answers */}
          {missedQuestions.length > 0 && (
            <section
              ref={missedSectionRef}
              className="p-6 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 space-y-4"
            >
              <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                {t.quiz.missedQuestionsTitle} ({missedQuestions.length})
              </h3>
              <div className="space-y-4">
                {missedQuestions.map(({ question, index, chosen }) => {
                  const chosenOpt = question.options.find((o) => o.label === chosen);
                  const correctOpt = question.options.find(
                    (o) => o.label === question.correctLabel
                  );
                  return (
                    <div
                      key={question.id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        Q{index + 1}. {question.prompt}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
                        <p className="text-red-700 dark:text-red-400">
                          <strong>Your answer:</strong>{' '}
                          {chosen ? `Option ${chosen} — ${chosenOpt?.text ?? ''}` : 'Not answered'}
                        </p>
                        <p className="text-emerald-700 dark:text-emerald-400">
                          <strong>Correct answer:</strong> Option {question.correctLabel} —{' '}
                          {correctOpt?.text ?? ''}
                        </p>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {question.explanation}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      ) : !currentQuestion ? (
        <section className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            No questions available for this quiz yet
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Generate a fresh AI quiz above or choose one of the starter quizzes to begin.
          </p>
        </section>
      ) : (
        /* Active Question Card */
        <section className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <h2 className="font-display font-bold text-lg sm:text-xl text-slate-900 dark:text-white leading-snug">
              {currentQuestion.prompt}
            </h2>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleReadCurrentQuestion}
                aria-label="Read question aloud"
                title="Read question aloud"
                className="p-2.5 min-w-[42px] min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 inline-flex items-center justify-center cursor-pointer"
              >
                <Volume2 className="w-5 h-5" />
              </button>
              {isSpeechPlaying && (
                <>
                  <button
                    type="button"
                    onClick={isSpeechPaused ? resumeSpeaking : pauseSpeaking}
                    aria-label={isSpeechPaused ? 'Resume reading' : 'Pause reading'}
                    className="p-2.5 min-w-[42px] min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center cursor-pointer"
                  >
                    {isSpeechPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    aria-label="Stop reading"
                    className="p-2.5 min-w-[42px] min-h-[42px] rounded-xl border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center justify-center cursor-pointer"
                  >
                    <Square className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Multiple Choice Options */}
          <div className="space-y-3" role="radiogroup" aria-label="Answer choices">
            {currentQuestion.options.map((opt) => {
              const isSelected = currentAnswer.selected === opt.label;
              const isCorrect = opt.label === currentQuestion.correctLabel;

              let optionStyle =
                'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 hover:border-indigo-400 dark:hover:border-indigo-500';
              if (currentAnswer.submitted) {
                if (isCorrect) {
                  optionStyle =
                    'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100';
                } else if (isSelected && !isCorrect) {
                  optionStyle =
                    'border-red-600 bg-red-50/70 dark:bg-red-950/40 text-red-950 dark:text-red-100';
                }
              } else if (isSelected) {
                optionStyle =
                  'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50 ring-2 ring-indigo-600/20';
              }

              return (
                <button
                  key={opt.label}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={currentAnswer.submitted}
                  onClick={() => selectOption(opt.label)}
                  className={`w-full text-left p-4 min-h-[54px] rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${optionStyle}`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-lg inline-flex items-center justify-center text-xs font-bold shrink-0 ${
                        isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </span>
                    <span className="text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100">
                      {opt.text}
                    </span>
                  </div>

                  {currentAnswer.submitted && isCorrect && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      Correct
                    </span>
                  )}
                  {currentAnswer.submitted && isSelected && !isCorrect && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700 dark:text-red-400 shrink-0">
                      <XCircle className="w-4 h-4" />
                      Incorrect
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Voice feedback status */}
          {voiceFeedback && (
            <div
              role="status"
              className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-700 dark:text-slate-200"
            >
              {voiceFeedback}
            </div>
          )}

          {/* Voice Answering & Navigation Bar */}
          <div className="pt-5 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (isListening) {
                    stopVoiceListening();
                  } else {
                    startVoiceListening((spoken) => handleSpokenQuizInput(spoken));
                  }
                }}
                aria-pressed={isListening}
                className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isListening
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
                }`}
              >
                <Mic className="w-4 h-4" />
                {isListening ? t.stopListeningButton : t.listenButton}
              </button>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.quiz.voiceQuizHint}
              </p>
            </div>

            <div className="flex items-center gap-2 justify-end">
              <button
                type="button"
                disabled={questionIndex === 0}
                onClick={handlePreviousQuestion}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 text-sm font-semibold whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
                {t.quiz.previousQuestion}
              </button>

              {!currentAnswer.submitted ? (
                <button
                  type="button"
                  disabled={!currentAnswer.selected}
                  onClick={handleSubmitAnswer}
                  className="px-6 py-2.5 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-45 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.quiz.submitAnswer}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  {questionIndex >= quiz.questions.length - 1
                    ? t.quiz.finishQuiz
                    : t.quiz.nextQuestion}
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              )}
            </div>
          </div>

          {/* Explanation Feedback Area */}
          {currentAnswer.submitted && (
            <div
              role="status"
              className={`p-4 rounded-xl border text-sm leading-relaxed ${
                currentAnswer.selected === currentQuestion.correctLabel
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-950 dark:text-emerald-100'
                  : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900 text-amber-950 dark:text-amber-100'
              }`}
            >
              <p className="font-bold">
                {currentAnswer.selected === currentQuestion.correctLabel
                  ? t.quiz.correctFeedback
                  : `${t.quiz.incorrectFeedback} (${currentQuestion.correctLabel})`}
              </p>
              <p className="mt-1">{currentQuestion.explanation}</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
