import React from 'react';
import {
  Accessibility,
  AlertCircle,
  BookOpen,
  Compass,
  Globe,
  Loader2,
  Mic,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { LanguageGlobeButton } from '../components/LanguageSelector';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { SUPPORTED_LANGUAGES, getLanguageOption } from '../data/languages';

const GoogleMark: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

export const LoginPage: React.FC = () => {
  const {
    signInWithGoogle,
    enterDemoMode,
    isFirebaseConfigured,
    authBusy,
    authError,
    clearAuthError,
  } = useAuth();
  const { aiConfigured, settings, updateSettings } = useApp();
  const activeLang = getLanguageOption(settings.language);

  const handleGoogleSignIn = async () => {
    clearAuthError();
    await signInWithGoogle();
  };

  return (
    <div className="min-h-screen bg-[#F8F9FC] dark:bg-[#0B0F1A] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="h-16 px-4 sm:px-8 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#101623]/95 backdrop-blur-xs flex items-center justify-between gap-4">
        <BrandLogo size="md" />
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              updateSettings({
                accessibilityMode: !settings.accessibilityMode,
                largeText: !settings.accessibilityMode ? true : settings.largeText,
                highContrast: !settings.accessibilityMode ? true : settings.highContrast,
              })
            }
            aria-pressed={settings.accessibilityMode}
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              settings.accessibilityMode
                ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 text-amber-900 dark:text-amber-200'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-300'
            }`}
          >
            <Accessibility className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">
              {settings.accessibilityMode ? 'Blind Mode: ON' : 'Blind Mode'}
            </span>
          </button>
          <LanguageGlobeButton />
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Product Value & Highlights */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Voice-First Multilingual AI Learning
              </p>
              <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight text-slate-900 dark:text-white leading-[1.12]">
                Learn naturally by speaking in your own language.
              </h1>
              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Sign in with your Google account to unlock personalized AI tutoring, interactive lessons,
                adaptive quizzes, and private cloud-synced progress across{' '}
                {SUPPORTED_LANGUAGES.length} Indian and international languages plus Thanglish.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 inline-flex items-center justify-center mb-3">
                  <Mic className="w-4.5 h-4.5" aria-hidden="true" />
                </div>
                <h2 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                  Natural Voice &amp; Thanglish
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  Speak freely in English, Tamil, Hindi, Thanglish, or switch seamlessly across{' '}
                  {SUPPORTED_LANGUAGES.length} languages.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 inline-flex items-center justify-center mb-3">
                  <ShieldCheck className="w-4.5 h-4.5" aria-hidden="true" />
                </div>
                <h2 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                  Private Per-Account Progress
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  Your tutor chats, custom lessons, streaks, and quiz scores stay isolated to your
                  Google account and follow you across devices.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800">
                <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 inline-flex items-center justify-center mb-3">
                  <Accessibility className="w-4.5 h-4.5" aria-hidden="true" />
                </div>
                <h2 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                  Blind Mode &amp; Hands-Free
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  High-contrast large controls, full voice navigation, and continuous voice tutoring
                  built in from the start.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800">
                <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 inline-flex items-center justify-center mb-3">
                  <BookOpen className="w-4.5 h-4.5" aria-hidden="true" />
                </div>
                <h2 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                  AI Lessons &amp; Adaptive Quizzes
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  Generate structured lessons on any topic and take instant voice-friendly quizzes
                  with personalized feedback.
                </p>
              </div>
            </div>
          </div>

          {/* Right: Genuine Google Sign-In Card */}
          <div className="lg:col-span-5">
            <section
              aria-label="Sign in to Speak2Learn"
              className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 shadow-sm space-y-6"
            >
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Welcome to Speak2Learn</span>
                </div>
                <h2 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
                  Sign in to continue
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Use your Google account to create your personal learning profile or resume right
                  where you left off.
                </p>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs sm:text-sm text-red-800 dark:text-red-200 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleGoogleSignIn()}
                className="w-full inline-flex items-center justify-center gap-3 px-5 py-3.5 min-h-[52px] rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border-2 border-slate-300 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-400 text-slate-900 dark:text-white font-semibold text-sm sm:text-base shadow-xs transition-all cursor-pointer disabled:opacity-60"
              >
                {authBusy ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin text-indigo-600" aria-hidden="true" />
                    <span>Connecting to Google...</span>
                  </>
                ) : (
                  <>
                    <GoogleMark className="w-5 h-5 shrink-0" />
                    <span>Continue with Google</span>
                  </>
                )}
              </button>

              <div className="relative flex items-center py-0.5">
                <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
                <span className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  or evaluate immediately
                </span>
                <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
              </div>

              <button
                type="button"
                onClick={enterDemoMode}
                className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 min-h-[48px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-xs transition-colors cursor-pointer"
              >
                <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Explore Prototype (Demo Mode)</span>
              </button>

              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                No sign-in or API key required for Demo Mode — explore voice navigation,{' '}
                {SUPPORTED_LANGUAGES.length}-language UI switching, built-in lessons, starter quizzes,
                and Blind Mode right away.
              </p>

              {(aiConfigured === false || !isFirebaseConfigured) && (
                <div
                  role="status"
                  className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 text-xs text-amber-900 dark:text-amber-200 space-y-1"
                >
                  <p className="font-semibold">Local / Zero-Key Environment Notice</p>
                  <p className="leading-relaxed">
                    {aiConfigured === false
                      ? 'Key not set — live Gemini AI chat and generation will stay paused until the server API key is configured.'
                      : null}
                    {aiConfigured === false && !isFirebaseConfigured ? ' ' : null}
                    {!isFirebaseConfigured
                      ? 'Firebase auth key not set — use Demo Mode above.'
                      : null}
                  </p>
                </div>
              )}

              <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-indigo-500 shrink-0" aria-hidden="true" />
                  <span>
                    Current display language:{' '}
                    <strong className="text-slate-700 dark:text-slate-200">
                      {activeLang.nativeLabel} ({activeLang.name})
                    </strong>
                  </span>
                </div>
                <p className="leading-relaxed">
                  First-time signed-in learners complete a quick 1-step profile setup. Returning learners
                  go directly to their cloud-synced workspace.
                </p>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};
