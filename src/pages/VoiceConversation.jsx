import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Mic, Square, Volume2, LoaderCircle, Bot, UserRound, RotateCcw, Radio } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

function floatToPcmBase64(float32, inputRate) {
  const targetRate = 16000;
  const ratio = inputRate / targetRate;
  const length = Math.max(1, Math.floor(float32.length / ratio));
  const buffer = new ArrayBuffer(length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < length; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(float32.length, Math.max(start + 1, Math.floor((i + 1) * ratio)));
    let sum = 0;
    for (let j = start; j < end; j++) sum += float32[j];
    const sample = Math.max(-1, Math.min(1, sum / (end - start)));
    view.setInt16(i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export default function VoiceConversation() {
  const navigate = useNavigate();
  const [status, setStatus] = useState('idle');
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState('');
  const [autoContinue, setAutoContinue] = useState(true);
  const [interim, setInterim] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [speechLanguage, setSpeechLanguage] = useState('auto');
  const socketRef = useRef(null);
  const streamRef = useRef(null);
  const contextRef = useRef(null);
  const processorRef = useRef(null);
  const sourceRef = useRef(null);
  const gainRef = useRef(null);
  const audioRef = useRef(null);
  const historyRef = useRef([]);
  const transcriptRef = useRef([]);
  const turnsRef = useRef(new Map());
  const interimRef = useRef('');
  const finishingRef = useRef(false);
  const autoRef = useRef(false);
  const framesSentRef = useRef(0);
  const silenceTimerRef = useRef(null);
  const restartTimerRef = useRef(null);

  useEffect(() => { historyRef.current = messages; }, [messages]);
  useEffect(() => { autoRef.current = autoContinue; }, [autoContinue]);

  function releaseMic() {
    if (silenceTimerRef.current) { window.clearTimeout(silenceTimerRef.current); silenceTimerRef.current = null; }
    if (processorRef.current) processorRef.current.onaudioprocess = null;
    try { processorRef.current?.disconnect(); sourceRef.current?.disconnect(); gainRef.current?.disconnect(); } catch {}
    processorRef.current = null; sourceRef.current = null; gainRef.current = null;
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    contextRef.current?.close().catch(() => {});
    contextRef.current = null;
  }

  useEffect(() => () => {
    releaseMic();
    socketRef.current?.close();
    audioRef.current?.pause();
    if (silenceTimerRef.current) window.clearTimeout(silenceTimerRef.current);
    if (restartTimerRef.current) window.clearTimeout(restartTimerRef.current);
  }, []);

  async function startRecording() {
    setError(''); setInterim(''); interimRef.current = ''; setElapsed(0);
    transcriptRef.current = [];
    turnsRef.current = new Map();
    framesSentRef.current = 0;
    finishingRef.current = false;
    if (!navigator.mediaDevices?.getUserMedia || !window.WebSocket || !window.AudioContext) {
      setError('Live microphone streaming is not supported in this browser. Try Chrome on localhost or HTTPS.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      streamRef.current = stream;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(protocol + '//' + window.location.host + '/api/voice/stream?language_code=' + encodeURIComponent(speechLanguage));
      socketRef.current = socket;
      await new Promise((resolve, reject) => {
        let ready = false;
        const timeout = window.setTimeout(() => reject(new Error('Sarvam did not confirm session.begin within 12 seconds. Check the backend terminal and Sarvam API key/quota.')), 12000);
        socket.onmessage = event => {
          let data;
          try { data = JSON.parse(event.data); }
          catch { return; }
          if (data.event === 'ready') { ready = true; clearTimeout(timeout); resolve(); return; }
          if (!ready && (data.event === 'proxy.error' || data.event === 'error')) {
            clearTimeout(timeout);
            reject(new Error((data.code ? data.code + ': ' : '') + (data.message || 'Sarvam rejected the realtime session.')));
            return;
          }
          handleSocketMessage(data);
        };
        socket.onerror = () => { clearTimeout(timeout); reject(new Error('Could not connect to live speech recognition.')); };
        socket.onclose = event => {
          clearTimeout(timeout);
          if (!ready) reject(new Error('Sarvam socket closed before session.begin (code ' + event.code + '): ' + (event.reason || 'No reason returned.')));
          else if (!finishingRef.current) setError(event.reason || 'Voice connection closed.');
        };
      });

      let context;
      try { context = new AudioContext({ sampleRate: 16000 }); }
      catch { context = new AudioContext(); }
      contextRef.current = context;
      await context.resume();
      const source = context.createMediaStreamSource(stream);
      const processor = context.createScriptProcessor(2048, 1, 1);
      const gain = context.createGain();
      gain.gain.value = 0;
      source.connect(processor);
      processor.connect(gain);
      gain.connect(context.destination);
      sourceRef.current = source;
      processorRef.current = processor;
      gainRef.current = gain;
      processor.onaudioprocess = event => {
        if (socket.readyState !== WebSocket.OPEN || finishingRef.current) return;
        const pcm = floatToPcmBase64(event.inputBuffer.getChannelData(0), context.sampleRate);
        socket.send(JSON.stringify({ event: 'audio_input', audio: pcm }));
        framesSentRef.current += 1;
      };
      setStatus('recording');
    } catch (err) {
      releaseMic();
      socketRef.current?.close();
      socketRef.current = null;
      setStatus('idle');
      setError(err.message || 'Could not start microphone streaming.');
    }
  }

  function handleSocketMessage(data) {
    if (data.event === 'transcript.partial') {
      interimRef.current = data.text || '';
      setInterim(interimRef.current);
      scheduleSilenceFinish();
    } else if (data.event === 'transcript.final') {
      const idx = Number.isInteger(data.utterance_idx) ? data.utterance_idx : turnsRef.current.size;
      const previous = turnsRef.current.get(idx) || {};
      turnsRef.current.set(idx, {
        ...previous,
        rawText: (data.text || '').trim(),
        language: data.language_code || previous.language || 'unknown'
      });
      interimRef.current = '';
      setInterim('');
      scheduleSilenceFinish();
    } else if (data.event === 'dictation.final') {
      const idx = Number.isInteger(data.utterance_idx) ? data.utterance_idx : turnsRef.current.size;
      const previous = turnsRef.current.get(idx) || {};
      const text = (data.text || '').trim();
      turnsRef.current.set(idx, {
        ...previous,
        text: text || previous.rawText || '',
        language: data.language_code || previous.language || 'unknown',
        degraded: data.degraded || null
      });
      interimRef.current = '';
      setInterim('');
      if (silenceTimerRef.current) { window.clearTimeout(silenceTimerRef.current); silenceTimerRef.current = null; }
      if (!text && data.degraded) {
        setError('Speech recognition could not finish this turn (' + data.degraded + '). Please try speaking a little closer to the microphone.');
      }
    } else if (data.event === 'error' || data.event === 'proxy.error') {
      setError((data.code ? data.code + ': ' : '') + (data.message || 'Live transcription failed.'));
      setStatus('idle');
      releaseMic();
    } else if (data.event === 'session.end') {
      finishTurn();
    } else if (data.event === 'proxy.closed' && !finishingRef.current) {
      setError(data.reason || 'Speech service connection closed.');
      setStatus('idle');
    }
  }

  function scheduleSilenceFinish() {
    if (!autoRef.current || finishingRef.current || status !== 'recording') return;
    if (silenceTimerRef.current) window.clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = window.setTimeout(() => {
      silenceTimerRef.current = null;
      if (autoRef.current && !finishingRef.current) stopRecording();
    }, 1700);
  }

  async function finishTurn() {
    if (finishingRef.current === 'done') return;
    finishingRef.current = 'done';
    releaseMic();
    setInterim('');
    const orderedTurns = [...turnsRef.current.entries()].sort((a, b) => a[0] - b[0]).map(([, turn]) => turn);
    const finalText = orderedTurns.map(turn => turn.text || turn.rawText).filter(Boolean).join(' ').trim();
    const legacyText = transcriptRef.current.map(item => item.text).join(' ').trim();
    const transcript = finalText || legacyText || interimRef.current.trim();
    const language = orderedTurns.find(turn => turn.language && turn.language !== 'unknown')?.language
      || transcriptRef.current.find(item => item.language && item.language !== 'unknown')?.language
      || 'unknown';
    socketRef.current?.close();
    socketRef.current = null;
    if (!transcript) {
      setStatus('idle');
      setError('Sarvam Dictate returned no completed speech. Check that the microphone captured your voice and try again.');
      return;
    }
    await sendTranscript(transcript, language);
  }

  function stopRecording() {
    if (status !== 'recording' || finishingRef.current) return;
    finishingRef.current = true;
    setStatus('processing');
    const sentFrames = framesSentRef.current;
    releaseMic();
    const socket = socketRef.current;
    if (!sentFrames) {
      socket?.close();
      socketRef.current = null;
      setStatus('idle');
      setError('No microphone audio frames were captured. Check the selected microphone and browser microphone permission.');
      return;
    }
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ event: 'end' }));
    else {
      socket?.close();
      setStatus('idle');
      setError('Voice connection was lost before the transcript was finalized.');
    }
  }

  async function sendTranscript(transcript, language) {
    setStatus('processing');
    try {
      const response = await fetch('/api/voice/respond', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript, language, history: historyRef.current.slice(-10) })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Voice response failed.');
      const next = [...historyRef.current,
        { role: 'user', text: transcript, language },
        { role: 'assistant', text: data.reply, language }];
      historyRef.current = next;
      setMessages(next);
      if (data.audio) {
        const audio = new Audio('data:audio/wav;base64,' + data.audio);
        audioRef.current = audio;
        setStatus('speaking');
        audio.onended = () => { setStatus('idle'); if (autoRef.current) restartTimerRef.current = window.setTimeout(() => { if (autoRef.current) startRecording(); }, 650); };
        audio.onerror = () => { setStatus('idle'); setError('Reply audio could not be played.'); };
        await audio.play();
      } else if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(data.reply);
        utterance.lang = language.toLowerCase().includes('en') ? 'en-IN' : language.toLowerCase().includes('ur') ? 'ur-IN' : 'hi-IN';
        utterance.onend = () => { setStatus('idle'); if (autoRef.current) restartTimerRef.current = window.setTimeout(() => { if (autoRef.current) startRecording(); }, 650); };
        utterance.onerror = () => setStatus('idle');
        setStatus('speaking');
        window.speechSynthesis.speak(utterance);
      } else setStatus('idle');
    } catch (err) {
      setError(err.message || 'Something went wrong. Check backend logs and API configuration.');
      setStatus('idle');
    }
  }

  function clearConversation() {
    audioRef.current?.pause();
    if (silenceTimerRef.current) window.clearTimeout(silenceTimerRef.current);
    if (restartTimerRef.current) window.clearTimeout(restartTimerRef.current);
    window.speechSynthesis?.cancel();
    socketRef.current?.close();
    releaseMic();
    finishingRef.current = true;
    transcriptRef.current = [];
    turnsRef.current = new Map();
    interimRef.current = '';
    historyRef.current = [];
    setMessages([]); setInterim(''); setError(''); setStatus('idle');
  }

  useEffect(() => {
    if (status !== 'recording') return;
    const timer = window.setInterval(() => setElapsed(value => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  const labels = {
    idle: 'Tap once to start a hands-free conversation',
    recording: 'Listening… I’ll send after a short pause',
    processing: 'Preparing your response…',
    speaking: 'Chikitsak is speaking…'
  };

  return <div className="voice-page">
    <button className="back-btn" onClick={() => navigate('/')}><ArrowLeft size={17}/> Back to home</button>
    <div className="voice-page-heading">
      <span className="step-tag">CHIKITSAK VOICE ASSISTANT · LIVE</span>
      <h1>बोलिए, हम सुन रहे हैं।</h1>
      <p>Tap Start once. Speak naturally; after a 1–2 second pause I’ll send your message, reply aloud, then listen again automatically.</p>
    </div>
    <div className="voice-status-card">
      <div className={'voice-orb ' + status}><div className="voice-orb-core">
        {status === 'processing' ? <LoaderCircle className="spin" size={32}/> : status === 'speaking' ? <Volume2 size={32}/> : status === 'recording' ? <Radio size={32}/> : <Mic size={32}/>}
      </div></div>
      <b>{labels[status]}</b>
      <small>Automatic detection supports Hindi, English and other listed Indian languages. Choose Urdu explicitly.</small>
      <label className="voice-language-select">Speech language
        <select value={speechLanguage} onChange={event => setSpeechLanguage(event.target.value)} disabled={status !== 'idle'}>
          <option value="auto">Automatic (Hindi / English / supported languages)</option>
          <option value="hi-IN">Hindi</option>
          <option value="en-IN">English</option>
          <option value="ur-IN">Urdu</option>
        </select>
      </label>
      {status === 'recording' && <small>Recording time: {elapsed}s · I’ll detect when you finish speaking.</small>}
      <button className={status === 'recording' ? 'stop-voice-btn' : 'start-voice-btn'} onClick={status === 'recording' ? stopRecording : startRecording} disabled={status === 'processing' || status === 'speaking'}>
        {status === 'recording' ? <><Square size={17}/> Send now</> : status === 'processing' ? <><LoaderCircle className="spin" size={17}/> Processing</> : status === 'speaking' ? <><Volume2 size={17}/> Speaking</> : <><Mic size={18}/> Start conversation</>}
      </button>
      {status === 'speaking' && <button className="text-btn" onClick={() => { audioRef.current?.pause(); window.speechSynthesis?.cancel(); setStatus('idle'); }}>Stop audio</button>}
      <label className="auto-listen-toggle"><input type="checkbox" checked={autoContinue} onChange={e => setAutoContinue(e.target.checked)}/> Automatically listen again after Chikitsak speaks</label>
    </div>
    {(status === 'recording' || interim) && <div className="live-transcript"><b>Live transcript</b><p>{[...turnsRef.current.values()].map(turn => turn.text || turn.rawText).filter(Boolean).join(' ')} {interim || '…'}</p><small>Check that the words look right before sending. You can keep speaking through pauses.</small></div>}
    {error && <div className="voice-error" role="alert">{error}</div>}
    <div className="conversation-head"><h2>Conversation</h2><button className="text-btn" onClick={clearConversation}><RotateCcw size={14}/> Clear</button></div>
    <div className="conversation-list">
      {messages.length === 0 && <div className="conversation-empty"><Bot size={26}/><b>Your conversation will appear here</b><span>For example: “मुझे दो दिन से बुखार है।”</span></div>}
      {messages.map((message, index) => <div className={'chat-message ' + message.role} key={index}>
        <span className="chat-avatar">{message.role === 'user' ? <UserRound size={16}/> : <Bot size={16}/>}</span>
        <div><small>{message.role === 'user' ? 'You' : 'Chikitsak'} · {message.language}</small><p>{message.text}</p></div>
      </div>)}
    </div>
    <div className="voice-safety"><b>Health safety</b><p>Chikitsak is not a doctor and cannot diagnose. For severe breathing difficulty, chest pain, fainting or rapidly worsening symptoms, seek emergency care immediately. Do not wait for an AI response.</p></div>
  </div>;
}
