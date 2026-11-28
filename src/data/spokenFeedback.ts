import { getLanguageOption, getTranslations } from './languages';
import { LanguageCode, PageId, VoiceCommandAction } from '../types';

export type SpeechErrorKind =
  | 'autoplay-blocked'
  | 'auth-expired'
  | 'api-auth-error'
  | 'model-unavailable'
  | 'quota-exhausted'
  | 'rate-limit'
  | 'request-rejected'
  | 'timeout'
  | 'network-error'
  | 'tts-generation-failed'
  | 'audio-decode-failed'
  | 'unavailable'
  | 'no-previous'
  | 'empty-text';

/**
 * Localizes spoken page summaries used by "Read This Page Aloud" and Blind Mode
 * across Tamil, Telugu, Hindi, English, and all other supported languages.
 */
export function formatPageSummaryForSpeech(
  page: PageId,
  lang: LanguageCode,
  activeLessonTitle: string
): string {
  const t = getTranslations(lang);

  if (lang === 'ta') {
    const map: Record<PageId, string> = {
      onboarding: `${t.onboarding.heroTitle}. ${t.onboarding.heroSubtitle}`,
      dashboard: `${t.nav.dashboard}. ${t.dashboard.subtitle} தற்போதைய பாடம்: ${activeLessonTitle}. நீங்கள் "AI ஆசிரியர் திற", "பாடங்கள் திற", "வினாடி வினா தொடங்கு", "எனது முன்னேற்றம் சொல்" அல்லது "பார்வையற்றோர் பயன்முறை இயக்கு" என்று சொல்லலாம்.`,
      explore: `${t.nav.explore}. ${t.explore.subtitle} நீங்கள் ஒரு பாடப்பிரிவின் பெயரைச் சொல்லலாம் அல்லது AI ஆசிரியரிடம் எந்தக் கேள்வியும் கேட்கலாம்.`,
      settings: `${t.nav.settings}. ${t.settings.subtitle} நீங்கள் "மொழி மாற்று", "எழுத்து அளவு பெரிதாக்கு", "மெதுவாகப் பேசு" அல்லது "பார்வையற்றோர் பயன்முறை இயக்கு" என்று சொல்லலாம்.`,
      accessibility: `${t.accessibility.title}. ${t.accessibility.subtitle} பாடத்தைத் தொடரவும், AI ஆசிரியரிடம் கேட்கவும், வினாடி வினா தொடங்கவும் அல்லது இந்தப் பக்கத்தைப் படிக்கவும்.`,
      tutor: `${t.tutor.title}. ${t.tutor.subtitle} உங்கள் கேள்வியைத் தமிழில், Thanglish-இல் அல்லது ஆங்கிலத்தில் பேசி கேளுங்கள்.`,
      lesson: `பாடம்: ${activeLessonTitle}. "உரக்கப் படி", "எளிமையாக்கு", "உதாரணம் கொடு", "அடுத்த பாடம்" அல்லது "வினாடி வினா தொடங்கு" என்று சொல்லலாம்.`,
      quiz: `${t.quiz.title}. ${t.quiz.subtitle} "விருப்பம் A", "விருப்பம் B", "சமர்ப்பி" அல்லது "கேள்வியைப் படி" என்று சொல்லலாம்.`,
      progress: `${t.progress.title}. ${t.progress.subtitle}`,
    };
    return map[page];
  }

  if (lang === 'te') {
    const map: Record<PageId, string> = {
      onboarding: `${t.onboarding.heroTitle}. ${t.onboarding.heroSubtitle}`,
      dashboard: `${t.nav.dashboard}. ${t.dashboard.subtitle} ప్రస్తుత పాఠం: ${activeLessonTitle}. మీరు "AI ట్యూటర్ తెరువు", "పాఠాలు తెరువు", "క్విజ్ ప్రారంభించు", లేదా "నా పురోగతి చెప్పు" అని చెప్పవచ్చు.`,
      explore: `${t.nav.explore}. ${t.explore.subtitle} మీరు ఏ విషయాన్నైనా ఎంచుకోవచ్చు లేదా AI ట్యూటర్‌ను ఏ ప్రశ్నైనా అడగవచ్చు.`,
      settings: `${t.nav.settings}. ${t.settings.subtitle} మీరు భాషను మార్చవచ్చు, అక్షరాల పరిమాణం పెంచవచ్చు లేదా వేగాన్ని సర్దుబాటు చేయవచ్చు.`,
      accessibility: `${t.accessibility.title}. ${t.accessibility.subtitle} పాఠం కొనసాగించండి, AI ట్యూటర్‌ను అడగండి, క్విజ్ ప్రారంభించండి లేదా ఈ పేజీని బిగ్గరగా వినండి.`,
      tutor: `${t.tutor.title}. ${t.tutor.subtitle} మీ ప్రశ్నను తెలుగులో లేదా ఇతర భాషలలో మాట్లాడి లేదా టైప్ చేసి అడగండి.`,
      lesson: `పాఠం: ${activeLessonTitle}. "బిగ్గరగా చదువు", "సులభంగా వివరించు", "మరో ఉదాహరణ ఇవ్వు" లేదా "క్విజ్ ప్రారంభించు" అని చెప్పండి.`,
      quiz: `${t.quiz.title}. ${t.quiz.subtitle} "ఎంపిక A", "ఎంపిక B", "సమర్పించు" లేదా "ప్రశ్న చదువు" అని చెప్పండి.`,
      progress: `${t.progress.title}. ${t.progress.subtitle}`,
    };
    return map[page];
  }

  if (lang === 'hi') {
    const map: Record<PageId, string> = {
      onboarding: `${t.onboarding.heroTitle}. ${t.onboarding.heroSubtitle}`,
      dashboard: `${t.nav.dashboard}। ${t.dashboard.subtitle} आपका वर्तमान पाठ है: ${activeLessonTitle}। आप "एआई ट्यूटर खोलो", "पाठ खोलो", "क्विज़ शुरू करो", या "मेरी प्रगति बताओ" कह सकते हैं।`,
      explore: `${t.nav.explore}। ${t.explore.subtitle} आप किसी भी विषय का नाम बोल सकते हैं या एआई ट्यूटर से प्रश्न पूछ सकते हैं।`,
      settings: `${t.nav.settings}। ${t.settings.subtitle} आप "भाषा बदलो", "टेक्स्ट बड़ा करो", या "धीरे बोलो" कह सकते हैं।`,
      accessibility: `${t.accessibility.title}। ${t.accessibility.subtitle} आप पाठ जारी रख सकते हैं, एआई ट्यूटर से पूछ सकते हैं, या क्विज़ शुरू कर सकते हैं।`,
      tutor: `${t.tutor.title}। ${t.tutor.subtitle} अपना सवाल हिन्दी या अंग्रेज़ी में बोलकर या लिखकर पूछें।`,
      lesson: `पाठ: ${activeLessonTitle}। "ज़ोर से पढ़ो", "सरल बनाओ", "उदाहरण दो", या "क्विज़ शुरू करो" कहें।`,
      quiz: `${t.quiz.title}। ${t.quiz.subtitle} "विकल्प A", "विकल्प B", "जमा करो", या "प्रश्न पढ़ो" कहें।`,
      progress: `${t.progress.title}। ${t.progress.subtitle}`,
    };
    return map[page];
  }

  if (lang !== 'en') {
    const map: Record<PageId, string> = {
      onboarding: `${t.onboarding.heroTitle}. ${t.onboarding.heroSubtitle}`,
      dashboard: `${t.nav.dashboard}. ${t.dashboard.subtitle} ${activeLessonTitle}.`,
      explore: `${t.nav.explore}. ${t.explore.subtitle}`,
      settings: `${t.nav.settings}. ${t.settings.subtitle}`,
      accessibility: `${t.accessibility.title}. ${t.accessibility.subtitle}`,
      tutor: `${t.tutor.title}. ${t.tutor.subtitle}`,
      lesson: `${t.nav.lesson}: ${activeLessonTitle}.`,
      quiz: `${t.quiz.title}. ${t.quiz.subtitle}`,
      progress: `${t.progress.title}. ${t.progress.subtitle}`,
    };
    return map[page];
  }

  const enMap: Record<PageId, string> = {
    onboarding: `${t.onboarding.heroTitle} ${t.onboarding.heroSubtitle} You can say "Open Home" or "Turn on Blind Mode".`,
    dashboard: `Home page. ${t.dashboard.subtitle} Your current lesson is ${activeLessonTitle}. You can say "Open AI Tutor", "Open lessons", "Start a quiz", "Show my progress", or "Turn on Blind Mode".`,
    explore: `Lessons Library. ${t.explore.subtitle} You can say a subject name like "Open Physics", "Open Biology", or ask the AI Tutor any question.`,
    settings: `Profile and Settings. ${t.settings.subtitle} You can say "Change language", "Make text bigger", "Speak slower", or "Turn on Blind Mode".`,
    accessibility: `Blind Mode and Accessibility screen. ${t.accessibility.subtitle} Available options: Continue Lesson, Ask AI Tutor, Start Quiz, Read This Page Aloud, Open Lessons, or Exit Blind Mode.`,
    tutor: `AI Tutor page. ${t.tutor.subtitle} Speak or type any question in English, Tamil, Telugu, Hindi, or any supported language.`,
    lesson: `Lesson: ${activeLessonTitle}. Say "Read aloud", "Simplify", "Give an example", "Next lesson", or "Start a quiz".`,
    quiz: `Quizzes page. ${t.quiz.subtitle} Say "Option A", "Option B", "Submit", or "Read the question".`,
    progress: `Learning Progress page. ${t.progress.subtitle}`,
  };
  return enMap[page];
}

