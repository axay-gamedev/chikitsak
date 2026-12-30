import React, { useEffect, useState } from 'react';
import { lazy, Suspense } from 'react';
const VoiceConversation = lazy(() => import('./pages/VoiceConversation'));
const NearbyDoctors = lazy(() => import('./pages/NearbyDoctors'));
const NutritionPage = lazy(() => import('./pages/Nutrition'));
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity, ArrowLeft, ArrowRight, AudioLines, Bell, CalendarDays, Check,
  ChevronDown, CircleAlert, ClipboardList, Clock3, FileText, HeartPulse,
  Home, Languages, MapPin, Menu, Mic, Moon, Sun, Navigation, Phone, Plus, Search,
  ShieldCheck, Sparkles, Stethoscope, Upload, UserRound, Volume2, X
} from 'lucide-react';
import './styles.css';
import brandLogo from './brand-logo.js';
import { auth, googleProvider, signInWithPopup, onAuthStateChanged, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword, signInAnonymously } from './firebase';

const copy = {
  English: {
    greeting: 'Hello! How can we help you today?',
    sub: 'Care that understands you.',
    speak: 'Tell us what is troubling you',
    report: 'Understand a medical report',
    nearby: 'Find doctors & hospitals',
    insights: 'Local health updates',
    prompt: 'Tell us what you are feeling. You can type or use your voice.',
    continue: 'Continue',
    symptoms: 'A few questions to understand better',
    duration: 'How long have you felt this way?',
    fever: 'Do you have a fever?',
    temperature: 'Approx. temperature',
    breathing: 'Are you having difficulty breathing?',
    yes: 'Yes', no: 'No', mild: 'Mild', severe: 'Severe',
    triage: 'Your care guidance',
    nonEmergency: 'No immediate emergency signs reported',
    advice: 'Based only on the answers provided, this may be suitable for a routine clinical assessment.',
    seeDoctors: 'Find nearby care',
    disclaimer: 'This tool does not diagnose. It cannot rule out serious illness. Seek urgent medical help if symptoms are severe, worsening, or worrying.',
    home: 'Home', records: 'Records', reminders: 'Reminders', profile: 'Profile',
    nearbyTitle: 'Care near you', reportTitle: 'Report simplified'
  },
  हिन्दी: {
    greeting: 'नमस्ते! आज हम आपकी कैसे मदद कर सकते हैं?',
    sub: 'आपकी भाषा में, आपकी सेहत की देखभाल।',
    speak: 'अपनी समस्या बताएं',
    report: 'मेडिकल रिपोर्ट समझें',
    nearby: 'डॉक्टर / अस्पताल खोजें',
    insights: 'स्थानीय स्वास्थ्य जानकारी',
    prompt: 'बताइए आपको क्या परेशानी है। आप लिख सकते हैं या बोल सकते हैं।',
    continue: 'आगे बढ़ें',
    symptoms: 'कुछ और जानकारी चाहिए',
    duration: 'कब से ऐसा महसूस हो रहा है?',
    fever: 'क्या आपको बुखार है?',
    temperature: 'लगभग तापमान',
    breathing: 'क्या सांस लेने में दिक्कत है?',
    yes: 'हाँ', no: 'नहीं', mild: 'हल्की', severe: 'ज़्यादा',
    triage: 'प्राथमिक स्वास्थ्य मार्गदर्शन',
    nonEmergency: 'अभी तक कोई आपात संकेत दर्ज नहीं हुआ',
    advice: 'आपके जवाबों के आधार पर डॉक्टर से सामान्य परामर्श लेना उचित हो सकता है।',
    seeDoctors: 'पास के डॉक्टर देखें',
    disclaimer: 'यह टूल बीमारी की पहचान नहीं करता और गंभीर बीमारी को खारिज नहीं कर सकता। लक्षण गंभीर हों या बढ़ें तो तुरंत चिकित्सा सहायता लें।',
    home: 'होम', records: 'रिपोर्ट', reminders: 'रिमाइंडर', profile: 'प्रोफ़ाइल',
    nearbyTitle: 'आपके पास उपलब्ध देखभाल', reportTitle: 'रिपोर्ट को आसान भाषा में समझें'
  },
  भोजपुरी: {
    greeting: 'प्रणाम! आज हम रउआ के कइसे मदद करीं?',
    sub: 'रउआ के भाषा में सेहत के देखभाल।',
    speak: 'आपन परेशानी बताईं', report: 'मेडिकल रिपोर्ट समझीं',
    nearby: 'डॉक्टर / अस्पताल खोजीं', insights: 'इलाका के स्वास्थ्य जानकारी',
    prompt: 'बताईं कि रउआ के का तकलीफ बा। लिख सकत बानी या बोल सकत बानी।',
    continue: 'आगे बढ़ीं', symptoms: 'कुछ अउरी जानकारी चाहीं',
    duration: 'केतना दिन से अइसन बा?', fever: 'का बुखार बा?',
    temperature: 'लगभग तापमान', breathing: 'का साँस लेवे में दिक्कत बा?',
    yes: 'हाँ', no: 'ना', mild: 'कम', severe: 'ज्यादा',
    triage: 'स्वास्थ्य सलाह', nonEmergency: 'अभी आपात संकेत ना बतावल गइल',
    advice: 'रउआ के जवाब के आधार पर डॉक्टर से सामान्य सलाह लिहल ठीक हो सकेला।',
    seeDoctors: 'नजदीक के डॉक्टर देखीं',
    disclaimer: 'ई टूल बीमारी के पक्का पहचान ना करेला। तकलीफ बढ़े त तुरंत डॉक्टर से मिलीं।',
    home: 'होम', records: 'रिपोर्ट', reminders: 'याद दिलावे', profile: 'प्रोफाइल',
    nearbyTitle: 'नजदीक के स्वास्थ्य सेवा', reportTitle: 'रिपोर्ट आसान भाषा में'
  },
  अवधी: {
    greeting: 'राम-राम! आज हम आपक कइसे मदद करी?',
    sub: 'आपकी भाषा मा स्वास्थ्य की देखभाल।',
    speak: 'अपनी परेशानी बताइए', report: 'मेडिकल रिपोर्ट समझिए',
    nearby: 'डॉक्टर / अस्पताल खोजिए', insights: 'स्थानीय स्वास्थ्य जानकारी',
    prompt: 'बताइए का परेशानी है। आप लिख सकत हैं या बोल सकत हैं।',
    continue: 'आगे बढ़िए', symptoms: 'थोड़ी अउर जानकारी चाही',
    duration: 'कब से अइसन लागत है?', fever: 'का बुखार है?',
    temperature: 'लगभग तापमान', breathing: 'का साँस लेइ मा दिक्कत है?',
    yes: 'हाँ', no: 'नहीं', mild: 'कम', severe: 'ज्यादा',
    triage: 'स्वास्थ्य मार्गदर्शन', nonEmergency: 'अभी आपात संकेत दर्ज नाहीं',
    advice: 'आपके जवाब के आधार पर डॉक्टर से सामान्य सलाह लेना ठीक होइ सकत है।',
    seeDoctors: 'नजदीक के डॉक्टर देखिए',
    disclaimer: 'ई टूल बीमारी की पहचान नाहीं करत। लक्षण बढ़ें त फौरन डॉक्टर से मिलें।',
    home: 'होम', records: 'रिपोर्ट', reminders: 'रिमाइंडर', profile: 'प्रोफ़ाइल',
    nearbyTitle: 'आपके पास स्वास्थ्य सेवा', reportTitle: 'रिपोर्ट आसान भाषा में'
  },
  اردو: {
    greeting: 'السلام علیکم! آج ہم آپ کی کیا مدد کر سکتے ہیں؟',
    sub: 'آپ کی زبان میں صحت کی دیکھ بھال۔',
    speak: 'اپنی پریشانی بتائیں', report: 'طبی رپورٹ سمجھیں',
    nearby: 'ڈاکٹر / ہسپتال تلاش کریں', insights: 'مقامی صحت کی معلومات',
    prompt: 'بتائیں آپ کو کیا تکلیف ہے۔ آپ لکھ سکتے ہیں یا بول سکتے ہیں۔',
    continue: 'آگے بڑھیں', symptoms: 'مزید چند سوالات',
    duration: 'یہ کب سے ہو رہا ہے؟', fever: 'کیا آپ کو بخار ہے؟',
    temperature: 'تقریبی درجہ حرارت', breathing: 'کیا سانس لینے میں دشواری ہے؟',
    yes: 'ہاں', no: 'نہیں', mild: 'ہلکی', severe: 'زیادہ',
    triage: 'صحت سے متعلق رہنمائی', nonEmergency: 'ابھی کوئی ہنگامی علامت درج نہیں ہوئی',
    advice: 'آپ کے جوابات کی بنیاد پر ڈاکٹر سے معمول کا مشورہ مناسب ہو سکتا ہے۔',
    seeDoctors: 'قریبی ڈاکٹر دیکھیں',
    disclaimer: 'یہ ٹول تشخیص نہیں کرتا۔ علامات شدید ہوں یا بڑھ رہی ہوں تو فوری طبی مدد لیں۔',
    home: 'ہوم', records: 'رپورٹس', reminders: 'یاد دہانیاں', profile: 'پروفائل',
    nearbyTitle: 'آپ کے قریب طبی سہولت', reportTitle: 'رپورٹ آسان الفاظ میں'
  }
};

