import React from 'react';
import {
  Accessibility,
  ArrowRight,
  BarChart3,
  BookOpen,
  Compass,
  Globe,
  HelpCircle,
  MessageSquareText,
  Minus,
  Plus,
  Square,
  Volume2,
} from 'lucide-react';
import { VoiceAssistantSurface } from '../components/VoiceAssistant';
import { useApp } from '../context/AppContext';
import { getLanguageOption, getTranslations, SUPPORTED_LANGUAGES } from '../data/languages';
import { getLessonById } from '../data/lessons';

export const AccessibilityPage: React.FC = () => {
  const {
    settings,
    updateSettings,
    openLanguagePicker,
    toggleAccessibilityMode,
    progress,
    customLessons,
    navigate,
    openLesson,
    openQuiz,
    readCurrentPage,
    readProgressSummary,
    stopSpeaking,
    isSpeechPlaying,
  } = useApp();

  const t = getTranslations(settings.language);
  const activeLang = getLanguageOption(settings.language);
  const currentLesson = getLessonById(progress.lastLessonId, customLessons);

  const adjustSpeed = (delta: number) => {
    const next = Math.min(1.5, Math.max(0.75, Number((settings.speechSpeed + delta).toFixed(2))));
    updateSettings({ speechSpeed: next });
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Clear High-Contrast Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b-2 border-slate-900 dark:border-amber-400">
        <div>
          <p className="text-sm font-bold text-amber-800 dark:text-amber-300 inline-flex items-center gap-2">
            <Accessibility className="w-5 h-5" aria-hidden="true" />
            {t.accessibility.activeBanner}
          </p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-slate-950 dark:text-white mt-1">
            {t.accessibility.title}
          </h1>
          <p className="text-base sm:text-lg text-slate-800 dark:text-slate-200 mt-1">
            {t.accessibility.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!isSpeechPlaying ? (
            <button
              type="button"
              onClick={readCurrentPage}
              className="inline-flex items-center gap-2 px-4 py-3.5 min-h-[54px] rounded-xl border-2 border-indigo-700 dark:border-amber-400 bg-indigo-50 dark:bg-slate-900 text-indigo-950 dark:text-amber-300 font-bold text-base hover:bg-indigo-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <Volume2 className="w-5 h-5" aria-hidden="true" />
              {t.accessibility.readScreenBtn}
            </button>
          ) : (
            <button
              type="button"
              onClick={stopSpeaking}
              className="inline-flex items-center gap-2 px-4 py-3.5 min-h-[54px] rounded-xl border-2 border-red-700 bg-red-600 text-white font-bold text-base hover:bg-red-700 whitespace-nowrap cursor-pointer"
            >
              <Square className="w-5 h-5" aria-hidden="true" />
              {t.common.stopSpeaking}
            </button>
          )}

          <button
            type="button"
            onClick={() => toggleAccessibilityMode(!settings.accessibilityMode)}
            className="px-5 py-3.5 min-h-[54px] rounded-xl border-2 border-slate-900 dark:border-amber-400 bg-white dark:bg-slate-950 text-slate-950 dark:text-white font-bold text-base hover:bg-slate-100 dark:hover:bg-slate-900 whitespace-nowrap cursor-pointer"
          >
            {settings.accessibilityMode
              ? t.accessibility.disableModeBtn
              : t.accessibility.enableModeBtn}
          </button>
        </div>
      </div>

      {/* Prominent Voice Assistant */}
      <VoiceAssistantSurface mode="accessibility" />

      {/* 1. Unified Language Selector Card + Audio Controls */}
      <section aria-labelledby="a11y-lang-heading" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl border-2 border-slate-900 dark:border-amber-400 bg-white dark:bg-slate-950 flex flex-col justify-between gap-4">
          <div>
            <h2
              id="a11y-lang-heading"
              className="font-display font-bold text-xl text-slate-950 dark:text-white inline-flex items-center gap-2"
            >
              <Globe className="w-5 h-5 text-indigo-700 dark:text-amber-300" aria-hidden="true" />
              {t.accessibility.languageCardTitle}
            </h2>
            <p className="text-base font-semibold text-slate-800 dark:text-slate-200 mt-2">
              {activeLang.nativeLabel}{' '}
              <span className="font-normal text-slate-600 dark:text-slate-400">
                ({activeLang.name})
              </span>
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {SUPPORTED_LANGUAGES.length} languages available · {t.languagePicker.voiceTip}
            </p>
          </div>

          <button
            type="button"
            onClick={openLanguagePicker}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[54px] rounded-xl bg-slate-950 text-white dark:bg-amber-400 dark:text-slate-950 font-extrabold text-base hover:opacity-90 cursor-pointer"
          >
            <Globe className="w-5 h-5" aria-hidden="true" />
            {t.common.changeLanguage}
          </button>
        </div>

        {/* Speech Speed & Spoken Progress Summary */}
        <div className="p-5 rounded-2xl border-2 border-slate-900 dark:border-amber-400 bg-white dark:bg-slate-950 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-slate-950 dark:text-white inline-flex items-center gap-2">
              <Volume2 className="w-5 h-5 text-indigo-700 dark:text-amber-300" aria-hidden="true" />
              {t.accessibility.speechControlsTitle}
            </h2>
            <div className="mt-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => adjustSpeed(-0.25)}
                disabled={settings.speechSpeed <= 0.75}
                className="inline-flex items-center gap-1.5 px-4 py-3 min-h-[48px] rounded-xl border-2 border-slate-900 dark:border-slate-500 text-slate-950 dark:text-white font-bold text-sm disabled:opacity-40 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
                {t.accessibility.slowerBtn}
              </button>
              <span className="font-mono-num text-xl font-extrabold text-indigo-700 dark:text-amber-300">
                {settings.speechSpeed.toFixed(2)}x
              </span>
              <button
                type="button"
                onClick={() => adjustSpeed(0.25)}
                disabled={settings.speechSpeed >= 1.5}
                className="inline-flex items-center gap-1.5 px-4 py-3 min-h-[48px] rounded-xl border-2 border-slate-900 dark:border-slate-500 text-slate-950 dark:text-white font-bold text-sm disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t.accessibility.fasterBtn}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={readProgressSummary}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[54px] rounded-xl border-2 border-indigo-700 dark:border-amber-400 bg-indigo-50 dark:bg-slate-900 text-indigo-950 dark:text-amber-300 font-extrabold text-base hover:bg-indigo-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <BarChart3 className="w-5 h-5" aria-hidden="true" />
            {t.accessibility.hearProgressBtn}
          </button>
        </div>
      </section>

      {/* 2. Simplified Giant Action Grid */}
      <section aria-labelledby="a11y-actions-heading">
        <h2
          id="a11y-actions-heading"
          className="font-display font-bold text-xl text-slate-950 dark:text-white mb-3"
        >
          {t.accessibility.quickNavTitle}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => navigate('tutor')}
            className="p-6 min-h-[112px] rounded-2xl border-2 border-slate-900 dark:border-amber-400 bg-white dark:bg-slate-950 text-start flex items-center justify-between gap-4 hover:bg-indigo-50 dark:hover:bg-slate-900 cursor-pointer"
          >
            <div>
              <span className="inline-flex items-center gap-2 text-xl font-extrabold text-slate-950 dark:text-white">
                <MessageSquareText className="w-6 h-6 text-indigo-700 dark:text-amber-300" aria-hidden="true" />
                {t.dashboard.askAiTutor}
              </span>
              <p className="text-base text-slate-700 dark:text-slate-300 mt-1">
                {t.tutor.subtitle}
              </p>
            </div>
            <ArrowRight className="w-6 h-6 shrink-0 text-slate-900 dark:text-amber-400 rtl:rotate-180" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => openLesson(currentLesson.id, { autoSpeak: true })}
            className="p-6 min-h-[112px] rounded-2xl border-2 border-slate-900 dark:border-amber-400 bg-white dark:bg-slate-950 text-start flex items-center justify-between gap-4 hover:bg-indigo-50 dark:hover:bg-slate-900 cursor-pointer"
          >
            <div>
              <span className="inline-flex items-center gap-2 text-xl font-extrabold text-slate-950 dark:text-white">
                <BookOpen className="w-6 h-6 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                {t.dashboard.continueLearning}
              </span>
              <p className="text-base text-slate-700 dark:text-slate-300 mt-1">
                {currentLesson.title}
              </p>
            </div>
            <ArrowRight className="w-6 h-6 shrink-0 text-slate-900 dark:text-amber-400 rtl:rotate-180" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => openQuiz()}
            className="p-6 min-h-[112px] rounded-2xl border-2 border-slate-900 dark:border-amber-400 bg-white dark:bg-slate-950 text-start flex items-center justify-between gap-4 hover:bg-indigo-50 dark:hover:bg-slate-900 cursor-pointer"
          >
            <div>
              <span className="inline-flex items-center gap-2 text-xl font-extrabold text-slate-950 dark:text-white">
                <HelpCircle className="w-6 h-6 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                {t.dashboard.takeQuiz}
              </span>
              <p className="text-base text-slate-700 dark:text-slate-300 mt-1">
                {t.quiz.subtitle}
              </p>
            </div>
            <ArrowRight className="w-6 h-6 shrink-0 text-slate-900 dark:text-amber-400 rtl:rotate-180" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => navigate('explore')}
            className="p-6 min-h-[112px] rounded-2xl border-2 border-slate-900 dark:border-amber-400 bg-white dark:bg-slate-950 text-start flex items-center justify-between gap-4 hover:bg-indigo-50 dark:hover:bg-slate-900 cursor-pointer"
          >
            <div>
              <span className="inline-flex items-center gap-2 text-xl font-extrabold text-slate-950 dark:text-white">
                <Compass className="w-6 h-6 text-violet-700 dark:text-violet-400" aria-hidden="true" />
                {t.dashboard.exploreSubjects}
              </span>
              <p className="text-base text-slate-700 dark:text-slate-300 mt-1">
                {t.explore.subtitle}
              </p>
            </div>
            <ArrowRight className="w-6 h-6 shrink-0 text-slate-900 dark:text-amber-400 rtl:rotate-180" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
};
