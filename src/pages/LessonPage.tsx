import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  Globe,
  HelpCircle,
  Lightbulb,
  Loader2,
  MessageSquareText,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLanguageOption, getTranslations } from '../data/languages';
import { aiService, ClientAiError } from '../services/aiService';
import { speechSynthesisService } from '../services/speechSynthesisService';

export const LessonPage: React.FC = () => {
  const {
    allLessons,
    activeLesson,
    lessonGenerating,
    lessonGenerationError,
    ensureLessonInLanguage,
    openNextLesson,
    openPreviousLesson,
    launchAiQuizForTopic,
    askDoubtInTutor,
    settings,
    openLanguagePicker,
    progress,
    markLessonComplete,
    logStudyMinutes,
    isSpeechPlaying,
    isSpeechPaused,
    speakText,
    stopSpeaking,
    pauseSpeaking,
    resumeSpeaking,
    repeatLastSpeech,
    pendingLessonVoiceAction,
    consumeLessonVoiceAction,
    showToast,
  } = useApp();

  const t = getTranslations(settings.language);
  const lesson = activeLesson;
  const lessonIndex = Math.max(0, allLessons.findIndex((l) => l.id === lesson.id));
  const localized =
    lesson.content[settings.language] ??
    lesson.content.en ??
    Object.values(lesson.content)[0];
  const hasNativeTranslation = Boolean(lesson.content[settings.language]);
  const langInfo = getLanguageOption(settings.language);
  const isCompleted = progress.completedLessonIds.includes(lesson.id);

  const [imgError, setImgError] = useState(false);
  const [aiTransformLoading, setAiTransformLoading] = useState(false);
  const [aiTransformResult, setAiTransformResult] = useState<{
    heading: string;
    text: string;
  } | null>(null);
  const [aiTransformError, setAiTransformError] = useState<string | null>(null);
  const transformAbortRef = useRef<AbortController | null>(null);

  // Track real study time (1 minute tick while actively reading a lesson)
  useEffect(() => {
    const timer = window.setInterval(() => {
      logStudyMinutes(1);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [lesson.id, logStudyMinutes]);

  // Reset UI states and cancel pending AI transforms/narration when switching away or unmounting
  useEffect(() => {
    transformAbortRef.current?.abort();
    transformAbortRef.current = null;
    setImgError(false);
    setAiTransformResult(null);
    setAiTransformError(null);
    setAiTransformLoading(false);
    return () => {
      transformAbortRef.current?.abort();
      transformAbortRef.current = null;
      stopSpeaking();
    };
  }, [lesson.id, stopSpeaking]);

  // Automatically generate translation when learner switches to Tamil or Hindi for a lesson that only has English cached
  useEffect(() => {
    if (!hasNativeTranslation && !lessonGenerating && !lessonGenerationError) {
      void ensureLessonInLanguage(lesson.id, settings.language);
    }
  }, [
    ensureLessonInLanguage,
    hasNativeTranslation,
    lesson.id,
    lessonGenerating,
    lessonGenerationError,
    settings.language,
  ]);

  const buildSpokenLessonScript = () => {
    if (!localized) return '';
    return [
      localized.title || lesson.title,
      localized.beginnerExplanation,
      ...localized.explanation.slice(0, 2),
      `${localized.realWorldExampleTitle}. ${localized.realWorldExample}`,
    ].join('. ');
  };

  const handleListenLesson = () => {
    if (!aiTransformResult && settings.language !== 'en' && !hasNativeTranslation) {
      void ensureLessonInLanguage(lesson.id, settings.language, { autoSpeak: true });
      return;
    }
    const script = aiTransformResult
      ? `${aiTransformResult.heading}. ${aiTransformResult.text}`
      : buildSpokenLessonScript();
    if (!script) return;
    void speakText(script, settings.language);
  };

  const handleRepeatLesson = () => {
    if (speechSynthesisService.getLastSpokenText()) {
      void repeatLastSpeech();
    } else {
      handleListenLesson();
    }
  };

  const runAiLessonAction = async (
    action: 'simplify' | 'explain-differently' | 'more-examples' | 'summarize'
  ) => {
    if (!localized || aiTransformLoading) return;
    transformAbortRef.current?.abort();
    const controller = new AbortController();
    transformAbortRef.current = controller;

    setAiTransformLoading(true);
    setAiTransformError(null);
    try {
      const result = await aiService.transformLesson({
        lessonTitle: localized.title || lesson.title,
        subject: lesson.subject,
        currentContent: `${localized.summary}\n${localized.explanation.join('\n')}`,
        action,
        language: settings.language,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setAiTransformResult(result);
      if (settings.voiceOutputEnabled) {
        void speakText(`${result.heading}. ${result.text}`, settings.language);
      }
    } catch (err) {
      if (err instanceof ClientAiError && err.code === 'CANCELLED') {
        return;
      }
      const msg =
        err instanceof Error ? err.message : 'Unable to transform lesson explanation right now.';
      setAiTransformError(msg);
      showToast(msg);
    } finally {
      if (transformAbortRef.current === controller) {
        transformAbortRef.current = null;
        setAiTransformLoading(false);
      }
    }
  };

  // Handle voice commands targeted at the Lesson page
  useEffect(() => {
    if (!pendingLessonVoiceAction) return;
    const { action } = pendingLessonVoiceAction;
    consumeLessonVoiceAction();

    if (action === 'read-aloud') {
      handleListenLesson();
    } else if (action === 'ask-doubt') {
      askDoubtInTutor(
        `I am studying ${localized?.title || lesson.title}. Can you help clarify my doubt about this topic?`,
        lesson.subject
      );
    } else if (action === 'mark-complete') {
      markLessonComplete(lesson.id);
    } else {
      void runAiLessonAction(action);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingLessonVoiceAction]);

  const progressPercent = Math.round(((lessonIndex + 1) / Math.max(1, allLessons.length)) * 100);

  return (
    <div className="space-y-6">
      {/* Header & Completion Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
              {lesson.subject}
            </span>
            <span aria-hidden="true">·</span>
            <span>{lesson.topic}</span>
            <span aria-hidden="true">·</span>
            <span>{lesson.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{lesson.estimatedMinutes} min</span>
          </div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white mt-1.5">
            {localized?.title || lesson.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isCompleted ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              {t.lesson.markedComplete}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => markLessonComplete(lesson.id)}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {t.lesson.markComplete}
            </button>
          )}
        </div>
      </div>

      {/* Progress Indicator */}
      <div>
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5 tabular-nums">
          <span>
            Lesson {lessonIndex + 1} of {allLessons.length}
          </span>
          <span>{progressPercent}% through library</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400 transition-all"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Loading / Generation Banner */}
      {lessonGenerating && (
        <div className="p-5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 flex items-center gap-3 text-sm text-blue-800 dark:text-blue-200">
          <Loader2 className="w-5 h-5 animate-spin shrink-0" />
          <span>
            Preparing your structured lesson in {langInfo.name} ({langInfo.nativeLabel}) with Gemini AI...
          </span>
        </div>
      )}

      {lessonGenerationError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex flex-wrap items-center justify-between gap-3 text-sm text-red-800 dark:text-red-200"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {lessonGenerationError}
          </span>
          <button
            type="button"
            onClick={() => void ensureLessonInLanguage(lesson.id, settings.language)}
            className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Voice Listening & AI Transformation Controls */}
      <section
        aria-label="Lesson listening and AI learning controls"
        className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {isSpeechPlaying ? (
              <>
                {isSpeechPaused ? (
                  <button
                    type="button"
                    onClick={resumeSpeaking}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg bg-emerald-600 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-4 h-4" />
                    Resume
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={pauseSpeaking}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Pause className="w-4 h-4" />
                    Pause
                  </button>
                )}
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Square className="w-4 h-4" />
                  Stop Speaking
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleListenLesson}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Volume2 className="w-4 h-4" />
                Listen in {langInfo.name}
              </button>
            )}

            <button
              type="button"
              onClick={handleRepeatLesson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Repeat
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={openLanguagePicker}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition-colors cursor-pointer"
            >
              <Globe className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span>
                {langInfo.nativeLabel} ({langInfo.name})
              </span>
            </button>
          </div>
        </div>

        {/* AI Interactive Explanation Controls */}
        <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={aiTransformLoading}
            onClick={() => void runAiLessonAction('simplify')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            {t.lesson.simplify}
          </button>
          <button
            type="button"
            disabled={aiTransformLoading}
            onClick={() => void runAiLessonAction('explain-differently')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {t.lesson.explainDifferently}
          </button>
          <button
            type="button"
            disabled={aiTransformLoading}
            onClick={() => void runAiLessonAction('more-examples')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors cursor-pointer disabled:opacity-50"
          >
            <BookOpen className="w-3.5 h-3.5" />
            {t.lesson.moreExamples}
          </button>
          <button
            type="button"
            disabled={aiTransformLoading}
            onClick={() => void runAiLessonAction('summarize')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors cursor-pointer disabled:opacity-50"
          >
            <FileText className="w-3.5 h-3.5" />
            {t.lesson.summarize}
          </button>
        </div>
      </section>

      {/* Dynamic AI Transformation Output (when requested) */}
      {(aiTransformLoading || aiTransformResult || aiTransformError) && (
        <section className="p-5 sm:p-6 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900">
          {aiTransformLoading ? (
            <div className="flex items-center gap-2.5 text-sm font-medium text-blue-800 dark:text-blue-200">
              <Loader2 className="w-4 h-4 animate-spin" />
              Generating adaptive explanation in {langInfo.name}...
            </div>
          ) : aiTransformError ? (
            <p className="text-sm text-red-700 dark:text-red-300">{aiTransformError}</p>
          ) : aiTransformResult ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display font-bold text-base text-blue-900 dark:text-blue-100">
                  {aiTransformResult.heading}
                </h2>
                <button
                  type="button"
                  onClick={() => setAiTransformResult(null)}
                  className="text-xs font-semibold text-blue-700 dark:text-blue-300 hover:underline cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
              <p className="text-sm sm:text-base text-slate-900 dark:text-slate-100 whitespace-pre-line leading-relaxed">
                {aiTransformResult.text}
              </p>
            </div>
          ) : null}
        </section>
      )}

      {/* Main Content Two-Column Layout */}
      {localized && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <article className="lg:col-span-8 p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 space-y-7">
            {lesson.image && (
              <div className="rounded-xl overflow-hidden border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 aspect-16/10">
                {!imgError ? (
                  <img
                    src={lesson.image}
                    alt={`${localized.title || lesson.title} diagram`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-indigo-600 dark:text-indigo-400">
                    <BookOpen className="w-10 h-10 mb-2" />
                    <span className="text-sm font-semibold">{localized.title || lesson.title}</span>
                  </div>
                )}
              </div>
            )}

            {/* Beginner-Friendly Explanation */}
            <div>
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                Beginner-Friendly Overview · {langInfo.name}
              </p>
              <p className="text-base text-slate-900 dark:text-white mt-2 leading-relaxed font-medium">
                {localized.beginnerExplanation}
              </p>
            </div>

            {/* Detailed Explanation */}
            <div className="pt-6 border-t border-slate-200/80 dark:border-slate-800">
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                Detailed Explanation
              </h2>
              <div className="mt-3 space-y-3.5 text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed">
                {localized.explanation.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
            </div>

            {/* Step-by-Step Breakdown */}
            {localized.stepByStep.length > 0 && (
              <div className="pt-6 border-t border-slate-200/80 dark:border-slate-800">
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white mb-3">
                  Step-by-Step Guide
                </h2>
                <ol className="space-y-2.5 text-sm sm:text-[15px] text-slate-700 dark:text-slate-300">
                  {localized.stepByStep.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span className="font-mono-num text-xs font-bold text-indigo-600 dark:text-indigo-400 mt-1 shrink-0">
                        Step {idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Real-World Example */}
            <div className="pt-6 border-t border-slate-200/80 dark:border-slate-800">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                Real-World Example
              </p>
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white mt-1">
                {localized.realWorldExampleTitle}
              </h2>
              <p className="text-[15px] text-slate-700 dark:text-slate-300 mt-2 leading-relaxed">
                {localized.realWorldExample}
              </p>
            </div>

            {/* Important Points */}
            {localized.keyPoints.length > 0 && (
              <div className="pt-6 border-t border-slate-200/80 dark:border-slate-800">
                <h2 className="font-display font-bold text-base text-slate-900 dark:text-white mb-3">
                  Important Points & Summary
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                  {localized.summary}
                </p>
                <ul className="space-y-2.5 text-sm sm:text-[15px] text-slate-700 dark:text-slate-300">
                  {localized.keyPoints.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="font-mono-num text-xs font-bold text-indigo-600 dark:text-indigo-400 mt-1">
                        0{idx + 1}.
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Key Terms */}
            {localized.keyTerms.length > 0 && (
              <div className="pt-6 border-t border-slate-200/80 dark:border-slate-800">
                <h2 className="font-display font-bold text-base text-slate-900 dark:text-white mb-3">
                  Key Terms
                </h2>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {localized.keyTerms.map((item) => (
                    <div
                      key={item.term}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800"
                    >
                      <dt className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.term}
                      </dt>
                      <dd className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                        {item.definition}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </article>

          {/* Right Column: Objectives, Practice Questions, Follow-ups, Actions */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="p-6 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800">
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                Learning Objectives
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                {lesson.objectives.map((obj, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 pt-5 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5">
                <button
                  type="button"
                  onClick={() =>
                    askDoubtInTutor(
                      `I am studying ${localized.title || lesson.title}. Can you explain the key idea and check my understanding?`,
                      lesson.subject
                    )
                  }
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <MessageSquareText className="w-4 h-4" />
                  Ask a Doubt in AI Tutor
                </button>

                <button
                  type="button"
                  onClick={() =>
                    launchAiQuizForTopic({
                      topic: lesson.title,
                      subject: lesson.subject,
                      difficulty: lesson.difficulty,
                      lessonId: lesson.id,
                      lessonSummary: localized.summary,
                    })
                  }
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4" />
                  Start AI Quiz on This Topic
                </button>
              </div>
            </div>

            {/* Practice Questions & Follow-up Prompts */}
            {(localized.practiceQuestions.length > 0 || localized.followUpSuggestions.length > 0) && (
              <div className="p-6 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 space-y-5">
                {localized.practiceQuestions.length > 0 && (
                  <div>
                    <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white mb-2.5">
                      Quick Practice Questions
                    </h3>
                    <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                      {localized.practiceQuestions.map((q, idx) => (
                        <li key={idx}>
                          <button
                            type="button"
                            onClick={() => askDoubtInTutor(q, lesson.subject)}
                            className="text-left hover:text-indigo-600 dark:hover:text-indigo-400 underline-offset-2 hover:underline cursor-pointer"
                          >
                            {idx + 1}. {q}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {localized.followUpSuggestions.length > 0 && (
                  <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800">
                    <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white mb-2.5">
                      Ask AI Tutor Next
                    </h3>
                    <div className="flex flex-col gap-2">
                      {localized.followUpSuggestions.map((sugg, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => askDoubtInTutor(sugg, lesson.subject)}
                          className="text-left px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors cursor-pointer"
                        >
                          {sugg}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Previous / Next Lesson Footer Bar */}
      <nav
        aria-label="Lesson navigation"
        className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4"
      >
        <button
          type="button"
          onClick={openPreviousLesson}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131926] text-sm font-semibold text-slate-800 dark:text-slate-200 hover:border-indigo-400 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          {t.lesson.previousLesson}
        </button>

        <button
          type="button"
          onClick={openNextLesson}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          {t.lesson.nextLesson}
          <ArrowRight className="w-4 h-4 rtl:rotate-180" />
        </button>
      </nav>
    </div>
  );
};
