import React, { useEffect, useState } from 'react';
import {
  Accessibility,
  ArrowLeft,
  BarChart3,
  BookOpen,
  Compass,
  HelpCircle,
  Home,
  LogOut,
  Menu,
  MessageSquareText,
  Mic,
  Settings,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { getTranslations } from '../data/languages';
import { PageId } from '../types';
import { BrandLogo } from './BrandLogo';
import { LanguageGlobeButton } from './LanguageSelector';

interface NavItem {
  id: PageId;
  key: 'dashboard' | 'tutor' | 'explore' | 'quiz' | 'progress' | 'settings';
  icon: React.FC<{ className?: string }>;
}

const PRIMARY_NAV: NavItem[] = [
  { id: 'dashboard', key: 'dashboard', icon: Home },
  { id: 'tutor', key: 'tutor', icon: MessageSquareText },
  { id: 'explore', key: 'explore', icon: Compass },
  { id: 'quiz', key: 'quiz', icon: HelpCircle },
  { id: 'progress', key: 'progress', icon: BarChart3 },
  { id: 'settings', key: 'settings', icon: Settings },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    currentPage,
    canGoBack,
    goBack,
    navigate,
    settings,
    openVoiceDrawer,
    toggleAccessibilityMode,
    progress,
    isSpeechPlaying,
    stopSpeaking,
    readCurrentPage,
    signOutAccount,
    toastMessage,
    srAnnouncement,
  } = useApp();
  const { account, isDemoMode } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const initials = (settings.learnerName || account?.displayName || 'L')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileMenuOpen]);

  const t = getTranslations(settings.language);
  const isAccessibility = settings.accessibilityMode;

  const pageTitleMap: Record<PageId, string> = {
    onboarding: 'Speak2Learn',
    dashboard: t.nav.dashboard,
    tutor: t.nav.tutor,
    explore: t.nav.explore,
    lesson: t.nav.lesson,
    quiz: t.nav.quiz,
    progress: t.nav.progress,
    settings: t.nav.settings,
    accessibility: t.nav.accessibility,
  };

  const handleNavClick = (page: PageId) => {
    navigate(page);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FC] dark:bg-[#0B0F1A] text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Skip to Main Content for Keyboard & Screen Reader Users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 focus:rounded-xl focus:bg-indigo-600 focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-white focus:shadow-lg"
      >
        {t.skipToContent}
      </a>

      {/* Global Screen-Reader Live Region */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {srAnnouncement}
      </div>

      {/* Desktop Start-Side Sidebar (RTL-Safe) */}
      <aside
        aria-label="Primary sidebar navigation"
        className={`hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:start-0 border-e bg-white dark:bg-[#101623] z-30 ${
          isAccessibility
            ? 'border-e-2 border-slate-900 dark:border-amber-400'
            : 'border-slate-200 dark:border-slate-800'
        }`}
      >
        <div className="h-16 px-5 flex items-center border-b border-slate-200/80 dark:border-slate-800">
          <button
            type="button"
            onClick={() => navigate(isAccessibility ? 'accessibility' : 'dashboard')}
            className="cursor-pointer rounded-lg"
            aria-label="Speak2Learn Home"
          >
            <BrandLogo size="md" />
          </button>
        </div>

        {/* Voice Quick Launch inside Sidebar */}
        <div className="p-4 border-b border-slate-200/80 dark:border-slate-800">
          <button
            type="button"
            onClick={openVoiceDrawer}
            className={`w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl font-semibold text-sm text-white transition-colors cursor-pointer whitespace-nowrap ${
              isAccessibility
                ? 'bg-slate-900 dark:bg-amber-400 dark:text-slate-950 min-h-[52px] text-base'
                : 'bg-indigo-600 hover:bg-indigo-700 shadow-xs'
            }`}
          >
            <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
            {t.listenButton}
          </button>
        </div>

        {/* Primary Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              currentPage === item.id ||
              (item.id === 'explore' && currentPage === 'lesson');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isAccessibility ? 'min-h-[48px] text-base' : 'min-h-[40px]'
                } ${
                  active
                    ? isAccessibility
                      ? 'bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950 font-semibold'
                      : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.nav[item.key]}</span>
              </button>
            );
          })}

          <div className="pt-3 mt-3 border-t border-slate-200/80 dark:border-slate-800">
            <button
              type="button"
              onClick={() => navigate('accessibility')}
              aria-current={currentPage === 'accessibility' ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                currentPage === 'accessibility' || isAccessibility
                  ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              <span className="inline-flex items-center gap-3 truncate">
                <Accessibility className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.nav.accessibility}</span>
              </span>
              <span className="text-xs font-mono-num shrink-0">
                {isAccessibility ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        </nav>

        {/* Learner Account Footer Summary */}
        <div className="p-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
          {isDemoMode && !account && (
            <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
              Demo Mode · Local Session
            </div>
          )}
          <div className="flex items-center gap-2.5 min-w-0">
            {account?.photoURL ? (
              <img
                src={account.photoURL}
                alt={settings.learnerName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 object-cover shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-indigo-600 text-white font-display font-bold text-xs inline-flex items-center justify-center shrink-0">
                {initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5 text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                  {settings.learnerName}
                </span>
                <span className="tabular-nums font-medium text-amber-700 dark:text-amber-400 shrink-0">
                  {progress.dailyStreak} {t.dashboard.daysUnit}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {account?.email || (isDemoMode ? 'Demo Mode (no cloud sync)' : settings.gradeLevel)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void signOutAccount()}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-700 dark:hover:text-red-300 hover:border-red-200 dark:hover:border-red-900 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{isDemoMode && !account ? 'Exit Demo / Sign in' : 'Sign out'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area (RTL-Safe logical start padding) */}
      <div className="flex-1 lg:ps-64 flex flex-col min-h-screen">
        {/* Clean Single-Row Top Header */}
        <header
          className={`sticky top-0 z-20 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 bg-white/95 dark:bg-[#101623]/95 backdrop-blur-xs border-b ${
            isAccessibility
              ? 'border-b-2 border-slate-900 dark:border-amber-400'
              : 'border-slate-200 dark:border-slate-800'
          }`}
        >
          {/* Start Zone */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            {canGoBack && (
              <button
                type="button"
                onClick={goBack}
                aria-label={t.common.back}
                className="lg:hidden p-2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
              </button>
            )}

            <div className="lg:hidden">
              <BrandLogo size="sm" />
            </div>

            <div className="hidden lg:flex items-center gap-2.5 min-w-0">
              {canGoBack && (
                <button
                  type="button"
                  onClick={goBack}
                  aria-label={t.common.back}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
                  {t.common.back}
                </button>
              )}
              <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {pageTitleMap[currentPage]}
              </span>
            </div>
          </div>

          {/* End Zone: Stop Audio / Read Page + Single Unified Globe Language Button + Voice Launcher */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {isSpeechPlaying ? (
              <button
                type="button"
                onClick={stopSpeaking}
                aria-label={t.common.stopSpeaking}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                <span className="hidden md:inline">{t.common.stopSpeaking}</span>
                <Square className="w-3 h-3 ms-0.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void readCurrentPage()}
                aria-label={t.common.readPage}
                title={t.common.readPage}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 dark:hover:bg-slate-700 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Volume2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span className="hidden xl:inline">{t.common.readPage}</span>
              </button>
            )}

            {/* ONE Unified Language Selector Trigger (Globe Icon) */}
            <LanguageGlobeButton />

            <button
              type="button"
              onClick={openVoiceDrawer}
              aria-label={t.common.openVoice}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Mic className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t.common.openVoice}</span>
            </button>
          </div>
        </header>

        {/* Active Accessibility Mode Utility Strip */}
        {isAccessibility && (
          <div className="bg-amber-50 dark:bg-amber-950/60 border-b-2 border-slate-900 dark:border-amber-400 px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-semibold text-slate-900 dark:text-amber-200 inline-flex items-center gap-2">
              <Accessibility className="w-4 h-4 shrink-0" aria-hidden="true" />
              {t.accessibility.activeBanner}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void readCurrentPage()}
                className="px-3 py-1 rounded-md border border-slate-900 dark:border-amber-300 text-slate-900 dark:text-amber-200 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                {t.common.readPage}
              </button>
              <button
                type="button"
                onClick={() => toggleAccessibilityMode(false)}
                className="px-3 py-1 rounded-md bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                {t.accessibility.disableModeBtn}
              </button>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-12 focus:outline-none"
        >
          {children}
        </main>
      </div>

      {/* Mobile Slide-Out Drawer */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          className="fixed inset-0 z-50 lg:hidden flex"
        >
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-[#101623] h-full flex flex-col border-e border-slate-200 dark:border-slate-800 z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <BrandLogo size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label={t.common.close}
                className="p-2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {PRIMARY_NAV.map((item) => {
                const Icon = item.icon;
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 min-h-[44px] rounded-lg text-sm font-medium cursor-pointer ${
                      active
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.nav[item.key]}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => handleNavClick('accessibility')}
                className="w-full flex items-center gap-3 px-3.5 py-3 min-h-[44px] rounded-lg text-sm font-medium text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer"
              >
                <Accessibility className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.nav.accessibility}</span>
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('lesson')}
                className="w-full flex items-center gap-3 px-3.5 py-3 min-h-[44px] rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.nav.lesson}</span>
              </button>
            </nav>

            {/* Mobile Drawer Account & Sign Out Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              {isDemoMode && !account && (
                <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
                  Demo Mode · Local Session
                </div>
              )}
              <div className="flex items-center gap-2.5 min-w-0">
                {account?.photoURL ? (
                  <img
                    src={account.photoURL}
                    alt={settings.learnerName}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 object-cover shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-indigo-600 text-white font-display font-bold text-xs inline-flex items-center justify-center shrink-0">
                    {initials}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {settings.learnerName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {account?.email || (isDemoMode ? 'Demo Mode (no cloud sync)' : settings.gradeLevel)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void signOutAccount();
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-700 dark:hover:text-red-300 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{isDemoMode && !account ? 'Exit Demo / Sign in' : 'Sign out'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Compact Bottom Tab Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-20 h-14 bg-white dark:bg-[#101623] border-t border-slate-200 dark:border-slate-800 grid grid-cols-5"
      >
        {[
          { id: 'dashboard' as PageId, label: t.nav.dashboard, icon: Home },
          { id: 'explore' as PageId, label: t.nav.explore, icon: Compass },
          { id: 'tutor' as PageId, label: t.nav.tutor, icon: MessageSquareText },
          { id: 'quiz' as PageId, label: t.nav.quiz, icon: HelpCircle },
          { id: 'progress' as PageId, label: t.nav.progress, icon: BarChart3 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active =
            currentPage === tab.id || (tab.id === 'explore' && currentPage === 'lesson');
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigate(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer px-1 ${
                active
                  ? 'text-indigo-600 dark:text-indigo-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span className="truncate max-w-full">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Quiet Toast Feedback (RTL-safe logical end positioning) */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 lg:bottom-6 end-4 sm:end-6 z-40 max-w-sm px-4 py-3 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};
