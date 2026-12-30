# Chikitsak

**Healthcare, made understandable.**

Chikitsak is a multilingual, voice-first healthcare accessibility platform designed around the needs of people in Uttar Pradesh. It helps people understand medical information, find nearby healthcare facilities and follow local health guidance in familiar languages.

<p align="center">
  <a href="https://chikitsak-three.vercel.app/">Live application</a> · <a href="https://chikitsak-api.onrender.com/">Backend API</a> · <a href="#product-tour">Product tour</a> · <a href="#run-locally">Run locally</a>
</p>

> **Project status:** Working prototype / hackathon project. It is not a medical device or a substitute for a qualified healthcare professional.

<p align="center">
  <img src="docs/screenshots/01-overview-languages.png" alt="Chikitsak overview showing the app in Urdu and Hindi, with its main features" width="100%" />
</p>

## What Chikitsak helps with

| Problem | Chikitsak feature |
| --- | --- |
| Medical reports are difficult to understand | Plain-language explanation of a text-based PDF or pasted report |
| Language barriers make healthcare harder to access | Interface in English, Hindi, Urdu, Bhojpuri and Awadhi, plus voice interaction |
| People struggle to find nearby care | Map and directory of doctors, clinics and hospitals |
| Local health information is hard to discover | Seasonal guidance and local health headlines |
| Medical documents become scattered | Sign-in with saved documents and report summaries |
| Text-heavy apps can be difficult to use | Simple, responsive screens with voice-first workflows |

## Product tour

### 1. Home dashboard

One starting point for the voice assistant, medical reports, nearby care, local health updates and nutrition.

<p align="center">
  <img src="docs/screenshots/02-home-dashboard.png" alt="Home dashboard in English with voice, report, nearby care, health update and nutrition options" width="90%" />
</p>

### 2. Voice assistant

Speak naturally and follow the live transcript. The assistant replies in text and speech and asks a follow-up question. Urdu can be selected explicitly.

<p align="center">
  <img src="docs/screenshots/04-voice-assistant.png" alt="Voice assistant with a Hindi conversation about a headache" width="90%" />
</p>

### 3. Medical report simplifier

**Upload** a text-based PDF, or paste the report text.

<p align="center">
  <img src="docs/screenshots/05-report-upload.png" alt="Report upload screen with a dummy PDF and the start of its Hindi explanation" width="90%" />
</p>

**Understand** each result, its reference range, the important findings and questions to ask a doctor.

<p align="center">
  <img src="docs/screenshots/06-report-results.png" alt="Simplified report in Hindi with test results, findings and questions for the doctor" width="90%" />
</p>

### 4. Nearby doctors and hospitals

Search by city, area or PIN code, or use your location. Filter by doctor, clinic or hospital and open directions.

<p align="center">
  <img src="docs/screenshots/03-nearby-care.png" alt="Map and list of healthcare facilities in Meerut, shown in Hindi" width="90%" />
</p>

### 5. Local health information

Seasonal prevention guidance and health headlines for your area, with headline translation.

<p align="center">
  <img src="docs/screenshots/07-local-health.png" alt="Local health information page for Meerut with seasonal guidance and headlines" width="90%" />
</p>

### Also included

- **Nutrition:** food nutrients, daily meals and seasonal diseases.
- **Reminders:** medication and appointment reminders, with notifications while the app is open.
- **Profile:** app language and light or dark theme.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite, React Router |
| Styling and icons | CSS, Lucide React |
| Maps | Leaflet, React Leaflet, OpenStreetMap |
| Backend | Node.js, Express |
| Authentication | Firebase Authentication, Firebase Admin |
| Database and file storage | Supabase |
| Medical report explanation | Gemini, with Groq fallback |
| Voice transcription | Sarvam Dictate WebSocket |
| Voice generation | Sarvam Bulbul; browser speech synthesis fallback |
| PDF extraction | pdf-parse v2 |
| Facility data | OpenStreetMap Overpass API |

## Architecture overview

1. The React/Vite client handles navigation, language selection, forms, maps and microphone interaction.
2. The Express API keeps provider credentials server-side and handles AI requests, PDF extraction, authentication checks and data access.
3. Firebase Authentication provides user identity. The backend verifies Firebase ID tokens before accessing private medical records.
4. Supabase stores medical document metadata, files and saved summaries.
5. For report simplification, the backend extracts text from a PDF, sends the extracted text to the configured AI provider, validates/normalizes the structured response and returns the explanation to the client.
6. Nearby facility searches are made by the backend to public OpenStreetMap Overpass services.

## Run locally

### Requirements

- Node.js 20.16 or newer
- npm
- Firebase project (for sign-in and authenticated records)
- Supabase project (for persistent medical documents)
- API credentials for the features you want to run

### Install

```bash
git clone https://github.com/axay-gamedev/chikitsak.git
cd chikitsak
npm install
```

Create a local `.env` file from the example:

```bash
cp .env.example .env
```

Add the required values to `.env`. Never commit this file or expose server-side keys in frontend code.

Start the frontend and backend together:

```bash
npm run dev:full
```

