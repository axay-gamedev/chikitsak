import { useCallback, useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { ArrowLeft, LocateFixed, MapPin, Search, Navigation, Phone, Stethoscope, Building2, LoaderCircle, AlertTriangle, ExternalLink, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [28.9845, 77.7064];
const OVERPASS_ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];

const pinIcon = L.divIcon({ className: 'chikitsak-map-pin-wrap', html: '<span class="chikitsak-map-pin"><span></span></span>', iconSize: [30, 38], iconAnchor: [15, 35], popupAnchor: [0, -32] });
const userIcon = L.divIcon({ className: 'chikitsak-user-pin-wrap', html: '<span class="chikitsak-user-pin"></span>', iconSize: [22, 22], iconAnchor: [11, 11] });

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => { map.setView(center, Math.max(map.getZoom(), 14), { animate: true }); }, [center, map]);
  return null;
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

export default function NearbyDoctors() {
  const navigate = useNavigate();
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [locationLabel, setLocationLabel] = useState('Meerut, Uttar Pradesh (default map area)');
  const [facilities, setFacilities] = useState([]);
  const [filter, setFilter] = useState('All');
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');

  const loadFacilities = useCallback(async coords => {
    setLoading(true); setError('');
    const [lat, lon] = coords;
    const query = '[out:json][timeout:25];(nwr(around:6000,' + lat + ',' + lon + ')["amenity"~"^(doctors|clinic|hospital)$"];nwr(around:6000,' + lat + ',' + lon + ')["healthcare"~"^(doctor|clinic|hospital)$"];);out center tags;';
    let lastError;
    for (const endpoint of OVERPASS_ENDPOINTS) {
      try {
        const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' }, body: 'data=' + encodeURIComponent(query) });
        if (!response.ok) throw new Error('OpenStreetMap directory is temporarily unavailable (' + response.status + ').');
        const data = await response.json();
        const unique = new Map();
        for (const item of data.elements || []) {
          const position = getCoordinates(item);
          if (!position) continue;
          const tags = item.tags || {}, kind = facilityKind(tags), id = item.type + '/' + item.id;
          unique.set(id, {
            id, name: tags.name || tags['name:en'] || (kind === 'Doctor' ? 'Doctor / medical practice' : kind === 'Clinic' ? 'Clinic' : 'Hospital / health facility'),
            kind, address: [tags['addr:street'], tags['addr:suburb'], tags['addr:city']].filter(Boolean).join(', '),
            phone: tags.phone || tags['contact:phone'] || '', website: tags.website || tags['contact:website'] || '',
            position, distance: distanceKm(coords, position), source: 'OpenStreetMap'
          });
        }
        const sorted = [...unique.values()].sort((a, b) => a.distance - b.distance);
        setFacilities(sorted); setLastUpdated(new Date().toLocaleTimeString());
        if (!sorted.length) setError('No mapped doctors, clinics or hospitals were found within 6 km. Try another area.');
        return;
      } catch (err) { lastError = err; }
    }
    setError(lastError?.message || 'Could not load nearby healthcare locations. Please try again.');
    setFacilities([]);
  }, []);

  useEffect(() => { loadFacilities(center); }, [center, loadFacilities]);

  const useMyLocation = () => {
    if (!navigator.geolocation) { setError('Location is not supported. Search for an area instead.'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(position => {
      setCenter([position.coords.latitude, position.coords.longitude]);
      setLocationLabel('Your current location'); setLocating(false);
    }, () => {
      setLocating(false); setError('Location permission was denied or unavailable. Search for your area above.');
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  };

  const searchPlace = async event => {
    event.preventDefault();
    if (!searchText.trim()) return;
    setLoading(true); setError('');
    try {
      const response = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=' + encodeURIComponent(searchText.trim()));
      if (!response.ok) throw new Error('Place search is temporarily unavailable.');
      const results = await response.json();
      if (!results.length) throw new Error('We could not find that place. Try a nearby city or locality.');
      setCenter([Number(results[0].lat), Number(results[0].lon)]);
      setLocationLabel(results[0].display_name.split(',').slice(0, 3).join(','));
    } catch (err) { setError(err.message || 'Could not search that location.'); setLoading(false); }
  };

  const visibleFacilities = useMemo(() => facilities.filter(item => filter === 'All' || item.kind === filter), [facilities, filter]);
  // Limit marker density in crowded areas; the complete result set remains in the list.
  const mapFacilities = useMemo(() => {
    if (visibleFacilities.length <= 55) return visibleFacilities;
    const step = Math.ceil(visibleFacilities.length / 55);
    return visibleFacilities.filter((item, index) => index % step === 0).slice(0, 55);
  }, [visibleFacilities]);
  const openDirections = item => {
    const url = 'https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=' + center[0] + '%2C' + center[1] + '%3B' + item.position[0] + '%2C' + item.position[1];
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return <div className="nearby-page">
    <button className="back-btn" onClick={() => navigate('/')}><ArrowLeft size={17}/> Back to home</button>
    <div className="nearby-heading"><span className="step-tag">OPEN HEALTHCARE DIRECTORY</span><h1>Find care near you</h1><p>Explore doctors, clinics and hospitals on a live map. Allow location access or search for an area.</p></div>
    <form className="nearby-search" onSubmit={searchPlace}>
      <Search size={18}/><input value={searchText} onChange={e => setSearchText(e.target.value)} placeholder="Search city, area or PIN code…" aria-label="Search area"/>
      <button type="submit" disabled={loading || !searchText.trim()}>Search</button>
      <button type="button" className="locate-button" onClick={useMyLocation} disabled={locating}>{locating ? <LoaderCircle className="spin" size={17}/> : <LocateFixed size={17}/>}<span>{locating ? 'Locating' : 'Near me'}</span></button>
    </form>
    <div className="nearby-location-line"><MapPin size={14}/><span>{locationLabel}</span><button onClick={() => loadFacilities(center)} title="Refresh nearby results"><RefreshCw size={14}/></button></div>

    <div className="nearby-map-layout">
      <section className="nearby-map-card" aria-label="Map of nearby healthcare facilities">
        <MapContainer center={center} zoom={14} scrollWheelZoom className="nearby-leaflet-map">
          <RecenterMap center={center}/>
          <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
          <Circle center={center} radius={6000} pathOptions={{ color: '#b783df', fillColor: '#b783df', fillOpacity: 0.045, weight: 1 }}/>
          <Marker position={center} icon={userIcon}><Popup>Your selected search location</Popup></Marker>
          {mapFacilities.map(item => <Marker key={item.id} position={item.position} icon={pinIcon}><Popup><div className="map-popup"><b>{item.name}</b><span>{item.kind} · {item.distance.toFixed(1)} km</span>{item.address && <small>{item.address}</small>}{item.phone && <a href={'tel:' + item.phone}>Call {item.phone}</a>}<a href={'https://www.openstreetmap.org/' + item.id} target="_blank" rel="noreferrer">Open map record</a></div></Popup></Marker>)}
        </MapContainer>
        <div className="map-legend"><span><i className="legend-user"/> Your area</span><span><i className="legend-care"/> Healthcare listing</span><span>6 km search radius</span></div>
      </section>
      <aside className="nearby-results">
        <div className="nearby-results-header"><div><b>Nearby facilities</b><small>{visibleFacilities.length} results · {mapFacilities.length} shown on map · sorted by distance</small></div><span>{facilities.length}</span></div>
        <div className="nearby-filters">{['All', 'Doctor', 'Clinic', 'Hospital'].map(value => <button key={value} className={filter === value ? 'selected' : ''} onClick={() => setFilter(value)}>{value}</button>)}</div>
        {loading && <div className="map-loading"><LoaderCircle className="spin" size={19}/> Searching OpenStreetMap…</div>}
        {!loading && error && <div className="map-error"><AlertTriangle size={17}/><span>{error}</span></div>}
        {!loading && !error && visibleFacilities.length === 0 && <div className="map-empty">No results for this filter. Try another category.</div>}
        <div className="nearby-facility-list">
          {visibleFacilities.map(item => <article className="nearby-facility" key={item.id}>
            <div className="nearby-facility-icon">{item.kind === 'Doctor' ? <Stethoscope size={19}/> : <Building2 size={19}/>}</div>
            <div className="nearby-facility-info"><b>{item.name}</b><span>{item.kind} · {item.distance.toFixed(1)} km away</span>{item.address && <small>{item.address}</small>}
              <div className="nearby-facility-actions">{item.phone && <a href={'tel:' + item.phone}><Phone size={13}/> Call</a>}<button onClick={() => openDirections(item)}><Navigation size={13}/> Directions</button>{item.website && <a href={item.website} target="_blank" rel="noreferrer"><ExternalLink size={13}/> Website</a>}</div>
            </div>
          </article>)}
        </div>
      </aside>
    </div>
    <div className="nearby-disclaimer"><AlertTriangle size={17}/><p><b>Important:</b> Listings come from OpenStreetMap community data. They may be incomplete, outdated or incorrectly classified. A map listing does not confirm that a doctor is registered, available, or accepting patients. Call the facility to verify before travelling. For emergencies in India, call 112.</p></div>
    <div className="nearby-source">Map data © OpenStreetMap contributors · Search radius: 6 km · Last refreshed: {lastUpdated || '—'}</div>
  </div>;
}
