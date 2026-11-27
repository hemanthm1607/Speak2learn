import React from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  HelpCircle,
  Square,
  Trophy,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../data/languages';
import { SUBJECT_CATEGORIES } from '../data/lessons';

export const ProgressPage: React.FC = () => {
  const {
    settings,
    progress,
    allLessons,
    openExploreWithSubject,
    openQuiz,
    readProgressSummary,
    isSpeechPlaying,
    stopSpeaking,
  } = useApp();
  const t = getTranslations(settings.language);

  const totalHours = (progress.totalMinutes / 60).toFixed(1);
  const completedCount = progress.completedLessonIds.length;
  const totalLessonsCount = Math.max(1, allLessons.length);
  const completionRate = Math.min(100, Math.round((completedCount / totalLessonsCount) * 100));

  const avgQuizScore =
    progress.quizResults.length > 0
      ? Math.round(
          progress.quizResults.reduce((sum, r) => sum + r.percentage, 0) /
            progress.quizResults.length
        )
      : 0;

  const maxWeeklyMinutes = Math.max(
    45,
    ...progress.weeklyMinutes.map((d) => d.minutes)
  );
  const weeklyTotal = progress.weeklyMinutes.reduce((s, d) => s + d.minutes, 0);

  const subjectMastery = SUBJECT_CATEGORIES.map((cat) => {
    const subjectLessons = allLessons.filter((l) => l.subject === cat.name);
    const done = subjectLessons.filter((l) =>
      progress.completedLessonIds.includes(l.id)
    ).length;
    const percent =
      subjectLessons.length > 0
        ? Math.round((done / subjectLessons.length) * 100)
        : 0;
    return {
      subject: cat.name,
      completed: done,
      total: subjectLessons.length,
      percent,
    };
  });

  const topSubjects = subjectMastery
    .filter((s) => s.completed > 0)
    .sort((a, b) => b.completed - a.completed)
    .slice(0, 2)
    .map((s) => s.subject);

  const achievements = [
    {
      title: 'First Voice Lesson',
      desc: 'Completed your first foundational topic',
      unlocked: completedCount >= 1,
    },
    {
      title: '5-Day Study Streak',
      desc: 'Practiced consistently across 5 days',
      unlocked: progress.dailyStreak >= 5,
    },
    {
      title: 'Quiz Ace',
      desc: 'Scored 80% or higher on a subject quiz',
      unlocked: progress.quizResults.some((q) => q.percentage >= 80),
    },
    {
      title: 'Multilingual Explorer',
      desc: 'Completed 5 or more lessons across subjects',
      unlocked: completedCount >= 5,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
            {t.progress.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {t.progress.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isSpeechPlaying ? (
            <button
              type="button"
              onClick={readProgressSummary}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              {t.progress.readProgressSummary}
            </button>
          ) : (
            <button
              type="button"
              onClick={stopSpeaking}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Square className="w-4 h-4" />
              {t.common.stopSpeaking}
            </button>
          )}

          <button
            type="button"
            onClick={() => openQuiz()}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            {t.dashboard.takeQuiz}
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.kpiStudyGoal}</span>
            <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="font-display font-bold text-2xl text-slate-900 dark:text-white mt-2 tabular-nums">
            {totalHours} hrs
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {progress.totalMinutes} {t.common.minutesShort}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{t.progress.lessonsCompleted}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="font-display font-bold text-2xl text-slate-900 dark:text-white mt-2 tabular-nums">
            {completedCount} / {allLessons.length}
          </p>
          <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 font-medium tabular-nums">
            {completionRate}% {t.common.completed.toLowerCase()}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{t.progress.averageScore}</span>
            <Award className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="font-display font-bold text-2xl text-slate-900 dark:text-white mt-2 tabular-nums">
            {progress.quizResults.length > 0 ? `${avgQuizScore}%` : '—'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {t.progress.quizzesTaken}: {progress.quizResults.length}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{t.progress.currentStreak}</span>
            <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="font-display font-bold text-2xl text-slate-900 dark:text-white mt-2 tabular-nums">
            {progress.dailyStreak} {t.dashboard.daysUnit}
          </p>
          <p className="text-xs text-amber-700 dark:text-amber-400 mt-1 font-medium">
            {progress.dailyGoalMinutes} {t.common.minutesShort} / {t.dashboard.daysUnit}
          </p>
        </div>
      </section>

      {/* Weekly Learning Chart + Weekly Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                {t.progress.weeklyActivityTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.progress.subtitle}
              </p>
            </div>
            <span className="font-mono-num text-sm font-bold text-indigo-600 dark:text-indigo-400">
              {weeklyTotal} {t.common.minutesShort}
            </span>
          </div>

          <div
            className="mt-6 grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4"
            role="img"
            aria-label={`Weekly study minutes totaling ${weeklyTotal} minutes`}
          >
            {progress.weeklyMinutes.map((item) => {
              const pct = Math.max(6, Math.round((item.minutes / maxWeeklyMinutes) * 100));
              const metGoal = item.minutes >= progress.dailyGoalMinutes;
              return (
                <div key={item.day} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                    {item.minutes}m
                  </span>
                  <div className="w-full max-w-[36px] flex-1 flex items-end bg-slate-100 dark:bg-slate-800/80 rounded-lg overflow-hidden">
                    <div
                      className={`w-full rounded-t-lg transition-all ${
                        metGoal
                          ? 'bg-indigo-600 dark:bg-indigo-400'
                          : 'bg-blue-400 dark:bg-blue-500/80'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {item.day}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Weekly Summary & Achievements */}
        <section className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-5">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Weekly Learning Summary
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
              {weeklyTotal > 0 || completedCount > 0
                ? `You have logged ${weeklyTotal} study minutes this week with ${completedCount} completed lesson${completedCount === 1 ? '' : 's'}${
                    topSubjects.length > 0
                      ? `. Most progress so far: ${topSubjects.join(' and ')}.`
                      : '.'
                  }`
                : 'Your learning history is currently empty. Start any lesson or quiz to begin tracking your weekly study summary.'}
            </p>
          </div>

          <div className="pt-5 border-t border-slate-200/80 dark:border-slate-800">
            <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white mb-3 inline-flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              Achievements
            </h3>
            <ul className="space-y-3">
              {achievements.map((ach) => (
                <li
                  key={ach.title}
                  className="flex items-start justify-between gap-3 text-sm"
                >
                  <div>
                    <p
                      className={`font-semibold ${
                        ach.unlocked
                          ? 'text-slate-900 dark:text-white'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {ach.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{ach.desc}</p>
                  </div>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                      ach.unlocked
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {ach.unlocked ? 'Unlocked' : 'Locked'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Subject-wise Progress + Quiz Scores & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Subject-wise Progress */}
        <section className="lg:col-span-6 p-6 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800">
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white mb-4">
            {t.progress.subjectMasteryTitle}
          </h2>
          <div className="space-y-4">
            {subjectMastery.map((row) => (
              <div key={row.subject}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <button
                    type="button"
                    onClick={() => openExploreWithSubject(row.subject)}
                    className="font-semibold text-slate-800 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                  >
                    {row.subject}
                  </button>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {row.completed}/{row.total} lessons · {row.percent}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500 transition-all"
                    style={{ width: `${row.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Quiz Scores & Activity Timeline */}
        <section className="lg:col-span-6 space-y-6">
          {/* Quiz Scores */}
          <div className="p-6 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white mb-3">
              {t.progress.quizHistoryTitle}
            </h2>
            {progress.quizResults.length === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {t.progress.noQuizzesYet}
                </p>
                <button
                  type="button"
                  onClick={() => openQuiz()}
                  className="px-3.5 py-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold cursor-pointer"
                >
                  {t.progress.startFirstQuiz}
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {progress.quizResults.slice(0, 6).map((q, idx) => (
                  <li
                    key={`${q.quizId}-${idx}`}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {q.quizTitle}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {q.subject} · {q.score}/{q.total} · {q.completedAt}
                      </p>
                    </div>
                    <span className="font-mono-num text-sm font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                      {q.score}/{q.total} ({q.percentage}%)
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Recent Activities */}
          <div className="p-6 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white mb-3">
              {t.dashboard.recentActivity}
            </h2>
            {progress.recentActivities.length === 0 ? (
              <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>{t.dashboard.noActivityYet}</span>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {progress.recentActivities.slice(0, 6).map((act) => (
                  <li key={act.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {act.title}
                      </p>
                      <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                        {act.timestamp}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {act.subject} · {act.detail}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
