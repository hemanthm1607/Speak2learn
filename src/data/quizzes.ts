import { Quiz } from '../types';

/**
 * Starter practice quizzes available offline / before generating custom AI quizzes.
 * The Quiz page dynamically generates fresh Gemini AI quizzes on any topic, subject,
 * difficulty, and language (English, Tamil, Hindi) as its primary flow.
 */
export const STARTER_QUIZZES: Quiz[] = [
  {
    id: 'quiz-newtons-laws',
    title: "Newton's Laws of Motion",
    subject: 'Physics',
    topic: "Newton's Laws of Motion",
    difficulty: 'Beginner',
    lessonId: 'newtons-laws',
    language: 'en',
    estimatedMinutes: 5,
    questions: [
      {
        id: 'nl-q1',
        prompt:
          'When a city bus brakes suddenly, standing passengers lean forward. Which of Newton’s laws explains this?',
        options: [
          { label: 'A', text: 'First Law — Inertia of motion' },
          { label: 'B', text: 'Second Law — Force equals mass times acceleration' },
          { label: 'C', text: 'Third Law — Action and reaction' },
          { label: 'D', text: 'Law of Universal Gravitation' },
        ],
        correctLabel: 'A',
        explanation:
          'Your feet stop with the bus floor due to friction, while your upper body tends to keep moving forward because of inertia (Newton’s First Law).',
        voiceHint: 'Say "Option A"',
      },
      {
        id: 'nl-q2',
        prompt:
          'Why does a cricket fielder pull their hands backward while catching a fast-moving leather ball?',
        options: [
          { label: 'A', text: 'To increase the mass of the ball' },
          { label: 'B', text: 'To increase stopping time and reduce impact force' },
          { label: 'C', text: 'To make the ball bounce higher' },
          { label: 'D', text: 'To remove gravity from the catch' },
        ],
        correctLabel: 'B',
        explanation:
          'By Newton’s Second Law, increasing the time taken to bring the ball’s momentum to zero decreases the force felt on the palms.',
        voiceHint: 'Say "Option B"',
      },
      {
        id: 'nl-q3',
        prompt:
          'An ISRO rocket pushes hot exhaust gases downward at high speed, and the rocket rises upward. Which law is demonstrated?',
        options: [
          { label: 'A', text: 'First Law of Motion' },
          { label: 'B', text: 'Law of Conservation of Charge' },
          { label: 'C', text: 'Third Law — Equal and opposite reaction' },
          { label: 'D', text: 'Archimedes’ Principle' },
        ],
        correctLabel: 'C',
        explanation:
          'Downward thrust of gases is the action force, and the upward lift on the rocket is the equal and opposite reaction force.',
        voiceHint: 'Say "Option C"',
      },
      {
        id: 'nl-q4',
        prompt:
          'If a force of 20 N pushes a cart of mass 4 kg on a smooth floor, what is its acceleration?',
        options: [
          { label: 'A', text: '80 m/s²' },
          { label: 'B', text: '16 m/s²' },
          { label: 'C', text: '5 m/s²' },
          { label: 'D', text: '0.2 m/s²' },
        ],
        correctLabel: 'C',
        explanation: 'Using F = m × a, acceleration a = 20 N / 4 kg = 5 m/s².',
        voiceHint: 'Say "Option C"',
      },
    ],
  },
  {
    id: 'quiz-photosynthesis',
    title: 'Photosynthesis Essentials',
    subject: 'Biology',
    topic: 'Photosynthesis',
    difficulty: 'Beginner',
    lessonId: 'photosynthesis',
    language: 'en',
    estimatedMinutes: 5,
    questions: [
      {
        id: 'ph-q1',
        prompt: 'Which green pigment inside plant leaves traps energy from sunlight?',
        options: [
          { label: 'A', text: 'Hemoglobin' },
          { label: 'B', text: 'Chlorophyll' },
          { label: 'C', text: 'Keratin' },
          { label: 'D', text: 'Melanin' },
        ],
        correctLabel: 'B',
        explanation:
          'Chlorophyll inside chloroplasts absorbs light energy from the sun to drive photosynthesis.',
        voiceHint: 'Say "Option B"',
      },
      {
        id: 'ph-q2',
        prompt: 'Through which tiny pores on a leaf does carbon dioxide enter from the air?',
        options: [
          { label: 'A', text: 'Stomata' },
          { label: 'B', text: 'Xylem' },
          { label: 'C', text: 'Root hairs' },
          { label: 'D', text: 'Petals' },
        ],
        correctLabel: 'A',
        explanation:
          'Stomata are microscopic openings on leaf surfaces controlled by guard cells for gas exchange.',
        voiceHint: 'Say "Option A"',
      },
      {
        id: 'ph-q3',
        prompt: 'What are the two main outputs produced during photosynthesis?',
        options: [
          { label: 'A', text: 'Carbon dioxide and water' },
          { label: 'B', text: 'Nitrogen and salt' },
          { label: 'C', text: 'Glucose (food) and oxygen' },
          { label: 'D', text: 'Protein and methane' },
        ],
        correctLabel: 'C',
        explanation:
          'Plants convert water and carbon dioxide using sunlight into glucose for energy and release oxygen into the atmosphere.',
        voiceHint: 'Say "Option C"',
      },
    ],
  },
];

