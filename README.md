# Chikitsak


<p align="center">
  <img src="docs/assets/chikitsak-feature-gallery.webp" alt="Chikitsak product screenshots: patient dashboard, nearby healthcare map, voice assistant, medical report simplifier, nutrition, local health insights and product overview" width="100%" />
</p>

<p align="center">
  <a href="https://chikitsak-three.vercel.app/">Live application</a> · <a href="https://chikitsak-api.onrender.com/">Backend API</a> · <a href="#features-at-a-glance">Features</a>
</p>

## Features at a glance

- **Patient dashboard:** A simple starting point for voice assistance, reports, nearby care, local health updates and nutrition.
- **Find care nearby:** An interactive map and searchable directory of nearby doctors, clinics and hospitals, with category filters and directions.
- **Talk to the voice assistant:** Speak naturally and view the conversation transcript, with support for Hindi, English and other listed Indian languages. Urdu can be selected explicitly.
- **Understand medical reports:** Upload a text-based PDF or paste report text to receive a structured, plain-language explanation, important findings and questions to discuss with a clinician.
- **Nutrition guidance:** Explore food information and meal suggestions in a familiar regional-language experience.
- **Local health insights:** View seasonal health guidance and local health headlines, with translation support.
- **Multilingual interface:** Switch between English, Hindi, Urdu, Awadhi and Bhojpuri.


**Healthcare, made understandable.**

Chikitsak is a multilingual, voice-first healthcare accessibility platform designed around the needs of people in Uttar Pradesh. It helps people understand medical information, find nearby healthcare facilities, and access local health guidance in familiar languages.

> **Project status:** Working prototype / hackathon project. It is not a medical device or a substitute for a qualified healthcare professional.

## What Chikitsak helps with

| Problem | Chikitsak feature |
| --- | --- |
| Medical reports are difficult to understand | Upload a text-based PDF or paste report text to receive a plain-language explanation |
| Language barriers make healthcare harder to access | Multilingual interface and voice interaction for Hindi, English, Bhojpuri, Awadhi and Urdu |
| People struggle to find nearby care | Location-based map and directory for doctors, clinics and hospitals |
| Local health information is hard to discover | Local health insights, seasonal illness guidance and translated headlines |
| Medical documents become scattered | Sign-in, saved medical documents and report summaries |
| Text-heavy apps can be difficult to use | Responsive, simplified interface with voice-first workflows |

## Main features

- **Multilingual experience:** Hindi, English, Bhojpuri, Awadhi and Urdu interface translations.
- **Voice assistant:** Browser microphone capture, live speech transcription through Sarvam Dictate, AI-generated responses and speech output through Sarvam Bulbul where supported.
- **Medical report simplifier:** PDF upload and text extraction, followed by a structured plain-language explanation using Gemini with Groq fallback.
- **Saved reports:** Authenticated users can store original PDFs and summaries in Supabase, associated with their Firebase identity.
- **Nearby doctors and facilities:** Leaflet map with OpenStreetMap data, location search, facility filters and directions.
- **Local health insights:** Seasonal health guidance and local headlines, with language translation support.
- **Responsive UI:** Designed for mobile and desktop use.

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
