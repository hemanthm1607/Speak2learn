import { type LanguageCode, SUPPORTED_LANGUAGES, getLanguageOption, normalizeLanguageCode } from './languages.ts';

export type TtsPrimaryProvider = 'gemini' | 'browser';

export interface MultilingualVoiceProfile {
  /** ISO language code matching Speak2Learn's 32-language registry */
  code: LanguageCode;
  /** Regional BCP-47 locale for browser SpeechSynthesis / SpeechRecognition */
  bcp47: string;
  /** Ordered BCP-47 prefixes/tags accepted for verified browser-native voice selection */
  browserLangPrefixes: readonly string[];
  /** Documented prebuilt Gemini 3.8 TTS voice name ('Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr') */
  geminiVoiceName: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
  /** Unambiguous native-language pronunciation direction for Gemini speechMetadata.style */
  geminiStyle: string;
  /** Primary TTS provider: English prefers low-latency verified browser voice; non-English prefers Gemini TTS */
  primaryProvider: TtsPrimaryProvider;
  /** Only English may fall back to an unverified default browser voice; non-English NEVER silently speaks English */
  allowUnverifiedBrowserFallback: boolean;
}

const EXTRA_LOCALE_FALLBACKS: Partial<Record<LanguageCode, readonly string[]>> = {
  en: ['en-in', 'en-gb', 'en-us', 'en-au', 'en'],
  ta: ['ta-in', 'ta-sg', 'ta-lk', 'ta-my', 'ta'],
  te: ['te-in', 'te'],
  hi: ['hi-in', 'hi'],
  ml: ['ml-in', 'ml'],
  kn: ['kn-in', 'kn'],
  bn: ['bn-in', 'bn-bd', 'bn'],
  mr: ['mr-in', 'mr'],
  gu: ['gu-in', 'gu'],
  pa: ['pa-in', 'pa-pk', 'pa'],
  or: ['or-in', 'or'],
  as: ['as-in', 'as'],
  ur: ['ur-in', 'ur-pk', 'ur'],
  ar: ['ar-sa', 'ar-eg', 'ar-ae', 'ar-001', 'ar'],
  es: ['es-es', 'es-mx', 'es-us', 'es-419', 'es'],
  fr: ['fr-fr', 'fr-ca', 'fr'],
  de: ['de-de', 'de-at', 'de-ch', 'de'],
  pt: ['pt-br', 'pt-pt', 'pt'],
  zh: ['zh-cn', 'zh-hans', 'zh-tw', 'zh-hk', 'zh'],
  ja: ['ja-jp', 'ja'],
  ko: ['ko-kr', 'ko'],
  ru: ['ru-ru', 'ru'],
  ne: ['ne-np', 'ne-in', 'ne'],
};

function buildVoiceProfile(code: LanguageCode): MultilingualVoiceProfile {
  const info = getLanguageOption(code);
  const bcpLower = info.bcp47.toLowerCase();
  const baseLower = info.code.toLowerCase();
  const browserLangPrefixes = EXTRA_LOCALE_FALLBACKS[code] ?? [bcpLower, baseLower];

  const geminiStyle =
    code === 'en'
      ? `Warm, clear, patient teacher speaking natural ${info.name} (${info.bcp47}) at a steady educational pace.`
      : `Warm, clear, patient native speaker of ${info.name} (${info.nativeLabel}, locale ${info.bcp47}). Read the exact provided ${info.name} text aloud naturally with authentic ${info.name} pronunciation. Do not translate into English or switch languages.`;

  return {
    code,
    bcp47: info.bcp47,
    browserLangPrefixes,
    geminiVoiceName: 'Kore',
    geminiStyle,
    primaryProvider: code === 'en' ? 'browser' : 'gemini',
    allowUnverifiedBrowserFallback: code === 'en',
  };
}

/**
 * Centralized voice & TTS configuration registry covering every single one of
 * Speak2Learn's 32 supported languages. Used consistently by both backend Gemini TTS
 * and frontend browser voice selection/fallback.
 */
export const MULTILINGUAL_VOICE_CONFIG: Record<LanguageCode, MultilingualVoiceProfile> =
  Object.fromEntries(
    SUPPORTED_LANGUAGES.map((lang) => [lang.code, buildVoiceProfile(lang.code)])
  ) as Record<LanguageCode, MultilingualVoiceProfile>;

export function getMultilingualVoiceProfile(code: LanguageCode): MultilingualVoiceProfile {
  const safe = normalizeLanguageCode(code);
  return MULTILINGUAL_VOICE_CONFIG[safe] ?? MULTILINGUAL_VOICE_CONFIG.en;
}