Open [http://localhost:5173](http://localhost:5173).

To run only the frontend:

```bash
npm run dev
```

To run only the API:

```bash
npm run server
```

Create a production frontend build:

```bash
npm run build
npm run preview
```

## Environment variables

### Backend (Render or local `.env`)

| Variable | Purpose |
| --- | --- |
| `CLIENT_ORIGIN` | Allowed frontend origin(s), comma-separated if needed |
| `GROQ_API_KEY` | Groq API key for configured AI features and report fallback |
| `GROQ_MODEL` | Groq model for voice responses |
| `GROQ_REPORT_MODEL` | Optional Groq model for report fallback |
| `GEMINI_API_KEY` | Gemini API key |
| `GEMINI_MODEL` | Optional Gemini model for voice responses |
| `GEMINI_REPORT_MODEL` | Optional Gemini model for medical report explanations |
| `SARVAM_API_KEY` | Sarvam transcription and speech-generation API key |
| `SARVAM_TTS_MODEL` | Sarvam text-to-speech model |
| `SARVAM_TTS_HI_SPEAKER` | Hindi voice |
| `SARVAM_TTS_EN_SPEAKER` | English voice |
| `SARVAM_TTS_MIXED_SPEAKER` | Hindi-English mixed voice |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service-role key; server-side only |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Firebase Admin service-account JSON; server-side only |
| `PORT` | Local API port; Render supplies this automatically |

### Frontend (Vercel)

Set the public Firebase web-app configuration as Vercel environment variables:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_APP_ID=
```

Do **not** put Gemini, Groq, Sarvam, Supabase service-role or Firebase Admin secrets in Vite variables. Vite variables are included in the browser bundle.

## Medical report simplifier

The report feature accepts PDF files up to 12 MB and extracts embedded text before asking the AI provider for a structured explanation. Gemini is attempted first and Groq is used as a fallback when configured.

- Text-based PDFs are supported.
- Image-only/scanned PDFs require OCR; OCR is not currently enabled.
- A PDF may be saved even if extraction or explanation fails, provided the user is signed in and storage is configured.
- Report explanations are educational summaries, not diagnoses or treatment recommendations.
- Users should remove unnecessary personal identifiers before uploading documents.

If a PDF fails, try exporting it again using **Print → Save as PDF**, or paste its text into the report text box.

## Voice assistant

The `/voice` route uses Sarvam Dictate's WebSocket endpoint:

`wss://api.sarvam.ai/v2/dictate/ws`

Audio is captured as mono 16 kHz Linear16 PCM and proxied through Express so the Sarvam API key is not exposed in the browser. The client accumulates final transcript segments and ends the dictation session before submitting the combined transcript. The backend generates a response and uses Sarvam Bulbul for speech output where supported; browser speech synthesis is a fallback.

Urdu can be selected explicitly for transcription. Automatic language detection and dialect recognition can vary. Bhojpuri and Awadhi are not separately guaranteed by the speech provider, so accuracy should be evaluated with native speakers. Urdu speech output depends on the browser's installed voices.

Official protocol reference: https://docs.sarvam.ai/api-reference/dictate/ws

## Nearby doctors and healthcare facilities

The nearby-care screen uses Leaflet and OpenStreetMap tiles. It requests browser geolocation, supports searching an area, and queries doctors, clinics and hospitals through OpenStreetMap Overpass services. Results can be filtered and opened for directions.

OpenStreetMap is community-maintained and is **not a verified medical-provider registry**. Listings may be missing, outdated or incorrectly classified. A map pin does not confirm a doctor's registration, availability, specialty or quality. Contact the facility and verify details before travelling. Public Overpass services have usage limits and may temporarily be unavailable.

## Deployment

The current deployment setup uses:

- **Frontend:** Vercel — https://chikitsak-three.vercel.app/
- **Backend:** Render — https://chikitsak-api.onrender.com/

The Vercel rewrite forwards `/api/*` requests to the Render API. Configure the environment variables above on the correct service and add the deployed Vercel domain to Firebase Authentication's authorized domains.

## Safety, privacy and limitations

Chikitsak is an information and navigation prototype, not a doctor, emergency service or clinically validated decision-support system.

- Do not use AI-generated explanations to make treatment decisions.
- AI replies can be wrong. The voice assistant is instructed not to prescribe medicines or doses, but it may still do so; do not act on such advice without asking a doctor or pharmacist.
- In an emergency in India, call **112** or go to the nearest emergency department.
- Nearby listings are community-sourced and must be independently verified.
- Do not upload patient information unless you understand the storage and provider data-handling implications.
- Before a public healthcare pilot, complete clinical review, security testing, privacy/legal review, consent and retention policies, and language-specific usability testing.

## Roadmap

- [x] Responsive patient-facing web application
- [x] Multilingual UI foundation
- [x] Voice assistant prototype
- [x] Medical report PDF/text simplification flow
- [x] Authenticated saved medical documents and summaries
- [x] Nearby-care map and facility filters
- [x] Local health guidance and translated headline support
- [ ] OCR for scanned/image-based medical PDFs
- [ ] Verified healthcare-provider directory and richer provider details
- [ ] Clinical review and validation of medical content and escalation pathways
- [ ] Accessibility and low-network testing with target users
- [ ] Privacy, security and operational readiness for a real-world pilot

## Contributing

Issues and suggestions are welcome. For changes involving medical content, safety language or translations, include the source and request review from qualified clinicians or native-language reviewers.

---

Built with the goal of making healthcare information easier to understand and access.
