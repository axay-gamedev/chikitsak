import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';

import { createServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';


const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 12 * 1024 * 1024 } });
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(',') || true }));
app.use(express.json({ limit: '1mb' }));
const PORT = process.env.PORT || 3001;
const httpServer = createServer(app);
const voiceSockets = new WebSocketServer({ server: httpServer, path: '/api/voice/stream' });

function ttsLanguage(code, transcript) {
  const c = (code || '').toLowerCase();
  if (c.includes('ur') || /[\u0600-\u06FF]/.test(transcript)) return 'ur-IN';
  if (c.includes('en')) return 'en-IN';
  if (c.includes('bn')) return 'bn-IN';
  if (c.includes('ta')) return 'ta-IN';
  if (c.includes('te')) return 'te-IN';
  if (c.includes('mr')) return 'mr-IN';
  if (c.includes('gu')) return 'gu-IN';
  if (c.includes('kn')) return 'kn-IN';
  if (c.includes('ml')) return 'ml-IN';
  if (c.includes('pa')) return 'pa-IN';
  return 'hi-IN';
}

app.get('/api/health', (_req, res) => res.json({
  ok: true,
  configured: { sarvam: Boolean(process.env.SARVAM_API_KEY), gemini: Boolean(process.env.GEMINI_API_KEY) }
}));

app.post('/api/voice/turn', upload.single('audio'), async (req, res) => {
  try {
    const sarvamKey = process.env.SARVAM_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;
    if (!sarvamKey || !geminiKey) return res.status(503).json({ error: 'Add SARVAM_API_KEY and GEMINI_API_KEY to the backend .env file.' });
    if (!req.file) return res.status(400).json({ error: 'No audio was received.' });

    const form = new FormData();
    form.append('file', new Blob([req.file.buffer], { type: req.file.mimetype || 'audio/webm' }), 'voice.webm');
    form.append('model', 'saaras:v4');
    form.append('mode', 'codemix');
    form.append('language_code', 'unknown');
    form.append('keyterms', JSON.stringify(['बुखार','खांसी','सांस','दवा','डॉक्टर','अस्पताल','ब्लड प्रेशर','शुगर','डायबिटीज','Meerut','Modinagar','PHC','CHC']));
    const stt = await fetch('https://api.sarvam.ai/speech-to-text', {
      method: 'POST', headers: { 'api-subscription-key': sarvamKey }, body: form
    });
    const sttData = await stt.json();
    if (!stt.ok) return res.status(502).json({ error: sttData.message || sttData.error || 'Speech recognition failed.' });
    const transcript = sttData.transcript || sttData.text;
    if (!transcript?.trim()) return res.status(422).json({ error: 'I could not understand that audio. Please try again.' });

    let history = [];
    try { history = JSON.parse(req.body.history || '[]'); } catch {}
    const contents = (Array.isArray(history) ? history.slice(-10) : [])
      .filter(m => ['user','assistant'].includes(m.role) && typeof m.text === 'string')
      .map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text.slice(0, 1800) }] }));
    contents.push({ role: 'user', parts: [{ text: transcript }] });

    const instructions = 'You are Chikitsak, a kind healthcare navigation assistant for people in India. Reply in the same language and script as the latest user message. Understand Hindi, Bhojpuri, Awadhi, Urdu, English and code-mixing. Use short, natural spoken sentences. Ask one useful follow-up question at a time. Do not diagnose, prescribe medicines or dosages, or claim certainty. Help collect symptoms and guide users towards qualified care. If the user reports severe breathing difficulty, chest pain, fainting, confusion, stroke signs, severe bleeding or rapid deterioration, tell them to seek emergency care immediately and call 112 in India. Never delay urgent care. Say you are an AI assistant, not a doctor. Do not request Aadhaar, full name, phone number or other identifying details.';
    const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
    const brain = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + geminiKey, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: instructions }] },
        contents,
        generationConfig: { temperature: 0.35, maxOutputTokens: 220 }
      })
    });
    const brainData = await brain.json();
    if (!brain.ok) return res.status(502).json({ error: brainData.error?.message || 'Gemini conversation failed. Check model access and quota.' });
    const reply = brainData.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
    if (!reply) {
      console.error('[voice] Gemini returned no text', JSON.stringify(brainData).slice(0, 1000));
      return res.status(502).json({ error: 'Gemini returned no text. Check the backend terminal for the provider response.' });
    }

    const language = sttData.language_code || sttData.language || 'unknown';
    const tts = await fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'api-subscription-key': sarvamKey },
      body: JSON.stringify({
        text: reply.slice(0, 2400),
        language_code: ttsLanguage(language, transcript),
        model: 'bulbul:v4-flash',
        speaker: 'shubh_enhi_ads'
      })
    });
    const ttsData = await tts.json();
    const audio = tts.ok ? (ttsData.audios?.[0] || null) : null;
    res.json({ transcript, reply, language, audio, audioWarning: audio ? null : 'Speech generation failed; text reply is available.' });
  } catch (err) {
    console.error('Voice API error:', err);
    res.status(500).json({ error: 'Voice API server error. Check backend logs.' });
  }
});


