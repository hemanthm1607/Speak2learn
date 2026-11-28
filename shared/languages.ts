export type MajorIndianLanguageCode =
  | 'en'
  | 'hi'
  | 'ta'
  | 'te'
  | 'ml'
  | 'kn'
  | 'bn'
  | 'mr'
  | 'gu'
  | 'pa'
  | 'or'
  | 'as'
  | 'ur';

export type AdditionalIndianLanguageCode =
  | 'sa'
  | 'ks'
  | 'kok'
  | 'mni'
  | 'ne'
  | 'brx'
  | 'doi'
  | 'sat'
  | 'sd'
  | 'mai';

export type InternationalLanguageCode =
  | 'es'
  | 'fr'
  | 'de'
  | 'pt'
  | 'ar'
  | 'zh'
  | 'ja'
  | 'ko'
  | 'ru';

export type LanguageCode =
  | MajorIndianLanguageCode
  | AdditionalIndianLanguageCode
  | InternationalLanguageCode;

export type LanguageGroup = 'major-indian' | 'additional-indian' | 'international';

export interface LanguageCapabilities {
  /** 'full' = dedicated native UI translation pack; 'fallback-en' = English UI chrome + native AI tutoring/lessons */
  ui: 'full' | 'fallback-en';
  /** Gemini AI tutor, lessons, and quizzes */
  ai: 'full';
  /** 'web-speech' = supported by common Chromium/Edge Web Speech API + AI transcribe fallback; 'ai-fallback' = uses Gemini Audio Transcribe fallback */
  stt: 'web-speech' | 'ai-fallback';
  /** 'browser-dependent' = depends on OS/browser installed TTS voices; 'limited' = few browsers ship native voices */
  tts: 'browser-dependent' | 'limited';
}

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeLabel: string;
  shortLabel: string;
  bcp47: string;
  dir: 'ltr' | 'rtl';
  group: LanguageGroup;
  scriptName: string;
  aliases: string[];
  capabilities: LanguageCapabilities;
  description: string;
  sampleVoicePhrase: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  // ── 13 Major Indian Languages ─────────────────────────────────────────────
  {
    code: 'en',
    name: 'English',
    nativeLabel: 'English',
    shortLabel: 'EN',
    bcp47: 'en-IN',
    dir: 'ltr',
    group: 'major-indian',
    scriptName: 'Latin',
    aliases: [
      'english',
      'eng',
      'ஆங்கிலம்',
      'ஆங்கிலத்திற்கு',
      'ஆங்கிலத்துக்கு',
      'ஆங்கிலத்தில்',
      'ஆங்கில',
      'இங்கிலீஷ்',
      'அங்க்ரேஜி',
      'अंग्रेजी',
      'अंग्रेज़ी',
      'इंग्लिश',
      'ఇంగ్లీష్',
      'ఆంగ్లం',
      'ഇംഗ്ലീഷ്',
      'ಇಂಗ್ಲಿಷ್',
      'ইংরেজি',
      'इंग्रजी',
      'અંગ્રેજી',
      'ਅੰਗਰੇਜ਼ੀ',
      'انگریزی',
      'الإنجليزية',
      'inglés',
      'ingles',
      'anglais',
      'englisch',
      'inglês',
      '英语',
      '英語',
      '영어',
      'английский',
      'inglish',
      'en-in',
      'en-us',
    ],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'Clear Indian-friendly English for all subjects & voice commands.',
    sampleVoicePhrase: 'Explain photosynthesis with a simple example',
  },
  {
    code: 'hi',
    name: 'Hindi',
    nativeLabel: 'हिन्दी',
    shortLabel: 'हिन्दी',
    bcp47: 'hi-IN',
    dir: 'ltr',
    group: 'major-indian',
    scriptName: 'Devanagari',
    aliases: [
      'hindi',
      'हिन्दी',
      'हिंदी',
      'இந்தி',
      'இந்திக்கு',
      'இந்தியில்',
      'ஹிந்தி',
      'ஹிந்திக்கு',
      'ஹிந்தியில்',
      'హిందీ',
      'ഹിന്ദി',
      'ಹಿಂದಿ',
      'হিন্দি',
      'हिन्दीत',
      'હિન્દી',
      'ਹਿੰਦੀ',
      'ہندی',
      'hin',
      'hi-in',
    ],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'स्पष्ट और सरल हिन्दी में सभी विषय और वॉइस सहायता।',
    sampleVoicePhrase: 'प्रकाश संश्लेषण को आसान भाषा में समझाओ',
  },
  {
    code: 'ta',
    name: 'Tamil',
    nativeLabel: 'தமிழ்',
    shortLabel: 'தமிழ்',
    bcp47: 'ta-IN',
    dir: 'ltr',
    group: 'major-indian',
    scriptName: 'Tamil',
    aliases: [
      'tamil',
      'தமிழ்',
      'தமிழுக்கு',
      'தமிழில்',
      'தமிழ்ல',
      'தமிழாக',
      'तमिल',
      'తమిళం',
      'തമിഴ്',
      'ತಮಿಳು',
      'তামিল',
      'તમિલ',
      'tam',
      'ta-in',
    ],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'எளிமையான தமிழ் விளக்கங்கள் மற்றும் குரல் வழிகாட்டி.',
    sampleVoicePhrase: 'ஒளிச்சேர்க்கையை எளிமையாக விளக்கு',
  },
  {
    code: 'te',
    name: 'Telugu',
    nativeLabel: 'తెలుగు',
    shortLabel: 'తెలుగు',
    bcp47: 'te-IN',
    dir: 'ltr',
    group: 'major-indian',
    scriptName: 'Telugu',
    aliases: [
      'telugu',
      'తెలుగు',
      'తెలుగులోకి',
      'తెలుగులో',
      'तेलुगु',
      'தெலுங்கு',
      'தெலுங்குக்கு',
      'தெலுங்கில்',
      'തെലുങ്ക്',
      'ತೆಲುಗು',
      'tel',
      'te-in',
    ],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'సులభమైన తెలుగులో పాఠాలు, క్విజ్‌లు మరియు AI ట్యూటర్.',
    sampleVoicePhrase: 'కిరణజన్య సంయోగక్రియను సులభంగా వివరించండి',
  },
  {
    code: 'ml',
    name: 'Malayalam',
    nativeLabel: 'മലയാളം',
    shortLabel: 'മലയാളം',
    bcp47: 'ml-IN',
    dir: 'ltr',
    group: 'major-indian',
    scriptName: 'Malayalam',
    aliases: [
      'malayalam',
      'മലയാളം',
      'മലയാളത്തിലേക്ക്',
      'മലയാളത്തിൽ',
      'मलयालम',
      'மலையாளம்',
      'மலையாளத்திற்கு',
      'மலையாளத்தில்',
      'mal',
      'ml-in',
    ],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'ലളിതമായ മലയാളത്തിൽ പാഠങ്ങളും AI ട്യൂട്ടറും.',
    sampleVoicePhrase: 'പ്രകാശസംശ്ലേഷണം ലളിതമായി വിശദീകരിക്കൂ',
  },
  {
    code: 'kn',
    name: 'Kannada',
    nativeLabel: 'ಕನ್ನಡ',
    shortLabel: 'ಕನ್ನಡ',
    bcp47: 'kn-IN',
    dir: 'ltr',
    group: 'major-indian',
    scriptName: 'Kannada',
    aliases: [
      'kannada',
      'ಕನ್ನಡ',
      'ಕನ್ನಡಕ್ಕೆ',
      'ಕನ್ನಡದಲ್ಲಿ',
      'कन्नड़',
      'கன்னடம்',
      'கன்னடத்திற்கு',
      'கன்னடத்தில்',
      'kan',
      'kn-in',
    ],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'ಸರಳ ಕನ್ನಡದಲ್ಲಿ ಪಾಠಗಳು, ರಸಪ್ರಶ್ನೆಗಳು ಮತ್ತು AI ಟ್ಯೂಟರ್.',
    sampleVoicePhrase: 'ದ್ಯುತಿಸಂಶ್ಲೇಷಣೆಯನ್ನು ಸರಳವಾಗಿ ವಿವರಿಸಿ',
  },
  {
    code: 'bn',
    name: 'Bengali',
    nativeLabel: 'বাংলা',
    shortLabel: 'বাংলা',
    bcp47: 'bn-IN',
    dir: 'ltr',
    group: 'major-indian',
    scriptName: 'Bengali',
    aliases: ['bengali', 'bangla', 'বাংলা', 'बंगाली', 'வங்காளம்', 'ben', 'bn-in'],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'সহজ বাংলায় পাঠ, কুইজ এবং এআই টিউটর।',
    sampleVoicePhrase: 'সালোকসংশ্লেষণ সহজ ভাষায় বোঝাও',
  },
  {
    code: 'mr',
    name: 'Marathi',
    nativeLabel: 'मराठी',
    shortLabel: 'मराठी',
    bcp47: 'mr-IN',
    dir: 'ltr',
    group: 'major-indian',
    scriptName: 'Devanagari',
    aliases: ['marathi', 'मराठी', 'மராத்தி', 'mar', 'mr-in'],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'सोप्या मराठीत धडे, प्रश्नमंजुषा आणि एआय शिक्षक.',
    sampleVoicePhrase: 'प्रकाशसंश्लेषण सोप्या भाषेत समजावून सांग',
  },
  {
    code: 'gu',
    name: 'Gujarati',
    nativeLabel: 'ગુજરાતી',
    shortLabel: 'ગુજરાતી',
    bcp47: 'gu-IN',
    dir: 'ltr',
    group: 'major-indian',
    scriptName: 'Gujarati',
    aliases: ['gujarati', 'ગુજરાતી', 'गुजराती', 'குஜராத்தி', 'guj', 'gu-in'],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'સરળ ગુજરાતીમાં પાઠ, ક્વિઝ અને AI શિક્ષક.',
    sampleVoicePhrase: 'પ્રકાશસંશ્લેષણ સરળ ભાષામાં સમજાવો',
  },
  {
    code: 'pa',
    name: 'Punjabi',
    nativeLabel: 'ਪੰਜਾਬੀ',
    shortLabel: 'ਪੰਜਾਬੀ',
    bcp47: 'pa-IN',
    dir: 'ltr',
    group: 'major-indian',
    scriptName: 'Gurmukhi',
    aliases: ['punjabi', 'panjabi', 'ਪੰਜਾਬੀ', 'पंजाबी', 'பஞ்சாபி', 'pan', 'pa-in'],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'ਸੌਖੀ ਪੰਜਾਬੀ ਵਿੱਚ ਪਾਠ, ਕੁਇਜ਼ ਅਤੇ AI ਅਧਿਆਪਕ।',
    sampleVoicePhrase: 'ਪ੍ਰਕਾਸ਼ ਸੰਸ਼ਲੇਸ਼ਣ ਨੂੰ ਸੌਖੇ ਢੰਗ ਨਾਲ ਸਮਝਾਓ',
  },
  {
    code: 'or',
    name: 'Odia',
    nativeLabel: 'ଓଡ଼ିଆ',
    shortLabel: 'ଓଡ଼ିଆ',
    bcp47: 'or-IN',
    dir: 'ltr',
    group: 'major-indian',
    scriptName: 'Odia',
    aliases: ['odia', 'oriya', 'ଓଡ଼ିଆ', 'ओड़िया', 'ஒடியா', 'ori', 'or-in'],
    capabilities: { ui: 'full', ai: 'full', stt: 'ai-fallback', tts: 'limited' },
    description: 'ସରଳ ଓଡ଼ିଆରେ ପାଠ, କୁଇଜ୍ ଏବଂ AI ଶିକ୍ଷକ।',
    sampleVoicePhrase: 'ଆଲୋକ ସଂଶ୍ଳେଷଣକୁ ସହଜରେ ବୁଝାଅ',
  },
  {
    code: 'as',
    name: 'Assamese',
    nativeLabel: 'অসমীয়া',
    shortLabel: 'অসমীয়া',
    bcp47: 'as-IN',
    dir: 'ltr',
    group: 'major-indian',
    scriptName: 'Bengali-Assamese',
    aliases: ['assamese', 'অসমীয়া', 'असमिया', 'அசாமிய', 'asm', 'as-in'],
    capabilities: { ui: 'full', ai: 'full', stt: 'ai-fallback', tts: 'limited' },
    description: 'সহজ অসমীয়াত পাঠ, কুইজ আৰু AI শিক্ষক।',
    sampleVoicePhrase: 'সালোকসংশ্লেষণ সহজকৈ বুজাই দিয়া',
  },
  {
    code: 'ur',
    name: 'Urdu',
    nativeLabel: 'اردو',
    shortLabel: 'اردو',
    bcp47: 'ur-IN',
    dir: 'rtl',
    group: 'major-indian',
    scriptName: 'Perso-Arabic (Nastaliq)',
    aliases: ['urdu', 'اردو', 'उर्दू', 'உருது', 'urd', 'ur-in'],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'آسان اردو میں اسباق، کوئز اور اے آئی ٹیوٹر۔',
    sampleVoicePhrase: 'ضیائی تالیف کو آسان الفاظ میں سمجھائیں',
  },

  // ── 10 Additional Indian Languages ────────────────────────────────────────
  {
    code: 'sa',
    name: 'Sanskrit',
    nativeLabel: 'संस्कृतम्',
    shortLabel: 'संस्कृत',
    bcp47: 'sa-IN',
    dir: 'ltr',
    group: 'additional-indian',
    scriptName: 'Devanagari',
    aliases: ['sanskrit', 'संस्कृतम्', 'संस्कृत', 'சமஸ்கிருதம்', 'san', 'sa-in'],
    capabilities: { ui: 'fallback-en', ai: 'full', stt: 'ai-fallback', tts: 'limited' },
    description: 'AI tutoring & lessons in Devanagari Sanskrit with English UI controls.',
    sampleVoicePhrase: 'प्रकाशसंश्लेषणं सरलया भाषया बोधयतु',
  },
  {
    code: 'ks',
    name: 'Kashmiri',
    nativeLabel: 'کٲشُر',
    shortLabel: 'کٲشُر',
    bcp47: 'ks-IN',
    dir: 'rtl',
    group: 'additional-indian',
    scriptName: 'Perso-Arabic',
    aliases: ['kashmiri', 'کٲشُر', 'कश्मीरी', 'kas', 'ks-in'],
    capabilities: { ui: 'fallback-en', ai: 'full', stt: 'ai-fallback', tts: 'limited' },
    description: 'AI tutoring & RTL layout support for Kashmiri with English UI fallback.',
    sampleVoicePhrase: 'Explain photosynthesis in Kashmiri',
  },
  {
    code: 'kok',
    name: 'Konkani',
    nativeLabel: 'कोंकणी',
    shortLabel: 'कोंकणी',
    bcp47: 'kok-IN',
    dir: 'ltr',
    group: 'additional-indian',
    scriptName: 'Devanagari',
    aliases: ['konkani', 'कोंकणी', 'kok', 'kok-in'],
    capabilities: { ui: 'fallback-en', ai: 'full', stt: 'ai-fallback', tts: 'limited' },
    description: 'AI tutoring & lessons in Konkani (Devanagari) with English UI controls.',
    sampleVoicePhrase: 'Explain photosynthesis in Konkani',
  },
  {
    code: 'mni',
    name: 'Manipuri (Meitei)',
    nativeLabel: 'ꯃꯩꯇꯩꯂꯣꯟ',
    shortLabel: 'Meitei',
    bcp47: 'mni-IN',
    dir: 'ltr',
    group: 'additional-indian',
    scriptName: 'Meitei Mayek',
    aliases: ['manipuri', 'meitei', 'meiteilon', 'ꯃꯩꯇꯩꯂꯣꯟ', 'मणिपुरी', 'mni'],
    capabilities: { ui: 'fallback-en', ai: 'full', stt: 'ai-fallback', tts: 'limited' },
    description: 'AI tutoring & lessons in Manipuri / Meitei with English UI controls.',
    sampleVoicePhrase: 'Explain photosynthesis in Manipuri',
  },
  {
    code: 'ne',
    name: 'Nepali',
    nativeLabel: 'नेपाली',
    shortLabel: 'नेपाली',
    bcp47: 'ne-NP',
    dir: 'ltr',
    group: 'additional-indian',
    scriptName: 'Devanagari',
    aliases: ['nepali', 'नेपाली', 'nep', 'ne-np', 'ne-in'],
    capabilities: { ui: 'fallback-en', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'AI tutoring, lessons & voice recognition in Nepali with English UI controls.',
    sampleVoicePhrase: 'प्रकाश संश्लेषण सजिलो भाषामा बुझाउनुहोस्',
  },
  {
    code: 'brx',
    name: 'Bodo',
    nativeLabel: 'बड़ो',
    shortLabel: 'बड़ो',
    bcp47: 'brx-IN',
    dir: 'ltr',
    group: 'additional-indian',
    scriptName: 'Devanagari',
    aliases: ['bodo', 'बड़ो', 'बडो', 'brx'],
    capabilities: { ui: 'fallback-en', ai: 'full', stt: 'ai-fallback', tts: 'limited' },
    description: 'AI tutoring & lessons in Bodo (Devanagari) with English UI controls.',
    sampleVoicePhrase: 'Explain photosynthesis in Bodo',
  },
  {
    code: 'doi',
    name: 'Dogri',
    nativeLabel: 'डोगरी',
    shortLabel: 'डोगरी',
    bcp47: 'doi-IN',
    dir: 'ltr',
    group: 'additional-indian',
    scriptName: 'Devanagari',
    aliases: ['dogri', 'डोगरी', 'doi'],
    capabilities: { ui: 'fallback-en', ai: 'full', stt: 'ai-fallback', tts: 'limited' },
    description: 'AI tutoring & lessons in Dogri (Devanagari) with English UI controls.',
    sampleVoicePhrase: 'Explain photosynthesis in Dogri',
  },
  {
    code: 'sat',
    name: 'Santali',
    nativeLabel: 'ᱥᱟᱱᱛᱟᱲᱤ',
    shortLabel: 'Santali',
    bcp47: 'sat-IN',
    dir: 'ltr',
    group: 'additional-indian',
    scriptName: 'Ol Chiki',
    aliases: ['santali', 'santhali', 'ᱥᱟᱱᱛᱟᱲᱤ', 'संताली', 'sat'],
    capabilities: { ui: 'fallback-en', ai: 'full', stt: 'ai-fallback', tts: 'limited' },
    description: 'AI tutoring & lessons in Santali with English UI controls.',
    sampleVoicePhrase: 'Explain photosynthesis in Santali',
  },
  {
    code: 'sd',
    name: 'Sindhi',
    nativeLabel: 'سنڌي',
    shortLabel: 'سنڌي',
    bcp47: 'sd-IN',
    dir: 'rtl',
    group: 'additional-indian',
    scriptName: 'Perso-Arabic',
    aliases: ['sindhi', 'سنڌي', 'सिंधी', 'snd', 'sd-in'],
    capabilities: { ui: 'fallback-en', ai: 'full', stt: 'ai-fallback', tts: 'limited' },
    description: 'AI tutoring & RTL layout support in Sindhi with English UI fallback.',
    sampleVoicePhrase: 'Explain photosynthesis in Sindhi',
  },
  {
    code: 'mai',
    name: 'Maithili',
    nativeLabel: 'मैथिली',
    shortLabel: 'मैथिली',
    bcp47: 'mai-IN',
    dir: 'ltr',
    group: 'additional-indian',
    scriptName: 'Devanagari',
    aliases: ['maithili', 'मैथिली', 'mai'],
    capabilities: { ui: 'fallback-en', ai: 'full', stt: 'ai-fallback', tts: 'limited' },
    description: 'AI tutoring & lessons in Maithili (Devanagari) with English UI controls.',
    sampleVoicePhrase: 'Explain photosynthesis in Maithili',
  },

  // ── 9 International Languages ─────────────────────────────────────────────
  {
    code: 'es',
    name: 'Spanish',
    nativeLabel: 'Español',
    shortLabel: 'ES',
    bcp47: 'es-ES',
    dir: 'ltr',
    group: 'international',
    scriptName: 'Latin',
    aliases: ['spanish', 'español', 'espanol', 'स्पेनिश', 'ஸ்பானிஷ்', 'spa', 'es-es'],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'Lecciones, cuestionarios y tutor de IA en español claro.',
    sampleVoicePhrase: 'Explica la fotosíntesis con un ejemplo sencillo',
  },
  {
    code: 'fr',
    name: 'French',
    nativeLabel: 'Français',
    shortLabel: 'FR',
    bcp47: 'fr-FR',
    dir: 'ltr',
    group: 'international',
    scriptName: 'Latin',
    aliases: ['french', 'français', 'francais', 'फ्रेंच', 'பிரெஞ்சு', 'fra', 'fr-fr'],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'Leçons, quiz et tuteur IA en français clair.',
    sampleVoicePhrase: 'Explique la photosynthèse avec un exemple simple',
  },
  {
    code: 'de',
    name: 'German',
    nativeLabel: 'Deutsch',
    shortLabel: 'DE',
    bcp47: 'de-DE',
    dir: 'ltr',
    group: 'international',
    scriptName: 'Latin',
    aliases: ['german', 'deutsch', 'जर्मन', 'ஜெர்மன்', 'deu', 'de-de'],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'Lektionen, Quizze und KI-Tutor auf verständlichem Deutsch.',
    sampleVoicePhrase: 'Erkläre Photosynthese mit einem einfachen Beispiel',
  },
  {
    code: 'pt',
    name: 'Portuguese',
    nativeLabel: 'Português',
    shortLabel: 'PT',
    bcp47: 'pt-BR',
    dir: 'ltr',
    group: 'international',
    scriptName: 'Latin',
    aliases: ['portuguese', 'português', 'portugues', 'पुर्तगाली', 'por', 'pt-br', 'pt-pt'],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'Lições, quizzes e tutor de IA em português claro.',
    sampleVoicePhrase: 'Explique a fotossíntese com um exemplo simples',
  },
  {
    code: 'ar',
    name: 'Arabic',
    nativeLabel: 'العربية',
    shortLabel: 'العربية',
    bcp47: 'ar-SA',
    dir: 'rtl',
    group: 'international',
    scriptName: 'Arabic',
    aliases: ['arabic', 'العربية', 'عربي', 'अरबी', 'அரபு', 'ara', 'ar-sa'],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'دروس واختبارات ومعلم ذكي باللغة العربية مع دعم RTL الكامل.',
    sampleVoicePhrase: 'اشرح عملية البناء الضوئي بمثال بسيط',
  },
  {
    code: 'zh',
    name: 'Chinese',
    nativeLabel: '中文',
    shortLabel: '中文',
    bcp47: 'zh-CN',
    dir: 'ltr',
    group: 'international',
    scriptName: 'Simplified Chinese',
    aliases: ['chinese', 'mandarin', '中文', '汉语', 'चीनी', 'சீன', 'zho', 'zh-cn'],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: '清晰易懂的中文课程、测验和 AI 导师。',
    sampleVoicePhrase: '用简单的例子解释光合作用',
  },
  {
    code: 'ja',
    name: 'Japanese',
    nativeLabel: '日本語',
    shortLabel: '日本語',
    bcp47: 'ja-JP',
    dir: 'ltr',
    group: 'international',
    scriptName: 'Japanese',
    aliases: ['japanese', '日本語', 'जापानी', 'ஜப்பானிய', 'jpn', 'ja-jp'],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'わかりやすい日本語のレッスン、クイズ、AIチューター。',
    sampleVoicePhrase: '光合成を簡単な例で説明してください',
  },
  {
    code: 'ko',
    name: 'Korean',
    nativeLabel: '한국어',
    shortLabel: '한국어',
    bcp47: 'ko-KR',
    dir: 'ltr',
    group: 'international',
    scriptName: 'Hangul',
    aliases: ['korean', '한국어', 'कोरियाई', 'கொரியன்', 'kor', 'ko-kr'],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: '이해하기 쉬운 한국어 수업, 퀴즈 및 AI 튜터.',
    sampleVoicePhrase: '광합성을 쉬운 예로 설명해 주세요',
  },
  {
    code: 'ru',
    name: 'Russian',
    nativeLabel: 'Русский',
    shortLabel: 'RU',
    bcp47: 'ru-RU',
    dir: 'ltr',
    group: 'international',
    scriptName: 'Cyrillic',
    aliases: ['russian', 'русский', 'रूसी', 'ரஷ்யன்', 'rus', 'ru-ru'],
    capabilities: { ui: 'full', ai: 'full', stt: 'web-speech', tts: 'browser-dependent' },
    description: 'Понятные уроки, тесты и ИИ-репетитор на русском языке.',
    sampleVoicePhrase: 'Объясни фотосинтез на простом примере',
  },
];

