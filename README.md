# Speak2Learn — Voice-First Multilingual AI Learning Companion

Speak2Learn is a voice-first, accessibility-focused, multilingual learning platform designed so learners can speak naturally in their preferred language (across **32 Indian and international languages plus Thanglish**), navigate hands-free, explore structured lessons, practice adaptive quizzes, and use a dedicated **Blind Mode / High-Contrast Accessibility Mode**.

---

## Key Capabilities

- **Voice-First Global Assistant & Navigation**: Speak commands from anywhere in the app (`"Open AI Tutor"`, `"Open lessons"`, `"Start a quiz"`, `"Read this page"`, `"Turn on Blind Mode"`, `"Speak slower"`, `"Switch to Tamil"`, `"மொழியை ஆங்கிலத்திற்கு மாற்று"`).
- **32-Language Global UI + Thanglish Support**: Instant application-wide language switching across English, Tamil, Hindi, Telugu, Malayalam, Kannada, Bengali, Marathi, Gujarati, Punjabi, Odia, Assamese, Urdu (RTL), Arabic (RTL), Kashmiri (RTL), Sindhi (RTL), Spanish, French, German, Portuguese, Chinese, Japanese, Korean, Russian, and more — updating navigation, headings, buttons, quizzes, welcome messages, `<html lang>` / `dir` attributes, and speech recognition/TTS locales.
- **Natural Conversational AI Tutor (Streaming SSE)**: Real-time token streaming via Gemini with natural casual conversation support (never forces unrelated lessons, subjects, or syllabus plans into everyday chat), dual-language learning mode (separate explanation language and target language), and automatic failover.
- **Multilingual Speech Synthesis (TTS) & Input (STT)**: Hybrid Web Speech API + Gemini `v1beta` neural multilingual TTS with strict non-English voice safety (never silently reads Tamil/Telugu/Hindi in an English voice), PCM-to-WAV packaging, and per-session audio caching.
- **Blind Mode & WCAG Accessibility**: Dedicated high-contrast, large-target, keyboard-accessible, screen-reader-friendly workspace with spoken page summaries and hands-free controls.
- **Private Per-Account Cloud Persistence + Zero-Key Demo Mode**:
  - **Google Sign-In + Cloud Firestore**: Strict per-UID data isolation enforced by server-side Firebase ID token RS256 JWKS verification and hardened `firestore.rules`.
  - **Explore Prototype (Demo Mode)**: Clearly labeled zero-key evaluation mode so judges and reviewers can inspect the full interface, voice navigation, 32-language switching, built-in lessons, starter quizzes, and Blind Mode immediately without private API keys.

---

## Quick Start (Docker — Zero Credentials Required)

Speak2Learn starts cleanly on `http://localhost:3000` with **no `.env` file and no private keys required**:

```bash
docker compose up --build
```

Then open **http://localhost:3000** in Chrome or Edge and click **Explore Prototype (Demo Mode)** (or sign in with Google if Firebase is authorized for your origin).

To optionally enable live Gemini AI responses in Docker:

```bash
GEMINI_API_KEY="your_real_gemini_key" docker compose up --build
```

---

## Local Development (Node.js 22+)

### Prerequisites
- **Node.js 22+** (`node -v` >= `22.x`)
- Modern Chromium-based browser (Chrome / Edge) recommended for Web Speech API microphone recognition and speech synthesis.

### Install & Run

```bash
npm install
npm run dev
```

Open **http://localhost:3000**.

### Production Build & Start (Native Node 22)

```bash
npm run build
NODE_ENV=production npm start
```

### Health Check

```bash
curl http://localhost:3000/api/health
```

Returns JSON health status (`ok`, `configured`, `authRequired`, `demoModeSupported`, `supportedLanguages`) without exposing any secrets.

---

## Environment Variables

See `.env.example` for all supported variables (safe placeholders only — never commit `.env`):

| Variable | Required? | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | Optional | Enables server-side Gemini AI streaming chat, lesson/quiz generation, transcription fallback, and Gemini neural TTS. When unset, live AI calls display a clear `"Key not set"` notice without crashing. |
| `PORT` | Optional | Server port (default: `3000`). |
| `APP_URL` | Optional | Public URL reference (default: `http://localhost:3000`). |
| `FIREBASE_PROJECT_ID` | Optional | Overrides the Firebase project ID used by backend JWT verification (`firebase-applet-config.json` is used by default). |

---

## Architecture Overview

