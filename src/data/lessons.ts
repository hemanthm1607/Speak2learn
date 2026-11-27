import { Lesson, SubjectCategory } from '../types';
import physicsMotionImg from '../assets/images/lesson_physics_motion_1795754922263.jpg';
import biologyPhotosynthesisImg from '../assets/images/lesson_biology_photosynthesis_1795754923212.jpg';
import csAiBasicsImg from '../assets/images/lesson_cs_ai_basics_1795754923734.jpg';

export const SUBJECT_CATEGORIES: {
  name: SubjectCategory;
  shortDesc: string;
  accentBg: string;
  accentText: string;
}[] = [
  {
    name: 'Mathematics',
    shortDesc: 'Algebra, fractions, equations, and everyday mental math',
    accentBg: 'bg-indigo-50 dark:bg-indigo-950/50',
    accentText: 'text-indigo-700 dark:text-indigo-300',
  },
  {
    name: 'Science',
    shortDesc: 'Earth systems, weather, monsoons, and scientific inquiry',
    accentBg: 'bg-blue-50 dark:bg-blue-950/50',
    accentText: 'text-blue-700 dark:text-blue-300',
  },
  {
    name: 'Physics',
    shortDesc: 'Forces, motion, energy, light, and electricity',
    accentBg: 'bg-violet-50 dark:bg-violet-950/50',
    accentText: 'text-violet-700 dark:text-violet-300',
  },
  {
    name: 'Chemistry',
    shortDesc: 'Acids, bases, reactions, and everyday household science',
    accentBg: 'bg-amber-50 dark:bg-amber-950/50',
    accentText: 'text-amber-700 dark:text-amber-300',
  },
  {
    name: 'Biology',
    shortDesc: 'Plants, photosynthesis, cells, and the human body',
    accentBg: 'bg-emerald-50 dark:bg-emerald-950/50',
    accentText: 'text-emerald-700 dark:text-emerald-300',
  },
  {
    name: 'Computer Science',
    shortDesc: 'Computers, artificial intelligence, and online safety',
    accentBg: 'bg-sky-50 dark:bg-sky-950/50',
    accentText: 'text-sky-700 dark:text-sky-300',
  },
  {
    name: 'English',
    shortDesc: 'Spoken confidence, grammar foundations, and comprehension',
    accentBg: 'bg-rose-50 dark:bg-rose-950/50',
    accentText: 'text-rose-700 dark:text-rose-300',
  },
  {
    name: 'General Knowledge',
    shortDesc: 'Indian space missions, civics, geography, and heritage',
    accentBg: 'bg-teal-50 dark:bg-teal-950/50',
    accentText: 'text-teal-700 dark:text-teal-300',
  },
];

