import {
  detectConversationalLanguageCue,
  findLanguageByQuery,
  getLanguageOption,
} from '../data/languages';
import { LESSONS } from '../data/lessons';
import {
  LanguageCode,
  Lesson,
  PageId,
  SubjectCategory,
  VoiceCommandAction,
} from '../types';
import { aiService } from './aiService';

export interface NavigationRouteDefinition {
  id: PageId;
  label: string;
  shortLabel: string;
  path: string;
}

export const NAVIGATION_ROUTES: Record<PageId, NavigationRouteDefinition> = {
  onboarding: { id: 'onboarding', label: 'Welcome', shortLabel: 'Welcome', path: '/welcome' },
  dashboard: { id: 'dashboard', label: 'Home', shortLabel: 'Home', path: '/home' },
  tutor: { id: 'tutor', label: 'AI Tutor', shortLabel: 'Tutor', path: '/tutor' },
  explore: { id: 'explore', label: 'Explore Learning', shortLabel: 'Explore', path: '/explore' },
  lesson: { id: 'lesson', label: 'Lesson', shortLabel: 'Lesson', path: '/lesson' },
  quiz: { id: 'quiz', label: 'Quizzes', shortLabel: 'Quiz', path: '/quiz' },
  progress: { id: 'progress', label: 'Learning Progress', shortLabel: 'Progress', path: '/progress' },
  settings: { id: 'settings', label: 'Settings', shortLabel: 'Settings', path: '/settings' },
  accessibility: {
    id: 'accessibility',
    label: 'Accessibility Mode',
    shortLabel: 'Access',
    path: '/accessibility',
  },
};

function detectLanguageInTranscript(text: string): LanguageCode | null {
  const found = findLanguageByQuery(text);
  return found ? found.code : null;
}

function detectSubject(text: string): SubjectCategory | null {
  if (text.includes('math') || text.includes('கணிதம்') || text.includes('गणित')) return 'Mathematics';
  if (text.includes('physics') || text.includes('இயற்பியல்') || text.includes('भौतिकी')) return 'Physics';
  if (text.includes('chemistry') || text.includes('வேதியியல்') || text.includes('रसायन')) return 'Chemistry';
  if (text.includes('biology') || text.includes('உயிரியல்') || text.includes('जीव विज्ञान')) return 'Biology';
  if (
    text.includes('computer') ||
    text.includes('python') ||
    text.includes('java') ||
    text.includes('coding') ||
    text.includes('programming') ||
    text.includes('கணினி') ||
    text.includes('कंप्यूटर')
  ) {
    return 'Computer Science';
  }
  if (text.includes('general knowledge') || text.includes('gk') || text.includes('பொது அறிவு')) {
    return 'General Knowledge';
  }
  if (text.includes('science') || text.includes('அறிவியல்') || text.includes('विज्ञान')) return 'Science';
  if (text.includes('open english') || text.includes('english subject')) return 'English';
  return null;
}

function languageLabel(code: LanguageCode): string {
  const info = getLanguageOption(code);
  return info.nativeLabel === info.name ? info.name : `${info.nativeLabel} (${info.name})`;
}

function findMatchingLesson(text: string, customLessons: Lesson[]): Lesson | null {
  const all = [...customLessons, ...LESSONS];
  for (const lesson of all) {
    const titleLower = lesson.title.toLowerCase();
    if (text.includes(titleLower)) return lesson;
    const taTitle = lesson.content.ta?.title?.toLowerCase();
    if (taTitle && text.includes(taTitle)) return lesson;
    const hiTitle = lesson.content.hi?.title?.toLowerCase();
    if (hiTitle && text.includes(hiTitle)) return lesson;
  }
  if (text.includes('newton') || text.includes('நியூட்டன்') || text.includes('न्यूटन')) {
    return LESSONS.find((l) => l.id === 'newtons-laws') ?? null;
  }
  if (text.includes('photosynthesis') || text.includes('ஒளிச்சேர்க்கை') || text.includes('प्रकाश संश्लेषण')) {
    return LESSONS.find((l) => l.id === 'photosynthesis') ?? null;
  }
  if (text.includes('algebra') || text.includes('இயற்கணிதம்') || text.includes('बीजगणित')) {
    return LESSONS.find((l) => l.id === 'basic-algebra') ?? null;
  }
  if (text.includes('fraction') || text.includes('பின்னம்') || text.includes('भिन्न')) {
    return LESSONS.find((l) => l.id === 'fractions') ?? null;
  }
  if (text.includes('human body') || text.includes('மனித உடல்') || text.includes('मानव शरीर')) {
    return LESSONS.find((l) => l.id === 'human-body') ?? null;
  }
  if (text.includes('cyber') || text.includes('internet safety')) {
    return LESSONS.find((l) => l.id === 'cybersecurity-basics') ?? null;
  }
  if (text.includes('artificial intelligence lesson') || text.includes('ai basics')) {
    return LESSONS.find((l) => l.id === 'ai-basics') ?? null;
  }
  return null;
}

/**
 * Normalize any VoiceCommandAction so missing/undefined fields (especially
 * confirmationText) can NEVER crash downstream consumers.
 */