export const TAMIL_STARTER_QUIZZES: Quiz[] = [
  {
    id: 'quiz-newtons-laws-ta',
    title: 'நியூட்டனின் இயக்க விதிகள்',
    subject: 'Physics',
    topic: "Newton's Laws of Motion",
    difficulty: 'Beginner',
    lessonId: 'newtons-laws',
    language: 'ta',
    estimatedMinutes: 5,
    questions: [
      {
        id: 'nl-ta-q1',
        prompt:
          'நகரும் பேருந்து திடீரென பிரேக் போடும்போது நிற்கும் பயணிகள் முன்னோக்கிச் சாய்கிறார்கள். இதற்குக் காரணமான நியூட்டனின் விதி எது?',
        options: [
          { label: 'A', text: 'முதல் விதி — இயக்க நிலைமம்' },
          { label: 'B', text: 'இரண்டாம் விதி — விசை என்பது நிறை பெருக்கல் முடுக்கம்' },
          { label: 'C', text: 'மூன்றாம் விதி — வினை மற்றும் எதிர்வினை' },
          { label: 'D', text: 'பொது ஈர்ப்பு விதி' },
        ],
        correctLabel: 'A',
        explanation:
          'உராய்வின் காரணமாக கால்கள் பேருந்துடன் நின்றுவிடும்; ஆனால் உடலின் மேல் பகுதி நிலைமம் காரணமாகத் தொடர்ந்து முன்னோக்கி நகர முயலும் (நியூட்டனின் முதல் விதி).',
        voiceHint: '"விருப்பம் A" என்று சொல்லவும்',
      },
      {
        id: 'nl-ta-q2',
        prompt:
          'வேகமாக வரும் கிரிக்கெட் பந்தைப் பிடிக்கும்போது வீரர் ஏன் தன் கைகளைப் பின்னோக்கி இழுக்கிறார்?',
        options: [
          { label: 'A', text: 'பந்தின் நிறையை அதிகரிக்க' },
          { label: 'B', text: 'பந்து நிற்கும் நேரத்தை அதிகரித்து தாக்க விசையைக் குறைக்க' },
          { label: 'C', text: 'பந்தை உயரமாகத் துள்ளச் செய்ய' },
          { label: 'D', text: 'புவியீர்ப்பு விசையை நீக்க' },
        ],
        correctLabel: 'B',
        explanation:
          'நியூட்டனின் இரண்டாம் விதியின்படி, பந்தை நிறுத்த எடுக்கும் நேரத்தை அதிகரிப்பதால் கைகளில் ஏற்படும் தாக்க விசை குறைகிறது.',
        voiceHint: '"விருப்பம் B" என்று சொல்லவும்',
      },
      {
        id: 'nl-ta-q3',
        prompt:
          'இஸ்ரோ ராக்கெட் வெப்ப வாயுக்களைக் கீழ்நோக்கி வேகமாகத் தள்ளும்போது ராக்கெட் மேல்நோக்கிப் பறக்கிறது. இது எந்த விதியை விளக்குகிறது?',
        options: [
          { label: 'A', text: 'முதல் இயக்க விதி' },
          { label: 'B', text: 'மின்னூட்ட அழிவின்மை விதி' },
          { label: 'C', text: 'மூன்றாம் விதி — சமமான மற்றும் எதிர்த்திசை எதிர்வினை' },
          { label: 'D', text: 'ஆர்க்கிமிடிஸ் தத்துவம்' },
        ],
        correctLabel: 'C',
        explanation:
          'வாயுக்கள் கீழ்நோக்கித் தள்ளப்படுவது வினை விசை; ராக்கெட் மேல்நோக்கி உயருவது சமமான மற்றும் எதிர்த்திசை எதிர்வினை விசை.',
        voiceHint: '"விருப்பம் C" என்று சொல்லவும்',
      },
      {
        id: 'nl-ta-q4',
        prompt: '4 கிலோகிராம் நிறையுள்ள ஒரு வண்டியை 20 நியூட்டன் விசை தள்ளினால் அதன் முடுக்கம் என்ன?',
        options: [
          { label: 'A', text: '80 மீட்டர் / வினாடி²' },
          { label: 'B', text: '16 மீட்டர் / வினாடி²' },
          { label: 'C', text: '5 மீட்டர் / வினாடி²' },
          { label: 'D', text: '0.2 மீட்டர் / வினாடி²' },
        ],
        correctLabel: 'C',
        explanation: 'F = m × a சூத்திரப்படி, முடுக்கம் a = 20 ÷ 4 = 5 மீட்டர் / வினாடி².',
        voiceHint: '"விருப்பம் C" என்று சொல்லவும்',
      },
    ],
  },
  {
    id: 'quiz-photosynthesis-ta',
    title: 'ஒளிச்சேர்க்கை அடிப்படைகள்',
    subject: 'Biology',
    topic: 'Photosynthesis',
    difficulty: 'Beginner',
    lessonId: 'photosynthesis',
    language: 'ta',
    estimatedMinutes: 5,
    questions: [
      {
        id: 'ph-ta-q1',
        prompt: 'தாவர இலைகளில் சூரிய ஒளி ஆற்றலை உறிஞ்சும் பச்சை நிறமி எது?',
        options: [
          { label: 'A', text: 'ஹீமோகுளோபின்' },
          { label: 'B', text: 'பச்சையம் (குளோரோபில்)' },
          { label: 'C', text: 'கெரட்டின்' },
          { label: 'D', text: 'மெலனின்' },
        ],
        correctLabel: 'B',
        explanation:
          'பசுங்கணிகங்களில் உள்ள பச்சையம் சூரிய ஒளியை உறிஞ்சி ஒளிச்சேர்க்கை நடைபெற உதவுகிறது.',
        voiceHint: '"விருப்பம் B" என்று சொல்லவும்',
      },
      {
        id: 'ph-ta-q2',
        prompt: 'காற்றில் உள்ள கார்பன் டை ஆக்சைடு இலையின் எந்த நுண்ணிய துளைகள் வழியாக உள்ளே செல்கிறது?',
        options: [
          { label: 'A', text: 'இலைத்துளைகள் (ஸ்டோமேட்டா)' },
          { label: 'B', text: 'சைலம்' },
          { label: 'C', text: 'வேர்த்தூவிகள்' },
          { label: 'D', text: 'பூவிதழ்கள்' },
        ],
        correctLabel: 'A',
        explanation:
          'இலைகளின் மேற்பரப்பில் உள்ள இலைத்துளைகள் வாயு பரிமாற்றத்திற்கு உதவுகின்றன.',
        voiceHint: '"விருப்பம் A" என்று சொல்லவும்',
      },
      {
        id: 'ph-ta-q3',
        prompt: 'ஒளிச்சேர்க்கையின் போது உருவாகும் இரண்டு முக்கிய விளைபொருட்கள் யாவை?',
        options: [
          { label: 'A', text: 'நைட்ரஜன் மற்றும் நீர்' },
          { label: 'B', text: 'குளுக்கோஸ் (உணவு) மற்றும் ஆக்ஸிஜன்' },
          { label: 'C', text: 'கார்பன் டை ஆக்சைடு மற்றும் மாவுச்சத்து' },
          { label: 'D', text: 'உப்பு மற்றும் ஹைட்ரஜன்' },
        ],
        correctLabel: 'B',
        explanation:
          'தாவரங்கள் சூரிய ஒளி, நீர் மற்றும் கார்பன் டை ஆக்சைடைப் பயன்படுத்தி குளுக்கோஸ் தயாரித்து ஆக்ஸிஜனை வெளியிடுகின்றன.',
        voiceHint: '"விருப்பம் B" என்று சொல்லவும்',
      },
    ],
  },
];

