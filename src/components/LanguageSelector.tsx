import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Globe, Mic, Search, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  LanguageOption,
  SUPPORTED_LANGUAGES,
  filterLanguages,
  getLanguageOption,
  getTranslations,
} from '../data/languages';
import { localizeVoiceActionConfirmation } from '../data/spokenFeedback';
import { LanguageCode } from '../types';

/**
 * Single Globe Icon button used in the top-right header (and Onboarding top bar).
 * Opens the ONE unified searchable LanguageSelectorModal mounted at app root.
 */
export const LanguageGlobeButton: React.FC<{
  showActiveLabel?: boolean;
  className?: string;
}> = ({ showActiveLabel = false, className = '' }) => {
  const { settings, languagePickerOpen, openLanguagePicker } = useApp();
  const activeLang = getLanguageOption(settings.language);
  const t = getTranslations(settings.language);

  return (
    <button
      type="button"
      onClick={openLanguagePicker}
      aria-haspopup="dialog"
      aria-expanded={languagePickerOpen}
      aria-label={`${t.languagePicker.openButtonAria} (${activeLang.name} / ${activeLang.nativeLabel})`}
      title={`${t.common.changeLanguage}: ${activeLang.nativeLabel} (${activeLang.name})`}
      className={`inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-500/60 dark:hover:bg-slate-700 ${className}`}
    >
      <Globe className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
      {showActiveLabel ? (
        <span className="max-w-[110px] truncate text-xs font-semibold sm:text-sm">
          {activeLang.nativeLabel}
        </span>
      ) : (
        <span className="hidden text-xs font-semibold sm:inline">{activeLang.code.toUpperCase()}</span>
      )}
    </button>
  );
};

/**
 * Unified searchable, keyboard-accessible Language Selector Panel supporting all 32
 * Indian and international languages with honest capability indicators and RTL awareness.
 * Mounted ONCE at the application root inside App.tsx.
 */
