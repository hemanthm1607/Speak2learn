/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AlertCircle, Loader2, LogOut, RefreshCw } from 'lucide-react';
import { AppShell } from './components/AppShell';
import { BrandLogo } from './components/BrandLogo';
import { LanguageSelectorModal } from './components/LanguageSelector';
import { GlobalVoiceDrawer } from './components/VoiceAssistant';
import { AppProvider, useApp } from './context/AppContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AccessibilityPage } from './pages/AccessibilityPage';
import { AiTutorPage } from './pages/AiTutorPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExplorePage } from './pages/ExplorePage';
import { LessonPage } from './pages/LessonPage';
import { LoginPage } from './pages/LoginPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { ProfileSetupPage } from './pages/ProfileSetupPage';
import { ProgressPage } from './pages/ProgressPage';
import { QuizPage } from './pages/QuizPage';
import { SettingsPage } from './pages/SettingsPage';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  handleRecover = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-[#0b0f19] text-slate-900 dark:text-white">
          <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131926] p-6 space-y-4 shadow-sm">
            <h1 className="font-display font-bold text-xl">Something went wrong</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Speak2Learn ran into an unexpected display error and recovered safely.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={this.handleRecover}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold cursor-pointer"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const Speak2LearnRouter: React.FC = () => {
  const { authReady, firebaseUser, isDemoMode } = useAuth();
  const {
    currentPage,
    settings,
    userDataLoading,
    userDataError,
    retryLoadUserData,
    signOutAccount,
  } = useApp();

  // 1. Loading session or loading per-UID cloud profile
  if (!authReady || (firebaseUser && userDataLoading)) {
    return (
      <div className="min-h-screen bg-[#F8F9FC] dark:bg-[#0B0F1A] flex flex-col items-center justify-center p-6 text-center">
        <div className="space-y-5 flex flex-col items-center">
          <BrandLogo size="lg" />
          <div className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-600 dark:text-slate-300">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <span>
              {firebaseUser
                ? 'Loading your Speak2Learn profile...'
                : 'Checking your sign-in session...'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated & not in Demo Mode -> Genuine Google Sign-In + Demo Mode Entry Screen
  if (!firebaseUser && !isDemoMode) {
    return (
      <>
        <LoginPage />
        <LanguageSelectorModal />
      </>
    );
  }

  // 3. Cloud profile load error recovery (signed-in users only)
  if (firebaseUser && userDataError) {
    return (
      <div className="min-h-screen bg-[#F8F9FC] dark:bg-[#0B0F1A] flex items-center justify-center p-6">
        <div className="max-w-md w-full p-6 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h1 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                Unable to load your account
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                {userDataError}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={retryLoadUserData}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Retry
            </button>
            <button
              type="button"
              onClick={() => void signOutAccount()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 4. First-Time Signed-In User -> Profile Setup Screen (Demo Mode goes straight to workspace)
  if (firebaseUser && !settings.profileCompleted) {
    return (
      <>
        <ProfileSetupPage />
        <LanguageSelectorModal />
      </>
    );
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'tutor':
        return <AiTutorPage />;
      case 'explore':
        return <ExplorePage />;
      case 'lesson':
        return <LessonPage />;
      case 'quiz':
        return <QuizPage />;
      case 'progress':
        return <ProgressPage />;
      case 'settings':
        return <SettingsPage />;
      case 'accessibility':
        return <AccessibilityPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <>
      {currentPage === 'onboarding' ? (
        <OnboardingPage />
      ) : (
        <AppShell>{renderPage()}</AppShell>
      )}
      <GlobalVoiceDrawer />
      <LanguageSelectorModal />
    </>
  );
};

export default function App() {
  return (
    <AppErrorBoundary>
      <AuthProvider>
        <AppProvider>
          <Speak2LearnRouter />
        </AppProvider>
      </AuthProvider>
    </AppErrorBoundary>
  );
}