const uiCopy = {"English":{"tag":"YOUR HEALTH, YOUR LANGUAGE","nav":"PATIENT SPACE","home":"Home","records":"Records","reminders":"Reminders","profile":"Profile","privacy":"Your privacy matters","privacyText":"Demo experience. Avoid entering identifying or highly sensitive medical details.","back":"Back","community":"COMMUNITY HEALTH","insightsTitle":"Local health insights","insightsSub":"Public health alerts should come from verified government sources.","headlines":"Headlines near","refresh":"Refresh","healthNews":"HEALTH NEWS","insightsDisclaimer":"Headlines are aggregated from news sources. Verify medical alerts with official district or government health authorities.","followup":"FOLLOW-UP SUPPORT","reminderTitle":"Reminders","reminderSub":"Keep track of medication and appointments. Notifications appear while Chikitsak is open.","preferences":"PREFERENCES","profileTitle":"Profile & settings","profileSub":"Choose how you use Chikitsak.","appLanguage":"App language","dark":"Dark","light":"Light","signOut":"Sign out"},"हिन्दी":{"tag":"आपकी सेहत, आपकी भाषा","nav":"मरीज़ अनुभाग","home":"होम","records":"रिपोर्ट","reminders":"रिमाइंडर","profile":"प्रोफ़ाइल","privacy":"आपकी निजता ज़रूरी है","privacyText":"डेमो अनुभव। पहचान बताने वाली या अत्यधिक निजी चिकित्सा जानकारी न डालें।","back":"वापस","community":"सामुदायिक स्वास्थ्य","insightsTitle":"स्थानीय स्वास्थ्य जानकारी","insightsSub":"स्वास्थ्य अलर्ट की पुष्टि सरकारी स्रोतों से होनी चाहिए।","headlines":"यहाँ की खबरें","refresh":"रीफ़्रेश करें","healthNews":"स्वास्थ्य समाचार","insightsDisclaimer":"ये खबरें समाचार स्रोतों से ली गई हैं। स्वास्थ्य अलर्ट की पुष्टि ज़िला या सरकारी स्वास्थ्य विभाग से करें।","followup":"आगे की देखभाल","reminderTitle":"रिमाइंडर","reminderSub":"दवाओं और अपॉइंटमेंट का ध्यान रखें। सूचना पाने के लिए Chikitsak खुला रखें।","preferences":"पसंद","profileTitle":"प्रोफ़ाइल और सेटिंग","profileSub":"Chikitsak का उपयोग कैसे करना चाहते हैं, चुनें।","appLanguage":"ऐप की भाषा","dark":"डार्क","light":"लाइट","signOut":"लॉग आउट"},"भोजपुरी":{"tag":"रउआ सेहत, रउआ भाषा","nav":"मरीज़ के जगह","home":"होम","records":"रिपोर्ट","reminders":"याद दिलावे","profile":"प्रोफाइल","privacy":"रउआ के निजता जरूरी बा","privacyText":"डेमो बा। पहचान बतावे वाली या बहुत निजी मेडिकल जानकारी मत डालीं।","back":"पीछे","community":"समुदाय के स्वास्थ्य","insightsTitle":"इलाका के स्वास्थ्य खबर","insightsSub":"स्वास्थ्य अलर्ट के सरकारी स्रोत से जांचीं।","headlines":"आसपास के खबर","refresh":"फेर से देखीं","healthNews":"स्वास्थ्य समाचार","insightsDisclaimer":"खबर अलग-अलग समाचार स्रोत से आवत बा। सरकारी स्वास्थ्य विभाग से पुष्टि करीं।","followup":"आगे के देखभाल","reminderTitle":"याद दिलावे","reminderSub":"दवाई आ डॉक्टर के समय याद रखीं। सूचना खातिर Chikitsak खुलल रहे।","preferences":"पसंद","profileTitle":"प्रोफाइल आ सेटिंग","profileSub":"Chikitsak के इस्तेमाल के तरीका चुनीं।","appLanguage":"ऐप के भाषा","dark":"डार्क","light":"लाइट","signOut":"लॉग आउट"},"अवधी":{"tag":"आपकी सेहत, आपकी भाषा","nav":"मरीज़ जगह","home":"घर","records":"रिपोर्ट","reminders":"याद दिलावै","profile":"प्रोफ़ाइल","privacy":"आपकी निजता जरूरी है","privacyText":"डेमो है। पहचान बतावै वाली या बहुत निजी मेडिकल जानकारी न डालें।","back":"वापस","community":"समुदायिक स्वास्थ्य","insightsTitle":"इलाके की स्वास्थ्य खबर","insightsSub":"स्वास्थ्य चेतावनी सरकारी स्रोत से जांचें।","headlines":"आसपास की खबर","refresh":"फिर से देखें","healthNews":"स्वास्थ्य समाचार","insightsDisclaimer":"खबर समाचार स्रोत से ली गई हैं। सरकारी स्वास्थ्य विभाग से पुष्टि करें।","followup":"आगे की देखभाल","reminderTitle":"याद दिलावै","reminderSub":"दवाई और डॉक्टर की तारीख याद रखें। सूचना खातिर Chikitsak खुला रखें।","preferences":"पसंद","profileTitle":"प्रोफ़ाइल और सेटिंग","profileSub":"Chikitsak कैसे चलाना है, चुनें।","appLanguage":"ऐप की भाषा","dark":"डार्क","light":"लाइट","signOut":"लॉग आउट"},"اردو":{"tag":"آپ کی صحت، آپ کی زبان","nav":"مریض کا حصہ","home":"گھر","records":"رپورٹس","reminders":"یاد دہانیاں","profile":"پروفائل","privacy":"آپ کی رازداری اہم ہے","privacyText":"ڈیمو تجربہ۔ شناختی یا انتہائی نجی طبی معلومات درج نہ کریں۔","back":"واپس","community":"کمیونٹی صحت","insightsTitle":"مقامی صحت کی خبریں","insightsSub":"صحت کی اطلاعات کی سرکاری ذرائع سے تصدیق کریں۔","headlines":"قریبی خبریں","refresh":"تازہ کریں","healthNews":"صحت کی خبر","insightsDisclaimer":"خبریں مختلف ذرائع سے جمع کی گئی ہیں۔ سرکاری محکمہ صحت سے تصدیق کریں۔","followup":"فالو اپ مدد","reminderTitle":"یاد دہانیاں","reminderSub":"ادویات اور ملاقاتوں کا خیال رکھیں۔ اطلاعات کے لیے Chikitsak کھلا رکھیں۔","preferences":"ترجیحات","profileTitle":"پروفائل اور ترتیبات","profileSub":"Chikitsak استعمال کرنے کا طریقہ منتخب کریں۔","appLanguage":"ایپ کی زبان","dark":"ڈارک","light":"لائٹ","signOut":"سائن آؤٹ"}};

const facilities = [
  {name:'District Civil Hospital', type:'Government hospital', distance:'2.4 km', meta:'Emergency services', tag:'Government'},
  {name:'Community Health Centre', type:'Primary care · 24×7', distance:'4.8 km', meta:'Public health facility', tag:'Government'},
  {name:'Dr. A. Sharma Clinic', type:'General physician', distance:'3.1 km', meta:'Demo listing · verify details', tag:'Clinic'}
];