/**
 * Localizes spoken voice command confirmations so Tamil, Telugu, Hindi, and all
 * supported languages announce actions natively without mixing in English.
 */
export function localizeVoiceActionConfirmation(
  action: VoiceCommandAction,
  lang: LanguageCode
): string {
  const effectiveLang = action.type === 'SET_LANGUAGE' && action.language ? action.language : lang;
  const t = getTranslations(effectiveLang);

  if (action.type === 'SET_LANGUAGE' && action.language) {
    const info = getLanguageOption(action.language);
    if (action.language === 'ta') {
      return `மொழி தமிழ் ஆக மாற்றப்பட்டது. இனி தமிழில் பேசலாம்.`;
    }
    if (action.language === 'te') {
      return `భాష తెలుగులోకి మార్చబడింది. ఇకపై మనం తెలుగులో మాట్లాడుకోవచ్చు.`;
    }
    if (action.language === 'hi') {
      return `भाषा हिन्दी में बदल दी गई है। अब हम हिन्दी में बात करेंगे।`;
    }
    if (action.language === 'en') {
      return 'Language switched to English.';
    }
    return `${t.languagePicker.switchedToast} ${info.nativeLabel}.`;
  }

  const getNavLabel = (page?: PageId): string => {
    if (!page || page === 'onboarding') return t.nav.dashboard;
    return t.nav[page];
  };

  if (effectiveLang === 'ta') {
    switch (action.type) {
      case 'NAVIGATE': {
        const pageName = getNavLabel(action.targetPage);
        return `${pageName} திறக்கப்படுகிறது.`;
      }
      case 'GO_BACK':
        return 'முந்தைய பக்கத்திற்குச் செல்கிறது.';
      case 'OPEN_LANGUAGE_PICKER':
        return 'மொழித் தேர்வாளர் திறக்கப்படுகிறது.';
      case 'TOGGLE_ACCESSIBILITY':
        return action.accessibilityEnabled
          ? 'பார்வையற்றோர் மற்றும் அணுகல்தன்மை பயன்முறை இயக்கப்பட்டது.'
          : 'பார்வையற்றோர் பயன்முறை நிறுத்தப்பட்டது.';
      case 'TOGGLE_TEXT_SIZE':
        return action.largeTextEnabled
          ? 'எழுத்து அளவு பெரிதாக்கப்பட்டது.'
          : 'எழுத்து அளவு சாதாரண நிலைக்கு மாற்றப்பட்டது.';
      case 'ADJUST_SPEECH_SPEED':
        return (action.speedDelta ?? 0) < 0
          ? 'பேச்சு வேகம் குறைக்கப்பட்டது.'
          : 'பேச்சு வேகம் அதிகரிக்கப்பட்டது.';
      case 'TOGGLE_VOICE_OUTPUT':
        return action.voiceOutputEnabled
          ? 'குரல் வெளியீடு இயக்கப்பட்டது.'
          : 'குரல் வெளியீடு நிறுத்தப்பட்டது.';
      case 'START_QUIZ':
        return 'வினாடி வினா தொடங்குகிறது.';
      case 'NEXT_LESSON':
        return 'அடுத்த பாடம் திறக்கப்படுகிறது.';
      case 'PREVIOUS_LESSON':
        return 'முந்தைய பாடம் திறக்கப்படுகிறது.';
      case 'SEARCH_TOPIC':
        return action.topic ? `${action.topic} பாடங்கள் தேடப்படுகின்றன.` : 'பாடங்கள் தேடப்படுகின்றன.';
      case 'READ_PAGE':
        return 'இந்தப் பக்கம் உரக்கப் படிக்கப்படுகிறது.';
      case 'PROGRESS_SUMMARY':
        return 'உங்கள் கற்றல் முன்னேற்றச் சுருக்கம் படிக்கப்படுகிறது.';
      case 'CLARIFY':
        return 'தயவுசெய்து உங்கள் கட்டளையைத் தெளிவாக மீண்டும் சொல்லவும்.';
      default:
        break;
    }
  }

  if (effectiveLang === 'te') {
    switch (action.type) {
      case 'NAVIGATE': {
        const pageName = getNavLabel(action.targetPage);
        return `${pageName} తెరుస్తోంది.`;
      }
      case 'GO_BACK':
        return 'మునుపటి పేజీకి వెళ్తోంది.';
      case 'OPEN_LANGUAGE_PICKER':
        return 'భాష ఎంపిక తెరుస్తోంది.';
      case 'TOGGLE_ACCESSIBILITY':
        return action.accessibilityEnabled
          ? 'బ్లైండ్ మోడ్ మరియు యాక్సెసిబిలిటీ ప్రారంభించబడింది.'
          : 'బ్లైండ్ మోడ్ ఆఫ్ చేయబడింది.';
      case 'TOGGLE_TEXT_SIZE':
        return action.largeTextEnabled
          ? 'అక్షరాల పరిమాణం పెంచబడింది.'
          : 'అక్షరాల పరిమాణం సాధారణ స్థితికి మార్చబడింది.';
      case 'ADJUST_SPEECH_SPEED':
        return (action.speedDelta ?? 0) < 0
          ? 'మాట్లాడే వేగం తగ్గించబడింది.'
          : 'మాట్లాడే వేగం పెంచబడింది.';
      case 'TOGGLE_VOICE_OUTPUT':
        return action.voiceOutputEnabled
          ? 'వాయిస్ అవుట్‌పుట్ ప్రారంభించబడింది.'
          : 'వాయిస్ అవుట్‌పుట్ ఆఫ్ చేయబడింది.';
      case 'START_QUIZ':
        return 'క్విజ్ ప్రారంభమవుతోంది.';
      case 'NEXT_LESSON':
        return 'తదుపరి పాఠం తెరుస్తోంది.';
      case 'PREVIOUS_LESSON':
        return 'మునుపటి పాఠం తెరుస్తోంది.';
      case 'SEARCH_TOPIC':
        return action.topic ? `${action.topic} పాఠాలను వెతుకుతోంది.` : 'పాఠాలను వెతుకుతోంది.';
      case 'READ_PAGE':
        return 'ఈ పేజీని బిగ్గరగా చదువుతోంది.';
      case 'PROGRESS_SUMMARY':
        return 'మీ అభ్యాస పురోగతిని చదువుతోంది.';
      case 'CLARIFY':
        return 'దయచేసి మీ ఆదేశాన్ని స్పష్టంగా మళ్లీ చెప్పండి.';
      default:
        break;
    }
  }

  if (effectiveLang === 'hi') {
    switch (action.type) {
      case 'NAVIGATE': {
        const pageName = getNavLabel(action.targetPage);
        return `${pageName} खोला जा रहा है।`;
      }
      case 'GO_BACK':
        return 'पिछले पेज पर जा रहे हैं।';
      case 'OPEN_LANGUAGE_PICKER':
        return 'भाषा चयन सूची खोली जा रही है।';
      case 'TOGGLE_ACCESSIBILITY':
        return action.accessibilityEnabled
          ? 'ब्लाइंड मोड और एक्सेसिबिलिटी चालू की गई।'
          : 'ब्लाइंड मोड बंद किया गया।';
      case 'TOGGLE_TEXT_SIZE':
        return action.largeTextEnabled ? 'टेक्स्ट का आकार बड़ा किया गया।' : 'टेक्स्ट का आकार सामान्य किया गया।';
      case 'ADJUST_SPEECH_SPEED':
        return (action.speedDelta ?? 0) < 0 ? 'बोलने की गति धीमी की गई।' : 'बोलने की गति तेज़ की गई।';
      case 'TOGGLE_VOICE_OUTPUT':
        return action.voiceOutputEnabled ? 'वॉइस आउटपुट चालू किया गया।' : 'वॉइस आउटपुट बंद किया गया।';
      case 'START_QUIZ':
        return 'क्विज़ शुरू किया जा रहा है।';
      case 'NEXT_LESSON':
        return 'अगला पाठ खोला जा रहा है।';
      case 'PREVIOUS_LESSON':
        return 'पिछला पाठ खोला जा रहा है।';
      case 'READ_PAGE':
        return 'यह पेज ज़ोर से पढ़ा जा रहा है।';
      case 'PROGRESS_SUMMARY':
        return 'आपकी सीखने की प्रगति पढ़ी जा रही है।';
      case 'CLARIFY':
        return 'कृपया अपना आदेश थोड़ा और स्पष्ट रूप से दोहराएं।';
      default:
        break;
    }
  }

  if (effectiveLang !== 'en' && action.type === 'NAVIGATE' && action.targetPage) {
    return getNavLabel(action.targetPage);
  }

  return action.confirmationText || 'Done.';
}

