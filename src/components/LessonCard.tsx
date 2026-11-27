import React, { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../data/languages';
import { Lesson } from '../types';

interface LessonCardProps {
  lesson: Lesson;
  status: 'completed' | 'in-progress' | 'not-started';
  onOpen: (lessonId: string) => void;
  compact?: boolean;
}

export const LessonCard: React.FC<LessonCardProps> = ({
  lesson,
  status,
  onOpen,
  compact = false,
}) => {
  const { settings } = useApp();
  const t = getTranslations(settings.language);
  const [imgError, setImgError] = useState(false);

  const localized = lesson.content[settings.language] ?? lesson.content.en ?? Object.values(lesson.content)[0];
  const displayTitle = localized?.title || lesson.title;
  const displaySummary = localized?.summary || '';

  const actionLabel =
    status === 'completed'
      ? t.explore.openLesson
      : status === 'in-progress'
      ? t.common.continue
      : t.common.start;

  return (
    <article className="group flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131926] overflow-hidden hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors">
      {!compact && lesson.image && (
        <div className="relative aspect-4/3 w-full bg-slate-100 dark:bg-slate-900 overflow-hidden border-b border-slate-100 dark:border-slate-800">
          {!imgError ? (
            <img
              src={lesson.image}
              alt={`${displayTitle} educational illustration`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-indigo-50/60 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300">
              <BookOpen className="w-7 h-7 mb-2" />
              <span className="text-xs font-semibold text-center">{lesson.subject}</span>
            </div>
          )}
        </div>
      )}

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
              {lesson.subject}
            </span>
            <span aria-hidden="true">·</span>
            <span>{lesson.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {lesson.estimatedMinutes} {t.common.minutesShort}
            </span>
            {lesson.isAiGenerated && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-blue-600 dark:text-blue-400">
                  {t.explore.aiGeneratedBadge}
                </span>
              </>
            )}
          </div>

          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white mt-2 leading-snug">
            {displayTitle}
          </h3>

          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
            {displaySummary}
          </p>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
          {status === 'completed' ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              {t.common.completed}
            </span>
          ) : status === 'in-progress' ? (
            <span className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              {t.common.inProgress}
            </span>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {lesson.topic}
            </span>
          )}

          <button
            type="button"
            onClick={() => onOpen(lesson.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {actionLabel}
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
};
