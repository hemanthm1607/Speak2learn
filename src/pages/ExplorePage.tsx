import React, { useMemo, useState } from 'react';
import { BookOpen, Loader2, RotateCcw, Search, Sparkles } from 'lucide-react';
import { LessonCard } from '../components/LessonCard';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../data/languages';
import { SUBJECT_CATEGORIES } from '../data/lessons';
import { DifficultyLevel, SubjectCategory } from '../types';

export const ExplorePage: React.FC = () => {
  const {
    allLessons,
    exploreSelectedSubject,
    setExploreSelectedSubject,
    exploreSearchQuery,
    setExploreSearchQuery,
    progress,
    openLesson,
    generateAndOpenLesson,
    lessonGenerating,
    settings,
  } = useApp();

  const t = getTranslations(settings.language);
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'All'>('All');
  const [customTopicInput, setCustomTopicInput] = useState('');
  const [customSubject, setCustomSubject] = useState<SubjectCategory>('Science');

  const filteredLessons = useMemo(() => {
    const q = exploreSearchQuery.trim().toLowerCase();
    return allLessons.filter((lesson) => {
      const matchesSubject =
        exploreSelectedSubject === 'All' || lesson.subject === exploreSelectedSubject;
      const matchesDifficulty =
        difficultyFilter === 'All' || lesson.difficulty === difficultyFilter;
      const loc = lesson.content[settings.language] ?? lesson.content.en;
      const matchesQuery =
        !q ||
        lesson.title.toLowerCase().includes(q) ||
        (loc?.title ?? '').toLowerCase().includes(q) ||
        lesson.subject.toLowerCase().includes(q) ||
        lesson.topic.toLowerCase().includes(q) ||
        (loc?.summary ?? '').toLowerCase().includes(q);
      return matchesSubject && matchesDifficulty && matchesQuery;
    });
  }, [allLessons, exploreSelectedSubject, difficultyFilter, exploreSearchQuery, settings.language]);

  const getStatus = (lessonId: string) => {
    if (progress.completedLessonIds.includes(lessonId)) return 'completed' as const;
    if (progress.inProgressLessonIds.includes(lessonId)) return 'in-progress' as const;
    return 'not-started' as const;
  };

  const resetFilters = () => {
    setExploreSearchQuery('');
    setExploreSelectedSubject('All');
    setDifficultyFilter('All');
  };

  const handleGenerateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const topic = customTopicInput.trim();
    if (!topic) return;
    setCustomTopicInput('');
    void generateAndOpenLesson({
      topic,
      subject: customSubject,
      difficulty: difficultyFilter === 'All' ? 'Beginner' : difficultyFilter,
      autoSpeak: true,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
            {t.explore.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {t.explore.subtitle}
          </p>
        </div>

        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
          {filteredLessons.length} / {allLessons.length}
        </span>
      </div>

      {/* Dynamic AI Lesson Generator Bar */}
      <form
        onSubmit={handleGenerateCustom}
        className="p-5 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-stretch md:items-center gap-3"
      >
        <div className="flex-1 min-w-0">
          <label htmlFor="custom-lesson-topic" className="sr-only">
            {t.explore.generateTitle}
          </label>
          <input
            id="custom-lesson-topic"
            type="text"
            value={customTopicInput}
            onChange={(e) => setCustomTopicInput(e.target.value)}
            placeholder={t.explore.generatePlaceholder}
            className="w-full px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
          />
        </div>

        <select
          aria-label={t.tutor.subjectLabel}
          value={customSubject}
          onChange={(e) => setCustomSubject(e.target.value as SubjectCategory)}
          className="px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
        >
          {SUBJECT_CATEGORIES.map((s) => (
            <option key={s.name} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>

        <button
          type="submit"
          disabled={!customTopicInput.trim() || lessonGenerating}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {lessonGenerating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          {lessonGenerating ? t.explore.generatingButton : t.explore.generateButton}
        </button>
      </form>

      {/* Search & Difficulty Controls */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={exploreSearchQuery}
            onChange={(e) => setExploreSearchQuery(e.target.value)}
            placeholder={t.explore.searchPlaceholder}
            aria-label={t.explore.searchPlaceholder}
            className="w-full ps-10 pe-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131926] text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
          />
        </div>

        <div
          role="group"
          aria-label={t.explore.allLevels}
          className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 overflow-x-auto"
        >
          {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((level) => {
            const active = difficultyFilter === level;
            return (
              <button
                key={level}
                type="button"
                onClick={() => setDifficultyFilter(level)}
                className={`px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {level === 'All' ? t.common.all : level}
              </button>
            );
          })}
        </div>
      </div>

      {/* Subject Category Interactive Filter Bar */}
      <div
        role="tablist"
        aria-label={t.explore.allSubjects}
        className="flex flex-wrap gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={exploreSelectedSubject === 'All'}
          onClick={() => setExploreSelectedSubject('All')}
          className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            exploreSelectedSubject === 'All'
              ? 'bg-indigo-600 text-white'
              : 'bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-300'
          }`}
        >
          {t.explore.allSubjects} ({allLessons.length})
        </button>

        {SUBJECT_CATEGORIES.map((cat) => {
          const count = allLessons.filter((l) => l.subject === cat.name).length;
          const active = exploreSelectedSubject === cat.name;
          return (
            <button
              key={cat.name}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setExploreSelectedSubject(cat.name as SubjectCategory)}
              className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-300'
              }`}
            >
              {cat.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Topic Cards Grid or Instant AI Generation Empty State */}
      {filteredLessons.length === 0 ? (
        <div className="p-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131926] text-center">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            {exploreSearchQuery.trim()
              ? `No library topics match “${exploreSearchQuery.trim()}”`
              : 'No library topics match the selected filters'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-md mx-auto">
            You can generate a brand-new Gemini AI lesson on this topic right now or reset your filters.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {exploreSearchQuery.trim() && (
              <button
                type="button"
                onClick={() =>
                  void generateAndOpenLesson({
                    topic: exploreSearchQuery.trim(),
                    subject:
                      exploreSelectedSubject === 'All' ? 'Science' : exploreSelectedSubject,
                    autoSpeak: true,
                  })
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Generate AI Lesson on “{exploreSearchQuery.trim()}”
              </button>
            )}
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Filters
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredLessons.map((lesson) => (
            <LessonCard
              key={lesson.id}
              lesson={lesson}
              status={getStatus(lesson.id)}
              onOpen={openLesson}
            />
          ))}
        </div>
      )}
    </div>
  );
};