function LandingPage(){
 const [lang,setLang]=useState(() => localStorage.getItem('chikitsak-language') || 'हिन्दी'),[mode,setMode]=useState('login'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const words={
 English:['HEALTHCARE, IN YOUR LANGUAGE','Better health starts with being understood.','Understand symptoms, medical reports and find the right care — wherever you are.','Email address','Password','Sign in','Create account','Continue with Google','Continue as guest','Speak naturally','Understand reports','Find nearby care','Private by design','Chikitsak supports health understanding and navigation. It does not diagnose or replace a qualified medical professional.'],
 हिन्दी:['आपकी भाषा में स्वास्थ्य सेवा','अच्छी सेहत की शुरुआत, सही समझ से।','लक्षणों को समझें, मेडिकल रिपोर्ट को आसान भाषा में जानें और सही स्वास्थ्य सेवा खोजें।','ईमेल पता','पासवर्ड','लॉग इन करें','खाता बनाएं','Google से जारी रखें','मेहमान के रूप में आगे बढ़ें','बोलकर बताएं','रिपोर्ट समझें','पास में इलाज खोजें','आपकी निजता पहले','Chikitsak स्वास्थ्य जानकारी और सेवा खोजने में मदद करता है। यह डॉक्टर की सलाह का विकल्प नहीं है।'],
 भोजपुरी:['रउआ के भाषा में स्वास्थ्य सेवा','सेहत के शुरुआत होखे सही समझ से।','आपन तकलीफ बताईं, मेडिकल रिपोर्ट समझीं आ नजदीक के सही इलाज खोजीं।','ईमेल पता','पासवर्ड','लॉग इन करीं','खाता बनाईं','Google से आगे बढ़ीं','मेहमान बन के आगे बढ़ीं','बोल के बताईं','रिपोर्ट समझीं','नजदीक इलाज खोजीं','रउआ के निजता जरूरी','Chikitsak स्वास्थ्य जानकारी आ सेवा खोजे में मदद करेला। ई डॉक्टर के सलाह के विकल्प नइखे।'],
 अवधी:['आपकी बोली मा स्वास्थ्य सेवा','अच्छी सेहत की शुरुआत, सही समझ से।','अपनी तकलीफ बताइए, मेडिकल रिपोर्ट समझिए अउर नजदीक सही इलाज खोजिए।','ईमेल पता','पासवर्ड','लॉग इन करैं','खाता बनावैं','Google से आगे बढ़ैं','मेहमान बनिके आगे बढ़ैं','बोलिके बताइए','रिपोर्ट समझिए','नजदीक इलाज खोजिए','आपकी निजता जरूरी','Chikitsak स्वास्थ्य जानकारी मा मदद करत है। ई डॉक्टर की सलाह का विकल्प नाहीं है।'],
 اردو:['آپ کی زبان میں صحت کی سہولت','بہتر صحت کی شروعات، بہتر سمجھ سے۔','علامات سمجھیں، طبی رپورٹس آسان بنائیں اور قریبی طبی سہولت تلاش کریں۔','ای میل','پاس ورڈ','لاگ اِن','اکاؤنٹ بنائیں','Google کے ساتھ جاری رکھیں','مہمان کے طور پر جاری رکھیں','بول کر بتائیں','رپورٹ سمجھیں','قریبی طبی سہولت','آپ کی رازداری اہم ہے','Chikitsak صحت کی رہنمائی کرتا ہے، تشخیص یا ڈاکٹر کے مشورے کا متبادل نہیں۔']
 };
 const t=words[lang]||words.English;
 const act=async fn=>{setBusy(true);setError('');try{await fn()}catch(e){const map={'auth/invalid-credential':'Email or password is incorrect. If this is a new account, choose Create account.','auth/email-already-in-use':'Account exists. Please sign in.','auth/weak-password':'Password must be at least 6 characters.','auth/operation-not-allowed':'This sign-in method is disabled in Firebase. In Firebase Console → Authentication → Sign-in method, enable Email/Password for email login, Google for Google login, and Anonymous for guest access.','auth/admin-restricted-operation':'Firebase is blocking this sign-in method. Open Firebase Console → Authentication → Sign-in method and enable the matching provider (Email/Password, Google, or Anonymous).','auth/unauthorized-domain':'Add localhost (and your deployed domain later) in Firebase → Authentication → Settings → Authorised domains.','auth/configuration-not-found':'Firebase Authentication is not configured for this project. Enable it in Firebase Console → Authentication.'};setError(map[e.code]||e.message||'Sign-in failed.')}finally{setBusy(false)}};
 const submit=e=>{e.preventDefault();act(()=>mode==='login'?signInWithEmailAndPassword(auth,email.trim(),password):createUserWithEmailAndPassword(auth,email.trim(),password))};
 return <div className="landing-page" dir={lang==='اردو'?'rtl':'ltr'}>
 <header className="lp-nav"><div className="lp-brand"><img className="lp-brand-logo" src={brandLogo} alt="Chikitsak logo"/><div className="lp-brand-copy"><b>Chikitsak</b><small>Care that listens, explains and guides</small></div></div><label className="lp-lang"><Languages/><select value={lang} onChange={e=>{localStorage.setItem('chikitsak-language',e.target.value);setLang(e.target.value)}}>{Object.keys(words).map(x=><option key={x}>{x}</option>)}</select><ChevronDown/></label></header>
 <main className="lp-main"><section className="lp-intro"><div className="lp-tag">{t[0]}</div><h1>{t[1]}</h1><p className="lp-desc">{t[2]}</p><div className="lp-art"><div className="lp-halo"/><div className="lp-person"><div className="lp-face"/><div className="lp-coat"><HeartPulse size={35}/></div></div><div className="lp-float lp-float-a"><Mic/><b>{t[9]}</b><small>Hindi · Awadhi · Bhojpuri</small></div><div className="lp-float lp-float-b"><FileText/><b>{t[10]}</b><small>Simple explanations</small></div><div className="lp-float lp-float-c"><MapPin/><b>{t[11]}</b><small>Care around you</small></div></div><div className="lp-proof"><b>5 languages</b><span/><b>Voice-first</b><span/><b>Made for Bharat</b></div></section>
 <aside className="lp-auth"><div className="lp-kicker"><ShieldCheck/> YOUR HEALTH, YOUR LANGUAGE</div><h2>{mode==='login'?t[5]:t[6]}</h2><div className="lp-tabs"><button className={mode==='login'?'active':''} onClick={()=>setMode('login')}>{t[5]}</button><button className={mode==='signup'?'active':''} onClick={()=>setMode('signup')}>{t[6]}</button></div><form onSubmit={submit}><label>{t[3]}<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required/></label><label>{t[4]}<input type="password" minLength={6} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==='login'?'current-password':'new-password'} required/></label><button className="lp-primary" disabled={busy}>{busy?'Please wait…':mode==='login'?t[5]:t[6]}<ArrowRight/></button></form>{error&&<p className="lp-error">{error}</p>}<div className="lp-or">OR</div><button className="lp-google" onClick={()=>act(()=>signInWithPopup(auth,googleProvider))}><b>G</b>{t[7]}</button><button className="lp-guest" onClick={()=>act(()=>signInAnonymously(auth))}>{t[8]}<ArrowRight/></button><p className="lp-note"><ShieldCheck/>{t[12]}</p></aside></main>
 <section className="lp-features"><article><Mic/><h3>{t[9]}</h3><p>Tell Chikitsak what is troubling you in everyday language.</p></article><article><FileText/><h3>{t[10]}</h3><p>Make medical words and report terminology easier to understand.</p></article><article><MapPin/><h3>{t[11]}</h3><p>Explore nearby care options and navigate next steps.</p></article></section><footer className="lp-footer">© 2026 Chikitsak · {t[13]}</footer></div>
}
async function readApiJson(response, fallback) {
  const raw = await response.text();
  let data = {};
  try { data = raw ? JSON.parse(raw) : {}; }
  catch { throw new Error(response.status === 404 ? 'API route not found. Restart the backend with npm run dev:full.' : 'The backend returned an empty or non-JSON response. Check that the Chikitsak backend is running on port 3001.'); }
  if (!response.ok) throw new Error(data.error || fallback);
  return data;
}