export const SUPPORTED_LANGUAGE_CODES: LanguageCode[] = SUPPORTED_LANGUAGES.map((l) => l.code);

const LANGUAGE_MAP = new Map<LanguageCode, LanguageOption>(
  SUPPORTED_LANGUAGES.map((l) => [l.code, l])
);

export function isSupportedLanguageCode(value: unknown): value is LanguageCode {
  return typeof value === 'string' && LANGUAGE_MAP.has(value as LanguageCode);
}

export function normalizeLanguageCode(code: unknown): LanguageCode {
  if (typeof code === 'string') {
    const trimmed = code.trim().toLowerCase();
    if (LANGUAGE_MAP.has(trimmed as LanguageCode)) {
      return trimmed as LanguageCode;
    }
    // Map legacy 'thanglish' or regional tags like 'ta-IN' gracefully
    if (trimmed === 'thanglish') return 'ta';
    const base = trimmed.split('-')[0];
    if (LANGUAGE_MAP.has(base as LanguageCode)) {
      return base as LanguageCode;
    }
  }
  return 'en';
}

export function getLanguageOption(code: LanguageCode): LanguageOption {
  return LANGUAGE_MAP.get(code) ?? SUPPORTED_LANGUAGES[0];
}

export function findLanguageByQuery(query: string): LanguageOption | null {
  const cleaned = query.trim().toLowerCase();
  if (!cleaned) return null;

  // 1. Exact code match
  const exactCode = LANGUAGE_MAP.get(cleaned as LanguageCode);
  if (exactCode) return exactCode;

  // 2. Exact name, nativeLabel, or alias match
  for (const lang of SUPPORTED_LANGUAGES) {
    if (
      lang.name.toLowerCase() === cleaned ||
      lang.nativeLabel.toLowerCase() === cleaned ||
      lang.aliases.some((a) => a.toLowerCase() === cleaned)
    ) {
      return lang;
    }
  }

  // 3. Word-boundary / phrase match inside longer text
  for (const lang of SUPPORTED_LANGUAGES) {
    const candidates = [lang.name, lang.nativeLabel, ...lang.aliases];
    for (const candidate of candidates) {
      const lowerCand = candidate.toLowerCase();
      if (lowerCand.length < 3) continue;
      if (/^[a-z\s-]+$/.test(lowerCand)) {
        const escaped = lowerCand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp(`\\b${escaped}\\b`, 'i').test(cleaned)) {
          return lang;
        }
      } else if (cleaned.includes(lowerCand)) {
        return lang;
      }
    }
  }

  return null;
}

