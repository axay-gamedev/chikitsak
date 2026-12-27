# Chikitsak

**Healthcare, made understandable.** A voice-first, multilingual patient experience concept for improving healthcare accessibility across Uttar Pradesh.

## Current prototype

- Responsive patient-facing web app (desktop and mobile)
- Language selector: Hindi, English, Bhojpuri, Awadhi, Urdu
- Browser speech-to-text input where supported
- Guided symptom questions
- Conservative safety guidance with emergency escalation messaging
- Nearby-care map using OpenStreetMap tiles and community healthcare listings (coverage varies)
- Report text capture UI with explicit placeholder for secure AI integration
- Mobile navigation, accessibility-minded typography, low-complexity layout

## Run locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Important safety and data status

This repository currently contains a **frontend prototype**, not a clinical product. Triage is not a validated medical decision-support model. Nearby facilities are sample data and are not verified. Report simplification is a UI demonstration only; it does not yet interpret uploaded reports. Do not use this prototype to make clinical decisions or delay care. In India, emergency assistance can be reached at 112.

Before a real pilot:
1. Have clinical pathways reviewed and approved by qualified clinicians.
2. Use validated, conservative escalation rules; test false negatives and language-specific failure modes.
3. Connect a verified healthcare directory and geospatial provider; show source, last-updated time, and phone confirmation.
4. Build a secure backend for authentication, consent, encrypted storage, auditing, retention, and deletion.
5. Add document OCR and a constrained language-model pipeline that preserves units, reference ranges, uncertainty, and source snippets.
6. Obtain privacy, security, legal, and clinical review before collecting health data.

## Suggested architecture

- **Frontend:** React + Vite (this repository)
- **API:** FastAPI or Express
- **Voice:** browser Speech Recognition for prototype; evaluate Indic ASR for production
- **Language support:** reviewed translations and local-language speech evaluation
- **Triage:** clinician-authored protocol/rules first; model can collect and summarize, never independently diagnose
- **Reports:** OCR → structured extraction → range/context checks → grounded plain-language explanation → clinician escalation
- **Nearby care:** verified facility data + geocoding + routing provider

## Roadmap

- [x] Patient home and navigation
- [x] Multilingual UI foundation
- [x] Voice input prototype
- [x] Guided symptom capture
- [x] Demo care directory and report helper
- [ ] Backend API and persistence
- [ ] Clinical review and validated triage pathways
- [x] OpenStreetMap nearby-care map and directions prototype
- [ ] Verified UP facility dataset and clinical/provider validation
- [ ] Secure OCR/report processing
- [ ] Accessibility and low-network testing with target users


## Conversational voice assistant

The `/voice` route uses Sarvam Dictate's live WebSocket for partial transcripts and completed utterances. Audio is captured as mono 16 kHz Linear16 PCM and proxied through Express so the Sarvam key is never exposed in the browser. Speech turns separated by pauses are accumulated until the user presses Finish; the app sends `end` and waits for `session.end` before sending the combined transcript to Gemini and speaking the reply with Sarvam Bulbul where supported. Urdu speech recognition is supported by Sarvam, but Sarvam Bulbul TTS currently does not list Urdu; the browser speech synthesis fallback may or may not have an Urdu voice installed.

### Configure local development

1. Copy `.env.example` to `.env`.
2. Add `SARVAM_API_KEY` and `GEMINI_API_KEY` to `.env` (never commit `.env`).
3. Run `npm install`.
4. Run `npm install` to refresh `package-lock.json` after dependency changes.
5. Run `npm run dev:full` to start the Vite frontend and Express API together.
6. Open `http://localhost:5173/voice` and allow microphone access.

The voice API is a prototype. Do not submit real patient-identifiable or sensitive medical information. Free-tier AI provider terms, quotas and data handling must be reviewed before any real clinical pilot.


## Nearby healthcare map

The `/nearby` React route uses Leaflet + OpenStreetMap tiles. It requests browser geolocation (with a Meerut city-centre fallback), lets users search an area with Nominatim, and queries nearby doctor/clinic/hospital features from the OpenStreetMap Overpass API. Results are sorted by approximate straight-line distance and link to OpenStreetMap directions. No map API key is required for this prototype.

OpenStreetMap data is community-maintained and is not a verified medical-provider registry. Listings can be missing, stale or misclassified; do not treat a pin as proof of registration, availability or quality. Verify details with the facility before travelling. Public OSM services have usage limits and may occasionally be unavailable.


### Voice transcription provider

The `/voice` route uses Sarvam Dictate's live WebSocket endpoint (`wss://api.sarvam.ai/v2/dictate/ws`), not Saaras Realtime. The server authenticates with `SARVAM_API_KEY` and proxies audio from the browser. The client sends mono 16 kHz Linear16 PCM as base64 `audio_input` messages, displays `transcript.partial`, accumulates each `dictation.final` by `utterance_idx`, and sends `end` before waiting for `session.end`. This matters because closing the socket without `end` can discard the last turn. The selected Dictate mode is `codemix`; users can choose automatic detection, Hindi, English or Urdu. Automatic detection covers Hindi, English and several other Indian languages; Urdu is sent explicitly as `ur-IN`.

Sarvam Dictate's automatic language detection covers Hindi, English and several other Indian languages. Urdu is supported by an explicit `ur-IN` language selection but is not in the documented auto-detection set; Bhojpuri and Awadhi are not separately listed as language codes and may be recognized as Hindi, with variable accuracy. Do not claim reliable dialect support without testing with native speakers.

Official protocol reference: https://docs.sarvam.ai/api-reference/dictate/ws


## Voice LLM configuration

The voice response route defaults to `gemini-3.5-flash-lite` for lower-latency replies. If your local `.env` already defines `GEMINI_MODEL`, update that value too; environment variables override the server default:

```env
GEMINI_MODEL=gemini-3.5-flash-lite
```

Restart the backend after changing the model. Compare real first-audio/first-text latency and clinician-reviewed Hindi/English triage quality before treating this as the production model.


### Voice LLM provider: Groq

The voice response route uses Groq's OpenAI-compatible Chat Completions API with `openai/gpt-oss-20b` by default. Configure these backend environment variables:

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b
```

The Groq key stays on the Express server and is never sent to the React client. Voice replies use Groq; Gemini environment variables may still be used by other application features. GPT-OSS reasoning is set to low and hidden from the user-facing answer to keep spoken replies concise. The API request has a 15-second timeout.


### Voice output (Sarvam Bulbul v4 Flash)

Groq generates the assistant's response text. The backend then sends that text to Sarvam Bulbul v4 Flash for natural Hindi, English or code-mixed audio. The existing `SARVAM_API_KEY` is reused; no additional key is required. The API returns base64 WAV audio to the React client, which plays it directly. Browser speech synthesis remains a fallback if TTS fails.

Optional backend settings:

```env
SARVAM_TTS_MODEL=bulbul:v4-flash
SARVAM_TTS_HI_SPEAKER=aparna_hi_customer
SARVAM_TTS_EN_SPEAKER=aparna_en_companion
SARVAM_TTS_MIXED_SPEAKER=simran_enhi_companion
```

Hindi replies use `hi-IN`; English replies use `en-IN`; mixed Devanagari/Latin replies use Hindi normalization and a code-mixed persona. Urdu TTS is not currently supported by Bulbul and falls back to the browser voice. Bulbul supports 11 Indian languages and English; it accepts Indic text in native script and code-mixed text.