app.post('/api/voice/respond', async (req, res) => {
  try {
    const { transcript, history = [], language = 'unknown' } = req.body || {};
    const geminiKey = process.env.GEMINI_API_KEY;
    const sarvamKey = process.env.SARVAM_API_KEY;
    if (!geminiKey || !sarvamKey) return res.status(503).json({ error: 'Add SARVAM_API_KEY and GEMINI_API_KEY to the backend .env file.' });
    if (typeof transcript !== 'string' || !transcript.trim()) return res.status(400).json({ error: 'No transcript was received.' });
    const contents = (Array.isArray(history) ? history.slice(-10) : [])
      .filter(m => ['user','assistant'].includes(m.role) && typeof m.text === 'string')
      .map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text.slice(0, 1800) }] }));
    contents.push({ role: 'user', parts: [{ text: transcript.slice(0, 12000) }] });
    const instructions = 'You are Chikitsak, a kind healthcare navigation assistant for people in India. Reply in the same language and script as the latest user message. Understand Hindi, Bhojpuri, Awadhi, Urdu, English and code-mixing. Use short, natural spoken sentences. Ask one useful follow-up question at a time. Do not diagnose, prescribe medicines or dosages, or claim certainty. Help collect symptoms and guide users towards qualified care. If the user reports severe breathing difficulty, chest pain, fainting, confusion, stroke signs, severe bleeding or rapid deterioration, tell them to seek emergency care immediately and call 112 in India. Never delay urgent care. Say you are an AI assistant, not a doctor. Do not request identifying details.';
    const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
    const geminiUrl = name => 'https://generativelanguage.googleapis.com/v1beta/models/' + name + ':generateContent?key=' + geminiKey;
    const geminiPayload = { system_instruction: { parts: [{ text: instructions }] }, contents, generationConfig: { temperature: 0.25, maxOutputTokens: 180 } };
    let brain = await fetch(geminiUrl(model), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(geminiPayload)
    });
    let brainRaw = await brain.text();
    let brainData;
    try { brainData = JSON.parse(brainRaw); } catch { brainData = {}; }
    if (!brain.ok && brain.status >= 500 && model !== 'gemini-3.7-flash') {
      console.error('[voice] Gemini primary model failed; retrying fallback', { model, status: brain.status, body: brainRaw.slice(0, 500) });
      brain = await fetch(geminiUrl('gemini-3.7-flash'), {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(geminiPayload)
      });
      brainRaw = await brain.text();
      try { brainData = JSON.parse(brainRaw); } catch { brainData = {}; }
    }
    if (!brain.ok) {
      console.error('[voice] Gemini request failed', { status: brain.status, model, body: brainRaw.slice(0, 1000) });
      return res.status(502).json({ error: 'Gemini failed (' + brain.status + '): ' + (brainData.error?.message || brainData.message || brainRaw.slice(0, 180) || 'Unknown provider error') });
    }
    const reply = brainData.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
    if (!reply) return res.status(502).json({ error: 'The assistant returned an empty reply.' });
    let audio = null;
    const code = (language || '').toLowerCase();
    const ttsCode = code.includes('ur') ? 'ur-IN' : code.includes('en') ? 'en-IN' : 'hi-IN';
    const tts = await fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'api-subscription-key': sarvamKey },
      body: JSON.stringify({ text: reply.slice(0, 2400), language_code: ttsCode, model: 'bulbul:v4-flash', speaker: 'shubh_enhi_ads' })
    });
    const ttsRaw = await tts.text();
    let ttsData = {};
    try { ttsData = JSON.parse(ttsRaw); } catch {}
    if (tts.ok) audio = ttsData.audios?.[0] || null;
    else console.error('[voice] TTS failed; returning text reply', { status: tts.status, body: ttsRaw.slice(0, 500) });
    res.json({ reply, audio, audioWarning: audio ? null : 'Speech generation failed; text reply is available.' });
  } catch (err) {
    console.error('[voice] Response route crashed:', err);
    res.status(500).json({ error: 'Voice backend error: ' + (err.message || 'unknown error') });
  }
});

