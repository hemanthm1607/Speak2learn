import {
  ConversationStyle,
  LanguageCode,
  LanguageOption,
  ResolvedSpeechLanguage,
  SUPPORTED_LANGUAGES,
  SUPPORTED_LANGUAGE_CODES,
  detectConversationalLanguageCue,
  detectScriptLanguageFromText,
  filterLanguages,
  findLanguageByQuery,
  getLanguageOption,
  getLocalizedSuggestedPrompts,
  isLatinScriptLanguage,
  isSupportedLanguageCode,
  isThanglishText,
  normalizeLanguageCode,
  resolveSpeechLanguage,
} from '../../shared/languages';
import {
  MULTILINGUAL_VOICE_CONFIG,
  MultilingualVoiceProfile,
  getMultilingualVoiceProfile,
} from '../../shared/voiceConfig';
import { UiTranslations, formatSpokenProgress, getTranslations } from './translations';

export {
  SUPPORTED_LANGUAGES as LANGUAGE_OPTIONS,
  SUPPORTED_LANGUAGES,
  SUPPORTED_LANGUAGE_CODES,
  MULTILINGUAL_VOICE_CONFIG,
  detectConversationalLanguageCue,
  detectScriptLanguageFromText,
  filterLanguages,
  findLanguageByQuery,
  getLanguageOption,
  getLocalizedSuggestedPrompts,
  getMultilingualVoiceProfile,
  isLatinScriptLanguage,
  isSupportedLanguageCode,
  isThanglishText,
  normalizeLanguageCode,
  resolveSpeechLanguage,
  getTranslations,
  formatSpokenProgress,
};

export type {
  ConversationStyle,
  LanguageOption,
  MultilingualVoiceProfile,
  ResolvedSpeechLanguage,
  UiTranslations,
};

export function getLocalizedStrings(code: LanguageCode) {
  const t = getTranslations(code);
  return {
    greetingMorning: t.greetingMorning,
    greetingAfternoon: t.greetingAfternoon,
    greetingEvening: t.greetingEvening,
    voicePromptPlaceholder: t.voicePromptPlaceholder,
    listenButton: t.listenButton,
    stopListeningButton: t.stopListeningButton,
    onboardingTitle: t.onboarding.heroTitle,
    onboardingSubtitle: t.onboarding.heroSubtitle,
    startLearning: t.onboarding.ctaStart,
    voiceNavHint: t.voiceNavHint,
    nav: t.nav,
    voiceExamples: t.voice.sampleExamples,
  };
}
