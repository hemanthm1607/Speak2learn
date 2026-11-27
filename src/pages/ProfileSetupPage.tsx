import React, { useState } from 'react';
import {
  Accessibility,
  ArrowRight,
  Check,
  Globe,
  Loader2,
  LogOut,
  Mail,
  Sparkles,
  User,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { getLanguageOption } from '../data/languages';

const GRADE_PRESETS = [
  'Class 6–8 · Middle School',
  'Class 9–10 · CBSE / State Board',
  'Class 11–12 · Higher Secondary',
  'College / University Student',
  'Competitive Exams (JEE / NEET / UPSC)',
  'Self-Learner / Working Professional',
];

const LEARNING_GOAL_OPTIONS = [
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

export const ProfileSetupPage: React.FC = () => {
  const { account } = useAuth();
  const {
    settings,
    openLanguagePicker,
    completeProfileSetup,
    signOutAccount,
  } = useApp();

  const [learnerName, setLearnerName] = useState(
    settings.learnerName || account?.displayName || 'Learner'
  );
  const [gradeLevel, setGradeLevel] = useState(
    settings.gradeLevel || GRADE_PRESETS[1]
  );
  const [learningGoals, setLearningGoals] = useState<string[]>(
    settings.learningGoals.length > 0 ? settings.learningGoals : ['Concept Clarity']
  );
  const [interests, setInterests] = useState<string[]>(
    settings.interests.length > 0 ? settings.interests : ['Science', 'Python & Coding']
  );
  const [preferThanglish, setPreferThanglish] = useState(
    settings.conversationStyle === 'thanglish'
  );
  const [accessibilityMode, setAccessibilityMode] = useState(
    settings.accessibilityMode
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeLang = getLanguageOption(settings.language);
  const initials = (learnerName.trim() || account?.displayName || 'L')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const toggleItem = (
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = learnerName.trim();
    if (!cleanName) {
      setErrorMsg('Please enter your name so Speak2Learn can greet you properly.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      await completeProfileSetup({
        learnerName: cleanName.slice(0, 80),
        gradeLevel: (gradeLevel.trim() || GRADE_PRESETS[1]).slice(0, 100),
        language: settings.language,
        conversationStyle: preferThanglish ? 'thanglish' : 'auto',
        learningGoals,
        interests,
        accessibilityMode,
        largeText: accessibilityMode ? true : settings.largeText,
        highContrast: accessibilityMode ? true : settings.highContrast,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not save your profile right now. Please try again.'
      );
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FC] dark:bg-[#0B0F1A] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Header */}
      <header className="h-16 px-4 sm:px-8 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101623] flex items-center justify-between gap-4">
        <BrandLogo size="md" />
        <button
          type="button"
          onClick={() => void signOutAccount()}
          className="inline-flex items-center gap-2 px-3 py-2 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          Sign out
        </button>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="space-y-6">
          {/* Verified Google Account Header */}
          <div className="p-5 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              {account?.photoURL ? (
                <img
                  src={account.photoURL}
                  alt={account.displayName}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full border border-slate-200 dark:border-slate-700 object-cover shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-indigo-600 text-white font-display font-bold text-base inline-flex items-center justify-center shrink-0">
                  {initials}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  First-Time Profile Setup
                </p>
                <h1 className="font-display font-extrabold text-xl sm:text-2xl text-slate-900 dark:text-white truncate">
                  Personalize your Speak2Learn workspace
                </h1>
                {account?.email && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5 mt-0.5 truncate">
                    <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{account.email}</span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold text-[10px]">
                      Google Verified
                    </span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Setup Form */}
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 space-y-7"
          >
            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-800 dark:text-red-200"
              >
                {errorMsg}
              </div>
            )}

            {/* 1. Name & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="setup-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Your Name
                </label>
                <div className="relative">
                  <User
                    className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="setup-name"
                    type="text"
                    required
                    maxLength={80}
                    value={learnerName}
                    onChange={(e) => setLearnerName(e.target.value)}
                    placeholder="Enter your preferred name"
                    className="w-full ps-10 pe-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-950"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="setup-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Google Account Email (Verified)
                </label>
                <input
                  id="setup-email"
                  type="email"
                  readOnly
                  value={account?.email || ''}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/50 text-sm text-slate-500 dark:text-slate-400 cursor-not-allowed"
                />
              </div>
            </div>

            {/* 2. Grade / Learning Level */}
            <div className="space-y-2.5">
              <label
                htmlFor="setup-grade"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Grade / Learning Level
              </label>
              <div className="flex flex-wrap gap-2">
                {GRADE_PRESETS.map((preset) => {
                  const selected = gradeLevel === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setGradeLevel(preset)}
                      className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
              <input
                id="setup-grade"
                type="text"
                maxLength={100}
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                placeholder="Or type your class, degree, or board..."
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              />
            </div>

            {/* 3. Preferred Language & Thanglish Style */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Preferred Language
                  </p>
                  <p className="font-display font-bold text-base text-slate-900 dark:text-white mt-0.5">
                    {activeLang.nativeLabel}{' '}
                    <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                      ({activeLang.name})
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openLanguagePicker}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap"
                >
                  <Globe className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  Choose from 32 languages
                </button>
              </div>

              <label className="flex items-center gap-3 pt-3 border-t border-slate-200 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferThanglish}
                  onChange={(e) => setPreferThanglish(e.target.checked)}
                  className="w-4 h-4 rounded accent-indigo-600 cursor-pointer"
                />
                <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  <strong>Prefer conversational Thanglish</strong> (Tamil explained naturally using
                  English letters when chatting with AI Tutor)
                </span>
              </label>
            </div>

            {/* 4. Learning Goals */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Learning Goals
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Select any that apply
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {LEARNING_GOAL_OPTIONS.map((goal) => {
                  const selected = learningGoals.includes(goal);
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => toggleItem(goal, learningGoals, setLearningGoals, 8)}
                      aria-pressed={selected}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 text-indigo-700 dark:text-indigo-200'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-300'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      {goal}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. Interests / Subjects */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Subjects &amp; Interests
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Helps personalize AI explanations
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((topic) => {
                  const selected = interests.includes(topic);
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => toggleItem(topic, interests, setInterests, 10)}
                      aria-pressed={selected}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-800 dark:text-emerald-200'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-300'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      {topic}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 6. Blind Mode / Accessibility Option */}
            <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Accessibility
                  className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Enable Blind Mode / Accessibility Mode
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    High-contrast layout, larger controls, and spoken guidance on every screen.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-label="Enable Blind Mode / Accessibility Mode"
                aria-checked={accessibilityMode}
                onClick={() => setAccessibilityMode((v) => !v)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  accessibilityMode ? 'bg-amber-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                    accessibilityMode
                      ? 'translate-x-6 rtl:-translate-x-6'
                      : 'translate-x-1 rtl:-translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Submit */}
            <div className="flex items-center justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold text-sm sm:text-base transition-colors cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Saving your profile...</span>
                  </>
                ) : (
                  <>
                    <span>Save &amp; Start Learning</span>
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};
