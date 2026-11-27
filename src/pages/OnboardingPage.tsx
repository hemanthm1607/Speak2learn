import React, { useState } from 'react';
import { Accessibility, ArrowRight, Globe, Mic, Sparkles, Volume2 } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { LanguageGlobeButton } from '../components/LanguageSelector';
import { useApp } from '../context/AppContext';
import { getLanguageOption, getTranslations } from '../data/languages';
import onboardingVoiceImg from '../assets/images/onboarding_voice_learning_1795754921545.jpg';

export const OnboardingPage: React.FC = () => {
  const {
    settings,
    updateSettings,
    completeOnboarding,
    openVoiceDrawer,
    openLanguagePicker,
  } = useApp();
  const [imgError, setImgError] = useState(false);

  const t = getTranslations(settings.language);
  const activeLang = getLanguageOption(settings.language);

  return (
    <div className="min-h-screen bg-[#F8F9FC] dark:bg-[#0B0F1A] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <BrandLogo size="md" />
        <span className="hidden lg:inline text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
          {t.appTagline}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <LanguageGlobeButton showActiveLabel />
          <button
            type="button"
            onClick={openVoiceDrawer}
            aria-label={t.common.openVoice}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Mic className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t.listenButton}</span>
          </button>
          <button
            type="button"
            onClick={completeOnboarding}
            className="px-3.5 py-2 min-h-[40px] rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.onboarding.skip}
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex flex-col justify-center">
        {/* Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between gap-6">
            <div>
              <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                Speak2Learn · {t.appTagline}
              </p>
              <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight text-slate-900 dark:text-white mt-2 leading-[1.12] [text-wrap:balance]">
                {t.onboarding.heroTitle}
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 mt-4 leading-relaxed max-w-xl">
                {t.onboarding.heroSubtitle}
              </p>
            </div>

            <div className="pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Mic className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    {t.onboarding.voicePreviewTitle}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    {t.onboarding.voicePreviewDesc}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Volume2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    {t.onboarding.stepLanguageTitle}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    {t.onboarding.stepLanguageDesc}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131926] shadow-xs flex flex-col">
              <div className="relative flex-1 min-h-[240px] bg-indigo-50/40 dark:bg-slate-900">
                {!imgError ? (
                  <img
                    src={onboardingVoiceImg}
                    alt="Student speaking with Speak2Learn multilingual AI learning companion"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full min-h-[260px] flex flex-col items-center justify-center p-8 text-center">
                    <Mic className="w-12 h-12 text-indigo-600 dark:text-indigo-400 mb-3" />
                    <p className="font-display font-bold text-lg text-slate-900 dark:text-white">
                      {t.appTagline}
                    </p>
                  </div>
                )}
              </div>
              <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400">
                <span>{t.languagePicker.subtitle}</span>
                <span className="font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                  32 Languages
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Unified Language Selection Card (Opens the ONE searchable 32-language modal) */}
        <section
          aria-labelledby="choose-language-heading"
          className="mt-10 pt-8 border-t border-slate-200 dark:border-slate-800"
        >
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131926] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <Globe className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.common.currentLanguage}
                </p>
                <h2
                  id="choose-language-heading"
                  className="font-display font-bold text-xl text-slate-900 dark:text-white mt-0.5 flex items-center gap-2 flex-wrap"
                >
                  <span>{activeLang.nativeLabel}</span>
                  <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                    ({activeLang.name} · {activeLang.scriptName})
                  </span>
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  {activeLang.description}
                </p>
                <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1.5 italic">
                  “{activeLang.sampleVoicePhrase}”
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={openLanguagePicker}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl border border-indigo-200 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              {t.onboarding.chooseFromAllBtn}
            </button>
          </div>

          {/* Accessibility Option + Continue CTA */}
          <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800">
            <label className="flex items-start sm:items-center gap-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.accessibilityMode}
                onChange={(e) =>
                  updateSettings({
                    accessibilityMode: e.target.checked,
                    largeText: e.target.checked,
                    highContrast: e.target.checked,
                  })
                }
                className="mt-0.5 sm:mt-0 w-5 h-5 rounded accent-indigo-600 cursor-pointer shrink-0"
              />
              <div>
                <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <Accessibility className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  {t.settings.accessibilityModeLabel}
                </span>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {t.accessibility.subtitle}
                </p>
              </div>
            </label>

            <button
              type="button"
              onClick={completeOnboarding}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              {t.onboarding.ctaStart}
              <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