export function formatQuizSpokenFeedback(
  kind: 'current-score' | 'final-score' | 'ambiguous-option' | 'unmatched-option',
  lang: LanguageCode,
  params?: { correct?: number; total?: number; submitted?: number; percentage?: number; transcript?: string }
): string {
  const correct = params?.correct ?? 0;
  const total = params?.total ?? 0;
  const submitted = params?.submitted ?? 0;
  const percentage = params?.percentage ?? 0;
  const transcript = params?.transcript ?? '';

  if (lang === 'ta') {
    switch (kind) {
      case 'current-score':
        return `தற்போதைய மதிப்பெண்: பதிலளித்த ${submitted} கேள்விகளில் ${correct} சரியானவை.`;
      case 'final-score':
        return `இறுதி மதிப்பெண்: ${total} கேள்விகளில் ${correct} சரியானவை, அதாவது ${percentage} சதவீதம்.`;
      case 'ambiguous-option':
        return 'உங்கள் பதில் ஒன்றுக்கு மேற்பட்ட விருப்பங்களுடன் பொருந்துகிறது. தயவுசெய்து விருப்பம் A, B, C, அல்லது D என்று சொல்லவும்.';
      case 'unmatched-option':
        return `"${transcript}" என்பது A முதல் D விருப்பங்களுடன் பொருந்தவில்லை. தயவுசெய்து விருப்பம் A, B, C, அல்லது D என்று சொல்லவும்.`;
    }
  }

  if (lang === 'te') {
    switch (kind) {
      case 'current-score':
        return `ప్రస్తుత స్కోర్: జవాబు ఇచ్చిన ${submitted} ప్రశ్నలలో ${correct} సరైనవి.`;
      case 'final-score':
        return `తుది స్కోర్: ${total} ప్రశ్నలలో ${correct} సరైనవి, అంటే ${percentage} శాతం.`;
      case 'ambiguous-option':
        return 'మీ సమాధానం ఒకటి కంటే ఎక్కువ ఎంపికలతో సరిపోలింది. దయచేసి ఎంపిక A, B, C, లేదా D అని చెప్పండి.';
      case 'unmatched-option':
        return `"${transcript}" అనేది A నుండి D ఎంపికలతో సరిపోలలేదు. దయచేసి ఎంపిక A, B, C, లేదా D అని చెప్పండి.`;
    }
  }

  if (lang === 'hi') {
    switch (kind) {
      case 'current-score':
        return `वर्तमान स्कोर: उत्तर दिए गए ${submitted} प्रश्नों में से ${correct} सही हैं।`;
      case 'final-score':
        return `अंतिम स्कोर: ${total} में से ${correct} सही, यानी ${percentage} प्रतिशत।`;
      case 'ambiguous-option':
        return 'आपका उत्तर एक से अधिक विकल्पों से मेल खाता है। कृपया विकल्प A, B, C, या D बोलें।';
      case 'unmatched-option':
        return `"${transcript}" विकल्प A से D से मेल नहीं खाता। कृपया विकल्प A, B, C, या D बोलें।`;
    }
  }

  switch (kind) {
    case 'current-score':
      return `Current score: ${correct} correct out of ${submitted} answered questions.`;
    case 'final-score':
      return `Final score: ${correct} out of ${total} (${percentage}%).`;
    case 'ambiguous-option':
      return 'Your spoken answer matched more than one option. Please say Option A, Option B, Option C, or Option D.';
    case 'unmatched-option':
      return `Heard "${transcript}", which did not match Options A–D. Please say Option A, B, C, or D.`;
  }
}