export const HINDI_STARTER_QUIZZES: Quiz[] = [
  {
    id: 'quiz-newtons-laws-hi',
    title: 'न्यूटन के गति के नियम',
    subject: 'Physics',
    topic: "Newton's Laws of Motion",
    difficulty: 'Beginner',
    lessonId: 'newtons-laws',
    language: 'hi',
    estimatedMinutes: 5,
    questions: [
      {
        id: 'nl-hi-q1',
        prompt: 'जब चलती बस अचानक ब्रेक लगाती है तो खड़े यात्री आगे की ओर झुक जाते हैं। यह न्यूटन के किस नियम को दर्शाता है?',
        options: [
          { label: 'A', text: 'पहला नियम — गति का जड़त्व' },
          { label: 'B', text: 'दूसरा नियम — बल बराबर द्रव्यमान गुणा त्वरण' },
          { label: 'C', text: 'तीसरा नियम — क्रिया और प्रतिक्रिया' },
          { label: 'D', text: 'गुरुत्वाकर्षण का नियम' },
        ],
        correctLabel: 'A',
        explanation:
          'घर्षण के कारण पैर बस के साथ रुक जाते हैं, लेकिन शरीर का ऊपरी हिस्सा जड़त्व के कारण आगे बढ़ता रहना चाहता है (न्यूटन का पहला नियम)।',
        voiceHint: '"विकल्प A" बोलें',
      },
      {
        id: 'nl-hi-q2',
        prompt: 'तेज़ क्रिकेट गेंद को कैच करते समय खिलाड़ी अपने हाथ पीछे क्यों खींचता है?',
        options: [
          { label: 'A', text: 'गेंद का द्रव्यमान बढ़ाने के लिए' },
          { label: 'B', text: 'रुकने का समय बढ़ाकर चोट का बल कम करने के लिए' },
          { label: 'C', text: 'गेंद को अधिक उछालने के लिए' },
          { label: 'D', text: 'गुरुत्वाकर्षण हटाने के लिए' },
        ],
        correctLabel: 'B',
        explanation:
          'न्यूटन के दूसरे नियम के अनुसार, गेंद रोकने का समय बढ़ाने से हथेलियों पर लगने वाला बल कम हो जाता है।',
        voiceHint: '"विकल्प B" बोलें',
      },
      {
        id: 'nl-hi-q3',
        prompt: 'इसरो का रॉकेट गर्म गैसों को नीचे की ओर तेज़ी से धकेलता है और रॉकेट ऊपर उठता है। यह कौन-सा नियम है?',
        options: [
          { label: 'A', text: 'गति का पहला नियम' },
          { label: 'B', text: 'आवेश संरक्षण का नियम' },
          { label: 'C', text: 'तीसरा नियम — समान और विपरीत प्रतिक्रिया' },
          { label: 'D', text: 'आर्किमिडीज का सिद्धांत' },
        ],
        correctLabel: 'C',
        explanation:
          'गैसों का नीचे की ओर धक्का क्रिया बल है, और रॉकेट का ऊपर उठना समान व विपरीत प्रतिक्रिया बल है।',
        voiceHint: '"विकल्प C" बोलें',
      },
    ],
  },
  {
    id: 'quiz-photosynthesis-hi',
    title: 'प्रकाश संश्लेषण की मूल बातें',
    subject: 'Biology',
    topic: 'Photosynthesis',
    difficulty: 'Beginner',
    lessonId: 'photosynthesis',
    language: 'hi',
    estimatedMinutes: 5,
    questions: [
      {
        id: 'ph-hi-q1',
        prompt: 'पौधों की पत्तियों में कौन-सा हरा वर्णक सूर्य के प्रकाश की ऊर्जा सोखता है?',
        options: [
          { label: 'A', text: 'हीमोग्लोबिन' },
          { label: 'B', text: 'क्लोरोफिल (पर्णहरित)' },
          { label: 'C', text: 'केराटिन' },
          { label: 'D', text: 'मेलेनिन' },
        ],
        correctLabel: 'B',
        explanation:
          'क्लोरोप्लास्ट में मौजूद क्लोरोफिल सूर्य की रोशनी को अवशोषित कर प्रकाश संश्लेषण चलाता है।',
        voiceHint: '"विकल्प B" बोलें',
      },
      {
        id: 'ph-hi-q2',
        prompt: 'पत्ती के किन सूक्ष्म छिद्रों से कार्बन डाइऑक्साइड हवा से अंदर जाती है?',
        options: [
          { label: 'A', text: 'रंध्र (स्टोमेटा)' },
          { label: 'B', text: 'जाइलम' },
          { label: 'C', text: 'मूल रोम' },
          { label: 'D', text: 'पंखुड़ियाँ' },
        ],
        correctLabel: 'A',
        explanation:
          'स्टोमेटा पत्तियों की सतह पर स्थित सूक्ष्म छिद्र होते हैं जो गैसों के आदान-प्रदान में मदद करते हैं।',
        voiceHint: '"विकल्प A" बोलें',
      },
      {
        id: 'ph-hi-q3',
        prompt: 'प्रकाश संश्लेषण के दौरान बनने वाले दो मुख्य उत्पाद कौन से हैं?',
        options: [
          { label: 'A', text: 'नाइट्रोजन और पानी' },
          { label: 'B', text: 'ग्लूकोज़ (भोजन) और ऑक्सीजन' },
          { label: 'C', text: 'कार्बन डाइऑक्साइड और स्टार्च' },
          { label: 'D', text: 'नमक और हाइड्रोजन' },
        ],
        correctLabel: 'B',
        explanation:
          'पौधे सूर्य के प्रकाश, पानी और कार्बन डाइऑक्साइड से ग्लूकोज़ बनाते हैं और हवा में ऑक्सीजन छोड़ते हैं।',
        voiceHint: '"विकल्प B" बोलें',
      },
    ],
  },
];