function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  useEffect(() => onAuthStateChanged(auth, currentUser => { setUser(currentUser); setAuthLoading(false); }), []);
  const handleGoogleSignIn = async () => { setAuthError(''); try { await signInWithPopup(auth, googleProvider); } catch (error) { setAuthError(error.code === 'auth/unauthorized-domain' ? 'This domain is not authorised in Firebase. Add it under Authentication → Settings → Authorised domains.' : (error.message || 'Google sign-in failed.')); } };
  const handleSignOut = async () => { setAuthError(''); try { await signOut(auth); } catch (error) { setAuthError(error.message || 'Sign-out failed.'); } };
  const [language, setLanguage] = useState(() => localStorage.getItem('chikitsak-language') || 'हिन्दी');
   useEffect(() => { localStorage.setItem('chikitsak-language', language); }, [language]);
  const locationPath = useLocation();
  const navigate = useNavigate();
  const screen = locationPath.pathname === '/' ? 'home' : locationPath.pathname.slice(1);
  const [query, setQuery] = useState('');
  const [duration, setDuration] = useState('2 दिन से');
  const [fever, setFever] = useState('हाँ');
  const [temperature, setTemperature] = useState('102°F');
  const [breathing, setBreathing] = useState('नहीं');
  const [listening, setListening] = useState(false);
  const [reportText, setReportText] = useState('');
  const [reportName, setReportName] = useState('');
  const [summaryReady, setSummaryReady] = useState(false);
  const [reportExplanation, setReportExplanation] = useState('');
  const [originalReportExplanation, setOriginalReportExplanation] = useState(null);
  const [reportBaseLanguage, setReportBaseLanguage] = useState('');
  const [reportTranslationLoading, setReportTranslationLoading] = useState(false);
  const [reportTranslationActive, setReportTranslationActive] = useState(false);
  const [reportTranslatedLanguage, setReportTranslatedLanguage] = useState('');
  const [reportExplaining, setReportExplaining] = useState(false);
  const [reportExplainError, setReportExplainError] = useState('');
  const [activeTab, setActiveTab] = useState('home');
  const [location, setLocation] = useState(() => localStorage.getItem('chikitsak-area') || 'Set your area');
  const [insights, setInsights] = useState([]);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState('');
  const [seasonalInfo, setSeasonalInfo] = useState(null);
  const [seasonalLoading, setSeasonalLoading] = useState(false);
  const [seasonalError, setSeasonalError] = useState('');
  useEffect(() => {
    if (screen !== 'insights') return;
    let active = true;
    setSeasonalLoading(true); setSeasonalError('');
    fetch('/api/health/seasonal?area=' + encodeURIComponent(location))
      .then(r => readApiJson(r, 'Could not load seasonal health information.'))
      .then(d => { if (active) setSeasonalInfo(d); })
      .catch(e => { if (active) setSeasonalError(e.message); })
      .finally(() => { if (active) setSeasonalLoading(false); });
    return () => { active = false; };
  }, [screen, location]);

  const [uploadingReport, setUploadingReport] = useState(false);
  const [savedRecords, setSavedRecords] = useState([]);
  const [selectedSavedRecord, setSelectedSavedRecord] = useState(null);
  const [headlineLanguage, setHeadlineLanguage] = useState('');
  const [translatedHeadlines, setTranslatedHeadlines] = useState(null);
  const [headlineTranslationLoading, setHeadlineTranslationLoading] = useState(false);
  const [headlineTranslationError, setHeadlineTranslationError] = useState('');
  const [recordError, setRecordError] = useState('');
  const [reminders, setReminders] = useState(() => { try { return JSON.parse(localStorage.getItem('chikitsak-reminders') || '[]'); } catch { return []; } });
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderKind, setReminderKind] = useState('Medication');
  const [reminderAt, setReminderAt] = useState('');
  const [notificationPermission, setNotificationPermission] = useState(() => ('Notification' in window ? Notification.permission : 'unsupported'));
  const [reminderError, setReminderError] = useState('');

  useEffect(() => { localStorage.setItem('chikitsak-reminders', JSON.stringify(reminders)); }, [reminders]);
  useEffect(() => {
    const check = () => {
      const now = Date.now();
      setReminders(current => current.map(item => {
        if (!item.notified && new Date(item.at).getTime() <= now) {
          if ('Notification' in window && Notification.permission === 'granted') {
            try { new Notification('Chikitsak reminder', { body: item.title, tag: 'chikitsak-' + item.id }); } catch {}
          }
          return { ...item, notified: true };
        }
        return item;
      }));
    };
    check(); const timer = window.setInterval(check, 15000);
    return () => window.clearInterval(timer);
  }, []);
  const enableNotifications = async () => {
    if (!('Notification' in window)) { setNotificationPermission('unsupported'); return; }
    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
  };
  const addReminder = event => {
    event.preventDefault(); setReminderError('');
    if (!reminderTitle.trim() || !reminderAt || new Date(reminderAt).getTime() <= Date.now()) { setReminderError('Choose a title and a future date and time.'); return; }
    setReminders(current => [...current, { id: (window.crypto?.randomUUID?.() || String(Date.now())), title: reminderTitle.trim(), kind: reminderKind, at: new Date(reminderAt).toISOString(), notified: false }].sort((a,b) => new Date(a.at)-new Date(b.at)));
    setReminderTitle(''); setReminderAt('');
  };
  const removeReminder = id => setReminders(current => current.filter(item => item.id !== id));
  const t = copy[language];
  const ui = uiCopy[language] || uiCopy.English;

  const urgent = breathing === 'हाँ' || breathing === 'Yes';
  const startVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { setListening(false); alert('Voice input is not supported in this browser. Please type your symptoms.'); return; }
    const recognition = new SpeechRecognition();
    const langMap = {'हिन्दी':'hi-IN','English':'en-IN','اردو':'ur-PK','भोजपुरी':'hi-IN','अवधी':'hi-IN'};
    recognition.lang = langMap[language] || 'hi-IN';
    recognition.interimResults = false;
    recognition.onresult = (event) => setQuery(prev => (prev ? prev + ' ' : '') + event.results[0][0].transcript);
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    setListening(true);
    recognition.start();
  };
  const detectArea = () => {
    if (!navigator.geolocation) { setLocation('Location unavailable'); return; }
    navigator.geolocation.getCurrentPosition(async ({coords}) => {
      try {
        const response = await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' + coords.latitude + '&lon=' + coords.longitude);
        const data = await response.json();
        const a = data.address || {};
        const area = [a.suburb || a.neighbourhood || a.village || a.town || a.city || a.county, a.state].filter(Boolean).join(', ') || 'Current location';
        setLocation(area); localStorage.setItem('chikitsak-area', area);
      } catch { setLocation('Current location'); }
    }, () => setLocation('Location permission denied'), {enableHighAccuracy:false,timeout:10000,maximumAge:300000});
  };
  useEffect(() => { if (location === 'Set your area') detectArea(); }, []);
  useEffect(() => {
    if (screen !== 'insights') return;
    let active = true; setInsightsLoading(true); setInsightsError('');
    fetch('/api/health/insights?area=' + encodeURIComponent(location))
      .then(r => readApiJson(r, 'Could not load local headlines.'))
      .then(d => { if (active) setInsights(d.items || []); })
      .catch(e => { if (active) setInsightsError(e.message); })
      .finally(() => { if (active) setInsightsLoading(false); });
    return () => { active = false; };
  }, [screen, location]);
  const loadRecords = async () => {
    if (!user || user.isAnonymous) { setSavedRecords([]); setRecordError(''); return; }
    try {
      setRecordError('');
      const token = await user.getIdToken();
      const response = await fetch('/api/records', { headers: { Authorization: 'Bearer ' + token } });
      const data = await readApiJson(response, 'Unable to load saved records.');
      setSavedRecords(Array.isArray(data.records) ? data.records : []);
    } catch (e) {
      setRecordError('Saved reports could not be loaded: ' + e.message);
    }
  };
  useEffect(() => { if (screen === 'report' || screen === 'profile') loadRecords(); }, [screen, user?.uid]);
  const uploadPdf = async file => {
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) { setRecordError('Please choose a PDF file.'); return; }
    if (file.size > 12 * 1024 * 1024) { setRecordError('PDF must be 12 MB or smaller.'); return; }
    setUploadingReport(true); setReportExplaining(true); setRecordError(''); setReportExplainError(''); setReportExplanation(''); setSummaryReady(false);
    try {
      if (!user) throw new Error('Please sign in first.');
      const token = await user.getIdToken();
      let savedRecord = null;

      // Persist the original PDF first so a parser/provider failure cannot lose the upload.
      if (!user.isAnonymous) {
        const saveBody = new FormData();
        saveBody.append('file', file);
        saveBody.append('title', file.name.replace(/\\.pdf$/i, '').slice(0, 150));
        const saveResponse = await fetch('/api/records', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: saveBody });
        const saved = await readApiJson(saveResponse, 'Could not save the uploaded PDF.');
        savedRecord = saved.record;
        setSavedRecords(current => [savedRecord, ...current.filter(item => item.id !== savedRecord.id)]);
      }

      setReportName(file.name);
      const explainBody = new FormData();
      explainBody.append('file', file);
      explainBody.append('language', language);
      const explainResponse = await fetch('/api/report/explain-pdf', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: explainBody });
      const explanationData = await readApiJson(explainResponse, 'Could not simplify this PDF.');
      const report = explanationData.report || null;
      setOriginalReportExplanation(report);
      setReportExplanation(report);
      setReportBaseLanguage(language);
      setSummaryReady(true);

      if (savedRecord && report) {
        const summaryResponse = await fetch('/api/records/' + encodeURIComponent(savedRecord.id) + '/summary', {
          method: 'PATCH',
          headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
          body: JSON.stringify({ summary: report })
        });
        const updated = await readApiJson(summaryResponse, 'The PDF was saved, but its explanation could not be attached.');
        setSavedRecords(current => current.map(item => item.id === updated.record.id ? updated.record : item));
      }
    } catch (e) {
      setReportExplainError(e.message + (user && !user.isAnonymous ? ' If the PDF upload completed, it will remain in Saved medical documents.' : ''));
      if (user && !user.isAnonymous) await loadRecords();
    } finally {
      setUploadingReport(false);
      setReportExplaining(false);
    }
  };
  const explainReport = async () => {
    if (!reportText.trim()) {
      setReportExplainError(reportName ? 'Your PDF is stored, but PDF text extraction is not available yet. Please copy the report text into the box to explain it.' : 'Paste the report text first.');
      return;
    }
    if (!user) { setReportExplainError('Please sign in or continue as guest to explain a report.'); return; }
    setReportExplaining(true); setReportExplainError(''); setReportExplanation(''); setReportTranslationActive(false); setReportTranslatedLanguage('');
    try {
      const token = await user.getIdToken();
      const response = await fetch('/api/report/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ text: reportText, language })
      });
      const data = await readApiJson(response, 'Could not explain this report.');
      setOriginalReportExplanation(data.report || null);
      setReportExplanation(data.report || null);
      setReportTranslationActive(false);
      setReportBaseLanguage(language);
      setSummaryReady(true);
    } catch (error) {
      setReportExplainError(error.message || 'Could not explain this report.');
    } finally { setReportExplaining(false); }
  };
  const translateReportTo = async (targetLanguage) => {
    if (!originalReportExplanation || !user || !targetLanguage) return;
    if (targetLanguage === reportBaseLanguage) {
      setReportExplanation(originalReportExplanation);
      setReportTranslationActive(false);
      setReportExplainError('');
      return;
    }
    setReportTranslationLoading(true);
    setReportExplainError('');
    try {
      const token = await user.getIdToken();
      const response = await fetch('/api/report/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ report: originalReportExplanation, language: targetLanguage })
      });
      const data = await readApiJson(response, 'Could not translate this report.');
      setReportExplanation(data.report);
      setReportTranslationActive(true);
    } catch (error) {
      setReportExplanation(originalReportExplanation);
      setReportTranslationActive(false);
      setReportExplainError('Translation failed: ' + (error.message || 'Please try again.'));
    } finally { setReportTranslationLoading(false); }
  };
  const openRecord = record => setSelectedSavedRecord(current => current?.id === record.id ? null : record);
  const openSavedPdf = async record => {
    try { const token=await user.getIdToken(); const response=await fetch('/api/records/'+record.id+'/url',{headers:{Authorization:'Bearer '+token}}); const data=await readApiJson(response,'Unable to open file'); window.open(data.url,'_blank','noopener,noreferrer'); }
    catch(e){setRecordError(e.message);}
  };
  const translateHeadlines = async target => {
    setHeadlineLanguage(target); setHeadlineTranslationError('');
    if (!target) { setTranslatedHeadlines(null); return; }
    if (!insights.length) return;
    setHeadlineTranslationLoading(true);
    try { const token=await user.getIdToken(); const response=await fetch('/api/health/insights/translate',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({items:insights.map(({title,source})=>({title,source:source||''})),language:target})}); const data=await readApiJson(response,'Could not translate headlines.'); setTranslatedHeadlines(data.items||null); }
    catch(error) { setHeadlineTranslationError(error.message||'Could not translate headlines.'); setTranslatedHeadlines(null); }
    finally { setHeadlineTranslationLoading(false); }
  };
  const go = (next) => { setActiveTab(next === 'home' ? 'home' : next); navigate(next === 'home' ? '/' : `/${next}`); window.scrollTo({top:0,behavior:'smooth'}); };
  const triageLabel = urgent ? 'Urgent assessment recommended' : t.nonEmergency;
  if (authLoading) return <div className='lp-loading'>Loading Chikitsak…</div>;
  if (!user) return <LandingPage />;

  return <div className="app-shell">{authError && <div className="auth-toast" role="alert">{authError}<button onClick={()=>setAuthError('')} aria-label="Dismiss"><X size={15}/></button></div>}
    <header className="topbar">
      <button className="brand" onClick={() => go('home')} aria-label="Chikitsak home">
        <img className="brand-logo" src={brandLogo} alt="Chikitsak logo"/>
        <span><b>Chikitsak</b><small>Healthcare, made understandable</small></span>
      </button>
      
      <div className="header-controls"><button className="nav-area" onClick={detectArea} title="Detect your current area"><MapPin size={15}/><span><small>YOUR AREA</small><b>{location}</b></span><Navigation size={14}/></button><div className="auth-header">{authLoading ? <span className="auth-status">Checking session…</span> : user ? <><span className="auth-user">{user.displayName || user.email}</span><button className="auth-button" onClick={handleSignOut}>{ui.signOut}</button></> : <button className="auth-button" onClick={handleGoogleSignIn}>Continue with Google</button>}</div><label className="language-select"><Languages size={16}/><select value={language} onChange={e=>setLanguage(e.target.value)}>{Object.keys(copy).map(l=><option key={l}>{l}</option>)}</select><ChevronDown size={14}/></label></div>
    </header>

    <main className="main-wrap">
      <aside className="side-rail">
        <div className="rail-label">{ui.nav}</div>
        <button className={screen==='home'?'rail-item active':'rail-item'} onClick={()=>go('home')}><Home size={18}/>{ui.home}</button>
        <button className={screen==='report'?'rail-item active':'rail-item'} onClick={()=>go('report')}><FileText size={18}/>{ui.records}</button>
        <button className={screen==='nutrition'?'rail-item active':'rail-item'} onClick={()=>go('nutrition')}><HeartPulse size={18}/>{language==='اردو'?'غذائیت':language==='English'?'Nutrition':'पोषण'}</button><button className={screen==='nearby'?'rail-item active':'rail-item'} onClick={()=>go('nearby')}><Stethoscope size={18}/>{t.nearby}</button><button className={screen==='reminders'?'rail-item active':'rail-item'} onClick={()=>go('reminders')}><Bell size={18}/>{ui.reminders}</button>
        <button className="rail-item" onClick={()=>go('profile')}><UserRound size={18}/>{ui.profile}</button>
        <div className="rail-help"><ShieldCheck size={20}/><b>{ui.privacy}</b><p>{ui.privacyText}</p></div>
      </aside>

      <section className="content">
        {screen==='home' && <div className="home-layout home-layout-single">
          <div className="hero-card">
            <div className="eyebrow"><span className="live-dot"/> {ui.tag}</div>
            <h1>{t.greeting}</h1>
            <p className="hero-sub">{t.sub} Get clear next steps without complicated medical language.</p>
            <div className="voice-wave" aria-hidden="true"><AudioLines size={27}/><span/><span/><span/><span/><span/><span/><span/><span/><span/><span/></div>
            <div className="hero-actions">
              <button className="primary-btn" onClick={()=>go('voice')}><Mic size={18}/><span>{t.speak}<small>AI voice conversation</small></span><ArrowRight size={18}/></button>
              <button className="secondary-btn" onClick={()=>go('report')}><FileText size={18}/><span>{t.report}<small>Simple explanations, not diagnosis</small></span><ArrowRight size={18}/></button>
            </div>
            <div className="hero-foot"><ShieldCheck size={15}/> Designed for low-literacy and low-bandwidth access</div>
          </div>

          <div className="quick-grid">
            <button className="quick-card" onClick={()=>go('nearby')}><span className="quick-icon violet"><MapPin/></span><span><b>{t.nearby}</b><small>Explore care options around you</small></span><ArrowRight/></button>
            <button className="quick-card" onClick={()=>go('report')}><span className="quick-icon teal"><ClipboardList/></span><span><b>{t.report}</b><small>Understand common report terms</small></span><ArrowRight/></button>
            <button className="quick-card" onClick={()=>go('insights')}><span className="quick-icon amber"><Activity/></span><span><b>{t.insights}</b><small>Public health information</small></span><ArrowRight/></button>
          </div>
          <button className="quick-card nutrition-home-link" onClick={()=>navigate('/nutrition')}><span className="quick-icon teal"><HeartPulse/></span><span><b>{language==='اردو'?'غذائیت':language==='English'?'Nutrition':'पोषण'}</b><small>Food nutrients · Daily meals · Seasonal diseases</small></span><ArrowRight/></button>
          <div className="notice"><ShieldCheck size={17}/><p><b>Important:</b> Chikitsak is an information and navigation aid, not a doctor or emergency service. In an emergency in India, call <strong>112</strong> or go to the nearest emergency department.</p></div>
        </div>}

        {screen==='symptoms' && <div className="flow-panel">
          <button className="back-btn" onClick={()=>go('home')}><ArrowLeft size={17}/> Back to home</button>
          <div className="flow-heading"><span className="step-tag">STEP 01 / 03</span><h1>{t.speak}</h1><p>{t.prompt}</p></div>
          <div className="voice-entry">
            <button className={listening?'mic-button listening':'mic-button'} onClick={startVoice}><Mic size={30}/></button>
            <b>{listening?'Listening…':'Tap to speak'}</b><small>Voice recognition depends on browser and device support.</small>
          </div>
          <label className="field-label" htmlFor="symptomText">Describe your symptoms</label>
          <textarea id="symptomText" value={query} onChange={e=>setQuery(e.target.value)} placeholder="उदाहरण: मुझे दो दिन से बुखार और कमजोरी है…" rows="4"/>
          <div className="form-actions"><button className="primary-btn compact" disabled={!query.trim()} onClick={()=>go('questions')}>{t.continue}<ArrowRight size={17}/></button></div>
        </div>}

        {screen==='questions' && <div className="flow-panel">
          <button className="back-btn" onClick={()=>go('symptoms')}><ArrowLeft size={17}/> Back</button>
          <div className="flow-heading"><span className="step-tag">STEP 02 / 03</span><h1>{t.symptoms}</h1><p>These questions help organize the information you share. They do not determine a diagnosis.</p></div>
          <div className="question-card"><label>{t.duration}</label><div className="choice-row">{['आज से','2 दिन से','3–7 दिन','एक हफ्ते से ज़्यादा'].map(x=><button className={duration===x?'choice selected':'choice'} onClick={()=>setDuration(x)} key={x}>{x}</button>)}</div></div>
          <div className="question-card"><label>{t.fever}</label><div className="choice-row"><button className={fever==='हाँ'?'choice selected':'choice'} onClick={()=>setFever('हाँ')}>{t.yes}</button><button className={fever==='नहीं'?'choice selected':'choice'} onClick={()=>setFever('नहीं')}>{t.no}</button></div></div>
          {fever==='हाँ' && <div className="question-card"><label>{t.temperature}</label><select className="field-select" value={temperature} onChange={e=>setTemperature(e.target.value)}><option>99–100°F</option><option>101°F</option><option>102°F</option><option>103°F या अधिक</option><option>पता नहीं</option></select></div>}
          <div className="question-card"><label>{t.breathing}</label><p className="question-hint">Severe breathlessness or chest pain needs urgent medical assessment.</p><div className="choice-row"><button className={breathing==='हाँ'?'choice selected':'choice'} onClick={()=>setBreathing('हाँ')}>{t.yes}</button><button className={breathing==='नहीं'?'choice selected':'choice'} onClick={()=>setBreathing('नहीं')}>{t.no}</button></div></div>
          <button className="primary-btn compact" onClick={()=>go('triage')}>Review guidance <ArrowRight size={17}/></button>
        </div>}

        {screen==='triage' && <div className="flow-panel">
          <button className="back-btn" onClick={()=>go('questions')}><ArrowLeft size={17}/> Edit answers</button>
          <div className={urgent?'triage-result urgent':'triage-result'}>
            <div className="result-icon">{urgent?<CircleAlert size={29}/>:<ShieldCheck size={29}/>}</div>
            <span className="step-tag">STEP 03 / 03 · GUIDANCE ONLY</span>
            <h1>{urgent?'Please seek urgent medical assessment':triageLabel}</h1>
            <p>{urgent?'Breathing difficulty can be serious. Please seek urgent in-person medical help now. Do not wait for this app.':t.advice}</p>
          </div>
          <div className="summary-card"><h3>Your answers</h3><p><b>Symptoms:</b> {query}</p><p><b>Duration:</b> {duration}</p><p><b>Fever:</b> {fever} {fever==='हाँ'?'· '+temperature:''}</p><p><b>Breathing difficulty:</b> {breathing}</p></div>
          <div className="safety-note"><CircleAlert size={18}/><p>{t.disclaimer} If there is severe difficulty breathing, chest pain, fainting, confusion, or rapid worsening, seek emergency care now.</p></div>
          <div className="flow-actions"><button className="primary-btn compact" onClick={()=>go('nearby')}>{t.seeDoctors}<ArrowRight size={17}/></button><button className="text-btn" onClick={()=>go('home')}>Back to home</button></div>
        </div>}

        {screen==='nearby' && <NearbyDoctors />}{screen==='nearby-demo-unused' && <div className="flow-panel wide-panel">
          <button className="back-btn" onClick={()=>go('home')}><ArrowLeft size={17}/> Back to home</button>
          <div className="flow-heading"><span className="step-tag">CARE DIRECTORY · DEMO DATA</span><h1>{t.nearbyTitle}</h1><p>Nearby listings are examples only. Confirm current location, availability, fees, and services before travelling.</p></div>
          <div className="search-box"><Search size={18}/><input value={location} onChange={e=>setLocation(e.target.value)} aria-label="Search location"/><button onClick={()=>alert('Connect a trusted geocoding and healthcare directory API to search real facilities.')}>Search</button></div>
          <div className="facility-list">{facilities.map((f,i)=><div className="facility-card" key={f.name}><div className="facility-symbol">{i===0?<Stethoscope/>:i===1?<HeartPulse/>:<UserRound/>}</div><div className="facility-info"><div className="facility-title">{f.name}<span>{f.tag}</span></div><p>{f.type}</p><small><MapPin size={13}/>{f.distance} · {f.meta}</small></div><button className="outline-btn" onClick={()=>alert('Real booking, calling and directions require a verified facility listing/API.')}>Details</button></div>)}</div>
          <div className="safety-note"><CircleAlert size={18}/><p>For emergencies, do not rely on this demo directory. Call 112 in India or use the nearest verified emergency service.</p></div>
        </div>}

        {screen==='report' && <div className="flow-panel wide-panel">
          <button className="back-btn" onClick={()=>go('home')}><ArrowLeft size={17}/> Back to home</button>
          <div className="flow-heading"><span className="step-tag">PDF REPORT SIMPLIFIER</span><h1>{t.reportTitle}</h1><p>Upload a medical PDF to extract its text and get a plain-language explanation automatically. You can also paste text below.</p></div>
          <div className="upload-card"><div className="upload-icon"><Upload size={25}/></div><b>Upload a medical PDF</b><small>PDF only · Maximum 12 MB. Text-based PDFs are supported; scanned image PDFs may need OCR. Avoid unnecessary personal identifiers.</small><label className="pdf-picker"><input type="file" accept="application/pdf,.pdf" disabled={uploadingReport} onChange={e=>uploadPdf(e.target.files?.[0])}/><Upload size={17}/>{uploadingReport?'Uploading and simplifying…':'Upload PDF & simplify'}</label>{reportName&&<p className="upload-success"><Check size={15}/> Uploaded: {reportName}</p>}<div className="upload-separator">OR PASTE REPORT TEXT</div><textarea rows="5" value={reportText} onChange={e=>{setReportText(e.target.value);setSummaryReady(false);setReportExplanation('');setReportExplainError('')}} placeholder="Paste report text here…"/></div>{recordError&&<p className="lp-error">{recordError}</p>}<div className="summary-card"><h3>Saved medical documents</h3>{savedRecords.length===0&&<p>No saved reports yet.</p>}{savedRecords.map(record=><div key={record.id}><button className="saved-record" type="button" onClick={()=>openRecord(record)}><FileText size={18}/><span><b>{record.title}</b><small>{new Date(record.created_at).toLocaleDateString()}</small></span><ArrowRight size={16}/></button>{selectedSavedRecord?.id===record.id&&<div className="saved-report-summary"><h4>{record.summary?.reportTitle||record.title}</h4><p>{record.summary?.simpleSummary||'No saved explanation is available for this older report.'}</p>{record.summary?.tests?.length>0&&<ul>{record.summary.tests.map((test,i)=><li key={i}><b>{test.testName}</b>: {test.value} · {test.labFlag} — {test.plainMeaning}</li>)}</ul>}<button className="outline-btn" type="button" onClick={()=>openSavedPdf(record)}>Open original PDF</button></div>}</div>)}</div>
          <button className="primary-btn compact" disabled={reportExplaining || !reportText.trim()} onClick={explainReport}>{reportExplaining ? "Preparing explanation…" : "Explain pasted text"} <ArrowRight size={17}/></button>{reportExplainError && <p className="lp-error" role="alert">{reportExplainError}</p>}
          {summaryReady && reportExplanation && <div className="summary-card report-output"><div className="output-title"><Sparkles size={18}/> Your report, simplified</div><div className="report-translate-row"><label htmlFor="report-language-select">Translate report</label><select id="report-language-select" value={reportTranslationActive ? reportTranslatedLanguage : reportBaseLanguage} disabled={reportTranslationLoading || !originalReportExplanation} onChange={event => { setReportTranslatedLanguage(event.target.value); translateReportTo(event.target.value); }}><option value={reportBaseLanguage}>Original ({reportBaseLanguage})</option><option value="हिन्दी">हिन्दी</option><option value="अवधी">अवधी</option><option value="भोजपुरी">भोजपुरी</option><option value="اردو">اردو</option></select>{reportTranslationLoading && <span className="muted" role="status">Translating…</span>}</div><div className="report-explanation-text">
            {typeof reportExplanation === 'string' ? reportExplanation : <div className="report-structured">
              <h3>{reportExplanation.reportTitle}</h3><p>{reportExplanation.simpleSummary}</p>
              <h4>Test results, in simple language</h4>
              {reportExplanation.tests?.length ? reportExplanation.tests.map((test,i)=><article className="report-test" key={i}>
                <div className="report-test-head"><b>{test.testName}</b><span>{test.labFlag}</span></div>
                <p><b>Result:</b> {test.value} <b>Reference range:</b> {test.referenceRange}</p>
                <p>{test.plainMeaning}</p><small>Reading confidence: {test.certainty}</small>
              </article>) : <p>No individual test values could be confidently extracted.</p>}
              {reportExplanation.importantFindings?.length>0&&<><h4>Important findings</h4><ul>{reportExplanation.importantFindings.map((x,i)=><li key={i}>{x}</li>)}</ul></>}
              <h4>Questions to ask your doctor</h4><ul>{reportExplanation.questionsForDoctor?.map((x,i)=><li key={i}>{x}</li>)}</ul>
              {reportExplanation.missingContext?.length>0&&<><h4>What this report doesn't tell us</h4><ul>{reportExplanation.missingContext.map((x,i)=><li key={i}>{x}</li>)}</ul></>}
              <h4>When to seek care</h4><p>{reportExplanation.urgentCareNote}</p><p>{reportExplanation.limitations}</p>
            </div>}
          </div><p className="muted">AI-generated educational explanation, not a diagnosis. Confirm results with a qualified clinician and the laboratory's own reference ranges.</p></div>}
          <div className="safety-note"><ShieldCheck size={18}/><p>Lab values must be interpreted with age, symptoms, history, units, and the lab's reference ranges. This demo does not interpret results or recommend treatment.</p></div>
        </div>}


        {screen==='insights' && <div className="flow-panel"><button className="back-btn" onClick={()=>go('home')}><ArrowLeft size={17}/> {(['हिन्दी','भोजपुरी','अवधी'].includes(language))?'वापस':'Back'}</button><div className="flow-heading"><span className="step-tag">{ui.community}</span><h1>{ui.insightsTitle}</h1><p>{ui.insightsSub}</p></div>
          <div className="insights-toolbar"><span><MapPin size={15}/> {ui.headlines} <b>{location}</b></span><button onClick={()=>{setInsights([]);setInsightsError('');setInsightsLoading(true);fetch('/api/health/insights?area='+encodeURIComponent(location)).then(r=>readApiJson(r,'Could not load local headlines.')).then(d=>setInsights(d.items||[])).catch(e=>setInsightsError(e.message)).finally(()=>setInsightsLoading(false));setSeasonalInfo(null);setSeasonalLoading(true);fetch('/api/health/seasonal?area='+encodeURIComponent(location)).then(r=>readApiJson(r,'Could not load seasonal health information.')).then(setSeasonalInfo).catch(e=>setSeasonalError(e.message)).finally(()=>setSeasonalLoading(false));}}><Activity size={15}/> {ui.refresh}</button></div>
          <section className="insights-seasonal"><div className="insights-section-title"><div><span className="step-tag">{(['हिन्दी','भोजपुरी','अवधी'].includes(language))?'मौसम के अनुसार स्वास्थ्य':'SEASONAL HEALTH WATCH'}</span><h2>{(['हिन्दी','भोजपुरी','अवधी'].includes(language))?'आपके इलाके में मौसमी बीमारियाँ':'Seasonal diseases in your area'}</h2><p>{(['हिन्दी','भोजपुरी','अवधी'].includes(language))?'मौसम और स्थानीय स्वास्थ्य समाचारों पर आधारित सामान्य जानकारी':'Seasonal guidance and related local health headlines'} · {location}</p></div></div>
            {seasonalLoading&&<div className="summary-card">{(['हिन्दी','भोजपुरी','अवधी'].includes(language))?'मौसमी स्वास्थ्य जानकारी लोड हो रही है…':'Loading seasonal health information…'}</div>}
            {seasonalError&&<div className="summary-card">{seasonalError}</div>}
            {seasonalInfo&&<><div className="seasonal-banner"><b>{(['हिन्दी','भोजपुरी','अवधी'].includes(language))?({'Hot weather · pre-monsoon':'गर्म मौसम · मानसून से पहले','Monsoon':'मानसून','Cooler weather · winter':'ठंडा मौसम · सर्दी'}[seasonalInfo.season]||seasonalInfo.season):seasonalInfo.season}</b><span>{seasonalInfo.period}</span><p>{(['हिन्दी','भोजपुरी','अवधी'].includes(language))?'यह मौसमी सावधानी की जानकारी है, स्थानीय मामलों या प्रकोप की पुष्टि नहीं।':seasonalInfo.note}</p></div><div className="seasonal-disease-grid">{seasonalInfo.watchlist.map((d,i)=>{const hi=[['लू और शरीर में पानी की कमी','गर्मी और बाहर की गतिविधियों से शरीर पर गर्मी का असर बढ़ सकता है।','सुरक्षित पानी पिएँ और छाया में रहें। बेहोशी या भ्रम होने पर तुरंत चिकित्सा सहायता लें।'],['खाने और पानी से फैलने वाले संक्रमण','दूषित भोजन या पानी से दस्त जैसे संक्रमण हो सकते हैं।','साफ पानी पिएँ, हाथ धोएँ और ताज़ा भोजन करें।'],['डेंगू और मलेरिया','रुके हुए पानी के आसपास मच्छरों का खतरा बढ़ सकता है।','पानी जमा न होने दें और मच्छरों से बचाव करें।'],['डेंगू','एडीज़ मच्छरों से फैलने वाला संक्रमण।','रुका पानी हटाएँ और मच्छररोधी उपाय अपनाएँ।'],['मलेरिया','मच्छरों से फैलने वाला संक्रमण, जिसमें बुखार और ठंड लग सकती है।','मच्छरदानी/रिपेलेंट इस्तेमाल करें और बुखार में जाँच कराएँ।'],['दस्त संबंधी संक्रमण','दूषित भोजन और पानी से फैल सकते हैं।','साफ पानी पिएँ और पानी की कमी के लक्षणों पर चिकित्सा लें।'],['मौसमी फ्लू','बुखार, खाँसी, गले में दर्द और बदन दर्द हो सकता है।','खाँसते समय मुँह ढकें, हाथ धोएँ और टीके के बारे में डॉक्टर से पूछें।'],['अन्य श्वसन संक्रमण','बंद जगहों में वायरस आसानी से फैल सकते हैं।','कमरे में हवा आने दें और बीमार होने पर दूसरों से दूरी रखें।'],['अस्थमा की परेशानी बढ़ना','ठंडी हवा और संक्रमण से कुछ लोगों में साँस की परेशानी बढ़ सकती है।','डॉक्टर की बताई योजना अपनाएँ; गंभीर साँस की तकलीफ में तुरंत मदद लें।']][i]||[d.name,d.context,d.prevention];const ur=[['گرمی کی شدت اور پانی کی کمی','گرم موسم اور بیرونی سرگرمیوں سے جسم پر گرمی کا اثر بڑھ سکتا ہے۔','صاف پانی پئیں اور سایہ دار جگہ پر رہیں۔ بے ہوشی یا الجھن کی صورت میں فوری طبی مدد لیں۔'],['آلودہ خوراک اور پانی سے انفیکشن','آلودہ کھانے یا پانی سے اسہال جیسے انفیکشن ہو سکتے ہیں۔','صاف پانی پئیں، ہاتھ دھوئیں اور تازہ کھانا کھائیں۔'],['ڈینگی اور ملیریا','کھڑے پانی کے قریب مچھروں کا خطرہ بڑھ سکتا ہے۔','پانی جمع نہ ہونے دیں اور مچھروں سے بچاؤ کریں۔'],['ڈینگی','ایڈیز مچھر سے پھیلنے والا انفیکشن۔','کھڑا پانی ختم کریں اور مچھر بھگانے کے طریقے اپنائیں۔'],['ملیریا','مچھر سے پھیلنے والا انفیکشن، جس میں بخار اور سردی لگ سکتی ہے۔','مچھر دانی یا ریپیلنٹ استعمال کریں اور بخار میں طبی معائنہ کروائیں۔'],['اسہال کے انفیکشن','آلودہ خوراک اور پانی سے پھیل سکتے ہیں۔','صاف پانی پئیں اور پانی کی کمی کی علامات پر طبی مدد لیں۔'],['موسمی فلو','بخار، کھانسی، گلے میں درد اور بدن درد ہو سکتا ہے۔','کھانستے وقت منہ ڈھانپیں، ہاتھ دھوئیں اور ویکسین کے بارے میں ڈاکٹر سے پوچھیں۔'],['سانس کے دیگر انفیکشن','بند جگہوں میں وائرس آسانی سے پھیل سکتے ہیں۔','کمرے میں ہوا آنے دیں اور بیمار ہونے پر دوسروں سے فاصلہ رکھیں۔'],['دمہ کی علامات میں اضافہ','ٹھنڈی ہوا اور انفیکشن سے بعض لوگوں کو سانس کی تکلیف بڑھ سکتی ہے۔','ڈاکٹر کے بتائے ہوئے منصوبے پر عمل کریں؛ شدید سانس کی تکلیف میں فوری مدد لیں۔']][i]||[d.name,d.context,d.prevention];return <article className="seasonal-disease-card" key={d.name}><span className="disease-number">0{i+1}</span><h3>{(['हिन्दी','भोजपुरी','अवधी'].includes(language))?hi[0]:language==='اردو'?ur[0]:d.name}</h3><p>{(['हिन्दी','भोजपुरी','अवधी'].includes(language))?hi[1]:language==='اردو'?ur[1]:d.context}</p><small>{(['हिन्दी','भोजपुरी','अवधी'].includes(language))?hi[2]:language==='اردو'?ur[2]:d.prevention}</small></article>})}</div></>}
            <p className="muted nutrition-note">{(['हिन्दी','भोजपुरी','अवधी'].includes(language))?'यह मौसमी जोखिम की सामान्य जानकारी है, बीमारी के स्थानीय मामलों की संख्या नहीं। आधिकारिक अपडेट के लिए':'General seasonal awareness, not local case counts. Official updates:'} <a href="https://ncdc.mohfw.gov.in/" target="_blank" rel="noreferrer">NCDC</a> · <a href="https://idsp.mohfw.gov.in/" target="_blank" rel="noreferrer">IDSP</a>.</p>
          </section>
          <section className="insights-seasonal"><div className="insights-section-title"><div><span className="step-tag">{(['हिन्दी','भोजपुरी','अवधी'].includes(language))?'स्थानीय स्वास्थ्य समाचार':'LOCAL HEALTH NEWS'}</span><h2>{(['हिन्दी','भोजपुरी','अवधी'].includes(language))?'आपके इलाके की स्वास्थ्य खबरें':'Related local health headlines'}</h2></div><label className="headline-translate-control"><span>Translate headlines</span><select value={headlineLanguage} disabled={headlineTranslationLoading} onChange={e=>translateHeadlines(e.target.value)}><option value="">Original</option><option value="हिन्दी">हिन्दी</option><option value="अवधी">अवधी</option><option value="भोजपुरी">भोजपुरी</option><option value="اردو">اردو</option></select></label></div>{insightsLoading&&<div className="summary-card">{(['हिन्दी','भोजपुरी','अवधी'].includes(language))?'स्वास्थ्य समाचार लोड हो रहे हैं…':'Loading local health headlines…'}</div>}{insightsError&&<div className="summary-card"><p>{insightsError}</p><small>{(['हिन्दी','भोजपुरी','अवधी'].includes(language))?'कुछ देर बाद फिर कोशिश करें।':'Try refreshing in a moment.'}</small></div>}{!insightsLoading&&!insightsError&&insights.length===0&&<div className="summary-card">{(['हिन्दी','भोजपुरी','अवधी'].includes(language))?'हाल की स्थानीय स्वास्थ्य खबरें नहीं मिलीं।':'No recent local health headlines were found.'}</div>}{headlineTranslationLoading&&<p className="muted" role="status">Translating headlines…</p>}{headlineTranslationError&&<p className="lp-error">{headlineTranslationError}</p>}<div className="insights-list">{insights.map((item,i)=><article className="insight-card" key={item.link||i}><div className="insight-meta"><span>{ui.healthNews}</span><time>{item.pubDate?new Date(item.pubDate).toLocaleDateString((['हिन्दी','भोजपुरी','अवधी'].includes(language))?'hi-IN':'en-IN'):''}</time></div><h3><a href={item.link} target="_blank" rel="noreferrer">{translatedHeadlines?.[i]?.title||item.title}</a></h3><p>{translatedHeadlines?.[i]?.source||item.source||'News source'} · {item.area||location}</p></article>)}</div><p className="muted insights-disclaimer">{ui.insightsDisclaimer}</p></section>
        </div>}

        {screen==='reminders' && <div className="flow-panel reminders-panel"><button className="back-btn" onClick={()=>go('home')}><ArrowLeft size={17}/> Back</button><div className="flow-heading"><span className="step-tag">{ui.followup}</span><h1>{ui.reminderTitle}</h1><p>{ui.reminderSub}</p></div><div className="reminder-toolbar"><div><b>{reminders.length} scheduled</b><small>Stored on this device</small></div><button className="notify-btn" onClick={enableNotifications}><Bell size={16}/>{notificationPermission==='granted'?'Notifications enabled':notificationPermission==='denied'?'Notifications blocked':notificationPermission==='unsupported'?'Notifications unavailable':'Enable notifications'}</button></div><form className="reminder-form" onSubmit={addReminder}><div className="reminder-form-head"><span className="reminder-form-icon"><Plus size={19}/></span><div><b>Add a reminder</b><small>Choose what and when to be reminded</small></div></div><label>Reminder title<input value={reminderTitle} onChange={e=>setReminderTitle(e.target.value)} placeholder="e.g. Take prescribed medicine" maxLength={100}/></label><div className="reminder-fields"><label>Type<select value={reminderKind} onChange={e=>setReminderKind(e.target.value)}><option>Medication</option><option>Doctor appointment</option><option>Health check</option><option>Other</option></select></label><label>Date & time<input type="datetime-local" value={reminderAt} onChange={e=>setReminderAt(e.target.value)} min={new Date(Date.now()+60000).toISOString().slice(0,16)}/></label></div>{reminderError && <p className="reminder-error">{reminderError}</p>}<button className="primary-btn reminder-submit" type="submit"><Plus size={17}/> Add reminder</button></form><div className="reminder-list-head"><h2>Your reminders</h2><small>Upcoming first</small></div>{reminders.length===0?<div className="empty-state reminder-empty"><CalendarDays size={30}/><b>No reminders yet</b><small>Add a medication or appointment reminder above.</small></div>:<div className="reminder-list">{reminders.map(item=><article className={'reminder-item '+(item.notified?'reminder-done':'')} key={item.id}><span className="reminder-item-icon">{item.kind==='Medication'?<HeartPulse size={19}/>:<CalendarDays size={19}/>}</span><div className="reminder-item-copy"><b>{item.title}</b><small>{item.kind} · {new Date(item.at).toLocaleString([], {dateStyle:'medium',timeStyle:'short'})}</small><em>{item.notified?'Reminder time reached':'Scheduled'}</em></div><button className="reminder-delete" type="button" onClick={()=>removeReminder(item.id)} aria-label={'Delete '+item.title}><X size={17}/></button></article>)}</div>}<p className="reminder-footnote"><ShieldCheck size={15}/> Reminders are saved in this browser. Browser notifications require permission and this page to remain open; they are not guaranteed if the browser is closed or the device is offline.</p></div>}

        {screen==='profile' && <div className="flow-panel"><button className="back-btn" onClick={()=>go('home')}><ArrowLeft size={17}/> Back</button><div className="flow-heading"><span className="step-tag">{ui.preferences}</span><h1>{ui.profileTitle}</h1><p>{ui.profileSub}</p></div><div className="question-card"><label>{ui.appLanguage}</label><select className="field-select" value={language} onChange={e=>setLanguage(e.target.value)}>{Object.keys(copy).map(l=><option key={l}>{l}</option>)}</select></div><div className="question-card"><label>Account</label>{user ? <div className="account-card"><div className="account-avatar">{user.photoURL ? <img src={user.photoURL} alt=""/> : <UserRound/>}</div><div><b>{user.displayName || 'Chikitsak user'}</b><small>{user.email}</small><small>Signed in with Google</small></div><button className="outline-btn" onClick={handleSignOut}>Sign out</button></div> : <><p className="question-hint">Sign in to connect your account. Google sign-in is enabled; Facebook sign-in can be added after its provider is configured in Firebase.</p><button className="primary-btn compact" onClick={handleGoogleSignIn}>Continue with Google <ArrowRight size={17}/></button></>}{authError && <p className="auth-error">{authError}</p>}</div><div className="question-card"><label>Saved medical reports</label>{savedRecords.length===0&&<p className="question-hint">Your saved report summaries will appear here.</p>}{savedRecords.map(record=><div key={record.id}><button className="saved-record" type="button" onClick={()=>openRecord(record)}><FileText size={18}/><span><b>{record.title}</b><small>{new Date(record.created_at).toLocaleDateString()}</small></span><ArrowRight size={16}/></button>{selectedSavedRecord?.id===record.id&&<div className="saved-report-summary"><h4>{record.summary?.reportTitle||record.title}</h4><p>{record.summary?.simpleSummary||'No saved explanation is available for this older report.'}</p><button className="outline-btn" type="button" onClick={()=>openSavedPdf(record)}>Open original PDF</button></div>}</div>)}</div><div className="question-card"><label>Privacy</label><p className="question-hint">Saved medical PDFs and their simplified summaries are stored securely in your account.</p></div></div>}
      </section>
    </main>

    <nav className="mobile-nav">
      <button className={screen==='home'?'selected':''} onClick={()=>go('home')}><Home/><span>{t.home}</span></button>
      <button className={screen==='report'?'selected':''} onClick={()=>go('report')}><FileText/><span>{t.records}</span></button>
      <button onClick={()=>navigate('/nutrition')}><HeartPulse/><span>{language==='اردو'?'غذائیت':language==='English'?'Nutrition':'पोषण'}</span></button><button onClick={()=>go('reminders')}><Bell/><span>{t.reminders}</span></button>
      <button onClick={()=>go('profile')}><UserRound/><span>{t.profile}</span></button>
    </nav>
    <footer><span>© 2026 Chikitsak</span><span>Accessible healthcare navigation · Prototype</span><span>Not a substitute for professional medical advice</span></footer>
  </div>;
}

createRoot(document.getElementById('root')).render(
  <Suspense fallback={<div className='lp-loading'>Loading Chikitsak…</div>}><BrowserRouter>
    <Routes>
      <Route path="/" element={<App />} />
      <Route path="/voice" element={<VoiceConversation />} />
      <Route path="/symptoms" element={<App />} />
      <Route path="/questions" element={<App />} />
      <Route path="/triage" element={<App />} />
      <Route path="/nearby" element={<App />} />
      <Route path="/report" element={<App />} />
      <Route path="/insights" element={<App />} />
      <Route path="/nutrition" element={<NutritionPage />} />
      <Route path="/reminders" element={<App />} />
      <Route path="/profile" element={<App />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </BrowserRouter></Suspense>
);