/**
 * Honest, localized error messages for speech synthesis failures.
 * Clearly distinguishes browser autoplay restrictions (where cached audio is ready
 * to play on click) from auth, rate-limit, timeout, or unavailable provider failures.
 */
export function formatSpeechErrorNotice(
  kind: SpeechErrorKind,
  language: LanguageCode,
  detail?: string
): string {
  const info = getLanguageOption(language);

  if (kind === 'autoplay-blocked') {
    if (language === 'ta') {
      return 'தமிழ் ஆடியோ தயாராக உள்ளது. உலாவி தானியங்கி ஒலியைத் தடுத்ததால் கேட்க "மீண்டும் கேளுங்கள்" அல்லது "கேளுங்கள்" பொத்தானை அழுத்தவும்.';
    }
    if (language === 'te') {
      return 'తెలుగు ఆడియో సిద్ధంగా ఉంది. బ్రౌజర్ ఆటోప్లేను నిరోధించినందున వినడానికి "మళ్లీ వినండి" లేదా "వినండి" బటన్‌ను నొక్కండి.';
    }
    if (language === 'hi') {
      return 'हिन्दी ऑडियो तैयार है। ब्राउज़र ने ऑटोप्ले रोका है — सुनने के लिए "फिर से सुनें" या "सुनें" दबाएं।';
    }
    return `${info.name} audio is ready. Your browser paused automatic playback — tap Listen or Repeat Last Audio to play it.`;
  }

  if (kind === 'auth-expired') {
    if (language === 'ta') {
      return 'உங்கள் உள்நுழைவு அமர்வு முடிந்துவிட்டது. AI குரல் வெளியீட்டைப் பயன்படுத்த மீண்டும் Google மூலம் உள்நுழையவும்.';
    }
    if (language === 'te') {
      return 'మీ సైన్-ఇన్ సెషన్ గడువు ముగిసింది. AI వాయిస్ కోసం దయచేసి మళ్లీ Google తో సైన్ ఇన్ చేయండి.';
    }
    if (language === 'hi') {
      return 'आपका साइन-इन सत्र समाप्त हो गया है। AI आवाज़ के लिए कृपया फिर से Google से साइन इन करें।';
    }
    return 'Your sign-in session expired. Please sign in with Google again to use AI speech audio.';
  }

  if (kind === 'api-auth-error') {
    if (language === 'ta') {
      return 'AI குரல் சேவையின் API அங்கீகாரம் தோல்வியடைந்தது. அமைப்புகள் > Secrets-இல் Gemini API விசையை சரிபார்க்கவும்.';
    }
    if (language === 'te') {
      return 'AI వాయిస్ సేవ API ప్రామాణీకరణ విఫలమైంది. Settings > Secrets లో Gemini API కీని తనిఖీ చేయండి.';
    }
    if (language === 'hi') {
      return 'AI वॉइस सेवा का API प्रमाणीकरण विफल रहा। कृपया Settings > Secrets में Gemini API कुंजी जाँचें।';
    }
    return 'AI voice service authentication failed. Please verify the configured Gemini API key.';
  }

  if (kind === 'model-unavailable') {
    if (language === 'ta') {
      return 'AI குரல் மாதிரி தற்போது கிடைக்கவில்லை. சில நிமிடங்கள் கழித்து மீண்டும் முயற்சிக்கவும்.';
    }
    if (language === 'te') {
      return 'AI వాయిస్ మోడల్ ప్రస్తుతం అందుబాటులో లేదు. దయచేసి కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.';
    }
    if (language === 'hi') {
      return 'AI वॉइस मॉडल अभी उपलब्ध नहीं है। कृपया कुछ देर बाद फिर प्रयास करें।';
    }
    return `The AI voice model for ${info.name} is temporarily unavailable. Please try again shortly.`;
  }

  if (kind === 'quota-exhausted') {
    if (language === 'ta') {
      return 'AI குரல் சேவையின் தினசரி பயன்பாட்டு வரம்பு முடிந்துவிட்டது. உரையை தொடர்ந்து படிக்கலாம்; சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும் அல்லது Gemini API ஒதுக்கீட்டைச் சரிபார்க்கவும்.';
    }
    if (language === 'te') {
      return 'AI వాయిస్ సేవ యొక్క రోజువారీ కోటా పూర్తయింది. మీరు టెక్స్ట్ సమాధానాలను చదువుతూ కొనసాగవచ్చు; తర్వాత మళ్లీ ప్రయత్నించండి లేదా Gemini API కోటాను తనిఖీ చేయండి.';
    }
    if (language === 'hi') {
      return 'AI वॉइस सेवा का दैनिक कोटा पूरा हो गया है। आप टेक्स्ट उत्तर पढ़ते रह सकते हैं; कृपया बाद में पुनः प्रयास करें या Gemini API कोटा जाँचें।';
    }
    return 'The daily AI voice service quota has been reached for all configured voice models. Text tutoring still works — please try again later or check Gemini API quota.';
  }

  if (kind === 'rate-limit') {
    if (language === 'ta') {
      return 'AI குரல் சேவை தற்காலிகமாக வேக வரம்பை அடைந்துள்ளது. சில விநாடிகள் கழித்து "மீண்டும் கேளுங்கள்" அழுத்தவும்.';
    }
    if (language === 'te') {
      return 'AI వాయిస్ సేవ తాత్కాలికంగా రేట్ పరిమితిని చేరుకుంది. కొన్ని క్షణాల తర్వాత "మళ్లీ వినండి" నొక్కండి.';
    }
    if (language === 'hi') {
      return 'AI वॉइस सेवा अस्थायी रूप से गति सीमा पर पहुँच गई है। कृपया कुछ क्षण बाद फिर से प्रयास करें।';
    }
    return 'The AI voice service is temporarily rate-limited. Please wait a few seconds and tap Retry voice or Repeat Last Audio.';
  }

  if (kind === 'request-rejected') {
    if (language === 'ta') {
      return 'தமிழ் ஆடியோ கோரிக்கை AI சேவையால் நிராகரிக்கப்பட்டது. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.';
    }
    if (language === 'te') {
      return 'తెలుగు ఆడియో అభ్యర్థనను AI సేవ తిరస్కరించింది. దయచేసి మళ్లీ ప్రయత్నించండి.';
    }
    if (language === 'hi') {
      return 'हिन्दी ऑडियो अनुरोध AI सेवा द्वारा अस्वीकार कर दिया गया। कृपया पुनः प्रयास करें।';
    }
    return `${info.name} speech synthesis request was rejected by the AI voice service. Please try again.`;
  }

  if (kind === 'timeout') {
    if (language === 'ta') {
      return 'தமிழ் ஆடியோ உருவாக்க அதிக நேரம் எடுத்தது. தயவுசெய்து "மீண்டும் கேளுங்கள்" பொத்தானை அழுத்தி மீண்டும் முயற்சிக்கவும்.';
    }
    if (language === 'te') {
      return 'తెలుగు ఆడియో తయారీకి సమయం మించిపోయింది. దయచేసి "మళ్లీ వినండి" బటన్‌ను నొక్కి మళ్లీ ప్రయత్నించండి.';
    }
    if (language === 'hi') {
      return 'हिन्दी ऑडियो बनने में समय अधिक लगा। कृपया फिर से सुनने का प्रयास करें।';
    }
    return `${info.name} speech synthesis timed out. Please tap Listen or Repeat Last Audio to try again.`;
  }

  if (kind === 'network-error') {
    if (language === 'ta') {
      return 'AI குரல் சேவையை அணுக முடியவில்லை. உங்கள் இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.';
    }
    if (language === 'te') {
      return 'AI వాయిస్ సేవను చేరుకోలేకపోయాము. మీ ఇంటర్నెట్ కనెక్షన్‌ను తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.';
    }
    if (language === 'hi') {
      return 'AI वॉइस सेवा तक पहुँचा नहीं जा सका। कृपया अपना इंटरनेट कनेक्शन जाँचें और फिर प्रयास करें।';
    }
    return 'Unable to reach the AI voice service. Please check your connection and try again.';
  }

  if (kind === 'audio-decode-failed') {
    if (language === 'ta') {
      return 'பெறப்பட்ட தமிழ் ஆடியோவை இந்த உலாவியால் இயக்க முடியவில்லை. தயவுசெய்து "மீண்டும் கேளுங்கள்" பொத்தானை அழுத்தவும்.';
    }
    if (language === 'te') {
      return 'వచ్చిన తెలుగు ఆడియోను ఈ బ్రౌజర్ డీకోడ్ చేయలేకపోయింది. దయచేసి "మళ్లీ వినండి" బటన్‌ను నొక్కండి.';
    }
    if (language === 'hi') {
      return 'प्राप्त हिन्दी ऑडियो को यह ब्राउज़र डिकोड नहीं कर सका। कृपया फिर से प्रयास करें।';
    }
    return `The generated ${info.name} audio could not be decoded by this browser. Please try again.`;
  }

  if (kind === 'tts-generation-failed') {
    if (language === 'ta') {
      return 'AI குரல் சேவை சரியான தமிழ் ஆடியோவை உருவாக்கவில்லை. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.';
    }
    if (language === 'te') {
      return 'AI వాయిస్ సేవ సరైన తెలుగు ఆడియోను రూపొందించలేకపోయింది. దయచేసి మళ్లీ ప్రయత్నించండి.';
    }
    if (language === 'hi') {
      return 'AI वॉइस सेवा सही हिन्दी ऑडियो उत्पन्न नहीं कर सकी। कृपया फिर प्रयास करें।';
    }
    return `The AI voice service failed to generate valid ${info.name} audio. Please try again.`;
  }

  if (kind === 'no-previous') {
    if (language === 'ta') return 'மீண்டும் கேட்க முந்தைய விளக்கம் எதுவும் இல்லை.';
    if (language === 'te') return 'మళ్లీ వినడానికి మునుపటి వివరణ ఏదీ లేదు.';
    if (language === 'hi') return 'दोहराने के लिए कोई पिछला स्पष्टीकरण उपलब्ध नहीं है।';
    return 'No previous explanation is available to repeat yet.';
  }

  if (kind === 'empty-text') {
    if (language === 'ta') return 'உரக்கப் படிக்க உரை எதுவும் இல்லை.';
    if (language === 'te') return 'బిగ్గరగా చదవడానికి టెక్స్ట్ ఏదీ లేదు.';
    if (language === 'hi') return 'ज़ोर से पढ़ने के लिए कोई टेक्स्ट नहीं है।';
    return 'There is no explanation text to read aloud.';
  }

  const suffix = detail ? ` (${detail})` : '';
  if (language === 'ta') {
    return `தமிழ் (${info.bcp47}) குரல் இந்த உலாவியில் நிறுவப்படவில்லை மற்றும் AI குரல் வெளியீடு தோல்வியடைந்தது.${suffix}`;
  }
  if (language === 'te') {
    return `ఈ బ్రౌజర్‌లో తెలుగు (${info.bcp47}) వాయిస్ ఇన్‌స్టాల్ చేయబడలేదు మరియు AI వాయిస్ అవుట్‌పుట్ విఫలమైంది.${suffix}`;
  }
  if (language === 'hi') {
    return `इस ब्राउज़र में हिन्दी (${info.bcp47}) आवाज़ इंस्टॉल नहीं है और AI वॉइस आउटपुट विफल रहा।${suffix}`;
  }
  return `No ${info.name} (${info.bcp47}) voice is installed on this browser and AI speech synthesis did not succeed.${suffix}`;
}