export function getStarterQuizzesForLanguage(language: string): Quiz[] {
  if (language === 'ta') return TAMIL_STARTER_QUIZZES;
  if (language === 'hi') return HINDI_STARTER_QUIZZES;
  return STARTER_QUIZZES;
}

export function isStarterQuizId(quizId: string): boolean {
  return (
    STARTER_QUIZZES.some((q) => q.id === quizId) ||
    TAMIL_STARTER_QUIZZES.some((q) => q.id === quizId) ||
    HINDI_STARTER_QUIZZES.some((q) => q.id === quizId)
  );
}

export function getStarterQuizById(quizId: string, language?: string): Quiz {
  const pool = language ? getStarterQuizzesForLanguage(language) : STARTER_QUIZZES;
  const direct =
    pool.find((q) => q.id === quizId) ??
    STARTER_QUIZZES.find((q) => q.id === quizId) ??
    TAMIL_STARTER_QUIZZES.find((q) => q.id === quizId) ??
    HINDI_STARTER_QUIZZES.find((q) => q.id === quizId);
  if (direct && language && direct.language !== language) {
    const matchingTopic = pool.find((q) => q.lessonId && q.lessonId === direct.lessonId);
    if (matchingTopic) return matchingTopic;
  }
  return direct ?? pool[0];
}
