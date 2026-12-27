import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Mic, Square, Volume2, LoaderCircle, Bot, UserRound, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function VoiceConversation() {
  const navigate = useNavigate();
  const [status, setStatus] = useState('idle');
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState('');
  const [autoContinue, setAutoContinue] = useState(false);
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const audioRef = useRef(null);
  const historyRef = useRef([]);

  useEffect(() => { historyRef.current = messages; }, [messages]);
  useEffect(() => () => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
    streamRef.current?.getTracks().forEach(track => track.stop());
    audioRef.current?.pause();
  }, []);

  async function startRecording() {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError('Microphone recording needs HTTPS or localhost and a supported browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : '';
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      recorderRef.current = recorder;
      recorder.ondataavailable = event => { if (event.data.size) chunksRef.current.push(event.data); };
      recorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop());
        streamRef.current = null;
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size < 1500) { setStatus('idle'); setError('I could not hear enough audio. Please try again.'); return; }
        await sendTurn(blob);
      };
      recorder.start();
      setStatus('recording');
    } catch (error) {
      setError(error.name === 'NotAllowedError' ? 'Microphone permission was denied. Allow microphone access in browser settings.' : 'Could not access your microphone.');
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === 'recording') {
      setStatus('processing');
      recorderRef.current.stop();
    }
  }

  async function sendTurn(blob) {
    setStatus('processing');
    const form = new FormData();
    form.append('audio', blob, 'voice.webm');
    form.append('history', JSON.stringify(historyRef.current.slice(-10)));
    try {
      const response = await fetch('/api/voice/turn', { method: 'POST', body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Voice service failed.');
      const next = [...historyRef.current,
        { role: 'user', text: data.transcript, language: data.language || 'auto' },
        { role: 'assistant', text: data.reply, language: data.language || 'auto' }];
      historyRef.current = next;
      setMessages(next);
      if (data.audio) {
        const audio = new Audio('data:audio/wav;base64,' + data.audio);
        audioRef.current = audio;
        setStatus('speaking');
        audio.onended = () => { setStatus('idle'); if (autoContinue) window.setTimeout(startRecording, 700); };
        audio.onerror = () => setStatus('idle');
        await audio.play();
      } else if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(data.reply);
        const lang = (data.language || '').toLowerCase();
        utterance.lang = lang.includes('ur') ? 'ur-IN' : lang.includes('en') ? 'en-IN' : 'hi-IN';
        utterance.onend = () => { setStatus('idle'); if (autoContinue) window.setTimeout(startRecording, 700); };
        utterance.onerror = () => setStatus('idle');
        setStatus('speaking');
        window.speechSynthesis.speak(utterance);
      } else setStatus('idle');
    } catch (error) {
      setError(error.message || 'Something went wrong. Check your API configuration.');
      setStatus('idle');
    }
  }

  function clearConversation() {
    audioRef.current?.pause();
    historyRef.current = [];
    setMessages([]);
    setError('');
    setStatus('idle');
  }

  const labels = {
    idle: 'Tap the microphone and speak naturally',
    recording: 'Listening… tap stop when you finish',
    processing: 'Understanding your speech and preparing a reply…',
    speaking: 'Chikitsak is speaking…'
  };

  return <div className="voice-page">
    <button className="back-btn" onClick={() => navigate('/')}><ArrowLeft size={17}/> Back to home</button>
    <div className="voice-page-heading">
      <span className="step-tag">CHIKITSAK VOICE ASSISTANT</span>
      <h1>बोलिए, हम सुन रहे हैं।</h1>
      <p>Speak in your language. Chikitsak listens, understands and replies aloud in the same language.</p>
    </div>
    <div className="voice-status-card">
      <div className={'voice-orb ' + status}><div className="voice-orb-core">
        {status === 'processing' ? <LoaderCircle className="spin" size={32}/> : status === 'speaking' ? <Volume2 size={32}/> : status === 'recording' ? <span>〰</span> : <Mic size={32}/>}
      </div></div>
      <b>{labels[status]}</b>
      <small>Hindi · Bhojpuri · Awadhi · Urdu · English · automatic detection</small>
      <button className={status === 'recording' ? 'stop-voice-btn' : 'start-voice-btn'} onClick={status === 'recording' ? stopRecording : startRecording} disabled={status === 'processing' || status === 'speaking'}>
        {status === 'recording' ? <><Square size={17}/> Stop and send</> : status === 'processing' ? <><LoaderCircle className="spin" size={17}/> Processing</> : status === 'speaking' ? <><Volume2 size={17}/> Speaking</> : <><Mic size={18}/> Start talking</>}
      </button>
      {status === 'speaking' && <button className="text-btn" onClick={() => { audioRef.current?.pause(); window.speechSynthesis?.cancel(); setStatus('idle'); }}>Stop audio</button>}
      <label className="auto-listen-toggle"><input type="checkbox" checked={autoContinue} onChange={e => setAutoContinue(e.target.checked)}/> Keep conversation going automatically (mic reopens after each reply)</label>
    </div>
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