export function filterLanguages(query: string): LanguageOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return SUPPORTED_LANGUAGES;
  return SUPPORTED_LANGUAGES.filter(
    (lang) =>
      lang.name.toLowerCase().includes(q) ||
      lang.nativeLabel.toLowerCase().includes(q) ||
      lang.code.toLowerCase().includes(q) ||
      lang.scriptName.toLowerCase().includes(q) ||
      lang.aliases.some((a) => a.toLowerCase().includes(q))
  );
}

export type ConversationStyle = 'auto' | 'thanglish';

const THANGLISH_STRONG_MARKERS = new Set([
  'enaku',
  'enakku',
  'enoda',
  'ennoda',
  'pannu',
  'panra',
  'panren',
  'panna',
  'panni',
  'pannanum',
  'pannunga',
  'sollu',
  'sollunga',
  'kathukudu',
  'kathukodu',
  'kathukanum',
  'puriyala',
  'puriyudha',
  'puriyum',
  'indha',
  'andha',
  'enna',
  'epdi',
  'eppadi',
  'iruku',
  'irukku',
  'iruka',
  'irukka',
  'irukradha',
  'irukiradha',
  'venum',
  'vendam',
  'pesu',
  'pesunga',
  'pesradha',
  'pathi',
  'konjam',
  'theriyadhu',
  'theriyala',
  'theriyum',
  'kannu',
  'moolama',
  'sonnadha',
  'sonna',
  'adutha',
  'mundaiya',
  'thirumba',
  'marupadiyum',
  'niruthu',
  'nirutthu',
  'kaatu',
  'paaru',
  'podu',
  'kudu',
  'aaku',
  'perusa',
  'chinna',
  'romba',
  'illa',
  'illai',
  'aama',
  'vanakkam',
  'nandri',
  'machan',
  'machi',
  'inga',
  'anga',
  'paadam',
  'paadangal',
  'tanglish',
  'thanglish',
]);

