import React, { useEffect, useState } from 'react';
import {
  Accessibility,
  Check,
  Globe,
  Info,
  LogOut,
  Mail,
  Minus,
  Moon,
  Plus,
  ShieldCheck,
  Sun,
  Trash2,
  User,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { getLanguageOption, getTranslations, SUPPORTED_LANGUAGES } from '../data/languages';

const GOAL_OPTIONS = [
  'Concept Clarity',
  'Exam Preparation',
  'Coding & Programming',
  'Spoken English',
  'Daily Practice',
  'Language Learning',
  'Career & Interview Prep',
];

const INTEREST_OPTIONS = [
  'Python & Coding',
  'Science',
  'Mathematics',
  'Physics',
  'Biology',
  'Chemistry',
  'English Communication',
  'AI & Technology',
  'General Knowledge',
];

export const SettingsPage: React.FC = () => {
  const { account } = useAuth();
  const {
    settings,
    updateSettings,
    openLanguagePicker,
    toggleAccessibilityMode,
    clearLearningHistory,
    signOutAccount,
    showToast,
  } = useApp();

  const t = getTranslations(settings.language);
  const activeLang = getLanguageOption(settings.language);

  const [nameInput, setNameInput] = useState(settings.learnerName);
  const [gradeInput, setGradeInput] = useState(settings.gradeLevel);
  const [goalsInput, setGoalsInput] = useState<string[]>(settings.learningGoals);
  const [interestsInput, setInterestsInput] = useState<string[]>(settings.interests);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  // Keep inputs synchronized when switching accounts or updating profile remotely
  useEffect(() => {
    setNameInput(settings.learnerName);
    setGradeInput(settings.gradeLevel);
    setGoalsInput(settings.learningGoals);
    setInterestsInput(settings.interests);
  }, [settings.learnerName, settings.gradeLevel, settings.learningGoals, settings.interests]);

  const initials = (settings.learnerName || account?.displayName || 'L')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const toggleChip = (
    item: string,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    max: number
  ) => {
    if (list.includes(item)) {
      setter(list.filter((v) => v !== item));
    } else if (list.length < max) {
      setter([...list, item]);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = nameInput.trim() || 'Learner';
    updateSettings({
      learnerName: trimmedName.slice(0, 80),
      gradeLevel: (gradeInput.trim() || 'Class 10 · CBSE / State Board').slice(0, 100),
      learningGoals: goalsInput,
      interests: interestsInput,
    });
    showToast(t.settings.savedNotice);
  };

  const adjustSpeed = (delta: number) => {
    const next = Math.min(1.5, Math.max(0.75, Number((settings.speechSpeed + delta).toFixed(2))));
    updateSettings({ speechSpeed: next });
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
          {t.settings.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {t.settings.subtitle}
        </p>
      </div>

      {/* 0. Connected Google Account */}
      {account && (
        <section className="p-6 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {account.photoURL ? (
              <img
                src={account.photoURL}
                alt={settings.learnerName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full border border-slate-200 dark:border-slate-700 object-cover shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-indigo-600 text-white font-display font-bold text-base inline-flex items-center justify-center shrink-0">
                {initials}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display font-bold text-base text-slate-900 dark:text-white truncate">
                  {settings.learnerName}
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                  Google Connected
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5 mt-0.5 truncate">
                <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{account.email}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void signOutAccount()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-700 dark:hover:text-red-300 hover:border-red-200 dark:hover:border-red-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Sign out
          </button>
        </section>
      )}

      {/* 1. Preferred Language (Unified Modal Trigger — zero segmented strips) */}
      <section className="p-6 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                {t.settings.languageSection}
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {t.settings.languageSectionDesc}
            </p>
          </div>

          <button
            type="button"
            onClick={openLanguagePicker}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="w-4 h-4" aria-hidden="true" />
            {t.common.changeLanguage}
          </button>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t.common.currentLanguage}
            </p>
            <p className="font-display font-bold text-lg text-slate-900 dark:text-white mt-0.5">
              {activeLang.nativeLabel}{' '}
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                ({activeLang.name} · {activeLang.scriptName})
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
            {activeLang.capabilities.ui === 'full' ? (
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">
                {t.languagePicker.badgeFullUi}
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
                {t.languagePicker.badgeAiNative}
              </span>
            )}
            <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
              {activeLang.capabilities.stt === 'web-speech'
                ? t.languagePicker.badgeVoiceWeb
                : t.languagePicker.badgeVoiceAi}
            </span>
            {activeLang.dir === 'rtl' && (
              <span className="px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-900">
                {t.languagePicker.badgeRtl}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* 2. Voice Interaction Preferences */}
      <section className="p-6 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex items-center gap-2">
          <Volume2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            {t.settings.voiceSection}
          </h2>
        </div>

        <div className="space-y-5">
          {/* Speech speed slider + step buttons */}
          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <label
                htmlFor="speech-speed-slider"
                className="font-semibold text-slate-800 dark:text-slate-200"
              >
                {t.settings.speechSpeedLabel}
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease speech speed"
                  disabled={settings.speechSpeed <= 0.75}
                  onClick={() => adjustSpeed(-0.25)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono-num text-sm font-bold text-indigo-600 dark:text-indigo-400 w-12 text-center">
                  {settings.speechSpeed.toFixed(2)}x
                </span>
                <button
                  type="button"
                  aria-label="Increase speech speed"
                  disabled={settings.speechSpeed >= 1.5}
                  onClick={() => adjustSpeed(0.25)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <input
              id="speech-speed-slider"
              type="range"
              min="0.75"
              max="1.5"
              step="0.25"
              value={settings.speechSpeed}
              onChange={(e) =>
                updateSettings({ speechSpeed: parseFloat(e.target.value) })
              }
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              <span>0.75x</span>
              <span>1.00x</span>
              <span>1.25x</span>
              <span>1.50x</span>
            </div>
          </div>

          {/* Voice output toggle */}
          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.settings.voiceOutputLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Automatically read AI tutor answers, lesson openings, and quiz feedback aloud.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-label={t.settings.voiceOutputLabel}
              aria-checked={settings.voiceOutputEnabled}
              onClick={() =>
                updateSettings({ voiceOutputEnabled: !settings.voiceOutputEnabled })
              }
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                settings.voiceOutputEnabled
                  ? 'bg-indigo-600'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                  settings.voiceOutputEnabled ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Review transcript before send toggle */}
          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.settings.reviewTranscriptLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Inspect and edit your spoken words before executing voice commands.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-label={t.settings.reviewTranscriptLabel}
              aria-checked={settings.reviewTranscriptBeforeSend}
              onClick={() =>
                updateSettings({
                  reviewTranscriptBeforeSend: !settings.reviewTranscriptBeforeSend,
                })
              }
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                settings.reviewTranscriptBeforeSend
                  ? 'bg-indigo-600'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                  settings.reviewTranscriptBeforeSend ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Auto-listen toggle */}
          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.settings.autoListenLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Prefer continuous voice tutoring flow when speaking with the AI Tutor.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-label={t.settings.autoListenLabel}
              aria-checked={settings.autoListenEnabled}
              onClick={() =>
                updateSettings({ autoListenEnabled: !settings.autoListenEnabled })
              }
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                settings.autoListenEnabled
                  ? 'bg-indigo-600'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                  settings.autoListenEnabled ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* 3. Accessibility & Appearance */}
      <section className="p-6 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex items-center gap-2">
          <Accessibility className="w-5 h-5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            {t.settings.appearanceSection}
          </h2>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.settings.accessibilityModeLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Simplified high-contrast navigation with extra-large controls and prominent voice guidance.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-label={t.settings.accessibilityModeLabel}
              aria-checked={settings.accessibilityMode}
              onClick={() => toggleAccessibilityMode()}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                settings.accessibilityMode
                  ? 'bg-amber-600'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                  settings.accessibilityMode ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.settings.largeTextLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Increases base reading size across lessons and quizzes.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-label={t.settings.largeTextLabel}
              aria-checked={settings.largeText}
              onClick={() => updateSettings({ largeText: !settings.largeText })}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                settings.largeText
                  ? 'bg-indigo-600'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                  settings.largeText ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.settings.highContrastLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Applies stronger borders and contrast across interactive controls.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-label={t.settings.highContrastLabel}
              aria-checked={settings.highContrast}
              onClick={() => updateSettings({ highContrast: !settings.highContrast })}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                settings.highContrast
                  ? 'bg-indigo-600'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                  settings.highContrast ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.settings.darkModeLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Switch between crisp Light mode and low-glare Dark mode.
              </p>
            </div>
            <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'light' })}
                aria-pressed={settings.theme === 'light'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  settings.theme === 'light'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Light
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'dark' })}
                aria-pressed={settings.theme === 'dark'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  settings.theme === 'dark'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Dark
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Profile Settings */}
      <section className="p-6 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 mb-4">
          <User className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            {t.settings.profileSection}
          </h2>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="learner-name"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {t.settings.learnerNameLabel}
              </label>
              <input
                id="learner-name"
                type="text"
                maxLength={80}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="grade-level"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {t.settings.gradeLevelLabel}
              </label>
              <input
                id="grade-level"
                type="text"
                maxLength={100}
                value={gradeInput}
                onChange={(e) => setGradeInput(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Learning Goals
            </span>
            <div className="flex flex-wrap gap-2">
              {GOAL_OPTIONS.map((goal) => {
                const selected = goalsInput.includes(goal);
                return (
                  <button
                    key={goal}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleChip(goal, goalsInput, setGoalsInput, 8)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 text-indigo-700 dark:text-indigo-200'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-300'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    {goal}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Subjects &amp; Interests
            </span>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((topic) => {
                const selected = interestsInput.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleChip(topic, interestsInput, setInterestsInput, 10)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-800 dark:text-emerald-200'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-300'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    {topic}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              {t.common.save}
            </button>
          </div>
        </form>
      </section>

      {/* 5. Data Management & About Speak2Learn */}
      <section className="p-6 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
              {t.settings.dataSection}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.settings.confirmClearDesc}
            </p>
          </div>

          {!confirmClearOpen ? (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4" />
              {t.settings.clearHistoryBtn}
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  clearLearningHistory();
                  setConfirmClearOpen(false);
                }}
                className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {t.settings.confirmClearYes}
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {t.common.cancel}
              </button>
            </div>
          )}
        </div>

        <div className="pt-5 border-t border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
              Speak2Learn
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
            Speak2Learn is a voice-first multilingual AI learning platform supporting{' '}
            {SUPPORTED_LANGUAGES.length} Indian and international languages with dual-language AI tutoring,
            dynamic lessons and quizzes, RTL layout support, and accessible voice-guided navigation.
            Your profile, tutor conversations, custom lessons, and progress are privately synced to
            your Google account in Cloud Firestore.
          </p>
        </div>
      </section>
    </div>
  );
};