export function normalizeVoiceAction(
  action: VoiceCommandAction | null | undefined,
  fallbackTranscript: string
): VoiceCommandAction {
  if (!action || typeof action !== 'object' || typeof action.type !== 'string') {
    return {
      type: 'ASK_TUTOR',
      targetPage: 'tutor',
      tutorPrompt: fallbackTranscript.trim(),
      confirmationText: 'Let me help you with that.',
    };
  }
  const safeConfirmation =
    typeof action.confirmationText === 'string' && action.confirmationText.trim()
      ? action.confirmationText.trim()
      : 'Done.';
  return {
    ...action,
    confirmationText: safeConfirmation,
  };
}

const BLIND_MODE_OFF_REGEX =
  /\b(disable|turn\s*off|switch\s*off|exit|stop|close|deactivate)\s+(?:the\s+)?(?:blind\s*mod[e]?|blind\s*mood|blint\s*mod[e]?|blnd\s*mod[e]?|accessibility(?:\s*mode)?|voice[\s-]*only(?:\s*mode)?)\b|\b(?:blind\s*mod[e]?|blind\s*mood|blint\s*mod[e]?|accessibility(?:\s*mode)?)\s+(?:off|off\s*pannu|bandh|vendam|stop)\b/i;

const BLIND_MODE_ON_REGEX =
  /\b(blind\s*mod[e]?|blind\s*mood|blint\s*mod[e]?|blnd\s*mod[e]?|visually\s*impaired|i\s*am\s*blind|i'?m\s*blind|im\s*blind|can'?t\s*see|cannot\s*see|voice[\s-]*only\s*mode|accessibility\s*mode|enable\s*accessibility|open\s*accessibility|turn\s*(?:on\s*)?accessibility|turn\s*accessibility\s*on|activate\s*accessibility|switch\s*to\s*accessibility|kannu\s*theriyadhu|kannu\s*theriyala|voice\s*moolama|voice\s*la\s*operate)\b|அணுகல் பயன்முறை|सुलभता मोड|கண்ணு தெரியாது/i;

/**
 * Fast, safe deterministic parser for clearly recognized voice & chat commands
 * across English, Tamil, Hindi, and Thanglish (including phonetic typos like
 * "Turn blind mood on", "Enable blint mode", "Blind mode on pannu").
 * Returns null when conversational AI Tutor or semantic intent classification
 * should handle the utterance.
 */
