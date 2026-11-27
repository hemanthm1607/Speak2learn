import React from 'react';
import {
  Accessibility,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Flame,
  HelpCircle,
  MessageSquareText,
  Target,
} from 'lucide-react';
import { LessonCard } from '../components/LessonCard';
import { VoiceAssistantSurface } from '../components/VoiceAssistant';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../data/languages';
import { SUBJECT_CATEGORIES, getLessonById } from '../data/lessons';

export const DashboardPage: React.FC = () => {
  const {
    allLessons,
    customLessons,
    settings,
    progress,
    openLesson,
    openExploreWithSubject,
    launchAiQuizForTopic,
    navigate,
    toggleAccessibilityMode,
  } = useApp();

  const t = getTranslations(settings.language);
  const hour = new Date().getHours();
  const greetingPrefix =
    hour < 12 ? t.greetingMorning : hour < 17 ? t.greetingAfternoon : t.greetingEvening;
  const continueLesson = getLessonById(progress.lastLessonId, customLessons);
  const continueLocalized =
    continueLesson.content[settings.language] ??
    continueLesson.content.en ??
    Object.values(continueLesson.content)[0];

  const goalPercent = Math.min(
    100,
    Math.round((progress.todayMinutes / Math.max(1, progress.dailyGoalMinutes)) * 100)
  );
  const completedCount = progress.completedLessonIds.length;
  const totalLessons = allLessons.length;
  const overallProgressPercent = Math.round((completedCount / Math.max(1, totalLessons)) * 100);

  const recommendedLessons = allLessons
    .filter((l) => l.recommended || l.isAiGenerated)
    .slice(0, 3);

  const recentLessons = [
    ...progress.inProgressLessonIds,
    ...progress.completedLessonIds,
  ]
    .filter((id, idx, arr) => arr.indexOf(id) === idx)
    .slice(0, 3)
    .map((id) => getLessonById(id, customLessons));

  const getStatus = (lessonId: string) => {
    if (progress.completedLessonIds.includes(lessonId)) return 'completed' as const;
    if (progress.inProgressLessonIds.includes(lessonId)) return 'in-progress' as const;
    return 'not-started' as const;
  };

  return (
    <div className="space-y-8">
      {/* Greeting Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
            {greetingPrefix}, {settings.learnerName}
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-400 mt-1">
            {t.dashboard.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => navigate('tutor')}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131926] text-sm font-semibold text-slate-800 dark:text-slate-200 hover:border-indigo-400 transition-colors whitespace-nowrap cursor-pointer"
          >
            <MessageSquareText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            {t.nav.tutor}
          </button>
          <button
            type="button"
            onClick={() => toggleAccessibilityMode(true)}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131926] text-sm font-semibold text-slate-800 dark:text-slate-200 hover:border-amber-500 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Accessibility className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            {t.nav.accessibility}
          </button>
        </div>
      </div>

      {/* Dominant Focal Anchor: Prominent Live Voice Assistant Card */}
      <VoiceAssistantSurface mode="hero" />

      {/* 4-Column Learning KPI Strip */}
      <section
        aria-label={t.dashboard.quickActions}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="p-5 rounded-xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.kpiStudyGoal}</span>
            <Target className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="font-display font-bold text-2xl text-slate-900 dark:text-white mt-2 tabular-nums">
            {progress.todayMinutes} / {progress.dailyGoalMinutes} {t.common.minutesShort}
          </p>
          <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400 transition-all"
              style={{ width: `${goalPercent}%` }}
            />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.kpiDailyStreak}</span>
            <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="font-display font-bold text-2xl text-slate-900 dark:text-white mt-2 tabular-nums">
            {progress.dailyStreak} {t.dashboard.daysUnit}
          </p>
          <p className="text-xs text-amber-700 dark:text-amber-400 mt-2 font-medium">
            {t.progress.currentStreak}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.kpiCompletedLessons}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="font-display font-bold text-2xl text-slate-900 dark:text-white mt-2 tabular-nums">
            {completedCount} / {totalLessons}
          </p>
          <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-2 font-medium tabular-nums">
            {overallProgressPercent}%
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{t.progress.quizzesTaken}</span>
            <Award className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="font-display font-bold text-2xl text-slate-900 dark:text-white mt-2 tabular-nums">
            {progress.quizResults.length}
          </p>
          <button
            type="button"
            onClick={() => navigate('progress')}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mt-2 cursor-pointer"
          >
            {t.nav.progress}
          </button>
        </div>
      </section>

      {/* Continue Learning + Recent Lessons */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 p-6 rounded-xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                {t.dashboard.continueLearning}
              </span>
              <span aria-hidden="true">·</span>
              <span>{continueLesson.subject}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {continueLesson.estimatedMinutes} {t.common.minutesShort}
              </span>
            </div>
            <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white mt-2">
              {continueLocalized?.title || continueLesson.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
              {continueLocalized?.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {t.languagePicker.subtitle}
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => openLesson(continueLesson.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                {t.common.continue}
              </button>
              <button
                type="button"
                onClick={() =>
                  launchAiQuizForTopic({
                    topic: continueLesson.title,
                    subject: continueLesson.subject,
                    difficulty: continueLesson.difficulty,
                    lessonId: continueLesson.id,
                    lessonSummary: continueLocalized?.summary,
                  })
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <HelpCircle className="w-4 h-4" />
                {t.dashboard.takeQuiz}
              </button>
            </div>
          </div>
        </div>

        {/* Recent Lessons Compact Feed */}
        <div className="lg:col-span-4 p-6 rounded-xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                {t.dashboard.recentActivity}
              </h2>
              <button
                type="button"
                onClick={() => navigate('progress')}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                {t.nav.progress}
              </button>
            </div>

            {recentLessons.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t.dashboard.noActivityYet}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentLessons.map((lesson) => {
                  const done = progress.completedLessonIds.includes(lesson.id);
                  const loc = lesson.content[settings.language] ?? lesson.content.en;
                  return (
                    <li key={lesson.id} className="py-3 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => openLesson(lesson.id)}
                        className="w-full text-start flex items-center justify-between gap-3 group cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate">
                            {loc?.title || lesson.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {lesson.subject} · {done ? t.common.completed : t.common.inProgress}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 shrink-0 rtl:rotate-180" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Quick-Access Learning Categories */}
      <section aria-labelledby="categories-heading">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2
            id="categories-heading"
            className="font-display font-bold text-lg text-slate-900 dark:text-white"
          >
            {t.dashboard.exploreSubjects}
          </h2>
          <button
            type="button"
            onClick={() => openExploreWithSubject('All')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer whitespace-nowrap"
          >
            <Compass className="w-4 h-4" />
            {t.explore.allSubjects}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {SUBJECT_CATEGORIES.map((cat) => {
            const count = allLessons.filter((l) => l.subject === cat.name).length;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => openExploreWithSubject(cat.name)}
                className="text-start p-4 rounded-xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors cursor-pointer"
              >
                <p className={`text-sm font-bold ${cat.accentText}`}>{cat.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  {count}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recommended Topics */}
      <section aria-labelledby="recommended-heading">
        <div className="mb-4">
          <h2
            id="recommended-heading"
            className="font-display font-bold text-lg text-slate-900 dark:text-white"
          >
            {t.dashboard.recommendedLessons}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t.explore.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {recommendedLessons.map((lesson) => (
            <LessonCard
              key={lesson.id}
              lesson={lesson}
              status={getStatus(lesson.id)}
              onOpen={openLesson}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