export const LanguageSelectorModal: React.FC = () => {
  const {
    settings,
    setLanguage,
    languagePickerOpen,
    closeLanguagePicker,
    showToast,
    announce,
    speakText,
  } = useApp();

  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const listItemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const t = getTranslations(settings.language);

  const filtered = useMemo(() => filterLanguages(query), [query]);

  const grouped = useMemo(() => {
    const groups: { id: LanguageOption['group']; label: string; items: LanguageOption[] }[] = [
      {
        id: 'major-indian',
        label: t.languagePicker.groupMajorIndian,
        items: filtered.filter((l) => l.group === 'major-indian'),
      },
      {
        id: 'additional-indian',
        label: t.languagePicker.groupAdditionalIndian,
        items: filtered.filter((l) => l.group === 'additional-indian'),
      },
      {
        id: 'international',
        label: t.languagePicker.groupInternational,
        items: filtered.filter((l) => l.group === 'international'),
      },
    ];
    return groups.filter((g) => g.items.length > 0);
  }, [filtered, t]);

  const flatOrdered = useMemo(() => grouped.flatMap((g) => g.items), [grouped]);

  useEffect(() => {
    if (languagePickerOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setQuery('');
      const activeIdx = SUPPORTED_LANGUAGES.findIndex((l) => l.code === settings.language);
      setHighlightedIndex(activeIdx >= 0 ? activeIdx : 0);
      const timer = window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 30);
      return () => window.clearTimeout(timer);
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [languagePickerOpen, settings.language]);

  useEffect(() => {
    if (highlightedIndex >= flatOrdered.length) {
      setHighlightedIndex(0);
    }
  }, [flatOrdered.length, highlightedIndex]);

  useEffect(() => {
    if (!languagePickerOpen) return;
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLanguagePicker();
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [closeLanguagePicker, languagePickerOpen]);

  if (!languagePickerOpen) return null;

  const handleSelect = (code: LanguageCode) => {
    const option = getLanguageOption(code);
    const nextT = getTranslations(code);
    setLanguage(code);
    closeLanguagePicker();
    const msg = `${nextT.languagePicker.switchedToast} ${option.nativeLabel} (${option.name})`;
    const spokenMsg = localizeVoiceActionConfirmation(
      { type: 'SET_LANGUAGE', language: code, confirmationText: msg },
      code
    );
    showToast(msg);
    announce(msg);
    if (settings.accessibilityMode && settings.voiceOutputEnabled) {
      void speakText(spokenMsg, code);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (flatOrdered.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (highlightedIndex + 1) % flatOrdered.length;
      setHighlightedIndex(next);
      listItemRefs.current[next]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = (highlightedIndex - 1 + flatOrdered.length) % flatOrdered.length;
      setHighlightedIndex(prev);
      listItemRefs.current[prev]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = flatOrdered[highlightedIndex];
      if (target) handleSelect(target.code);
    }
  };

  let runningIndex = -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="language-modal-title"
      aria-describedby="language-modal-subtitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeLanguagePicker();
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
              <Globe className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="language-modal-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                {t.languagePicker.title}
              </h2>
              <p
                id="language-modal-subtitle"
                className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 sm:text-sm"
              >
                {t.languagePicker.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeLanguagePicker}
            aria-label={t.common.close}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search bar */}
        <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="relative">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setHighlightedIndex(0);
              }}
              placeholder={t.languagePicker.searchPlaceholder}
              aria-label={t.languagePicker.searchPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pe-4 ps-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500"
            />
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Mic className="h-3.5 w-3.5 shrink-0 text-indigo-500" aria-hidden="true" />
            <span>{t.languagePicker.voiceTip}</span>
          </div>
        </div>

        {/* Grouped Language List */}
        <div
          className="flex-1 overflow-y-auto px-5 py-4"
          role="listbox"
          aria-label={t.languagePicker.title}
        >
          {grouped.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              {t.languagePicker.noResults}
            </div>
          ) : (
            <div className="space-y-6">
              {grouped.map((group) => (
                <section key={group.id} aria-label={group.label}>
                  <div className="mb-2.5 flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {group.label}
                    </h3>
                    <span className="font-mono-num text-[11px] text-slate-400">
                      {group.items.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {group.items.map((lang) => {
                      runningIndex += 1;
                      const idx = runningIndex;
                      const isSelected = settings.language === lang.code;
                      const isHighlighted = idx === highlightedIndex;

                      return (
                        <button
                          key={lang.code}
                          ref={(el) => {
                            listItemRefs.current[idx] = el;
                          }}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onMouseEnter={() => setHighlightedIndex(idx)}
                          onClick={() => handleSelect(lang.code)}
                          className={`group flex flex-col items-start justify-between rounded-xl border p-3 text-start transition ${
                            isSelected
                              ? 'border-indigo-500 bg-indigo-50/80 ring-1 ring-indigo-500/30 dark:border-indigo-400 dark:bg-indigo-950/50'
                              : isHighlighted
                              ? 'border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-800/80'
                              : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="flex w-full items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  dir={lang.dir}
                                  className="truncate text-sm font-bold text-slate-900 dark:text-white"
                                >
                                  {lang.nativeLabel}
                                </span>
                                <span className="font-mono-num text-[11px] uppercase text-slate-400">
                                  {lang.code}
                                </span>
                              </div>
                              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                {lang.name} · {lang.scriptName}
                              </p>
                            </div>
                            {isSelected && (
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              </span>
                            )}
                          </div>

                          {/* Honest capability indicators */}
                          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                            <span
                              className={`rounded px-1.5 py-0.5 ${
                                lang.capabilities.ui === 'full'
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {lang.capabilities.ui === 'full'
                                ? t.languagePicker.badgeFullUi
                                : 'EN UI'}
                            </span>
                            <span className="inline-flex items-center gap-0.5 rounded bg-indigo-50 px-1.5 py-0.5 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                              <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                              {t.languagePicker.badgeAiNative}
                            </span>
                            <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                              {lang.capabilities.stt === 'web-speech'
                                ? t.languagePicker.badgeVoiceWeb
                                : t.languagePicker.badgeVoiceAi}
                            </span>
                            {lang.dir === 'rtl' && (
                              <span className="rounded bg-purple-50 px-1.5 py-0.5 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                                {t.languagePicker.badgeRtl}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-400">
          <span>
            {t.common.currentLanguage}:{' '}
            <strong className="text-slate-800 dark:text-slate-200">
              {getLanguageOption(settings.language).nativeLabel} ({getLanguageOption(settings.language).name})
            </strong>
          </span>
          <button
            type="button"
            onClick={closeLanguagePicker}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {t.common.close}
          </button>
        </div>
      </div>
    </div>
  );
};