export function parseDeterministicVoiceCommand(
  rawTranscript: string,
  currentPage: PageId,
  customLessons: Lesson[] = []
): VoiceCommandAction | null {
  const text = rawTranscript.trim().toLowerCase().replace(/[?.!,।]/g, '').trim();
  if (!text) return null;

  // 1. Audio Playback Controls (Stop / Pause / Resume / Repeat — highest priority anywhere)
  if (
    text === 'stop' ||
    text === 'niruthu' ||
    text === 'nirutthu' ||
    text.includes('stop speaking') ||
    text.includes('stop talking') ||
    text.includes('stop reading') ||
    text.includes('stop audio') ||
    text.includes('be quiet') ||
    text.includes('pesa vendam') ||
    text.includes('pesradha niruthu') ||
    text.includes('pesradha nirutthu') ||
    text.includes('நிறுத்து') ||
    text.includes('பேசுவதை நிறுத்து') ||
    text.includes('बोलना बंद करो') ||
    text.includes('रुक जाओ')
  ) {
    return {
      type: 'STOP_SPEAKING',
      confirmationText: 'Stopped speaking.',
    };
  }

  if (
    text === 'pause' ||
    text.includes('pause speaking') ||
    text.includes('pause reading') ||
    text.includes('pause audio') ||
    text.includes('இடைநிறுத்து') ||
    text.includes('थोड़ी देर रुको') ||
    text.includes('पॉज़')
  ) {
    return {
      type: 'PAUSE_SPEAKING',
      confirmationText: 'Paused playback.',
    };
  }

  if (
    text === 'resume' ||
    text.includes('resume speaking') ||
    text.includes('resume reading') ||
    text.includes('continue speaking') ||
    text.includes('தொடர்ந்து படி') ||
    text.includes('जारी रखो')
  ) {
    return {
      type: 'RESUME_SPEAKING',
      confirmationText: 'Resumed playback.',
    };
  }

  if (
    text === 'repeat' ||
    text.includes('repeat last audio') ||
    text.includes('repeat audio') ||
    text.includes('repeat what you just said') ||
    text.includes('repeat what you said') ||
    text.includes('repeat that') ||
    text.includes('repeat the explanation') ||
    text.includes('repeat explanation') ||
    text.includes('repeat the question') ||
    text.includes('repeat question') ||
    text.includes('say that again') ||
    text.includes('thirumba sollu') ||
    text.includes('marupadiyum sollu') ||
    text.includes('innoru thadava sollu') ||
    text.includes('மீண்டும் சொல்') ||
    text.includes('மீண்டும் விளக்கு') ||
    text.includes('फिर से बताओ') ||
    text.includes('दोबारा बताओ')
  ) {
    if (currentPage === 'quiz') {
      return {
        type: 'QUIZ_ACTION',
        quizAction: 'repeat-question',
        confirmationText: 'Repeating the quiz question.',
      };
    }
    return {
      type: 'REPEAT_EXPLANATION',
      confirmationText: 'Repeating what I just said.',
    };
  }

  // 1a. Blind Mode / Accessibility Mode (highest semantic priority — handles typos, Tamil, Hindi & Thanglish)
  if (BLIND_MODE_OFF_REGEX.test(rawTranscript)) {
    return {
      type: 'TOGGLE_ACCESSIBILITY',
      accessibilityEnabled: false,
      targetPage: 'dashboard',
      confirmationText: 'Blind Mode and Accessibility Mode disabled.',
    };
  }
  if (BLIND_MODE_ON_REGEX.test(rawTranscript)) {
    return {
      type: 'TOGGLE_ACCESSIBILITY',
      accessibilityEnabled: true,
      targetPage: 'accessibility',
      confirmationText:
        'Blind Mode and Accessibility Mode are now enabled. Voice guidance is active — say "Read this page aloud" or "Help me navigate" anytime.',
    };
  }

  // 1b. Destructive safety guard (never auto-wipe user history via voice without Settings confirmation)
  if (
    text.includes('clear my history') ||
    text.includes('delete my progress') ||
    text.includes('reset my progress') ||
    text.includes('erase my data')
  ) {
    return {
      type: 'CLARIFY',
      confirmationText:
        'For your safety, resetting learning progress requires confirmation inside Settings. Say "Open Settings" to review your data options.',
    };
  }

  // 1b-2. Sign out / Log out command
  if (
    text === 'sign out' ||
    text === 'log out' ||
    text === 'logout' ||
    text === 'signout' ||
    text.includes('sign me out') ||
    text.includes('log me out') ||
    text.includes('sign out pannu') ||
    text.includes('logout pannu')
  ) {
    return {
      type: 'SIGN_OUT',
      confirmationText: 'Signing you out safely.',
    };
  }

  // 1c. Global Help / Page Options, Read This Page, and Spoken Progress Summary
  if (
    text === 'help' ||
    text === 'help me' ||
    text.includes('help me navigate') ||
    text.includes('help me use this') ||
    text.includes('voice commands') ||
    text.includes('what can i say') ||
    text.includes('what options are here') ||
    text.includes('what can i do here') ||
    text.includes('what is on this page') ||
    text.includes('inga enna options iruku') ||
    text.includes('enna options iruku') ||
    text.includes('options enna iruku') ||
    text.includes('உதவி') ||
    text.includes('मदद')
  ) {
    return {
      type: 'HELP',
      confirmationText: 'Reading available options and voice commands for this page.',
    };
  }

  if (
    text.includes('read this page') ||
    text.includes('read the page') ||
    text.includes('read page') ||
    text.includes('read screen') ||
    text.includes('read this screen') ||
    text.includes('screen la irukradha read pannu') ||
    text.includes('enaku screen read panni sollu') ||
    text.includes('page read pannu') ||
    text.includes('screen read pannu') ||
    text === 'read aloud' ||
    text.includes('read this aloud') ||
    text.includes('இந்த பக்கத்தை படி') ||
    text.includes('यह पेज पढ़ो') ||
    text.includes('इस पेज को पढ़ो')
  ) {
    return {
      type: 'READ_PAGE',
      confirmationText: 'Reading this page aloud.',
    };
  }

  if (
    text.includes('how am i doing') ||
    text.includes('what is my streak') ||
    text.includes('my streak') ||
    text.includes('how many lessons') ||
    text.includes('read my progress') ||
    text.includes('progress summary') ||
    text.includes('summarize my progress') ||
    text.includes('enoda progress') ||
    text.includes('ennoda progress') ||
    text.includes('progress sollu') ||
    text.includes('என் முன்னேற்றம்') ||
    text.includes('मेरी प्रगति बताओ')
  ) {
    return {
      type: 'PROGRESS_SUMMARY',
      confirmationText: 'Reading your learning progress summary.',
    };
  }

  // 2. Quiz-specific voice commands when on the Quiz page
  if (currentPage === 'quiz') {
    const optionAMatch =
      /\b(option a|select a|choose a|answer a|first answer|first option|first choice|select the first|choose the first)\b|^a$|விருப்பம் அ|விருப்பம் a|முதல் பதில்|विकल्प ए|विकल्प a|ऑप्शन ए|पहला उत्तर|पहला विकल्प/i.test(
        text
      );
    const optionBMatch =
      /\b(option b|select b|choose b|answer b|second answer|second option|second choice|select the second|choose the second)\b|^b$|விருப்பம் ஆ|விருப்பம் b|இரண்டாவது பதில்|विकल्प बी|विकल्प b|ऑप्शन बी|दूसरा उत्तर|दूसरा विकल्प/i.test(
        text
      );
    const optionCMatch =
      /\b(option c|select c|choose c|answer c|third answer|third option|third choice|select the third|choose the third)\b|^c$|விருப்பம் இ|விருப்பம் c|மூன்றாவது பதில்|विकल्प सी|विकल्प c|ऑप्शन सी|तीसरा उत्तर|तीसरा विकल्प/i.test(
        text
      );
    const optionDMatch =
      /\b(option d|select d|choose d|answer d|fourth answer|fourth option|fourth choice|select the fourth|choose the fourth)\b|^d$|விருப்பம் ஈ|விருப்பம் d|நான்காவது பதில்|विकल्प डी|विकल्प d|ऑप्शन डी|चौथा उत्तर|चौथा विकल्प/i.test(
        text
      );

    const matchCount = [optionAMatch, optionBMatch, optionCMatch, optionDMatch].filter(Boolean).length;
    if (matchCount > 1) {
      return {
        type: 'CLARIFY',
        confirmationText: 'Please say just one choice clearly, such as "Option A" or "Option B".',
      };
    }
    if (optionAMatch) return { type: 'QUIZ_ACTION', quizAction: 'select-A', confirmationText: 'Selected Option A.' };
    if (optionBMatch) return { type: 'QUIZ_ACTION', quizAction: 'select-B', confirmationText: 'Selected Option B.' };
    if (optionCMatch) return { type: 'QUIZ_ACTION', quizAction: 'select-C', confirmationText: 'Selected Option C.' };
    if (optionDMatch) return { type: 'QUIZ_ACTION', quizAction: 'select-D', confirmationText: 'Selected Option D.' };

    if (
      text.includes('submit') ||
      text.includes('check answer') ||
      text.includes('சமர்ப்பி') ||
      text.includes('பதிலைச் சரிபார்') ||
      text.includes('जमा करो') ||
      text.includes('उत्तर जांचो')
    ) {
      return { type: 'QUIZ_ACTION', quizAction: 'submit', confirmationText: 'Submitting your answer.' };
    }
    if (
      text.includes('next question') ||
      text === 'next' ||
      text.includes('adutha question') ||
      text.includes('அடுத்த கேள்வி') ||
      text.includes('अगला सवाल') ||
      text.includes('अगला प्रश्न')
    ) {
      return { type: 'QUIZ_ACTION', quizAction: 'next', confirmationText: 'Moving to the next question.' };
    }
    if (
      text.includes('previous question') ||
      text.includes('முந்தைய கேள்வி') ||
      text.includes('पिछला सवाल') ||
      text.includes('पिछला प्रश्न')
    ) {
      return { type: 'QUIZ_ACTION', quizAction: 'previous', confirmationText: 'Showing the previous question.' };
    }
    if (
      text.includes('read the question') ||
      text.includes('read question') ||
      text.includes('கேள்வியைப் படி') ||
      text.includes('सवाल पढ़ो') ||
      text.includes('प्रश्न पढ़ो')
    ) {
      return { type: 'QUIZ_ACTION', quizAction: 'read-question', confirmationText: 'Reading the current question aloud.' };
    }
    if (
      text.includes('review my mistakes') ||
      text.includes('review mistakes') ||
      text.includes('wrong answers') ||
      text.includes('missed questions') ||
      text.includes('தவறுகளைக் காட்டு') ||
      text.includes('गलतियां दिखाओ') ||
      text.includes('गलतियाँ दिखाओ')
    ) {
      return { type: 'QUIZ_ACTION', quizAction: 'review-mistakes', confirmationText: 'Reviewing your missed questions.' };
    }
    if (
      text.includes('retry quiz') ||
      text.includes('restart quiz') ||
      text.includes('மீண்டும் முயற்சி') ||
      text.includes('फिर से शुरू')
    ) {
      return { type: 'QUIZ_ACTION', quizAction: 'retry', confirmationText: 'Restarting the quiz.' };
    }
    if (
      text.includes('show my score') ||
      text.includes('my score') ||
      text.includes('மதிப்பெண்') ||
      text.includes('मेरा स्कोर')
    ) {
      return { type: 'QUIZ_ACTION', quizAction: 'show-score', confirmationText: 'Checking your current quiz score.' };
    }
    if (
      text.includes('stop quiz') ||
      text.includes('exit quiz') ||
      text.includes('வினாடி வினா வெளியேறு') ||
      text.includes('क्विज़ बंद')
    ) {
      return { type: 'QUIZ_ACTION', quizAction: 'exit', confirmationText: 'Exiting the quiz.' };
    }
  }

  // 3. Settings Voice Controls (Speech Speed, Text Size, Voice Output)
  if (
    text.includes('increase speech speed') ||
    text.includes('speak faster') ||
    text.includes('fast ah pesu') ||
    text.includes('konjam fast') ||
    text === 'faster' ||
    text.includes('வேகமாகப் பேசு') ||
    text.includes('तेज़ बोलो')
  ) {
    return {
      type: 'ADJUST_SPEECH_SPEED',
      speedDelta: 0.25,
      confirmationText: 'Increased speech speed.',
    };
  }
  if (
    text.includes('decrease speech speed') ||
    text.includes('speak slower') ||
    text.includes('speak slowly') ||
    text.includes('konjam slow') ||
    text.includes('slow ah pesu') ||
    text.includes('slowly pesu') ||
    text === 'slower' ||
    text.includes('மெதுவாகப் பேசு') ||
    text.includes('धीरे बोलो')
  ) {
    return {
      type: 'ADJUST_SPEECH_SPEED',
      speedDelta: -0.25,
      confirmationText: 'Decreased speech speed so I speak more slowly.',
    };
  }

  if (
    text.includes('increase text size') ||
    text.includes('make the text bigger') ||
    text.includes('make text bigger') ||
    text.includes('make font bigger') ||
    text.includes('larger text') ||
    text.includes('bigger text') ||
    text.includes('large text on') ||
    text.includes('text perusa') ||
    text.includes('font perusa') ||
    text.includes('எழுத்தை பெரிதாக்கு') ||
    text.includes('टेक्स्ट बड़ा करो')
  ) {
    return {
      type: 'TOGGLE_TEXT_SIZE',
      largeTextEnabled: true,
      confirmationText: 'Increased text size for easier reading.',
    };
  }
  if (
    text.includes('decrease text size') ||
    text.includes('make the text smaller') ||
    text.includes('make text smaller') ||
    text.includes('smaller text') ||
    text.includes('normal text size') ||
    text.includes('large text off') ||
    text.includes('text chinnadha') ||
    text.includes('எழுத்தை சிறிதாக்கு') ||
    text.includes('टेक्स्ट छोटा करो')
  ) {
    return {
      type: 'TOGGLE_TEXT_SIZE',
      largeTextEnabled: false,
      confirmationText: 'Restored standard text size.',
    };
  }

  if (
    text.includes('turn off voice output') ||
    text.includes('disable voice output') ||
    text.includes('mute voice') ||
    text.includes('குரல் வெளியீட்டை நிறுத்து') ||
    text.includes('आवाज़ बंद करो')
  ) {
    return {
      type: 'TOGGLE_VOICE_OUTPUT',
      voiceOutputEnabled: false,
      confirmationText: 'Turned off automatic voice output.',
    };
  }
  if (
    text.includes('turn on voice output') ||
    text.includes('enable voice output') ||
    text.includes('unmute voice') ||
    text.includes('குரல் வெளியீட்டை இயக்கு') ||
    text.includes('आवाज़ चालू करो')
  ) {
    return {
      type: 'TOGGLE_VOICE_OUTPUT',
      voiceOutputEnabled: true,
      confirmationText: 'Turned on automatic voice output.',
    };
  }

  // 4. Back & Lesson Stepping
  if (
    text === 'go back' ||
    text === 'back' ||
    text === 'back po' ||
    text.includes('pinnaadi po') ||
    text.includes('previous page') ||
    text.includes('last page') ||
    text.includes('பின்னால் செல்') ||
    text.includes('पीछे जाओ')
  ) {
    return { type: 'GO_BACK', confirmationText: 'Going back to the previous screen.' };
  }
  if (
    text.includes('next lesson') ||
    text.includes('adutha lesson') ||
    text.includes('adutha paadam') ||
    text.includes('அடுத்த பாடம்') ||
    text.includes('अगला पाठ')
  ) {
    return { type: 'NEXT_LESSON', confirmationText: 'Opening the next lesson.' };
  }
  if (
    text.includes('previous lesson') ||
    text.includes('mundaiya lesson') ||
    text.includes('munnaadi lesson') ||
    text.includes('முந்தைய பாடம்') ||
    text.includes('पिछला पाठ')
  ) {
    return { type: 'PREVIOUS_LESSON', confirmationText: 'Opening the previous lesson.' };
  }

  // 5. Lesson-specific actions ONLY when currently on the Lesson page
  if (currentPage === 'lesson') {
    if (
      text.includes('read the lesson') ||
      text.includes('explain this topic') ||
      text === 'listen' ||
      text.includes('பாடத்தைப் படி') ||
      text.includes('இதைப் படி') ||
      text.includes('पाठ पढ़ो')
    ) {
      return { type: 'LESSON_ACTION', lessonAction: 'read-aloud', confirmationText: 'Reading this lesson aloud.' };
    }
    if (
      text.includes('summarize') ||
      text.includes('summary') ||
      text.includes('சுருக்கம்') ||
      text.includes('सारांश')
    ) {
      return { type: 'LESSON_ACTION', lessonAction: 'summarize', confirmationText: 'Summarizing this lesson.' };
    }
    if (
      text.includes('explain differently') ||
      text.includes('different way') ||
      text.includes('வேறு விதமாக') ||
      text.includes('अलग तरीके से')
    ) {
      return { type: 'LESSON_ACTION', lessonAction: 'explain-differently', confirmationText: 'Explaining this concept differently.' };
    }
    if (
      text.includes('simple language') ||
      text.includes('simple words') ||
      text.includes('simplify') ||
      text.includes('make it easier') ||
      text.includes('make it simpler') ||
      text.includes('எளிமையாக') ||
      text.includes('आसान भाषा') ||
      text.includes('सरल शब्दों')
    ) {
      return { type: 'LESSON_ACTION', lessonAction: 'simplify', confirmationText: 'Simplifying this explanation.' };
    }
    if (
      text.includes('another example') ||
      text.includes('give examples') ||
      text.includes('more examples') ||
      text.includes('give an example') ||
      text.includes('give me an example') ||
      text.includes('உதாரணம்') ||
      text.includes('उदाहरण')
    ) {
      return { type: 'LESSON_ACTION', lessonAction: 'more-examples', confirmationText: 'Generating everyday examples.' };
    }
    if (
      text.includes('ask a doubt') ||
      text.includes('have a doubt') ||
      text.includes('சந்தேகம் கேட்க') ||
      text.includes('सवाल पूछना है')
    ) {
      return { type: 'LESSON_ACTION', lessonAction: 'ask-doubt', confirmationText: 'Opening AI Tutor for your doubt.' };
    }
    if (
      text.includes('mark complete') ||
      text.includes('mark lesson complete') ||
      text.includes('complete this lesson') ||
      text.includes('பாடம் முடிந்தது') ||
      text.includes('पाठ पूरा हुआ')
    ) {
      return { type: 'LESSON_ACTION', lessonAction: 'mark-complete', confirmationText: 'Marking this lesson as completed.' };
    }
  }

  // 6. Language Switching (All 32 Languages + Unsupported Language Check + Language Picker)
  const langCue = detectConversationalLanguageCue(rawTranscript);

  if (
    text === 'change language' ||
    text === 'switch language' ||
    text === 'open language selector' ||
    text === 'open languages' ||
    text === 'choose language' ||
    text === 'select language'
  ) {
    return {
      type: 'OPEN_LANGUAGE_PICKER',
      confirmationText: 'Opening the language selector with 32 supported languages.',
    };
  }

  if (langCue.explicitSwitchTo && !langCue.isTranslationRequest && !langCue.targetLearningLanguage) {
    return {
      type: 'SET_LANGUAGE',
      language: langCue.explicitSwitchTo,
      confirmationText: `Switched language to ${languageLabel(langCue.explicitSwitchTo)}.`,
    };
  }

  // Catch explicit requests for an unsupported language (e.g. "change language to Klingon")
  // Never falsely flag "tanglish" / "thanglish" as unsupported!
  const unsupportedMatch = text.match(
    /(?:change(?:\s+my)?\s+language\s+to|switch(?:\s+language)?\s+to|set\s+language\s+to)\s+([a-z\u0900-\u0d7f\u0600-\u06ff]+)$/i
  );
  if (
    unsupportedMatch &&
    !detectLanguageInTranscript(unsupportedMatch[1]) &&
    !/^(tanglish|thanglish|hinglish)$/i.test(unsupportedMatch[1])
  ) {
    const requested = unsupportedMatch[1];
    return {
      type: 'CLARIFY',
      requestedUnsupportedLanguage: requested,
      confirmationText: `${requested} is not currently supported. Speak2Learn supports 32 Indian and international languages plus Thanglish, including English, Hindi, Tamil, Telugu, Malayalam, Kannada, Bengali, Marathi, Gujarati, Punjabi, Urdu, Spanish, French, Arabic, and more.`,
    };
  }

  // Negation / refusal guard: statements like "I don't want to complete 12 Physics lessons",
  // "I won't do the Newton lesson", or "I don't want to take a quiz today" are casual
  // conversational preferences — NEVER hijack them as app navigation or quiz commands!
  const isNegatedStudyStatement =
    /\b(don'?t|do\s+not|won'?t|will\s+not|cannot|can'?t|not\s+going\s+to|not\s+want|never|hate|tired\s+of|bored\s+of|refuse|no\s+lessons?|not\s+in\s+the\s+mood)\b/i.test(
      text
    );

  // 7. Start Quiz / Contextual Quiz ("Quiz me on what we just learned", "Now give me a quiz", "Quiz start pannu")
  const contextualQuizMatch =
    !isNegatedStudyStatement &&
    (text.includes('quiz me on what we') ||
      text.includes('quiz on what we') ||
      text.includes('test me on what we') ||
      text.includes('quiz me on this') ||
      text.includes('quiz me on that') ||
      text.includes('now give me a quiz') ||
      text.includes('give me a quiz') ||
      text === 'quiz me' ||
      text === 'test me');

  if (contextualQuizMatch) {
    return {
      type: 'START_QUIZ',
      targetPage: 'quiz',
      topic: '__CONTEXT__',
      confirmationText: 'Starting a quiz based on what we just learned.',
    };
  }

  const topicQuizMatch = !isNegatedStudyStatement
    ? text.match(
        /(?:start\s+(?:a\s+)?quiz|take\s+(?:a\s+)?quiz|quiz\s+me|give\s+me\s+(?:a\s+)?quiz)\s+(?:on|about)\s+(.+)$/i
      )
    : null;
  if (topicQuizMatch && topicQuizMatch[1] && topicQuizMatch[1].trim().length > 1) {
    const quizTopic = topicQuizMatch[1].trim();
    return {
      type: 'START_QUIZ',
      targetPage: 'quiz',
      topic: quizTopic,
      subject: detectSubject(quizTopic) ?? undefined,
      confirmationText: `Creating a quiz on ${quizTopic}.`,
    };
  }

  if (
    !isNegatedStudyStatement &&
    (text.includes('start quiz') ||
      text.includes('start a quiz') ||
      text.includes('take a quiz') ||
      text.includes('open quiz') ||
      text.includes('quiz start pannu') ||
      text.includes('quiz podu') ||
      text.includes('quiz open pannu') ||
      text.includes('ask me questions') ||
      text.includes('வினாடி வினா') ||
      text.includes('क्विज़ शुरू') ||
      text.includes('क्विज शुरू') ||
      text.includes('क्विज़ खोलो'))
  ) {
    return {
      type: 'START_QUIZ',
      targetPage: 'quiz',
      confirmationText: 'Opening the quiz workspace.',
    };
  }

  // 8. Explicit Lesson Open / Explicit Lesson Generation
  // NOTE: Natural conversational prompts like "Teach me Python", "Explain AI in simple words",
  // "Enaku Python kathukudu", "Variables na enna?" are intentionally NOT hijacked here —
  // they flow naturally to the conversational AI Tutor!
  const matchedLesson = findMatchingLesson(text, customLessons);
  if (
    !isNegatedStudyStatement &&
    matchedLesson &&
    (text.startsWith('open ') || text.includes('open the ') || text.includes('lesson'))
  ) {
    return {
      type: 'OPEN_LESSON',
      lessonId: matchedLesson.id,
      language: detectLanguageInTranscript(text) ?? undefined,
      confirmationText: `Opening ${matchedLesson.title}.`,
    };
  }

  const explicitCreateLessonMatch = text.match(
    /^(?:create|generate|make|build)\s+(?:a\s+)?lesson\s+(?:on|about)\s+(.+)$/i
  );
  if (explicitCreateLessonMatch && explicitCreateLessonMatch[1] && explicitCreateLessonMatch[1].length > 2) {
    const rawTopic = explicitCreateLessonMatch[1]
      .replace(/\b(in tamil|in hindi|in english|please)\b/gi, '')
      .trim();
    if (rawTopic) {
      return {
        type: 'GENERATE_LESSON',
        topic: rawTopic,
        subject: detectSubject(rawTopic) ?? 'Science',
        language: detectLanguageInTranscript(text) ?? undefined,
        confirmationText: `Creating a structured lesson on ${rawTopic}.`,
      };
    }
  }

  // 9. Search topic
  const searchMatch = text.match(/^search(?:\s+for)?\s+(.+)$/i);
  if (searchMatch && searchMatch[1]) {
    return {
      type: 'SEARCH_TOPIC',
      targetPage: 'explore',
      topic: searchMatch[1].trim(),
      confirmationText: `Searching lessons for ${searchMatch[1].trim()}.`,
    };
  }

  // 10. Subject navigation ("Open Biology", "Open Physics")
  const matchedSubject = detectSubject(text);
  if (
    !isNegatedStudyStatement &&
    matchedSubject &&
    (text.startsWith('open ') ||
      text.startsWith('show ') ||
      text.startsWith('browse ') ||
      text.includes('lessons') ||
      text.includes('திற') ||
      text.includes('खोलो'))
  ) {
    return {
      type: 'NAVIGATE',
      targetPage: 'explore',
      subject: matchedSubject,
      confirmationText: `Opening ${matchedSubject} lessons.`,
    };
  }

  // 11. Standard Navigation destinations
  if (
    text.includes('show my progress') ||
    text.includes('open progress') ||
    text.includes('my progress') ||
    text.includes('progress kaatu') ||
    text === 'progress' ||
    text.includes('முன்னேற்றம்') ||
    text.includes('प्रगति')
  ) {
    return { type: 'NAVIGATE', targetPage: 'progress', confirmationText: 'Opening Learning Progress.' };
  }
  if (
    text.includes('open my profile') ||
    text.includes('open profile') ||
    text.includes('my profile') ||
    text.includes('profile open pannu') ||
    text.includes('open setting') ||
    text.includes('go to setting') ||
    text.includes('settings open pannu') ||
    text === 'settings' ||
    text === 'profile' ||
    text.includes('அமைப்பு') ||
    text.includes('सेटिंग')
  ) {
    return {
      type: 'NAVIGATE',
      targetPage: 'settings',
      confirmationText: 'Opening your Profile & Settings.',
    };
  }
  if (
    text.includes('open ai tutor') ||
    text.includes('open tutor') ||
    text.includes('go to tutor') ||
    text === 'ai tutor' ||
    text === 'tutor' ||
    text.includes('ai ஆசிரியர்') ||
    text.includes('ai शिक्षक') ||
    text.includes('एआई शिक्षक')
  ) {
    return { type: 'NAVIGATE', targetPage: 'tutor', confirmationText: 'Opening AI Tutor.' };
  }
  if (
    text.includes('open lessons') ||
    text.includes('open my lessons') ||
    text.includes('go to lessons') ||
    text.includes('show lessons') ||
    text.includes('lessons open pannu') ||
    text.includes('lessons ku po') ||
    text.includes('open learning') ||
    text.includes('open subjects') ||
    text === 'my lessons' ||
    text === 'lessons' ||
    text === 'explore' ||
    text.includes('open explore') ||
    text.includes('go to explore') ||
    text.includes('library') ||
    text.includes('பாடங்கள்') ||
    text.includes('विषय खोलो') ||
    text.includes('पाठ खोजें')
  ) {
    return { type: 'NAVIGATE', targetPage: 'explore', confirmationText: 'Opening Lessons Library.' };
  }
  if (
    text.includes('start learning') ||
    text.includes('continue learning') ||
    text.includes('கற்றலைத் தொடர்') ||
    text.includes('पढ़ाई जारी रखो')
  ) {
    return { type: 'NAVIGATE', targetPage: 'lesson', confirmationText: 'Continuing your lesson.' };
  }
  if (
    text.includes('open home') ||
    text.includes('go to home') ||
    text.includes('go to the home') ||
    text.includes('go home') ||
    text.includes('home page') ||
    text.includes('home ku po') ||
    text.includes('return home') ||
    text.includes('return to home') ||
    text.includes('go to dashboard') ||
    text.includes('open dashboard') ||
    text === 'home' ||
    text === 'dashboard' ||
    text.includes('முகப்பு') ||
    text.includes('होम') ||
    text.includes('डैशबोर्ड')
  ) {
    return { type: 'NAVIGATE', targetPage: 'dashboard', confirmationText: 'Going to the Home page.' };
  }

  return null;
}

