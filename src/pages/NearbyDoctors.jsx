import { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { ArrowLeft, LocateFixed, MapPin, Search, Navigation, Phone, Stethoscope, Building2, LoaderCircle, AlertTriangle, ExternalLink, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';

const nearbyText = {
 English:{defaultArea:'Default area (Meerut). Search or tap “Near me”.',results:'results',onMap:'shown on map',byDistance:'sorted by distance',away:'away',km:'km',mapFail:'The map could not be displayed. Nearby results are still in the list.',errLoad:'Could not load nearby healthcare locations. Please try again.',errNone:'No mapped doctors, clinics or hospitals were found within 6 km.',errNoGeo:'Location is not supported. Search for an area instead.',errDenied:'Location permission was denied or unavailable. Search for your area above.',errSearch:'Place search is temporarily unavailable.',errNotFound:'We could not find that place. Try a nearby city or locality.',searchRadius:'Search radius',refreshed:'Last refreshed',back:'Back to home',tag:'OPEN HEALTHCARE DIRECTORY',title:'Find care near you',sub:'Explore doctors, clinics and hospitals on a live map. Allow location access or search for an area.',placeholder:'Search city, area or PIN code…',search:'Search',locating:'Locating',nearMe:'Near me',location:'Your current location',refresh:'Refresh nearby results',facilities:'Nearby facilities',sorted:'results · shown on map · sorted by distance',all:'All',doctor:'Doctor',clinic:'Clinic',hospital:'Hospital',loading:'Searching nearby healthcare facilities…',empty:'No results for this filter. Try another category.',important:'Important:',warning:'Listings come from OpenStreetMap community data. They may be incomplete, outdated or incorrectly classified. A map listing does not confirm that a doctor is registered, available, or accepting patients. Call the facility to verify before travelling. For emergencies in India, call 112.',yourArea:'Your area',listing:'Healthcare listing',radius:'6 km search radius',call:'Call',directions:'Directions',website:'Website'},
 हिन्दी:{defaultArea:'डिफ़ॉल्ट इलाका (मेरठ)। जगह खोजें या “मेरे पास” दबाएँ।',results:'नतीजे',onMap:'नक्शे पर',byDistance:'दूरी के अनुसार',away:'दूर',km:'किमी',mapFail:'नक्शा नहीं दिख सका। नतीजे सूची में उपलब्ध हैं।',errLoad:'पास की स्वास्थ्य सुविधाएँ लोड नहीं हो सकीं। फिर कोशिश करें।',errNone:'6 किमी के भीतर कोई डॉक्टर, क्लिनिक या अस्पताल नक्शे पर नहीं मिला।',errNoGeo:'लोकेशन सुविधा उपलब्ध नहीं है। जगह खोजें।',errDenied:'लोकेशन की अनुमति नहीं मिली। ऊपर अपना इलाका खोजें।',errSearch:'जगह की खोज अभी उपलब्ध नहीं है।',errNotFound:'यह जगह नहीं मिली। पास का शहर या इलाका खोजें।',searchRadius:'खोज का दायरा',refreshed:'पिछली बार रीफ़्रेश',back:'होम पर वापस',tag:'स्वास्थ्य सेवा निर्देशिका',title:'अपने पास इलाज खोजें',sub:'नक्शे पर डॉक्टर, क्लिनिक और अस्पताल देखें। लोकेशन की अनुमति दें या जगह खोजें।',placeholder:'शहर, इलाका या पिन कोड खोजें…',search:'खोजें',locating:'लोकेशन खोज रहे हैं',nearMe:'मेरे पास',location:'आपकी वर्तमान लोकेशन',refresh:'नतीजे रीफ़्रेश करें',facilities:'पास की स्वास्थ्य सुविधाएँ',sorted:'नतीजे · नक्शे पर · दूरी के अनुसार',all:'सभी',doctor:'डॉक्टर',clinic:'क्लिनिक',hospital:'अस्पताल',loading:'पास की स्वास्थ्य सुविधाएँ खोज रहे हैं…',empty:'इस श्रेणी में नतीजे नहीं मिले। दूसरी श्रेणी चुनें।',important:'ज़रूरी:',warning:'सूचियाँ OpenStreetMap समुदाय के डेटा से हैं। वे अधूरी या पुरानी हो सकती हैं। सूची में नाम होने से डॉक्टर का पंजीकरण या उपलब्धता प्रमाणित नहीं होती। जाने से पहले फ़ोन करके पुष्टि करें। भारत में आपात स्थिति में 112 पर कॉल करें।',yourArea:'आपका इलाका',listing:'स्वास्थ्य सुविधा',radius:'6 किमी का दायरा',call:'कॉल',directions:'रास्ता',website:'वेबसाइट'},
 भोजपुरी:{defaultArea:'डिफ़ॉल्ट इलाका (मेरठ)। जगह खोजीं या “नजदीक” दबाईं।',results:'नतीजा',onMap:'नक्शा पर',byDistance:'दूरी के हिसाब से',away:'दूर',km:'किमी',mapFail:'नक्शा ना देखा पावल। नतीजा सूची में बा।',errLoad:'नजदीक के स्वास्थ्य सुविधा लोड ना भइल। फेर कोशिश करीं।',errNone:'6 किमी के भीतर कवनो डॉक्टर, क्लिनिक भा अस्पताल ना मिलल।',errNoGeo:'लोकेशन सुविधा नइखे। जगह खोजीं।',errDenied:'लोकेशन के अनुमति ना मिलल। ऊपर आपन इलाका खोजीं।',errSearch:'जगह के खोज अभी ना हो पावत बा।',errNotFound:'ई जगह ना मिलल। नजदीक के शहर खोजीं।',searchRadius:'खोज के दायरा',refreshed:'आखिरी बेर रीफ़्रेश',back:'घर वापस',tag:'स्वास्थ्य सेवा सूची',title:'नजदीक इलाज खोजीं',sub:'नक्शा पर डॉक्टर, क्लिनिक आ अस्पताल देखीं। लोकेशन के अनुमति दीं या जगह खोजीं।',placeholder:'शहर, इलाका या पिन कोड खोजीं…',search:'खोजीं',locating:'लोकेशन खोजात बा',nearMe:'नजदीक',location:'रउआ के अभी के लोकेशन',refresh:'नतीजा फेर देखीं',facilities:'नजदीक के स्वास्थ्य सुविधा',sorted:'नतीजा · नक्शा पर · दूरी के हिसाब से',all:'सब',doctor:'डॉक्टर',clinic:'क्लिनिक',hospital:'अस्पताल',loading:'नजदीक के स्वास्थ्य सुविधा खोजात बा…',empty:'एह श्रेणी में नतीजा नइखे। दोसर श्रेणी देखीं।',important:'जरूरी:',warning:'ई सूची OpenStreetMap समुदाय के जानकारी से बा। अधूरा या पुरान हो सकेला। नाम दिखे से डॉक्टर के रजिस्ट्रेशन या उपलब्धता पक्का ना होला। जाए से पहिले फोन करके पूछ लीं। भारत में इमरजेंसी खातिर 112 पर फोन करीं।',yourArea:'रउआ के इलाका',listing:'स्वास्थ्य सुविधा',radius:'6 किमी के दायरा',call:'फोन',directions:'रास्ता',website:'वेबसाइट'},
 अवधी:{defaultArea:'डिफ़ॉल्ट इलाका (मेरठ)। जगह खोजें या “नजदीक” दबावें।',results:'नतीजा',onMap:'नक्शा पर',byDistance:'दूरी के हिसाब से',away:'दूर',km:'किमी',mapFail:'नक्शा नाहीं देखाय सका। नतीजा सूची मा हैं।',errLoad:'नजदीक की स्वास्थ्य सुविधा लोड नाहीं भई। फिर कोशिश करें।',errNone:'6 किमी के भीतर कउनो डॉक्टर, क्लिनिक या अस्पताल नाहीं मिला।',errNoGeo:'लोकेशन सुविधा नाहीं है। जगह खोजें।',errDenied:'लोकेशन की अनुमति नाहीं मिली। ऊपर आपन इलाका खोजें।',errSearch:'जगह की खोज अभी नाहीं होय पावत।',errNotFound:'ई जगह नाहीं मिली। नजदीक का शहर खोजें।',searchRadius:'खोज का दायरा',refreshed:'आखिरी बार रीफ़्रेश',back:'घर वापस',tag:'स्वास्थ्य सेवा सूची',title:'नजदीक इलाज खोजें',sub:'नक्शा मा डॉक्टर, क्लिनिक अउर अस्पताल देखें। लोकेशन की अनुमति दें या जगह खोजें।',placeholder:'शहर, इलाका या पिन कोड खोजें…',search:'खोजें',locating:'लोकेशन खोजत है',nearMe:'नजदीक',location:'आपकी अभी की लोकेशन',refresh:'नतीजा फिर देखें',facilities:'नजदीक की स्वास्थ्य सुविधा',sorted:'नतीजा · नक्शा पर · दूरी के हिसाब से',all:'सब',doctor:'डॉक्टर',clinic:'क्लिनिक',hospital:'अस्पताल',loading:'नजदीक की स्वास्थ्य सुविधा खोजी जात हैं…',empty:'एह श्रेणी मा नतीजा नाहीं मिला। दूसरी श्रेणी देखें।',important:'जरूरी:',warning:'ई सूची OpenStreetMap समुदाय के जानकारी से है। अधूरी या पुरानी होइ सकत है। नाम दिखै से डॉक्टर का पंजीकरण या उपलब्धता पक्की नाहीं होत। जाए से पहिले फोन करके पूछ लें। भारत मा आपात स्थिति मा 112 पर फोन करें।',yourArea:'आपका इलाका',listing:'स्वास्थ्य सुविधा',radius:'6 किमी का दायरा',call:'फोन',directions:'रास्ता',website:'वेबसाइट'},
 اردو:{defaultArea:'طے شدہ علاقہ (میرٹھ)۔ جگہ تلاش کریں یا “میرے قریب” دبائیں۔',results:'نتائج',onMap:'نقشے پر',byDistance:'فاصلے کے مطابق',away:'دور',km:'کلومیٹر',mapFail:'نقشہ نہیں دکھایا جا سکا۔ نتائج فہرست میں موجود ہیں۔',errLoad:'قریبی طبی سہولیات لوڈ نہیں ہو سکیں۔ دوبارہ کوشش کریں۔',errNone:'6 کلومیٹر کے اندر کوئی ڈاکٹر، کلینک یا اسپتال نہیں ملا۔',errNoGeo:'مقام کی سہولت دستیاب نہیں۔ جگہ تلاش کریں۔',errDenied:'مقام کی اجازت نہیں ملی۔ اوپر اپنا علاقہ تلاش کریں۔',errSearch:'جگہ کی تلاش ابھی دستیاب نہیں۔',errNotFound:'یہ جگہ نہیں ملی۔ قریبی شہر تلاش کریں۔',searchRadius:'تلاش کا دائرہ',refreshed:'آخری تازہ کاری',back:'گھر واپس',tag:'صحت کی سہولیات کی فہرست',title:'اپنے قریب علاج تلاش کریں',sub:'نقشے پر ڈاکٹر، کلینک اور اسپتال دیکھیں۔ مقام کی اجازت دیں یا جگہ تلاش کریں۔',placeholder:'شہر، علاقہ یا پن کوڈ تلاش کریں…',search:'تلاش',locating:'مقام تلاش ہو رہا ہے',nearMe:'میرے قریب',location:'آپ کا موجودہ مقام',refresh:'نتائج تازہ کریں',facilities:'قریبی طبی سہولیات',sorted:'نتائج · نقشے پر · فاصلے کے مطابق',all:'تمام',doctor:'ڈاکٹر',clinic:'کلینک',hospital:'اسپتال',loading:'قریبی طبی سہولیات تلاش ہو رہی ہیں…',empty:'اس زمرے میں نتائج نہیں ملے۔ دوسرا زمرہ آزمائیں۔',important:'اہم:',warning:'فہرست OpenStreetMap کمیونٹی کے ڈیٹا سے ہے اور نامکمل یا پرانی ہو سکتی ہے۔ فہرست میں نام ہونے سے ڈاکٹر کی رجسٹریشن یا دستیابی ثابت نہیں ہوتی۔ جانے سے پہلے فون کر کے تصدیق کریں۔ بھارت میں ہنگامی حالت میں 112 پر کال کریں۔',yourArea:'آپ کا علاقہ',listing:'طبی سہولت',radius:'6 کلومیٹر کا دائرہ',call:'کال',directions:'راستہ',website:'ویب سائٹ'}
};

const DEFAULT_CENTER = [28.9845, 77.7064];
const pinIcon = L.divIcon({ className: 'chikitsak-map-pin-wrap', html: '<span class="chikitsak-map-pin"><span></span></span>', iconSize: [30, 38], iconAnchor: [15, 35], popupAnchor: [0, -32] });
const userIcon = L.divIcon({ className: 'chikitsak-user-pin-wrap', html: '<span class="chikitsak-user-pin"></span>', iconSize: [22, 22], iconAnchor: [11, 11] });

class MapErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    console.error('[nearby] Map rendering failed:', error);
  }
  render() {
    if (this.state.failed) {
      return <div className="map-error" role="alert">{this.props.message}</div>;
    }
    return this.props.children;
  }
}

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => { map.setView(center, Math.max(map.getZoom(), 14), { animate: true }); }, [center, map]);
  return null;
}
function safeUrl(value = '') {
  const url = value.split(';')[0].trim();
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return /^[a-z][a-z0-9+.-]*:/i.test(url) ? '' : 'https://' + url;
}
function facilityKind(tags = {}) {
  const a = tags.amenity || '', h = tags.healthcare || '';
  if (a === 'hospital' || h === 'hospital') return 'Hospital';
  if (a === 'clinic' || h === 'clinic') return 'Clinic';
  if (a === 'doctors' || h === 'doctor') return 'Doctor';
  return 'Healthcare';
}
function getCoordinates(item) {
  if (typeof item.lat === 'number' && typeof item.lon === 'number') return [item.lat, item.lon];
  if (item.center && typeof item.center.lat === 'number' && typeof item.center.lon === 'number') return [item.center.lat, item.center.lon];
  return null;
}
function distanceKm(a, b) {
  const rad = n => n * Math.PI / 180, dLat = rad(b[0] - a[0]), dLon = rad(b[1] - a[1]);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

export default function NearbyDoctors({ language = 'हिन्दी' }) {
  const t = nearbyText[language] || nearbyText.English;
  const navigate = useNavigate();
  // Leaflet's tile/canvas workload can terminate WebKit on some iPhones. Keep iOS on a lightweight map link and the full facility list.
  const isIOS = typeof navigator !== 'undefined' && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [place, setPlace] = useState({ type: 'default' });
  const [facilities, setFacilities] = useState([]);
  const [filter, setFilter] = useState('All');
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');
  const requestVersion = useRef(0);
  const locationLabel = place.type === 'me' ? t.location : place.type === 'search' ? place.name : t.defaultArea;
  const kindLabel = kind => ({ Doctor: t.doctor, Clinic: t.clinic, Hospital: t.hospital })[kind] || t.listing;

  const loadFacilities = useCallback(async coords => {
    const version = ++requestVersion.current;
    setLoading(true); setError(''); setFacilities([]);
    const [lat, lon] = coords;
    try {
        const response = await fetch('/api/nearby/facilities', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat, lon, radius: 6000 })
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || 'Directory request failed: ' + response.status);
        if (!Array.isArray(data.elements)) throw new Error('Directory returned an invalid response');
        const unique = new Map();
        for (const item of data.elements) {
          const position = getCoordinates(item);
          if (!position || !position.every(Number.isFinite) || Math.abs(position[0]) > 90 || Math.abs(position[1]) > 180) continue;
          const tags = item.tags || {}, kind = facilityKind(tags), id = item.type + '/' + item.id;
          unique.set(id, {
            id, name: tags.name || tags['name:en'] || '',
            kind, address: [tags['addr:street'], tags['addr:suburb'], tags['addr:city']].filter(Boolean).join(', '),
            phone: (tags.phone || tags['contact:phone'] || '').split(';')[0].trim(), website: safeUrl(tags.website || tags['contact:website']),
            position, distance: distanceKm(coords, position), source: 'OpenStreetMap'
          });
        }
        const sorted = [...unique.values()].sort((a, b) => a.distance - b.distance);
        if (version !== requestVersion.current) return;
        setFacilities(sorted); setLastUpdated(new Date().toLocaleTimeString());
        if (!sorted.length) setError('errNone');
      } catch (err) {
        if (version !== requestVersion.current) return;
        console.error('[nearby] Lookup failed:', err);
        setError('errLoad');
      } finally {
        if (version === requestVersion.current) setLoading(false);
      }
  }, []);

  useEffect(() => { loadFacilities(center); }, [center, loadFacilities]);

  const useMyLocation = () => {
    if (!navigator.geolocation) { setError('errNoGeo'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(position => {
      setCenter([position.coords.latitude, position.coords.longitude]);
      setPlace({ type: 'me' }); setLocating(false);
    }, () => {
      setLocating(false); setError('errDenied');
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  };

  const searchPlace = async event => {
    event.preventDefault();
    if (!searchText.trim()) return;
    setLoading(true); setError('');
    try {
      const response = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=' + encodeURIComponent(searchText.trim()));
      if (!response.ok) throw new Error('errSearch');
      const results = await response.json();
      if (!results.length) throw new Error('errNotFound');
      const nextCenter = [Number(results[0].lat), Number(results[0].lon)];
      if (!nextCenter.every(Number.isFinite) || Math.abs(nextCenter[0]) > 90 || Math.abs(nextCenter[1]) > 180) throw new Error('errNotFound');
      setCenter(nextCenter);
      setPlace({ type: 'search', name: results[0].display_name.split(',').slice(0, 3).join(',') });
    } catch (err) { setError(err.message === 'errNotFound' ? 'errNotFound' : 'errSearch'); setLoading(false); }
  };

  const visibleFacilities = useMemo(() => facilities.filter(item => filter === 'All' || item.kind === filter), [facilities, filter]);
  // Show only the nearest 20 as markers; the complete result set remains in the list.
  const mapFacilities = useMemo(() => (isIOS ? [] : visibleFacilities.slice(0, 20)), [visibleFacilities, isIOS]);
  const openDirections = item => {
    const origin = place.type === 'default' ? '' : center[0] + '%2C' + center[1];
    const url = 'https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=' + origin + '%3B' + item.position[0] + '%2C' + item.position[1];
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return <div className="nearby-page">
    <button className="back-btn" onClick={() => navigate('/')}><ArrowLeft size={17}/> {t.back}</button>
    <div className="nearby-heading"><span className="step-tag">{t.tag}</span><h1>{t.title}</h1><p>{t.sub}</p></div>
    <form className="nearby-search" onSubmit={searchPlace}>
      <Search size={18}/><input value={searchText} onChange={e => setSearchText(e.target.value)} placeholder={t.placeholder} aria-label={t.placeholder}/>
      <button type="submit" disabled={loading || !searchText.trim()}>{t.search}</button>
      <button type="button" className="locate-button" onClick={useMyLocation} disabled={locating}>{locating ? <LoaderCircle className="spin" size={17}/> : <LocateFixed size={17}/>}<span>{locating ? t.locating : t.nearMe}</span></button>
    </form>
    <div className="nearby-location-line"><MapPin size={14}/><span>{locationLabel}</span><button onClick={() => loadFacilities(center)} title={t.refresh}><RefreshCw size={14}/></button></div>

    <div className={isIOS ? "nearby-map-layout nearby-map-layout-list-only" : "nearby-map-layout"}>
      {!isIOS && (
        <section className="nearby-map-card" aria-label="Map of nearby healthcare facilities">
          <MapErrorBoundary message={t.mapFail}><MapContainer center={center} zoom={14} scrollWheelZoom={false} className="nearby-leaflet-map">
            <RecenterMap center={center}/>
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
            <Circle center={center} radius={6000} pathOptions={{ color: '#b783df', fillColor: '#b783df', fillOpacity: 0.045, weight: 1 }}/>
            <Marker position={center} icon={userIcon}><Popup>{locationLabel}</Popup></Marker>
            {mapFacilities.map(item => <Marker key={item.id} position={item.position} icon={pinIcon}><Popup><div className="map-popup"><b>{item.name || kindLabel(item.kind)}</b><span>{kindLabel(item.kind)} · {item.distance.toFixed(1)} {t.km}</span>{item.address && <small>{item.address}</small>}{item.phone && <a href={'tel:' + item.phone}>{t.call} {item.phone}</a>}<a href={'https://www.openstreetmap.org/' + item.id} target="_blank" rel="noreferrer">{t.listing}</a></div></Popup></Marker>)}
          </MapContainer></MapErrorBoundary>
          <div className="map-legend"><span><i className="legend-user"/> {t.yourArea}</span><span><i className="legend-care"/> {t.listing}</span><span>{t.radius}</span></div>
        </section>
      )}

      <aside className="nearby-results">
        <div className="nearby-results-header"><div><b>{t.facilities}</b><small>{visibleFacilities.length} {t.results} · {!isIOS && <>{mapFacilities.length} {t.onMap} · </>}{t.byDistance}</small></div><span>{facilities.length}</span></div>
        <div className="nearby-filters">{[['All',t.all],['Doctor',t.doctor],['Clinic',t.clinic],['Hospital',t.hospital]].map(([value,label]) => <button key={value} className={filter === value ? 'selected' : ''} onClick={() => setFilter(value)}>{label}</button>)}</div>
        {loading && <div className="map-loading"><LoaderCircle className="spin" size={19}/> {t.loading}</div>}
        {!loading && error && <div className="map-error"><AlertTriangle size={17}/><span>{t[error]}</span></div>}
        {!loading && !error && visibleFacilities.length === 0 && <div className="map-empty">{t.empty}</div>}
        <div className="nearby-facility-list">
          {visibleFacilities.map(item => <article className="nearby-facility" key={item.id}>
            <div className="nearby-facility-icon">{item.kind === 'Doctor' ? <Stethoscope size={19}/> : <Building2 size={19}/>}</div>
            <div className="nearby-facility-info"><b>{item.name || kindLabel(item.kind)}</b><span>{kindLabel(item.kind)} · {item.distance.toFixed(1)} {t.km} {t.away}</span>{item.address && <small>{item.address}</small>}
              <div className="nearby-facility-actions">{item.phone && <a href={'tel:' + item.phone}><Phone size={13}/> {t.call}</a>}<button onClick={() => openDirections(item)}><Navigation size={13}/> {t.directions}</button>{item.website && <a href={item.website} target="_blank" rel="noreferrer"><ExternalLink size={13}/> {t.website}</a>}</div>
            </div>
          </article>)}
        </div>
      </aside>
    </div>
    <div className="nearby-disclaimer"><AlertTriangle size={17}/><p><b>{t.important}</b> {t.warning}</p></div>
    <div className="nearby-source">Map data © OpenStreetMap contributors · {t.searchRadius}: 6 {t.km} · {t.refreshed}: {lastUpdated || '—'}</div>
  </div>;
}