const THANGLISH_CONTEXT_PARTICLES = /\b(?:la|ku|ah|na|da|di|nu|le|va|ye)\b/i;

/**
 * Detects whether a Latin-script user utterance is natural Thanglish
 * (Tamil written/spoken using English letters, optionally mixed with English).
 */
export function isThanglishText(text: string): boolean {
  const cleaned = text.trim().toLowerCase();
  if (!cleaned) return false;
  // If the text already uses Tamil Unicode script, it's Tamil script rather than Romanized Thanglish
  if (/[\u0b80-\u0bff]/.test(cleaned)) return false;
  // Explicit mention of Thanglish / Tanglish
  if (/\b(?:thanglish|tanglish)\b/i.test(cleaned)) return true;

  const words = cleaned
    .replace(/[^a-z\s']/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return false;

  let strongHits = 0;
  for (const w of words) {
    if (THANGLISH_STRONG_MARKERS.has(w)) {
      strongHits += 1;
    }
  }

  if (strongHits >= 2) return true;
  if (strongHits === 1 && (words.length <= 6 || THANGLISH_CONTEXT_PARTICLES.test(cleaned))) {
    return true;
  }

  // Common Thanglish phrase patterns even with short words (e.g. "Variables na enna?", "Nee enna panra?", "Naa sonnadha")
  if (
    /\b(?:naa|nee|naan)\s+(?:enna|epdi|eppadi|sonna|sonnadha|panna|panra|varra|solra)\b/i.test(
      cleaned
    ) ||
    /\b\w+\s+na\s+enna\b/i.test(cleaned) ||
    /\b(?:easy|simple|slow|fast|clear)\s+ah\b/i.test(cleaned) ||
    /\b(?:tamil|english|hindi|tanglish|thanglish|voice|screen)\s+la\b/i.test(cleaned) ||
    /\b(?:lesson|home|quiz)\s+ku\s+po\b/i.test(cleaned) ||
    /\bcorrect\s+ah\b/i.test(cleaned)
  ) {
    return true;
  }

  return false;
}

export interface ConversationalLanguageCue {
  /** Set ONLY when the user explicitly requests switching the conversation/app language */
  explicitSwitchTo: LanguageCode | null;
  /** True when the user issued an explicit app-wide language-change command (in any supported script/language) */
  isHardLanguageSwitch: boolean;
  /** Whether the user is writing in or explicitly requesting Thanglish */
  wantsThanglish: boolean;
  /** Set when the user explicitly wants to learn/practice a target language */
  targetLearningLanguage: LanguageCode | null;
  /** Set when the user asks for an explanation in a specific language for this turn */
  turnExplanationLanguage: LanguageCode | null;
  /** Detected non-Latin Unicode script language of the user's message (e.g. ta for "எப்படி இருக்க?", hi for "मुझे हिंदी सिखाओ") */
  detectedInputScriptLanguage: LanguageCode | null;
  /** True when user is only asking to translate something, not switch app language */
  isTranslationRequest: boolean;
}

/**
 * Intelligently analyzes a conversational prompt for language cues without
 * confusing normal greetings, general questions, or translation requests with
 * an app-wide language switch.
 */
export function detectConversationalLanguageCue(prompt: string): ConversationalLanguageCue {
  const text = prompt.trim();
  const lower = text.toLowerCase();

  const isTranslationRequest =
    /\b(?:translate|translation|meaning in|say .+ in|how do you say)\b/i.test(lower) ||
    /மொழிபெயர்|अनुवाद|అనువదించు|വിവർത്തനം|ಅನುವಾದ|অনুবাদ/.test(text);

  const isNegatedLanguageSwitch =
    /\b(?:don'?t|do\s+not|won'?t|never|stop)\s+(?:change|switch|set)\s+(?:the\s+|my\s+)?language\b/i.test(
      lower
    ) || /(?:மாற்ற\s*வேண்டாம்|மாத்த\s*வேண்டாம்|मत\s*बदलो|మార్చవద్దు|മാറ്റേണ്ട)/.test(text);

  // Detect non-Latin script in the user's input (e.g. Tamil "எப்படி இருக்க?", Hindi "मुझे हिंदी सिखाओ।")
  const detectedInputScriptLanguage = detectScriptLanguageFromText(text);

  // Explicit Thanglish request (e.g., "Tanglish la explain pannu", "speak in thanglish")
  const explicitThanglishRequest =
    /\b(?:thanglish|tanglish)\s*(?:la|mein|in)?\b/i.test(lower) &&
    /\b(?:explain|pesu|sollu|speak|talk|reply|chat|use|switch|change|pannu)\b/i.test(lower);

  const naturalThanglish = isThanglishText(text);

  // Explicit app-wide language-change commands in English & native scripts
  // (e.g. "Change language to English", "மொழியை ஆங்கிலத்திற்கு மாற்று", "भाषा अंग्रेजी में बदलो",
  // "భాషను ఇంగ్లీష్‌లోకి మార్చు", "ഭാഷ ഇംഗ്ലീഷിലേക്ക് മാറ്റുക", "ಭಾಷೆಯನ್ನು ಇಂಗ್ಲಿಷ್‌ಗೆ ಬದಲಾಯಿಸಿ")
  const hasHardSwitchIntent =
    !isTranslationRequest &&
    !isNegatedLanguageSwitch &&
    !explicitThanglishRequest &&
    (/\b(?:change(?:\s+the|\s+my|\s+app)?\s+language|switch(?:\s+the|\s+my|\s+app)?\s+language|set(?:\s+the|\s+my|\s+app)?\s+language|change(?:\s+the|\s+app)?\s+to|switch(?:\s+the|\s+app)?\s+to)\b/i.test(
      lower
    ) ||
      /(?:மொழியை|மொழிக்கு|மொழி\s*மாற்|மாற்று|மாற்றவும்|மாத்து|மாத்துங்க|மாற்றிடு)/.test(text) ||
      /(?:भाषा|बदलो|बदल\s*दो|बदलें|बदलिए|बदला)/.test(text) ||
      /(?:భాష|మార్చు|మార్చండి)/.test(text) ||
      /(?:ഭാഷ|മാറ്റുക|മാറ്റൂ)/.test(text) ||
      /(?:ಭಾಷೆ|ಬದಲಾಯಿಸಿ|ಬದಲಿಸು)/.test(text) ||
      /(?:ভাষা|পরিবর্তন)/.test(text) ||
      /(?:ભાષા|બદલો)/.test(text) ||
      /(?:ਭਾਸ਼ਾ|ਬਦਲੋ)/.test(text) ||
      /(?:زبان|تبدیل)/.test(text) ||
      /(?:اللغة|تغيير|غيّر|غير)/.test(text) ||
      /\b(?:cambiar(?:\s+el)?\s+idioma|changer(?:\s+la)?\s+langue|sprache.*ändern|mudar(?:\s+o)?\s+idioma)\b/i.test(
        lower
      ) ||
      /(?:切换.*语言|言語.*変更|언어.*변경|переключ.*язык|смени.*язык)/i.test(text));

  // Explicit language switch requests:
  // "Let's speak in Tamil", "English la pesu", "Talk to me in Hindi", "மொழியை ஆங்கிலத்திற்கு மாற்று"
  let explicitSwitchTo: LanguageCode | null = null;
  let isHardLanguageSwitch = false;
  if (!isTranslationRequest && !isNegatedLanguageSwitch && !explicitThanglishRequest) {
    const hardPatterns = [
      /(?:change(?:\s+the|\s+my|\s+app)?\s+language\s+to|switch(?:\s+the|\s+my|\s+app)?\s+language\s+to|set(?:\s+the|\s+my|\s+app)?\s+language\s+to|switch\s+to|change\s+to)\s+([a-z\u00c0-\u024f\u0400-\u04ff\u0600-\u06ff\u0900-\u0d7f\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]+)/i,
    ];
    for (const pat of hardPatterns) {
      const m = lower.match(pat);
      if (m?.[1]) {
        const found = findLanguageByQuery(m[1]);
        if (found) {
          explicitSwitchTo = found.code;
          isHardLanguageSwitch = true;
          break;
        }
      }
    }

    // Native-script hard language change commands (e.g. "மொழியை ஆங்கிலத்திற்கு மாற்று")
    if (!explicitSwitchTo && hasHardSwitchIntent) {
      const found = findLanguageByQuery(text);
      if (found) {
        explicitSwitchTo = found.code;
        isHardLanguageSwitch = true;
      }
    }

    if (!explicitSwitchTo) {
      const conversationalSwitchPatterns = [
        /(?:let'?s\s+speak|speak(?:\s+to\s+me)?|talk(?:\s+to\s+me)?|reply|respond|chat|converse)\s+(?:in|only\s+in)\s+([a-z\u00c0-\u024f\u0900-\u0d7f\u0600-\u06ff]+)/i,
        /\b([a-z]+)\s+la\s+(?:pesu|pesunga|sollu|sollunga|explain\s+pannu|reply\s+pannu)\b/i,
        /\b([a-z]+)\s+lo\s+(?:matladu|cheppu|vivarinchu|explain\s+cheyyi|reply\s+ivvu)\b/i,
        /\b([a-z]+)\s+(?:mein|me)\s+(?:baat\s+karo|bolo|samjhao)\b/i,
      ];
      for (const pat of conversationalSwitchPatterns) {
        const m = lower.match(pat);
        if (m?.[1]) {
          const found = findLanguageByQuery(m[1]);
          if (found) {
            explicitSwitchTo = found.code;
            break;
          }
        }
      }
    }

    if (!explicitSwitchTo) {
      if (lower.includes('தமிழில் பேசு') || lower.includes('தமிழ்ல பேசு')) explicitSwitchTo = 'ta';
      else if (lower.includes('తెలుగులో మాట్లాడు') || lower.includes('తెలుగులో చెప్పు')) explicitSwitchTo = 'te';
      else if (lower.includes('हिंदी में बात') || lower.includes('हिन्दी में बात') || lower.includes('हिंदी में बोलो')) explicitSwitchTo = 'hi';
      else if (lower.includes('മലയാളത്തിൽ സംസാരിക്കൂ')) explicitSwitchTo = 'ml';
      else if (lower.includes('ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಿ')) explicitSwitchTo = 'kn';
      else if (lower.includes('ஆங்கிலத்தில் பேசு') || lower.includes('ஆங்கிலத்துல பேசு') || lower.includes('ఇంగ్లీష్‌లో మాట్లాడు') || lower.includes('अंग्रेजी में बात') || lower.includes('इंग्लिश में बात')) explicitSwitchTo = 'en';
    }
  }

  // Dual-language learning detection:
  // "Teach me English using Tamil", "Enaku English improve panna help pannu", "Can you teach me Hindi?"
  let targetLearningLanguage: LanguageCode | null = null;
  let turnExplanationLanguage: LanguageCode | null = null;

  const dualMatch = lower.match(
    /(?:teach\s+me|learn|practice|study|improve(?:\s+my)?)\s+([a-z\u0900-\u0d7f\u0600-\u06ff\u4e00-\u9fff]+)\s+(?:using|through|in|via|with)\s+([a-z\u0900-\u0d7f\u0600-\u06ff\u4e00-\u9fff]+)/i
  );
  if (dualMatch) {
    const targetLang = findLanguageByQuery(dualMatch[1]);
    const explainLang = findLanguageByQuery(dualMatch[2]);
    if (targetLang && explainLang) {
      targetLearningLanguage = targetLang.code;
      turnExplanationLanguage = explainLang.code;
    }
  }

  // Thanglish / English / Hindi / Tamil target-language learning requests:
  // "Enaku Hindi kathukudu", "Can you teach me Hindi?", "मुझे हिंदी सिखाओ", "எனக்கு இந்தி கற்றுக்கொடு"
  if (!targetLearningLanguage) {
    const singleLearnMatch = lower.match(
      /(?:enaku|enakku)?\s*([a-z]+)\s+(?:kathukudu|kathukodu|kathukanum|improve\s+panna|learn\s+panna|practice\s+panna)/i
    );
    if (singleLearnMatch?.[1]) {
      const found = findLanguageByQuery(singleLearnMatch[1]);
      if (found) targetLearningLanguage = found.code;
    }
  }
  if (!targetLearningLanguage) {
    const enLearnMatch = lower.match(
      /(?:teach\s+me|want\s+to\s+learn|like\s+to\s+learn|help\s+me\s+(?:learn|improve|practice))\s+(?:some\s+|basic\s+|my\s+)?([a-z]+)\b/i
    );
    if (enLearnMatch?.[1]) {
      const found = findLanguageByQuery(enLearnMatch[1]);
      if (found) targetLearningLanguage = found.code;
    }
  }
  if (!targetLearningLanguage) {
    const nativeLearnMatch = text.match(
      /([\u0900-\u0d7f\u0600-\u06ff]+)\s+(?:सिखाओ|सीखना|सीखनी|कற்றுக்கொடு|கற்றுக்கொடு|கத்துக்கொடு|கற்க|நேர்|படிக்க)/i
    );
    if (nativeLearnMatch?.[1]) {
      const found = findLanguageByQuery(nativeLearnMatch[1]);
      if (found) targetLearningLanguage = found.code;
    }
  }

  // English turn-level explanation requests (e.g., "Explain this in Tamil", "Explain photosynthesis in Hindi", "Answer in Telugu")
  if (!turnExplanationLanguage && !isTranslationRequest && !explicitThanglishRequest) {
    const turnExplainMatch = lower.match(
      /\b(?:explain|answer|describe|summarize|teach|tell\s+me|write|elaborate|break\s+down)(?:\s+[a-z0-9'-]+){0,6}\s+in\s+([a-z\u0900-\u0d7f\u0600-\u06ff]+)\b/i
    );
    if (turnExplainMatch?.[1]) {
      const found = findLanguageByQuery(turnExplainMatch[1]);
      if (found) {
        turnExplanationLanguage = found.code;
      }
    }
  }

  // Native script explicit turn explanation requests
  if (!turnExplanationLanguage && !isTranslationRequest) {
    if (lower.includes('தமிழில்') || lower.includes('தமிழ்ல') || lower.includes('तमिल में') || lower.includes('తమిళంలో')) {
      turnExplanationLanguage = 'ta';
    } else if (lower.includes('తెలుగులో') || lower.includes('तेलुगु में') || lower.includes('தெலுங்கில்')) {
      turnExplanationLanguage = 'te';
    } else if (lower.includes('हिन्दी में') || lower.includes('हिंदी में') || lower.includes('இந்தியில்') || lower.includes('హిందీలో')) {
      turnExplanationLanguage = 'hi';
    } else if (lower.includes('ஆங்கிலத்தில்') || lower.includes('अंग्रेज़ी में') || lower.includes('अंग्रेजी में') || lower.includes('ఇంగ్లీష్‌లో') || lower.includes('ఇంగ్లీషులో')) {
      turnExplanationLanguage = 'en';
    } else if (lower.includes('മലയാളത്തിൽ')) {
      turnExplanationLanguage = 'ml';
    } else if (lower.includes('ಕನ್ನಡದಲ್ಲಿ')) {
      turnExplanationLanguage = 'kn';
    } else if (lower.includes('বাংলায়')) {
      turnExplanationLanguage = 'bn';
    } else if (lower.includes('मराठीत')) {
      turnExplanationLanguage = 'mr';
    } else if (lower.includes('ગુજરાતીમાં')) {
      turnExplanationLanguage = 'gu';
    } else if (lower.includes('اردو میں')) {
      turnExplanationLanguage = 'ur';
    } else if (lower.includes('بالعربية')) {
      turnExplanationLanguage = 'ar';
    }
  }

  // If user explicitly switched to English ("English la pesu") or Tamil script ("Let's speak in Tamil"),
  // do NOT force Thanglish over their explicit switch!
  // Also if the user wrote in genuine Tamil/Hindi Unicode script, prefer native script rather than Thanglish.
  const wantsThanglish =
    explicitThanglishRequest ||
    (naturalThanglish && explicitSwitchTo === null && detectedInputScriptLanguage === null);

  return {
    explicitSwitchTo,
    isHardLanguageSwitch,
    wantsThanglish,
    targetLearningLanguage,
    turnExplanationLanguage: explicitSwitchTo ?? turnExplanationLanguage,
    detectedInputScriptLanguage,
    isTranslationRequest,
  };
}

/**
 * Detects explicit prompts asking for a specific explanation language or dual-language learning,
 * e.g., "Teach me English using Tamil", "Learn Hindi through English", "Explain photosynthesis in Telugu".
 */
export function detectDualLanguageIntent(prompt: string): {
  explanationLanguage: LanguageCode | null;
  targetLearningLanguage: LanguageCode | null;
} {
  const cue = detectConversationalLanguageCue(prompt);
  return {
    explanationLanguage: cue.turnExplanationLanguage,
    targetLearningLanguage: cue.targetLearningLanguage,
  };
}

const LATIN_SCRIPT_LANGUAGES = new Set<LanguageCode>(['en', 'es', 'fr', 'de', 'pt']);
const DEVANAGARI_LANGUAGES = new Set<LanguageCode>(['hi', 'mr', 'sa', 'ne', 'kok', 'brx', 'doi', 'mai']);
const ARABIC_SCRIPT_LANGUAGES = new Set<LanguageCode>(['ar', 'ur', 'ks', 'sd']);
const BENGALI_ASSAMESE_LANGUAGES = new Set<LanguageCode>(['bn', 'as']);

export function isLatinScriptLanguage(code: LanguageCode): boolean {
  return LATIN_SCRIPT_LANGUAGES.has(code);
}

/**
 * Inspects Unicode script distribution of spoken text to identify its actual language
 * when written in a non-Latin script (Tamil, Devanagari, Telugu, Malayalam, Kannada,
 * Bengali/Assamese, Gujarati, Gurmukhi, Odia, Arabic/Urdu, CJK, Japanese, Korean, Cyrillic).
 * Preserves `preferredLanguage` for shared scripts (e.g. Marathi/Hindi in Devanagari, Urdu/Arabic).
 */
export function detectScriptLanguageFromText(
  text: string,
  preferredLanguage?: LanguageCode
): LanguageCode | null {
  const cleaned = text.trim();
  if (!cleaned) return null;

  const counts: { script: string; count: number; resolve: () => LanguageCode }[] = [
    { script: 'ta', count: (cleaned.match(/[\u0B80-\u0BFF]/g) || []).length, resolve: () => 'ta' },
    { script: 'te', count: (cleaned.match(/[\u0C00-\u0C7F]/g) || []).length, resolve: () => 'te' },
    { script: 'ml', count: (cleaned.match(/[\u0D00-\u0D7F]/g) || []).length, resolve: () => 'ml' },
    { script: 'kn', count: (cleaned.match(/[\u0C80-\u0CFF]/g) || []).length, resolve: () => 'kn' },
    { script: 'gu', count: (cleaned.match(/[\u0A80-\u0AFF]/g) || []).length, resolve: () => 'gu' },
    { script: 'pa', count: (cleaned.match(/[\u0A00-\u0A7F]/g) || []).length, resolve: () => 'pa' },
    { script: 'or', count: (cleaned.match(/[\u0B00-\u0B7F]/g) || []).length, resolve: () => 'or' },
    { script: 'sat', count: (cleaned.match(/[\u1C50-\u1C7F]/g) || []).length, resolve: () => 'sat' },
    { script: 'mni', count: (cleaned.match(/[\uABC0-\uABFF]/g) || []).length, resolve: () => 'mni' },
    {
      script: 'deva',
      count: (cleaned.match(/[\u0900-\u097F]/g) || []).length,
      resolve: () =>
        preferredLanguage && DEVANAGARI_LANGUAGES.has(preferredLanguage) ? preferredLanguage : 'hi',
    },
    {
      script: 'beng',
      count: (cleaned.match(/[\u0980-\u09FF]/g) || []).length,
      resolve: () =>
        preferredLanguage && BENGALI_ASSAMESE_LANGUAGES.has(preferredLanguage)
          ? preferredLanguage
          : 'bn',
    },
    {
      script: 'arab',
      count: (cleaned.match(/[\u0600-\u06FF]/g) || []).length,
      resolve: () =>
        preferredLanguage && ARABIC_SCRIPT_LANGUAGES.has(preferredLanguage)
          ? preferredLanguage
          : 'ar',
    },
    { script: 'ko', count: (cleaned.match(/[\uAC00-\uD7AF]/g) || []).length, resolve: () => 'ko' },
    { script: 'ja', count: (cleaned.match(/[\u3040-\u30FF]/g) || []).length, resolve: () => 'ja' },
    { script: 'zh', count: (cleaned.match(/[\u4E00-\u9FFF]/g) || []).length, resolve: () => 'zh' },
    { script: 'ru', count: (cleaned.match(/[\u0400-\u04FF]/g) || []).length, resolve: () => 'ru' },
  ];

  // Japanese mixes Kana + Kanji (Han); prioritize Kana when present
  const kanaCount = counts.find((c) => c.script === 'ja')?.count ?? 0;
  if (kanaCount >= 2) return 'ja';

  let best: (typeof counts)[number] | null = null;
  for (const entry of counts) {
    if (entry.count > (best?.count ?? 0)) {
      best = entry;
    }
  }

  if (!best || best.count === 0) return null;

  const latinCount = (cleaned.match(/[A-Za-z\u00C0-\u024F]/g) || []).length;
  const totalLetters = best.count + latinCount;
  // Even a Tamil sentence with English technical terms (e.g. "Python variables என்றால் என்ன?")
  // contains >= 3 non-Latin characters or >= 15% non-Latin script and MUST stay in Tamil.
  if (best.count >= 3 || (totalLetters > 0 && best.count / totalLetters >= 0.15)) {
    return best.resolve();
  }

  return null;
}

export interface ResolvedSpeechLanguage {
  speechLanguage: LanguageCode;
  bcp47: string;
  preferAiTts: boolean;
  isRomanizedIndian: boolean;
}

/**
 * Resolves the authoritative language and BCP-47 locale for speech synthesis by combining
 * the requested language with actual text script detection, without accidentally overriding
 * Tamil/Indic scripts or Latin-script European languages (es/fr/de/pt) into English.
 */
export function resolveSpeechLanguage(
  text: string,
  requestedLanguage: LanguageCode,
  options?: { isThanglish?: boolean }
): ResolvedSpeechLanguage {
  const safeRequested = normalizeLanguageCode(requestedLanguage);
  const cleaned = text.trim();

  // 1. Detect actual non-Latin Unicode script first (e.g. Tamil script always speaks Tamil!)
  const detectedScriptLang = detectScriptLanguageFromText(cleaned, safeRequested);
  if (detectedScriptLang) {
    const info = getLanguageOption(detectedScriptLang);
    return {
      speechLanguage: detectedScriptLang,
      bcp47: info.bcp47,
      preferAiTts: true,
      isRomanizedIndian: false,
    };
  }

  // 2. Explicit Romanized Thanglish (no Tamil Unicode characters) -> Indian English pronunciation
  if (options?.isThanglish) {
    return {
      speechLanguage: 'en',
      bcp47: getLanguageOption('en').bcp47,
      preferAiTts: false,
      isRomanizedIndian: true,
    };
  }

  // 3. Latin-script languages (en, es, fr, de, pt) stay in their exact requested language
  if (isLatinScriptLanguage(safeRequested)) {
    const info = getLanguageOption(safeRequested);
    return {
      speechLanguage: safeRequested,
      bcp47: info.bcp47,
      preferAiTts: safeRequested !== 'en',
      isRomanizedIndian: false,
    };
  }

  // 4. Text is purely Latin while requested language is non-Latin (e.g. Thanglish or English text
  //    explicitly returned on an "Explain in English" turn).
  const latinLetters = (cleaned.match(/[A-Za-z]/g) || []).length;
  if (latinLetters >= 4) {
    const romanized = isThanglishText(cleaned);
    return {
      speechLanguage: 'en',
      bcp47: getLanguageOption('en').bcp47,
      preferAiTts: false,
      isRomanizedIndian: romanized,
    };
  }

  // 5. Fallback for numerals/symbols/short strings: strictly honor the requested language
  const info = getLanguageOption(safeRequested);
  return {
    speechLanguage: safeRequested,
    bcp47: info.bcp47,
    preferAiTts: safeRequested !== 'en',
    isRomanizedIndian: false,
  };
}

/**
 * Returns localized, culturally natural AI Tutor suggested prompts matching the
 * user's selected language (never showing Tamil/Thanglish suggestions when Telugu,
 * Hindi, Malayalam, Arabic, or another language is selected).
 */
export function getLocalizedSuggestedPrompts(
  language: LanguageCode,
  targetLearningLanguage?: LanguageCode | null
): string[] {
  const safe = normalizeLanguageCode(language);
  const currentLang = getLanguageOption(safe);
  const targetLang =
    targetLearningLanguage && targetLearningLanguage !== safe
      ? getLanguageOption(targetLearningLanguage)
      : null;

  if (targetLang) {
    if (safe === 'ta') {
      return [
        `${targetLang.name} அடிப்படை 5 வாக்கியங்களை தமிழில் கற்றுக்கொடு`,
        `${targetLang.name} இலக்கணத்தை எளிமையாக விளக்கு`,
        `${targetLang.name} மொழியில் என்னை எப்படி அறிமுகப்படுத்துவது?`,
      ];
    }
    if (safe === 'te') {
      return [
        `తెలుగులో 5 రోజువారీ ${targetLang.name} వాక్యాలు నేర్పించు`,
        `${targetLang.name} ప్రాథమిక వ్యాకరణాన్ని తెలుగులో సులభంగా వివరించు`,
        `${targetLang.name} లో నన్ను నేను ఎలా పరిచయం చేసుకోవాలి?`,
      ];
    }
    if (safe === 'hi') {
      return [
        `हिन्दी में रोज़मर्रा के 5 ${targetLang.name} वाक्य सिखाओ`,
        `${targetLang.name} का बुनियादी व्याकरण आसान हिन्दी में समझाओ`,
        `${targetLang.name} में अपना परिचय कैसे दें?`,
      ];
    }
    return [
      `Teach me 5 everyday ${targetLang.name} phrases using ${currentLang.name}`,
      `Explain basic ${targetLang.name} grammar simply in ${currentLang.name}`,
      `How do I introduce myself in ${targetLang.name}?`,
    ];
  }

  const byLang: Partial<Record<LanguageCode, string[]>> = {
    ta: [
      'Python அடிப்படைகளை தமிழில் கற்றுக்கொடு',
      'ஒளிச்சேர்க்கையை எளிமையாக விளக்கு',
      'ஒரு சுவாரசியமான புதிர் அல்லது நகைச்சுவை சொல்',
      'தமிழ் வழியாக ஆங்கிலம் கற்றுக்கொடு',
    ],
    te: [
      'Python ప్రాథమికాలను తెలుగులో నేర్పించు',
      'కిరణజన్య సంయోగక్రియను సులభంగా వివరించు',
      'ఒక సరదా జోక్ లేదా పొడుపు కథ చెప్పు',
      'తెలుగు ద్వారా ఇంగ్లీష్ సంభాషణ నేర్పించు',
    ],
    hi: [
      'Python की शुरुआत आसान हिन्दी में सिखाओ',
      'प्रकाश संश्लेषण को सरल उदाहरण से समझाओ',
      'एक मज़ेदार पहेली या चुटकुला सुनाओ',
      'हिन्दी के माध्यम से अंग्रेज़ी बोलना सिखाओ',
    ],
    ml: [
      'Python അടിസ്ഥാനങ്ങൾ മലയാളത്തിൽ പഠിപ്പിക്കൂ',
      'പ്രകാശസംശ്ലേഷണം ലളിതമായി വിശദീകരിക്കൂ',
      'രസകരമായ ഒരു കടങ്കഥ പറയൂ',
      'മലയാളത്തിലൂടെ ഇംഗ്ലീഷ് സംഭാഷണം പഠിപ്പിക്കൂ',
    ],
    kn: [
      'Python ಮೂಲಭೂತಗಳನ್ನು ಕನ್ನಡದಲ್ಲಿ ಕಲಿಸಿ',
      'ದ್ಯುತಿಸಂಶ್ಲೇಷಣೆಯನ್ನು ಸರಳವಾಗಿ ವಿವರಿಸಿ',
      'ಒಂದು ತಮಾಷೆಯ ಒಗಟು ಹೇಳಿ',
      'ಕನ್ನಡದ ಮೂಲಕ ಇಂಗ್ಲಿಷ್ ಸಂಭಾಷಣೆ ಕಲಿಸಿ',
    ],
    bn: [
      'বাংলায় সহজে Python শেখাও',
      'সালোকসংশ্লেষ সহজ উদাহরণ দিয়ে বোঝাও',
      'একটা মজার ধাঁধা বা গল্প বলো',
      'বাংলার মাধ্যমে ইংরেজি কথোপকথন শেখাও',
    ],
    mr: [
      'मराठीत Python ची मूलभूत माहिती शिकवा',
      'प्रकाशसंश्लेषण सोप्या भाषेत समजावून सांगा',
      'एक मजेदार कोडे किंवा गोष्ट सांगा',
      'मराठीतून इंग्रजी संभाषण शिकवा',
    ],
    gu: [
      'ગુજરાતીમાં Python ની મૂળભૂત બાબતો શીખવો',
      'પ્રકાશસંશ્લેષણ સરળ ઉદાહરણ સાથે સમજાવો',
      'એક મજેદાર ઉખાણું કહો',
      'ગુજરાતી દ્વારા અંગ્રેજી વાતચીત શીખવો',
    ],
    pa: [
      'ਪੰਜਾਬੀ ਵਿੱਚ Python ਦੀਆਂ ਬੁਨਿਆਦੀ ਗੱਲਾਂ ਸਿਖਾਓ',
      'ਪ੍ਰਕਾਸ਼ ਸੰਸ਼ਲੇਸ਼ਣ ਆਸਾਨ ਉਦਾਹਰਣ ਨਾਲ ਸਮਝਾਓ',
      'ਇੱਕ ਮਜ਼ੇਦਾਰ ਬੁਝਾਰਤ ਸੁਣਾਓ',
      'ਪੰਜਾਬੀ ਰਾਹੀਂ ਅੰਗਰੇਜ਼ੀ ਬੋਲਣਾ ਸਿਖਾਓ',
    ],
    ur: [
      'اردو میں پائتھن کی بنیادی باتیں سکھائیں',
      'ضیائی تالیف کو آسان مثال کے ساتھ سمجھائیں',
      'کوئی دلچسپ پہیلی یا لطیفہ سنائیں',
      'اردو کے ذریعے انگریزی بول چال سکھائیں',
    ],
    ar: [
      'علّمني أساسيات بايثون بالعربية',
      'اشرح عملية البناء الضوئي بمثال بسيط',
      'احكِ لي لغزاً أو قصة ممتعة',
      'علّمني المحادثة بالإنجليزية باستخدام العربية',
    ],
    es: [
      'Enséñame los fundamentos de Python en español',
      'Explica la fotosíntesis con un ejemplo sencillo',
      'Cuéntame un acertijo o chiste divertido',
      'Enséñame inglés básico usando español',
    ],
    fr: [
      'Apprends-moi les bases de Python en français',
      'Explique la photosynthèse avec un exemple simple',
      'Raconte-moi une devinette amusante',
      "Apprends-moi l'anglais de base en français",
    ],
    de: [
      'Bringe mir Python-Grundlagen auf Deutsch bei',
      'Erkläre Photosynthese mit einem einfachen Beispiel',
      'Erzähle mir ein lustiges Rätsel',
      'Bringe mir Englisch-Grundlagen auf Deutsch bei',
    ],
    pt: [
      'Ensine-me o básico de Python em português',
      'Explique a fotossíntese com um exemplo simples',
      'Conte-me uma charada divertida',
      'Ensine-me conversação em inglês usando português',
    ],
    en: [
      'Teach me Python from the basics',
      'Explain photosynthesis in simple words',
      'Tell me a fun riddle or joke',
      'Teach me Hindi greetings using English',
    ],
  };

  return (
    byLang[safe] ?? [
      `Teach me Python basics in ${currentLang.name}`,
      currentLang.sampleVoicePhrase,
      `Tell me a short story or riddle in ${currentLang.name}`,
      `Teach me English conversation using ${currentLang.name}`,
    ]
  );
}