/**
 * Checks whether a chat or voice utterance inside AI Tutor is an explicit
 * app-control action (Blind Mode, navigation, audio playback, quiz launch,
 * text size, speech speed, read page, help) vs. a conversational message.
 * Note: Conversational language switches like "Let's speak in Tamil" or
 * "English la pesu" return null here so AI Tutor switches the language AND
 * replies naturally in the new language in one turn!
 */
export function detectAppActionInMessage(
  rawText: string,
  currentPage: PageId,
  customLessons: Lesson[] = []
): VoiceCommandAction | null {
  const parsed = parseDeterministicVoiceCommand(rawText, currentPage, customLessons);
  if (!parsed) return null;

  // Inside chat, execute explicit app-wide language-change commands in ANY supported
  // language immediately (e.g., "Change language to English", "மொழியை ஆங்கிலத்திற்கு மாற்று",
  // "भाषा अंग्रेजी में बदलो"), while letting casual switches ("Let's speak in Tamil",
  // "English la pesu") flow to /api/ai/tutor so the assistant switches the global app
  // language AND replies warmly in the new language in one turn.
  if (parsed.type === 'SET_LANGUAGE') {
    const cue = detectConversationalLanguageCue(rawText);
    if (!cue.isHardLanguageSwitch) {
      return null;
    }
  }

  // Never intercept CLARIFY for conversational messages unless explicitly unsupported
  if (parsed.type === 'ASK_TUTOR') return null;

  return normalizeVoiceAction(parsed, rawText);
}