voiceSockets.on('connection', client => {
  const sarvamKey = process.env.SARVAM_API_KEY;
  if (!sarvamKey) { client.close(1011, 'SARVAM_API_KEY is not configured'); return; }
  const params = new URLSearchParams({
    model: 'saaras:v4',
    language_code: 'auto',
    stream_type: 'fast',
    encoding: 'linear16',
    sample_rate: '16000',
    threshold: '0.25',
    mode: 'codemix',
    endpointing: 'vad',
    silence_duration_ms: '1800',
    prefix_padding_ms: '500',
    min_speech_duration_ms: '250',
    keyterms: JSON.stringify(['बुखार','खांसी','सांस','दवा','डॉक्टर','अस्पताल','ब्लड प्रेशर','शुगर','डायबिटीज','Meerut','Modinagar','PHC','CHC'])
  });
  const upstream = new WebSocket('wss://api.sarvam.ai/speech-to-text-realtime/ws?' + params.toString(), {
    headers: { 'api-subscription-key': sarvamKey }
  });
  const connectTimeout = setTimeout(() => {
    if (upstream.readyState !== WebSocket.OPEN && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({ event: 'proxy.error', message: 'Timed out connecting to Sarvam realtime. Check API key and account access.' }));
      client.close(1011, 'Sarvam connection timeout');
    }
  }, 12000);
  upstream.on('open', () => console.info('[voice] Sarvam WebSocket handshake complete; waiting for session.begin'));
  upstream.on('message', raw => {
    const message = raw.toString();
    let event;
    try { event = JSON.parse(message); } catch {}
    if (event?.event === 'session.begin') {
      clearTimeout(connectTimeout);
      console.info('[voice] Sarvam realtime session ready');
      if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify({ event: 'ready' }));
    }
    if (event?.event === 'transcript.final') console.info('[voice] final transcript received', { chars: (event.text || '').length, language: event.language || 'unknown', utterance_idx: event.utterance_idx });
    if (event?.event === 'session.end') console.info('[voice] session ended', { audio_duration_s: event.audio_duration_s, request_id: event.request_id });
    if (event?.event === 'error') console.error('[voice] Sarvam error', { code: event.code, status_code: event.status_code, message: event.message, fatal: event.is_fatal, request_id: event.request_id });
    if (client.readyState === WebSocket.OPEN) client.send(message);
    if (event?.event === 'error' && event.is_fatal && client.readyState === WebSocket.OPEN) {
      client.close(1011, event.message || 'Sarvam realtime error');
    }
  });
  upstream.on('error', err => {
    console.error('[voice] Sarvam WebSocket error:', err.message);
    if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify({ event: 'proxy.error', message: 'Sarvam realtime connection failed. Check backend terminal for details.' }));
  });
  client.on('message', data => {
    if (upstream.readyState === WebSocket.OPEN) upstream.send(data);
  });
  client.on('close', () => {
    clearTimeout(connectTimeout);
    if (upstream.readyState === WebSocket.OPEN) upstream.close();
  });
  upstream.on('close', (code, reason) => {
    clearTimeout(connectTimeout);
    console.info('[voice] Sarvam socket closed', { code, reason: reason.toString() });
    if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify({ event: 'proxy.closed', code, reason: reason.toString() }));
  });
});


httpServer.listen(PORT, () => console.log('Chikitsak API listening on port ' + PORT));