export const LESSONS: Lesson[] = [
  {
    id: 'newtons-laws',
    title: "Newton's Laws of Motion",
    subject: 'Physics',
    topic: 'Classical Mechanics',
    difficulty: 'Beginner',
    estimatedMinutes: 12,
    image: physicsMotionImg,
    objectives: [
      'Understand inertia and why objects resist sudden changes in motion',
      'Apply F = m × a to everyday pushes, pulls, and vehicles',
      'Recognize action-reaction force pairs in sports and rockets',
    ],
    quizId: 'quiz-newtons-laws',
    recommended: true,
    content: {
      en: {
        summary: 'Three foundational rules that explain how every moving object — from a cricket ball to a rocket — behaves when forces act on it.',
        beginnerExplanation:
          'Things keep doing what they are already doing unless pushed (Law 1), heavier things need a bigger push to speed up (Law 2), and every push creates an equal push back (Law 3).',
        explanation: [
          'First Law (Law of Inertia): An object at rest stays at rest, and a moving object continues moving at the same speed and direction unless an unbalanced outside force acts on it.',
          'Second Law (F = m × a): Force depends on mass and acceleration. Pushing a heavier object requires more force, and applying a stronger force changes speed faster.',
          'Third Law (Action and Reaction): For every force you apply in one direction, an equal force pushes back in the exact opposite direction.',
        ],
        stepByStep: [
          'Observe whether an object is staying still or moving steadily — that is inertia.',
          'Measure mass (kg) and acceleration (m/s²) to compute the net force using F = m × a.',
          'Identify both interacting bodies to find the equal and opposite action-reaction pair.',
        ],
        realWorldExampleTitle: 'Cricket Fielding & Indian City Buses',
        realWorldExample:
          'When a city bus brakes suddenly, standing passengers lean forward because their body tries to keep moving (1st Law). While catching a fast cricket ball, a fielder pulls their hands backward to increase stopping time and soften the impact force (2nd Law). When an ISRO rocket blasts exhaust gases downward, the rocket lifts upward (3rd Law).',
        keyPoints: [
          'Inertia depends on mass — a loaded truck has far more inertia than a bicycle.',
          'Formula to remember: Force (N) = Mass (kg) × Acceleration (m/s²).',
          'Action and reaction forces always act on two different objects.',
        ],
        keyTerms: [
          { term: 'Inertia', definition: 'The natural tendency of an object to resist changes in its state of rest or motion.' },
          { term: 'Acceleration', definition: 'The rate at which velocity changes over time, measured in m/s².' },
          { term: 'Newton (N)', definition: 'The SI unit of force needed to accelerate 1 kg by 1 m/s².' },
        ],
        practiceQuestions: [
          'Why do passengers fall backward when a stationary train starts suddenly?',
          'How much force is needed to accelerate a 5 kg object at 3 m/s²?',
        ],
        followUpSuggestions: [
          'Explain the second law with another cricket example.',
          'Why do action and reaction forces not cancel each other out?',
        ],
      },
      ta: {
        title: 'நியூட்டனின் இயக்க விதிகள்',
        summary: 'கிரிக்கெட் பந்து முதல் ராக்கெட் வரை நகரும் அனைத்துப் பொருட்களும் விசையால் எவ்வாறு இயங்குகின்றன என்பதை விளக்கும் மூன்று அடிப்படை விதிகள்.',
        beginnerExplanation:
          'பொருட்கள் தம் நிலையை மாற்ற விரும்பாது (விதி 1), அதிக எடைக்கு அதிக விசை தேவை (விதி 2), ஒவ்வொரு தள்ளலுக்கும் சமமான எதிர்த் தள்ளல் உண்டு (விதி 3).',
        explanation: [
          'முதல் விதி (நிலைமம்): புற விசை செயல்படாத வரை, ஓய்வில் உள்ள பொருள் ஓய்விலும், நகரும் பொருள் அதே வேகத்திலும் தொடர்ந்து நகரும்.',
          'இரண்டாம் விதி (F = m × a): ஒரு பொருளின் முடுக்கம் அதன் மீது செயல்படும் விசைக்கு நேர்விகிதத்திலும், நிறைக்கு எதிர்விகிதத்திலும் இருக்கும்.',
          'மூன்றாம் விதி (வினை மற்றும் எதிர்வினை): ஒவ்வொரு வினைக்கும் சமமான மற்றும் எதிர்த்திசையில் ஒரு எதிர்வினை உண்டு.',
        ],
        stepByStep: [
          'பொருள் ஓய்வில் உள்ளதா அல்லது சீராக நகர்கிறதா என்பதைக் கவனிக்கவும்.',
          'நிறை (m) மற்றும் முடுக்கம் (a) ஆகியவற்றைப் பெருக்கி விசையைக் கணக்கிடவும்.',
          'இரு பொருட்களுக்கு இடையேயான வினை மற்றும் எதிர்வினை ஜோடியை அடையாளம் காணவும்.',
        ],
        realWorldExampleTitle: 'பேருந்து பயணம் மற்றும் கிரிக்கெட் கேட்ச்',
        realWorldExample:
          'பேருந்து திடீரென நின்றால் நாம் முன்னால் சாய்வது முதல் விதி. கிரிக்கெட்டில் வேகமாக வரும் பந்தைப் பிடிக்கும்போது கையைப் பின்னால் இழுப்பது இரண்டாம் விதி. இஸ்ரோ ராக்கெட் கீழே வாயுவைத் தள்ளி மேலே பறப்பது மூன்றாம் விதி.',
        keyPoints: [
          'நிறை அதிகமாக இருந்தால் நிலைமமும் அதிகமாக இருக்கும்.',
          'விசை (F) = நிறை (m) × முடுக்கம் (a).',
          'வினையும் எதிர்வினையும் எப்போதும் இரு வேறு பொருட்களில் செயல்படும்.',
        ],
        keyTerms: [
          { term: 'நிலைமம்', definition: 'ஒரு பொருள் தன் ஓய்வு அல்லது இயக்க நிலையை மாற்ற மறுக்கும் பண்பு.' },
          { term: 'முடுக்கம்', definition: 'நேரத்தைப் பொறுத்து திசைவேகம் மாறும் விகிதம்.' },
        ],
        practiceQuestions: [
          'நின்றிருந்த ரயில் திடீரென நகரும்போது பயணிகள் ஏன் பின்னால் சாய்கிறார்கள்?',
          '5 கிலோ பொருளை 3 மீ/வி² முடுக்கத்தில் நகர்த்த எவ்வளவு விசை தேவை?',
        ],
        followUpSuggestions: [
          'இரண்டாம் விதியை இன்னும் எளிமையான உதாரணத்துடன் விளக்குங்கள்.',
          'நிலைமம் என்றால் என்ன என்பதை மீண்டும் கூறுங்கள்.',
        ],
      },
      hi: {
        title: 'न्यूटन के गति के नियम',
        summary: 'तीन मूलभूत नियम जो बताते हैं कि क्रिकेट गेंद से लेकर रॉकेट तक कोई भी वस्तु बल लगने पर कैसे चलती है।',
        beginnerExplanation:
          'वस्तुएं अपनी स्थिति बदलना नहीं चाहतीं (नियम 1), भारी चीज़ को तेज़ चलाने के लिए ज़्यादा बल चाहिए (नियम 2), और हर क्रिया की बराबर उल्टी प्रतिक्रिया होती है (नियम 3)।',
        explanation: [
          'पहला नियम (जड़त्व): जब तक कोई बाहरी बल न लगे, रुकी हुई वस्तु रुकी रहती है और चलती हुई वस्तु सीधी रेखा में चलती रहती है।',
          'दूसरा नियम (F = m × a): बल, द्रव्यमान और त्वरण का गुणनफल होता है। भारी वस्तु को तेज़ चलाने के लिए अधिक बल चाहिए।',
          'तीसरा नियम (क्रिया-प्रतिक्रिया): प्रत्येक क्रिया के बराबर और विपरीत दिशा में प्रतिक्रिया होती है।',
        ],
        stepByStep: [
          'देखें कि वस्तु स्थिर है या एक समान गति से चल रही है।',
          'द्रव्यमान (m) और त्वरण (a) का गुणा करके बल (F) निकालें।',
          'दोनों वस्तुओं पर लगने वाले क्रिया और प्रतिक्रिया बल की पहचान करें।',
        ],
        realWorldExampleTitle: 'क्रिकेट कैच और शहर की बस',
        realWorldExample:
          'चलती बस में अचानक ब्रेक लगने पर यात्री आगे झुकते हैं (पहला नियम)। तेज़ क्रिकेट गेंद पकड़ते समय खिलाड़ी हाथ पीछे खींचता है ताकि चोट कम लगे (दूसरा नियम)। इसरो का रॉकेट गैस नीचे फेंककर ऊपर उड़ता है (तीसरा नियम)।',
        keyPoints: [
          'अधिक द्रव्यमान का अर्थ है अधिक जड़त्व।',
          'सूत्र: बल (F) = द्रव्यमान (m) × त्वरण (a)।',
          'क्रिया और प्रतिक्रिया हमेशा दो अलग-अलग वस्तुओं पर लगती हैं।',
        ],
        keyTerms: [
          { term: 'जड़त्व', definition: 'किसी वस्तु का अपनी विराम या गति की अवस्था में परिवर्तन का विरोध करने का गुण।' },
          { term: 'त्वरण', definition: 'समय के साथ वेग में परिवर्तन की दर।' },
        ],
        practiceQuestions: [
          'रुकी हुई ट्रेन के अचानक चलने पर यात्री पीछे क्यों झुकते हैं?',
          '5 किलोग्राम की वस्तु में 3 मीटर/सेकंड² का त्वरण उत्पन्न करने के लिए कितना बल चाहिए?',
        ],
        followUpSuggestions: [
          'दूसरे नियम का एक और दैनिक उदाहरण बताएं।',
          'क्रिया और प्रतिक्रिया एक-दूसरे को रद्द क्यों नहीं करतीं?',
        ],
      },
    },
  },
  {
    id: 'photosynthesis',
    title: 'Photosynthesis',
    subject: 'Biology',
    topic: 'Plant Nutrition',
    difficulty: 'Beginner',
    estimatedMinutes: 10,
    image: biologyPhotosynthesisImg,
    objectives: [
      'Identify the raw materials plants need to prepare food',
      'Explain the role of chlorophyll and stomata in green leaves',
      'Write the word equation for photosynthesis',
    ],
    quizId: 'quiz-photosynthesis',
    recommended: true,
    content: {
      en: {
        summary: 'The natural sunlight-powered process by which green plants make their own food and release the oxygen we breathe.',
        beginnerExplanation:
          'Sunlight + Water + Carbon Dioxide inside a green leaf = Food for the plant (Glucose) + Fresh Oxygen for us.',
        explanation: [
          'Plants absorb water and minerals from the soil through their roots, carrying them upward to the leaves via xylem vessels.',
          'Carbon dioxide from the air enters leaves through microscopic pores called stomata. Inside leaf cells, the green pigment chlorophyll traps energy from sunlight.',
          'Using solar energy, leaves combine water and carbon dioxide to produce glucose (sugar) for growth and release oxygen back into the atmosphere.',
        ],
        stepByStep: [
          'Roots absorb water from the soil and send it upward to green leaves.',
          'Stomata open to let carbon dioxide from the air enter the leaf.',
          'Chlorophyll captures sunlight energy inside chloroplasts.',
          'The plant creates glucose for energy and releases oxygen gas.',
        ],
        realWorldExampleTitle: 'Neem & Banyan Trees in School Courtyards',
        realWorldExample:
          'Standing under a neem or banyan tree on a bright afternoon feels cool and fresh because thousands of leaves are actively converting sunlight into food while releasing oxygen and cool water vapour.',
        keyPoints: [
          'Equation: Carbon dioxide + Water —(Sunlight & Chlorophyll)→ Glucose + Oxygen.',
          'Extra glucose is stored in the plant as starch (for example in potatoes and rice grains).',
          'Without sunlight at night, photosynthesis pauses while plant respiration continues.',
        ],
        keyTerms: [
          { term: 'Chlorophyll', definition: 'Green pigment inside leaves that absorbs energy from sunlight.' },
          { term: 'Stomata', definition: 'Microscopic pores on leaf surfaces through which gases enter and exit.' },
          { term: 'Glucose', definition: 'Simple sugar produced by plants as their primary energy source.' },
        ],
        practiceQuestions: [
          'Why do green leaves stop performing photosynthesis in complete darkness?',
          'In what form do plants store extra glucose?',
        ],
        followUpSuggestions: [
          'How do cactus plants perform photosynthesis in deserts?',
          'Explain the role of stomata in simple words.',
        ],
      },
      ta: {
        title: 'ஒளிச்சேர்க்கை',
        summary: 'பசுமையான தாவரங்கள் சூரிய ஒளியைப் பயன்படுத்தித் தமக்குத் தேவையான உணவைத் தயாரித்து ஆக்சிஜனை வெளியிடும் இயற்கை செயல்முறை.',
        beginnerExplanation:
          'சூரிய ஒளி + நீர் + கார்பன் டை ஆக்சைடு = தாவர உணவு (குளுக்கோஸ்) + நாம் சுவாசிக்கும் ஆக்சிஜன்.',
        explanation: [
          'தாவரங்கள் வேர்கள் மூலம் மண்ணிலிருந்து நீரையும் தாதுக்களையும் உறிஞ்சி இலைகளுக்குக் கொண்டு செல்கின்றன.',
          'இலைகளில் உள்ள நுண்ணிய இலைத்துளைகள் வழியாகக் கார்பன் டை ஆக்சைடு உள்ளே செல்கிறது. பச்சையம் சூரிய ஒளியை உறிஞ்சுகிறது.',
          'சூரிய ஆற்றலைக் கொண்டு நீரும் கார்பன் டை ஆக்சைடும் இணைந்து குளுக்கோஸ் மற்றும் ஆக்சிஜனை உருவாக்குகின்றன.',
        ],
        stepByStep: [
          'வேர்கள் மண்ணிலிருந்து நீரை உறிஞ்சி இலைகளுக்கு அனுப்புகின்றன.',
          'இலைத்துளைகள் வழியாகக் கார்பன் டை ஆக்சைடு உள்ளே செல்கிறது.',
          'பச்சையம் சூரிய ஒளியின் ஆற்றலைப் பெறுகிறது.',
          'குளுக்கோஸ் உருவாகி ஆக்சிஜன் காற்றில் வெளியிடப்படுகிறது.',
        ],
        realWorldExampleTitle: 'பள்ளி முற்றத்தில் உள்ள வேப்ப மரம்',
        realWorldExample:
          'வெயில் நேரத்தில் வேப்ப மர நிழலில் நிற்கும்போது குளிர்ச்சியும் சுத்தமான காற்றும் கிடைப்பதற்குக் காரணம் அதன் இலைகளில் தொடர்ந்து நடக்கும் ஒளிச்சேர்க்கைதான்.',
        keyPoints: [
          'பச்சையம் இலைகளுக்குப் பச்சை நிறத்தைத் தருகிறது.',
          'கூடுதல் உணவு மாவுச்சத்தாகச் சேமிக்கப்படுகிறது.',
          'இரவில் சூரிய ஒளி இல்லாததால் ஒளிச்சேர்க்கை நடைபெறாது.',
        ],
        keyTerms: [
          { term: 'பச்சையம்', definition: 'சூரிய ஒளியை உறிஞ்சும் இலையின் பச்சை நிறமி.' },
          { term: 'இலைத்துளைகள்', definition: 'வாயுப் பரிமாற்றத்திற்கு உதவும் நுண்ணிய துளைகள்.' },
        ],
        practiceQuestions: [
          'இருட்டில் தாவரங்களால் ஏன் ஒளிச்சேர்க்கை செய்ய முடியாது?',
        ],
        followUpSuggestions: [
          'பாலைவனத் தாவரங்கள் எவ்வாறு உணவு தயாரிக்கின்றன?',
        ],
      },
      hi: {
        title: 'प्रकाश संश्लेषण',
        summary: 'वह प्राकृतिक प्रक्रिया जिससे हरे पौधे सूरज की रोशनी से अपना भोजन बनाते हैं और हमारे लिए ऑक्सीजन छोड़ते हैं।',
        beginnerExplanation:
          'धूप + पानी + कार्बन डाइऑक्साइड = पौधे का भोजन (ग्लूकोज़) + ताज़ी ऑक्सीजन।',
        explanation: [
          'पौधे जड़ों से मिट्टी का पानी और खनिज सोखकर पत्तियों तक पहुंचाते हैं।',
          'हवा से कार्बन डाइऑक्साइड पत्तियों के छोटे छिद्रों (रंध्रों) से अंदर जाती है और हरा वर्णक क्लोरोफिल धूप की ऊर्जा सोखता है।',
          'इस ऊर्जा से पानी और कार्बन डाइऑक्साइड मिलकर ग्लूकोज़ बनाते हैं और ऑक्सीजन बाहर निकलती है।',
        ],
        stepByStep: [
          'जड़ें मिट्टी से पानी सोखकर पत्तियों तक भेजती हैं।',
          'रंध्रों के माध्यम से हवा से कार्बन डाइऑक्साइड अंदर जाती है।',
          'क्लोरोफिल सूरज की रोशनी की ऊर्जा को ग्रहण करता है।',
          'पौधा ग्लूकोज़ बनाता है और ऑक्सीजन बाहर छोड़ता है।',
        ],
        realWorldExampleTitle: 'स्कूल के आँगन का नीम और बरगद का पेड़',
        realWorldExample:
          'दोपहर की धूप में नीम के पेड़ के नीचे ताज़ी हवा इसलिए लगती है क्योंकि उसकी हजारों पत्तियाँ लगातार प्रकाश संश्लेषण करके ऑक्सीजन छोड़ रही होती हैं।',
        keyPoints: [
          'समीकरण: कार्बन डाइऑक्साइड + पानी → ग्लूकोज़ + ऑक्सीजन।',
          'अतिरिक्त ग्लूकोज़ स्टार्च के रूप में जमा होता है।',
          'रात में धूप न होने के कारण प्रकाश संश्लेषण रुक जाता है।',
        ],
        keyTerms: [
          { term: 'क्लोरोफिल', definition: 'पत्तियों में पाया जाने वाला हरा वर्णक जो सूर्य का प्रकाश सोखता है।' },
          { term: 'रंध्र', definition: 'पत्तियों की सतह पर मौजूद सूक्ष्म छिद्र जिनसे गैसों का आदान-प्रदान होता है।' },
        ],
        practiceQuestions: [
          'रात में पौधों में प्रकाश संश्लेषण क्यों रुक जाता है?',
        ],
        followUpSuggestions: [
          'पौधे अतिरिक्त भोजन को कैसे संग्रहीत करते हैं?',
        ],
      },
    },
  },
  {
    id: 'basic-algebra',
    title: 'Basic Algebra',
    subject: 'Mathematics',
    topic: 'Variables & Linear Equations',
    difficulty: 'Beginner',
    estimatedMinutes: 14,
    objectives: [
      'Understand variables like x and y as unknown numbers',
      'Translate word problems into simple equations',
      'Solve one-step and two-step linear equations with balance',
    ],
    quizId: 'quiz-algebra-fractions',
    recommended: true,
    content: {
      en: {
        summary: 'Learn how letters stand in for unknown numbers so you can solve everyday money, distance, and puzzle problems systematically.',
        beginnerExplanation:
          'Algebra is just finding a missing number by keeping both sides of the "=" sign balanced like a weighing scale.',
        explanation: [
          'In algebra, a variable (such as x) simply represents a mystery number we want to find. A constant (such as 10 or 50) is a fixed value.',
          'An equation works like a balanced vegetable weighing scale: whatever you add, subtract, multiply, or divide on the left side must also be done on the right side.',
          'To solve 2x + 10 = 50, first subtract 10 from both sides (2x = 40), then divide both sides by 2 to get x = 20.',
        ],
        stepByStep: [
          'Pick a letter like x for the unknown quantity.',
          'Write both sides of the story as an equals (=) statement.',
          'Undo addition or subtraction on both sides first, then undo multiplication or division.',
        ],
        realWorldExampleTitle: 'Stationery Shop Billing',
        realWorldExample:
          'Suppose you buy 3 identical notebooks and a ₹15 geometry box, and the shopkeeper asks for ₹105. Let one notebook cost x. Then 3x + 15 = 105 → 3x = 90 → x = ₹30 per notebook.',
        keyPoints: [
          'Always perform the same operation on both sides of the equals sign.',
          'Check your answer by plugging the value of x back into the original equation.',
        ],
        keyTerms: [
          { term: 'Variable', definition: 'A letter symbol representing an unknown or changing number.' },
          { term: 'Equation', definition: 'A mathematical statement showing two expressions are equal.' },
        ],
        practiceQuestions: ['Solve for x: 4x + 8 = 28.'],
        followUpSuggestions: ['Give me two word problems on linear equations.'],
      },
      ta: {
        title: 'அடிப்படை இயற்கணிதம்',
        summary: 'தெரியாத எண்களை x, y போன்ற எழுத்துக்களால் குறிப்பிட்டு அன்றாடக் கணக்குகளை எளிதாகத் தீர்க்கும் கணித முறை.',
        beginnerExplanation: 'சமன்பாட்டின் இரு பக்கங்களையும் தராசு போலச் சமமாக வைத்துத் தெரியாத எண்ணைக் கண்டுபிடிப்பதே இயற்கணிதம்.',
        explanation: [
          'இயற்கணிதத்தில் x என்பது நாம் கண்டுபிடிக்க வேண்டிய தெரியாத எண் (மாறி).',
          'ஒரு சமன்பாடு தராசு போலச் செயல்படும்: இடது பக்கத்தில் செய்யும் அதே மாற்றத்தை வலது பக்கத்திலும் செய்ய வேண்டும்.',
          '2x + 10 = 50 என்பதைத் தீர்க்க, இருபுறமும் 10-ஐக் கழித்தால் 2x = 40; பின்னர் 2-ஆல் வகுத்தால் x = 20.',
        ],
        stepByStep: ['தெரியாத மதிப்புக்கு x எனப் பெயரிடவும்.', 'இருபுறமும் ஒரே செயல்பாட்டைச் செய்து x மதிப்பைக் காணவும்.'],
        realWorldExampleTitle: 'கடையில் நோட்டுப் புத்தகம் வாங்குதல்',
        realWorldExample: '3 நோட்டுப் புத்தகங்களும் ₹15 பென்சில் பாக்ஸும் சேர்த்து ₹105 என்றால்: 3x + 15 = 105 → ஒரு புத்தகம் x = ₹30.',
        keyPoints: ['சமக்குறியின் இருபுறமும் ஒரே செயல்பாட்டைச் செய்யவும்.'],
        keyTerms: [{ term: 'மாறி', definition: 'தெரியாத எண்ணைக் குறிக்கும் எழுத்து.' }],
        practiceQuestions: ['4x + 8 = 28 எனில் x-இன் மதிப்பு என்ன?'],
        followUpSuggestions: ['இன்னொரு இயற்கணித உதாரணம் கொடுங்கள்.'],
      },
      hi: {
        title: 'बुनियादी बीजगणित',
        summary: 'अज्ञात संख्याओं को x या y से दर्शाकर रोज़मर्रा के सवालों को आसानी से हल करना सीखें।',
        beginnerExplanation: 'बराबर (=) के दोनों तरफ संतुलन रखते हुए छिपी हुई संख्या x का मान निकालना ही बीजगणित है।',
        explanation: [
          'बीजगणित में x एक चर है जो किसी अज्ञात संख्या को दर्शाता है।',
          'समीकरण तराजू की तरह होता है: बाईं ओर जो जोड़ें या घटाएं, वही दाईं ओर भी करना होता है।',
          '2x + 10 = 50 हल करने के लिए दोनों ओर से 10 घटाएं (2x = 40), फिर 2 से भाग दें तो x = 20 मिलता है।',
        ],
        stepByStep: ['अज्ञात संख्या को x मानें।', 'दोनों पक्षों पर समान संक्रिया करके x का मान निकालें।'],
        realWorldExampleTitle: 'स्टेशनरी की दुकान का हिसाब',
        realWorldExample: '3 कॉपियाँ और ₹15 का ज्योमेट्री बॉक्स कुल ₹105 के हैं: 3x + 15 = 105 → एक कॉपी की कीमत x = ₹30।',
        keyPoints: ['समीकरण के दोनों पक्षों पर एक ही क्रिया करें।'],
        keyTerms: [{ term: 'चर', definition: 'अज्ञात संख्या को दर्शाने वाला अक्षर।' }],
        practiceQuestions: ['4x + 8 = 28 में x का मान ज्ञात करें।'],
        followUpSuggestions: ['एक और सरल समीकरण समझाएं।'],
      },
    },
  },
  {
    id: 'fractions',
    title: 'Fractions',
    subject: 'Mathematics',
    topic: 'Numbers & Proportions',
    difficulty: 'Beginner',
    estimatedMinutes: 10,
    objectives: [
      'Identify numerator and denominator clearly',
      'Compare and simplify equivalent fractions',
      'Add and subtract fractions with like denominators',
    ],
    quizId: 'quiz-algebra-fractions',
    content: {
      en: {
        summary: 'Understand how fractions express equal parts of a whole using food sharing, time, and everyday measurements.',
        beginnerExplanation: 'Bottom number = total equal pieces. Top number = pieces you take.',
        explanation: [
          'A fraction has two parts: the denominator (bottom number) tells how many equal parts make the whole, and the numerator (top number) tells how many parts we have.',
          'Equivalent fractions look different but represent the exact same quantity — for example, 1/2 = 2/4 = 4/8.',
        ],
        stepByStep: ['Count total equal parts for the denominator.', 'Count selected parts for the numerator.', 'Divide both by common factors to simplify.'],
        realWorldExampleTitle: 'Sharing a Masala Dosa or Cricket Overs',
        realWorldExample:
          'If you cut a dosa into 4 equal quarters and eat 1 quarter, you ate 1/4 and 3/4 remains. Similarly, 3 balls bowled in a 6-ball cricket over is 3/6 = 1/2 of the over.',
        keyPoints: ['When denominators match, add or subtract only the numerators.'],
        keyTerms: [
          { term: 'Numerator', definition: 'Top number showing how many equal parts are taken.' },
          { term: 'Denominator', definition: 'Bottom number showing total equal parts in one whole.' },
        ],
        practiceQuestions: ['Simplify 6/12 to its lowest form.'],
        followUpSuggestions: ['How do I add fractions with different denominators?'],
      },
    },
  },
  {
    id: 'human-body',
    title: 'The Human Body',
    subject: 'Biology',
    topic: 'Organ Systems',
    difficulty: 'Intermediate',
    estimatedMinutes: 15,
    objectives: [
      'Understand how major organ systems work together',
      'Trace how the heart and lungs deliver oxygen through blood',
    ],
    quizId: 'quiz-photosynthesis',
    content: {
      en: {
        summary: 'Explore how your nervous, respiratory, digestive, and circulatory systems cooperate every second to keep you active.',
        beginnerExplanation: 'Lungs bring in oxygen, digestion extracts fuel from food, the heart delivers both through blood, and the brain coordinates everything.',
        explanation: [
          'Your body is organized from tiny cells → tissues → organs → organ systems. Each system specializes in a vital job.',
          'The respiratory system brings oxygen into the lungs, while the circulatory system pumps oxygen-rich blood to every muscle and brain cell.',
        ],
        stepByStep: ['Air enters lungs → oxygen passes into blood.', 'Heart pumps oxygen-rich blood through arteries.', 'Cells use oxygen and nutrients to create energy.'],
        realWorldExampleTitle: 'Playing Kabaddi or Running at School',
        realWorldExample:
          'When you sprint during sports period, your leg muscles demand extra oxygen. Instantly, your brain signals your lungs to breathe faster and your heart to pump quicker.',
        keyPoints: ['An average human heart beats around 70–75 times per minute at rest.'],
        keyTerms: [{ term: 'Circulatory System', definition: 'Heart, blood, and vessels transporting oxygen and nutrients.' }],
        practiceQuestions: ['Why does your heartbeat increase after running?'],
        followUpSuggestions: ['Explain the difference between arteries and veins.'],
      },
    },
  },
  {
    id: 'intro-computers',
    title: 'Introduction to Computers',
    subject: 'Computer Science',
    topic: 'Hardware & Software',
    difficulty: 'Beginner',
    estimatedMinutes: 11,
    objectives: [
      'Explain the Input → Process → Output cycle',
      'Distinguish between hardware components and software programs',
    ],
    quizId: 'quiz-computers-ai',
    content: {
      en: {
        summary: 'Demystify how laptops, desktops, and smartphones take your commands, process data, and show useful results.',
        beginnerExplanation: 'Input gives instructions, the CPU solves them, RAM keeps current work handy, and Output displays or speaks the result.',
        explanation: [
          'Every computer works on the IPO cycle: Input (keyboard, touch, microphone), Processing (CPU), and Output (screen, speakers).',
          'Hardware is what you can physically touch — monitor, processor, battery. Software is the set of digital instructions — like your browser or Speak2Learn.',
        ],
        stepByStep: ['Enter data via an input device.', 'CPU executes instructions using RAM.', 'Output device displays or speaks the answer.'],
        realWorldExampleTitle: 'Using a Railway Ticket App',
        realWorldExample: 'Typing a station name is Input, checking seat availability is Processing, and displaying the ticket on screen is Output.',
        keyPoints: ['RAM holds active apps temporarily; SSD/hard drives store data permanently.'],
        keyTerms: [{ term: 'CPU', definition: 'Central Processing Unit — the processor that executes instructions.' }],
        practiceQuestions: ['Name two input devices and two output devices.'],
        followUpSuggestions: ['What is the difference between RAM and storage?'],
      },
    },
  },
  {
    id: 'ai-basics',
    title: 'Artificial Intelligence Basics',
    subject: 'Computer Science',
    topic: 'AI & Machine Learning',
    difficulty: 'Intermediate',
    estimatedMinutes: 13,
    image: csAiBasicsImg,
    objectives: [
      'Define Artificial Intelligence and Machine Learning in plain terms',
      'Spot real AI applications used daily across India',
    ],
    quizId: 'quiz-computers-ai',
    recommended: true,
    content: {
      en: {
        summary: 'Discover how modern AI learns patterns from language, audio, and images to help students, farmers, and doctors.',
        beginnerExplanation: 'Instead of memorizing rigid rules, AI learns from many examples — just like recognizing mangoes vs apples after seeing many of them.',
        explanation: [
          'Traditional programs follow fixed step-by-step rules written by programmers. Artificial Intelligence systems learn patterns directly from examples (data).',
          'Speech recognition converts spoken Tamil, Hindi, or English audio into text, while language models understand questions and craft clear explanations.',
        ],
        stepByStep: ['Collect clean examples (training data).', 'Train a model to spot patterns.', 'Use the trained model to answer new questions or make predictions.'],
        realWorldExampleTitle: 'UPI Fraud Alerts & Voice Tutors',
        realWorldExample: 'When banking apps block suspicious UPI transactions in milliseconds, or when a crop-advisory app detects leaf disease from a phone photo, AI pattern recognition is at work.',
        keyPoints: ['High-quality, fair data is essential for accurate AI across Indian languages.'],
        keyTerms: [{ term: 'Machine Learning', definition: 'Teaching computers to learn patterns from data rather than hard-coded rules.' }],
        practiceQuestions: ['How is machine learning different from traditional programming?'],
        followUpSuggestions: ['Give three examples of AI used in Indian agriculture or healthcare.'],
      },
    },
  },
  {
    id: 'cybersecurity-basics',
    title: 'Internet and Cybersecurity Basics',
    subject: 'Computer Science',
    topic: 'Digital Safety',
    difficulty: 'Beginner',
    estimatedMinutes: 10,
    objectives: [
      'Understand how HTTPS encryption protects online accounts',
      'Spot phishing links, fake KYC calls, and OTP scams',
    ],
    quizId: 'quiz-computers-ai',
    content: {
      en: {
        summary: 'Essential habits to stay safe online while studying, browsing, or helping family with digital payments.',
        beginnerExplanation: 'Lock your accounts with strong passwords, check links before clicking, and treat your OTP like the key to your home.',
        explanation: [
          'Always look for HTTPS before entering passwords on any website.',
          'Never share an OTP or UPI PIN with anyone — you only enter a UPI PIN to send money, never to receive money.',
        ],
        stepByStep: ['Verify the website URL and HTTPS lock.', 'Never read an OTP aloud to callers.', 'Use strong, unique passwords for each account.'],
        realWorldExampleTitle: 'Staying Safe from Fake UPI Links',
        realWorldExample: 'If a stranger sends a QR code asking you to enter your UPI PIN to receive prize money, stop immediately — entering a PIN sends money out.',
        keyPoints: ['Legitimate banks never ask for your OTP over the phone.'],
        keyTerms: [{ term: 'Phishing', definition: 'Fraudulent messages designed to trick people into sharing passwords or bank details.' }],
        practiceQuestions: ['Why should you never enter a UPI PIN to receive money?'],
        followUpSuggestions: ['How do I create a strong password that is easy to remember?'],
      },
    },
  },
  {
    id: 'acids-bases-salts',
    title: 'Acids, Bases and Salts',
    subject: 'Chemistry',
    topic: 'Everyday Chemistry',
    difficulty: 'Beginner',
    estimatedMinutes: 11,
    objectives: [
      'Differentiate acids and bases using indicators and the pH scale',
      'Understand neutralization reactions in daily life',
    ],
    quizId: 'quiz-photosynthesis',
    content: {
      en: {
        summary: 'See how chemistry lives right inside your kitchen — from sour tamarind and lemon to soapy water and antacids.',
        beginnerExplanation: 'Acids are sour (pH < 7), bases feel soapy (pH > 7), and pure water sits right in the middle at neutral pH 7.',
        explanation: [
          'Acids (like citric acid in lemons and lactic acid in curd) taste sour and turn blue litmus red.',
          'Bases (like soap solution and baking soda) feel slippery and turn red litmus blue. Mixing an acid and base forms salt and water.',
        ],
        stepByStep: ['Test substance with litmus or natural indicator.', 'Check pH: below 7 is acidic, 7 is neutral, above 7 is basic.'],
        realWorldExampleTitle: 'Turmeric Stain Test & Antacids',
        realWorldExample: 'Soap turns a yellow turmeric stain reddish-brown because turmeric is a natural base indicator.',
        keyPoints: ['Acid + Base → Salt + Water (Neutralization).'],
        keyTerms: [{ term: 'Neutralization', definition: 'Reaction between an acid and a base producing salt and water.' }],
        practiceQuestions: ['What is the pH of pure water?'],
        followUpSuggestions: ['Give more kitchen examples of acids and bases.'],
      },
    },
  },
  {
    id: 'water-cycle-monsoons',
    title: 'Water Cycle & Indian Monsoons',
    subject: 'Science',
    topic: 'Earth & Climate',
    difficulty: 'Beginner',
    estimatedMinutes: 10,
    objectives: [
      'Explain evaporation, condensation, and precipitation',
      'Understand why moist ocean winds bring Indian monsoon rain',
    ],
    quizId: 'quiz-photosynthesis',
    content: {
      en: {
        summary: 'Follow a drop of ocean water as sunlight lifts it into monsoon clouds and brings life-giving rain across India.',
        beginnerExplanation: 'Sun heats water up (Evaporation) → Cool sky forms clouds (Condensation) → Heavy clouds drop rain (Precipitation).',
        explanation: [
          'Summer heat warms oceans and rivers, turning liquid water into water vapour that rises into the atmosphere.',
          'Cooler upper air condenses vapour into clouds, which return water to Earth as monsoon rain.',
        ],
        stepByStep: ['Evaporation lifts water vapour.', 'Condensation forms clouds.', 'Precipitation brings rainfall back to land and rivers.'],
        realWorldExampleTitle: 'Southwest Monsoon Over the Western Ghats',
        realWorldExample: 'Every June, moisture-rich winds blow from the Arabian Sea, rise over the Western Ghats, cool down, and bring monsoon rainfall.',
        keyPoints: ['Rainwater harvesting stores monsoon water for dry months.'],
        keyTerms: [{ term: 'Condensation', definition: 'Water vapour cooling to turn back into tiny liquid cloud droplets.' }],
        practiceQuestions: ['What are the three main stages of the water cycle?'],
        followUpSuggestions: ['Why does the Western Ghats receive heavy rainfall?'],
      },
    },
  },
  {
    id: 'spoken-english-foundations',
    title: 'Spoken English & Sentence Structure',
    subject: 'English',
    topic: 'Communication Skills',
    difficulty: 'Beginner',
    estimatedMinutes: 12,
    objectives: [
      'Build clear Subject + Verb + Object sentences confidently',
      'Use simple present, past, and future tenses naturally',
    ],
    quizId: 'quiz-algebra-fractions',
    content: {
      en: {
        summary: 'Master practical sentence patterns for classroom answers, interviews, and daily conversations.',
        beginnerExplanation: 'Start with WHO (Subject), then WHAT THEY DO (Verb), then THE DETAILS (Object) — keep sentences short and clear.',
        explanation: [
          'Clear English sentences follow Subject + Verb + Object: "Priya solves the science puzzle."',
          'Speaking aloud for 5 minutes every day builds fluency much faster than silent memorization.',
        ],
        stepByStep: ['Identify the subject (who).', 'Choose the right tense verb.', 'Add the object or detail clearly.'],
        realWorldExampleTitle: 'Answering Confidently in Class',
        realWorldExample: 'Say clear short sentences like "Plants make food using sunlight. This process is called photosynthesis."',
        keyPoints: ['Short, direct sentences sound confident and reduce errors.'],
        keyTerms: [{ term: 'Tense', definition: 'Verb form showing whether an action happens in the past, present, or future.' }],
        practiceQuestions: ['Change "I walk to school" into past tense and future tense.'],
        followUpSuggestions: ['Give me 5 common classroom sentences to practice aloud.'],
      },
    },
  },
  {
    id: 'indian-space-chandrayaan',
    title: 'Indian Space Programme & Chandrayaan',
    subject: 'General Knowledge',
    topic: 'Science & India',
    difficulty: 'Intermediate',
    estimatedMinutes: 10,
    objectives: [
      'Learn key milestones of ISRO from Aryabhata to Chandrayaan-3',
      'Understand why landing near the lunar south pole was historic',
    ],
    quizId: 'quiz-newtons-laws',
    content: {
      en: {
        summary: 'Discover how ISRO built world-class space missions launching satellites and exploring the Moon and Sun.',
        beginnerExplanation: 'ISRO uses efficient engineering to launch weather satellites, lunar landers (Chandrayaan-3), and solar observatories (Aditya-L1).',
        explanation: [
          'Founded in 1969, ISRO launched India’s first satellite Aryabhata in 1975.',
          'In August 2023, Chandrayaan-3 achieved a soft landing near the Moon’s south pole using the Vikram lander and Pragyan rover.',
        ],
        stepByStep: ['Rocket launches spacecraft into Earth orbit.', 'Spacecraft transfers to lunar orbit.', 'Lander slows smoothly to touch down safely.'],
        realWorldExampleTitle: 'How ISRO Satellites Help Daily Life',
        realWorldExample: 'INSAT weather satellites give early cyclone warnings to coastal states, while NavIC supports regional navigation.',
        keyPoints: ['National Space Day in India is celebrated on August 23.'],
        keyTerms: [{ term: 'ISRO', definition: 'Indian Space Research Organisation, India’s national space agency.' }],
        practiceQuestions: ['What were the names of the lander and rover on Chandrayaan-3?'],
        followUpSuggestions: ['Tell me about Aditya-L1 and Gaganyaan.'],
      },
    },
  },
];

export function getLessonById(id: string, customLessons: Lesson[] = []): Lesson {
  return (
    customLessons.find((l) => l.id === id) ??
    LESSONS.find((l) => l.id === id) ??
    LESSONS[0]
  );
}