/**
 * Lightweight heuristic: returns true only when an utterance looks like it
 * might be a misspelled or novel app-control command (Blind Mode, navigation,
 * screen reading, quiz start, audio control) so we only call /api/ai/intent
 * when genuinely needed and NEVER add extra latency to normal conversation.
 */
export function looksLikePotentialAppCommand(rawText: string): boolean {
  const lower = rawText.toLowerCase();
  return /\b(blind|blint|blnd|blind\s*mood|accessib|kannu\s*theri|voice\s*moolama|screen\s*read|read\s*(?:this|the)?\s*page|navigate|quiz\s*me|start\s*(?:a\s+)?quiz|sign\s*out|log\s*out|logout|open\s+(?:the\s+)?(?:home|lesson|lessons|quiz|progress|profile|setting|tutor|explore)|go\s+to\s+(?:the\s+)?(?:home|lesson|lessons|quiz|progress|profile|setting)|voice\s*only|text\s*bigger|text\s*smaller)\b/i.test(
    lower
  );
}

/**
 * Full hybrid resolver: fast deterministic match first, direct ASK_TUTOR routing
 * for all normal conversational questions (ZERO extra intent API round-trip!),
 * and Gemini semantic intent classification ONLY for novel/misspelled app-control
 * phrases (e.g. phonetic Blind Mode or navigation requests).
 */