```text
├── server.ts                  # Express server (Vite dev middleware / prod static dist + /api/* routes)
├── server/
│   ├── authMiddleware.ts      # Firebase ID token RS256 JWKS verification (email_verified, uid, auth_time)
│   └── geminiService.ts       # Gemini streaming tutor, failover watchdogs, structured lessons/quizzes, v1beta TTS
├── shared/
│   ├── languages.ts           # 32-language metadata, RTL flags, native-script switch detection, Thanglish detection
│   ├── voiceConfig.ts         # Centralized 32-language voice & Gemini TTS profiles
│   └── speechChunker.ts       # Multilingual sentence chunking for low-latency audio
├── src/
│   ├── context/               # AuthContext (Google Sign-In + Demo Mode) & AppContext (global state & voice pipeline)
│   ├── services/              # firebase.ts, aiService.ts, navigationRegistry.ts, speechRecognitionService.ts, speechSynthesisService.ts, userDataService.ts
│   ├── components/            # AppShell, BrandLogo, LanguageSelector, VoiceAssistant (GlobalVoiceDrawer)
│   ├── pages/                 # LoginPage, ProfileSetupPage, DashboardPage, AiTutorPage, ExplorePage, LessonPage, QuizPage, ProgressPage, SettingsPage, AccessibilityPage
│   └── data/                  # 32-language UI translations, built-in lessons, localized starter quizzes, spoken feedback
├── firestore.rules            # Default-deny, owner-only, verified-email Cloud Firestore security rules
├── Dockerfile                 # Multi-stage Node 22 Alpine production container (non-root user + healthcheck)
├── docker-compose.yml         # Zero-key single-command startup on port 3000:3000
└── scripts/qa-verify.ts       # Automated verification suite (multilingual, voice, TTS, security, conversation gating)
```

---

## Judge Evaluation / Demo Walkthrough

1. Start the app (`docker compose up` or `npm run dev`) and open `http://localhost:3000`.
2. Click **Explore Prototype (Demo Mode)** on the entry screen (no sign-in or API key required).
3. Test **32-Language Global UI Switching**:
   - Click the globe icon in the header and select **தமிழ் (Tamil)** or **हिन्दी (Hindi)** — notice the entire navigation, headings, buttons, and starter quizzes update immediately.
   - Open **AI Tutor** or the **Voice Drawer** and type or speak `"மொழியை ஆங்கிலத்திற்கு மாற்று"` (or `"Change language to Tamil"` / `"भाषा अंग्रेजी में बदलो"`) to see instant global application language switching.
4. Test **Voice Navigation & Blind Mode**:
   - Click **Voice** (mic button) or type `"Enable blind mode"`, `"Open quiz"`, `"Open lessons"`, or `"Open settings"`.
   - Note that browser microphone capture requires `localhost` or HTTPS and microphone permission; text input in the Voice Drawer and AI Tutor works everywhere as an instant fallback.
5. Test **Lessons & Quizzes**:
   - Open built-in lessons in **Explore**, click **Read aloud**, or complete a localized starter quiz in **Quiz**.
6. Test **Live AI Mode (Optional)**:
   - Provide `GEMINI_API_KEY` and sign in with Google to stream live Gemini AI tutor replies, generate new lessons/quizzes on any topic, and sync progress to Cloud Firestore.

---

## Automated Verification & Security

Run the verification commands:

```bash
npm run lint                 # TypeScript strict type-check (tsc --noEmit)
npm run build                # Vite production bundle build
npx eslint firestore.rules   # Firebase Firestore security rules validation
npx tsx scripts/qa-verify.ts # End-to-end automated QA, voice, multilingual & API security suite
```

### Security Highlights
- **No Exposed Secrets**: `GEMINI_API_KEY` stays strictly server-side (`process.env`) and is never bundled into frontend code.
- **Server-Side Auth Enforcement**: Every `POST /api/ai/*` route verifies Firebase RS256 ID tokens against Google's JWKS keys, checking signature, issuer, audience, expiration, `auth_time`, `sub`, and `email_verified === true`. Demo Mode never bypasses server-side authentication.
- **API Abuse & Error Hardening**: Sliding-window per-IP rate limiting on `/api/ai/*` POST routes, `X-Powered-By` disabled, `X-Content-Type-Options: nosniff`, `Cache-Control: no-store`, clean JSON 400/404/413/429 error handlers with zero stack trace leaks.
- **Firestore Isolation**: Default-deny `firestore.rules` restricting reads/writes strictly to the verified owner UID with explicit field allowlists (`hasOnly`).

---

## Known Limitations & Browser Notes

- **Microphone Access**: Browser Web Speech API (`SpeechRecognition`) works best in Chrome/Edge over `http://localhost:3000` or HTTPS; Firefox and Safari have limited or absent Web Speech Recognition support (audio recording fallback requires live Gemini transcription).
- **Zero-Key Demo Mode**: Live Gemini AI generation, neural Gemini TTS, and Firestore cloud sync require `GEMINI_API_KEY` and Google Sign-In; in zero-key mode these features honestly display `"Key not set"` / Demo Mode notices instead of faking responses.
- **Google Sign-In on Custom Domains**: Firebase Auth requires the active hostname to be listed under Authorized Domains in the Firebase Console (`localhost` is authorized by default).