export async function resolveVoiceIntent(params: {
  transcript: string;
  currentPage: PageId;
  language: LanguageCode;
  customLessons: Lesson[];
  recentContext?: string;
  signal?: AbortSignal;
}): Promise<VoiceCommandAction> {
  const deterministic = parseDeterministicVoiceCommand(
    params.transcript,
    params.currentPage,
    params.customLessons
  );
  if (deterministic) return normalizeVoiceAction(deterministic, params.transcript);

  // Route ALL normal conversational utterances ("Hi", "How are you?", "Can you teach me Hindi?",
  // "Explain Python", "Tell me a joke", "எப்படி இருக்க?", "Enaku Python kathukudu", etc.)
  // directly to the conversational AI Tutor with ZERO /api/ai/intent round-trip!
  if (!looksLikePotentialAppCommand(params.transcript)) {
    return {
      type: 'ASK_TUTOR',
      targetPage: 'tutor',
      tutorPrompt: params.transcript.trim(),
      confirmationText: 'Asking your AI Tutor.',
    };
  }

  // Use Gemini semantic intent router ONLY for novel/misspelled app-control commands
  try {
    const titles = [...params.customLessons, ...LESSONS].map((l) => l.title);
    const aiIntent = await aiService.interpretIntent({
      transcript: params.transcript,
      currentPage: params.currentPage,
      language: params.language,
      availableLessonTitles: titles,
      recentContext: params.recentContext,
      signal: params.signal,
    });
    return normalizeVoiceAction(aiIntent, params.transcript);
  } catch {
    // Graceful non-destructive fallback: send to AI Tutor as a conversational prompt
    return {
      type: 'ASK_TUTOR',
      targetPage: 'tutor',
      tutorPrompt: params.transcript.trim(),
      confirmationText: 'Let me help you with that.',
    };
  }
}
