import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Check,
  Crosshair,
  ExternalLink,
  Layers,
  Loader2,
  LocateFixed,
  Maximize2,
  Minimize2,
  Search,
} from 'lucide-react';
import {
  DEFAULT_CENTER,
  createAccuracyCircleStyle,
  createBaseLayers,
  createTeardropIcon,
  googleMapsPinUrl,
} from './mapTiles';
import { reverseGeocode, searchPlaces } from '../utils/geocode';

export default function LocationPickerMap({
  lat,
  lng,
  address = '',
  onChange,
  onLocationResolved,
}) {
  const inlineSlotRef = useRef(null);
  const modalSlotRef = useRef(null);
  const mapRootRef = useRef(null); // Actual DOM node hosting Leaflet (re-parented cleanly!)
  const mapRef = useRef(null);
  const layersRef = useRef(null);
  const markerRef = useRef(null);
  const accuracyCircleRef = useRef(null);

  const [expanded, setExpanded] = useState(false);
  const [layerMode, setLayerMode] = useState('street');
  const [locating, setLocating] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [accuracy, setAccuracy] = useState(null);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  // Search autocomplete state
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const numericLat = lat !== '' && lat !== null ? Number(lat) : null;
  const numericLng = lng !== '' && lng !== null ? Number(lng) : null;
  const hasCoords =
    Number.isFinite(numericLat) &&
    Number.isFinite(numericLng) &&
    Math.abs(numericLat) <= 90 &&
    Math.abs(numericLng) <= 180;

  const resolveAndFillFields = async (la, lo) => {
    setResolving(true);
    try {
      const info = await reverseGeocode(la, lo);
      if (info) {
        onLocationResolved?.({
          area: info.area || '',
          address: info.displayName || '',
        });
        setStatusMsg({
          type: 'success',
          text: info.area
            ? `Auto-filled Area ("${info.area}") and Address from map pin.`
            : 'Auto-filled Address from map pin.',
        });
      } else {
        setStatusMsg({
          type: 'info',
          text: 'Coordinates pinned. Enter Area & Address manually if not found.',
        });
      }
    } catch {
      setStatusMsg({
        type: 'info',
        text: 'Coordinates saved. Address lookup is temporarily unavailable.',
      });
    } finally {
      setResolving(false);
    }
  };

  // Initialize Leaflet ONCE on a stable DOM node
  useEffect(() => {
    const mapNode = document.createElement('div');
    mapNode.style.width = '100%';
    mapNode.style.height = '100%';
    mapNode.style.zIndex = '1';
    mapRootRef.current = mapNode;

    if (inlineSlotRef.current) {
      inlineSlotRef.current.appendChild(mapNode);
    }

    const map = L.map(mapNode, {
      center: DEFAULT_CENTER,
      zoom: 12,
      zoomControl: false,
      scrollWheelZoom: true,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ imperial: false, position: 'bottomright' }).addTo(map);

    const layers = createBaseLayers();
    layers.street.addTo(map);

    map.on('click', (e) => {
      const clickedLat = Number(e.latlng.lat.toFixed(6));
      const clickedLng = Number(e.latlng.lng.toFixed(6));
      setAccuracy(null);
      onChange?.(String(clickedLat), String(clickedLng));
      resolveAndFillFields(clickedLat, clickedLng);
    });

    mapRef.current = map;
    layersRef.current = layers;

    const timer = window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
      markerRef.current = null;
      accuracyCircleRef.current = null;
      if (mapNode.parentNode) mapNode.parentNode.removeChild(mapNode);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Move the live Leaflet map node between inline box & enlarged fullscreen modal seamlessly
  useEffect(() => {
    const mapNode = mapRootRef.current;
    const map = mapRef.current;
    if (!mapNode || !map) return;

    const target = expanded ? modalSlotRef.current : inlineSlotRef.current;
    if (target && mapNode.parentNode !== target) {
      target.appendChild(mapNode);
    }

    const timer = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
      if (hasCoords) {
        map.panTo([numericLat, numericLng], { animate: false });
      }
    }, 60);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expanded]);

  // Allow Escape key to close enlarged map
  useEffect(() => {
    if (!expanded) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  // Switch Street / Hybrid Satellite
  useEffect(() => {
    if (!mapRef.current || !layersRef.current) return;
    const map = mapRef.current;
    const { street, satellite } = layersRef.current;

    if (layerMode === 'satellite') {
      if (map.hasLayer(street)) map.removeLayer(street);
      if (!map.hasLayer(satellite)) satellite.addTo(map);
    } else {
      if (map.hasLayer(satellite)) map.removeLayer(satellite);
      if (!map.hasLayer(street)) street.addTo(map);
    }
  }, [layerMode]);

  // Keep draggable marker & accuracy halo synced with lat/lng props
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!hasCoords) {
      if (markerRef.current) {
        map.removeLayer(markerRef.current);
        markerRef.current = null;
      }
      if (accuracyCircleRef.current) {
        map.removeLayer(accuracyCircleRef.current);
        accuracyCircleRef.current = null;
      }
      return;
    }

    const pos = [numericLat, numericLng];

    if (!markerRef.current) {
      const marker = L.marker(pos, {
        draggable: true,
        icon: createTeardropIcon({ color: '#0b4f8c', selected: true }),
      }).addTo(map);

      marker.on('dragend', () => {
        const ll = marker.getLatLng();
        const nextLat = Number(ll.lat.toFixed(6));
        const nextLng = Number(ll.lng.toFixed(6));
        setAccuracy(null);
        onChange?.(String(nextLat), String(nextLng));
        resolveAndFillFields(nextLat, nextLng);
      });

      markerRef.current = marker;
      map.setView(pos, Math.max(map.getZoom(), 16));
    } else {
      const current = markerRef.current.getLatLng();
      if (Math.abs(current.lat - numericLat) > 1e-6 || Math.abs(current.lng - numericLng) > 1e-6) {
        markerRef.current.setLatLng(pos);
        map.flyTo(pos, Math.max(map.getZoom(), 16), { duration: 0.45 });
      }
    }

    if (accuracyCircleRef.current) {
      map.removeLayer(accuracyCircleRef.current);
      accuracyCircleRef.current = null;
    }

    if (accuracy && accuracy > 0) {
      accuracyCircleRef.current = L.circle(pos, {
        radius: accuracy,
        ...createAccuracyCircleStyle(accuracy),
      }).addTo(map);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numericLat, numericLng, hasCoords, accuracy]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setStatusMsg({ type: 'error', text: 'Geolocation is not supported by your browser.' });
      return;
    }

    setLocating(true);
    setStatusMsg({ type: '', text: '' });

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        const acc = Math.round(pos.coords.accuracy || 0);
        setAccuracy(acc);
        onChange?.(String(nextLat), String(nextLng));
        setLocating(false);
        if (mapRef.current) {
          mapRef.current.flyTo([nextLat, nextLng], acc <= 30 ? 18 : 16, { duration: 0.55 });
        }
        resolveAndFillFields(nextLat, nextLng);
      },
      (err) => {
        setLocating(false);
        setStatusMsg({
          type: 'error',
          text: `Could not get GPS (${err.message}). Search your place or click the map.`,
        });
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
    );
  };

  const handleSearch = async () => {
    if (query.trim().length < 3) {
      setStatusMsg({ type: 'error', text: 'Enter at least 3 characters (e.g. "Edappally Toll").' });
      return;
    }
    setSearching(true);
    setStatusMsg({ type: '', text: '' });
    try {
      const matches = await searchPlaces(query);
      setResults(matches);
      if (matches.length === 0) {
        setStatusMsg({ type: 'info', text: 'No matching Kerala location found. Try a nearby landmark.' });
      }
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setSearching(false);
    }
  };

  const pickSearchResult = (item) => {
    const nextLat = Number(item.lat.toFixed(6));
    const nextLng = Number(item.lng.toFixed(6));
    setResults([]);
    setQuery(item.area || item.displayName.split(',')[0]);
    setAccuracy(null);
    onChange?.(String(nextLat), String(nextLng));
    onLocationResolved?.({
      area: item.area || '',
      address: item.displayName || '',
    });
    setStatusMsg({
      type: 'success',
      text: `Auto-filled Area ("${item.area || 'Location'}") and Address. Drag pin to fine-tune.`,
    });
    if (mapRef.current) {
      mapRef.current.flyTo([nextLat, nextLng], 17, { duration: 0.55 });
    }
  };

  const accuracyClass =
    accuracy === null ? '' : accuracy <= 25 ? 'good' : accuracy <= 100 ? 'warn' : 'coarse';

  const toolbarContent = (
    <>
      <div className="picker-toolbar">
        <div className="picker-search">
          <Search size={14} className="picker-search-icon" aria-hidden="true" />
          <input
            type="text"
            placeholder="Search place, junction, landmark…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearch();
              }
            }}
            aria-label="Search fault location"
          />
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={handleSearch}
            disabled={searching}
          >
            {searching ? '…' : 'Find'}
          </button>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={handleUseGps}
          disabled={locating}
        >
          <LocateFixed size={14} />
          {locating ? 'Locking…' : 'Use GPS'}
        </button>
      </div>

      {results.length > 0 && (
        <ul className="picker-results" role="listbox" aria-label="Search suggestions">
          {results.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="picker-result-btn"
                onClick={() => pickSearchResult(item)}
              >
                <strong>{item.area || 'Location'}</strong>
                <span>{item.displayName}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );

  const mapOverlayControls = (isModal) => (
    <div className="map-banner">
      <span className="map-chip" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
        {resolving ? <Loader2 size={12} className="spin" /> : <Crosshair size={12} />}
        {resolving
          ? 'Looking up address…'
          : hasCoords
            ? `${numericLat.toFixed(6)}, ${numericLng.toFixed(6)}`
            : 'Click map to drop pin'}
      </span>

      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', pointerEvents: 'auto' }}>
        <div className="map-layer-toggle" role="group" aria-label="Picker map layer">
          <button
            type="button"
            className={layerMode === 'street' ? 'active' : ''}
            onClick={() => setLayerMode('street')}
          >
            <Layers size={11} /> Street
          </button>
          <button
            type="button"
            className={layerMode === 'satellite' ? 'active' : ''}
            onClick={() => setLayerMode('satellite')}
          >
            Satellite
          </button>
        </div>

        <button
          type="button"
          className="map-chip map-expand-btn"
          onClick={() => setExpanded((prev) => !prev)}
          title={isModal ? 'Exit enlarged map' : 'Enlarge map for precise pinning'}
        >
          {isModal ? (
            <>
              <Minimize2 size={12} /> Shrink
            </>
          ) : (
            <>
              <Maximize2 size={12} /> Enlarge Map
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="picker-wrap">
      {!expanded && toolbarContent}

      {/* Inline Map Slot */}
      <div className="picker-map-box" style={{ display: expanded ? 'none' : 'block' }}>
        <div ref={inlineSlotRef} style={{ width: '100%', height: '100%' }} />
        {!expanded && mapOverlayControls(false)}
      </div>

      {/* Enlarged Full-Precision Map Modal */}
      {expanded && (
        <div
          className="map-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged fault location map"
          onClick={() => setExpanded(false)}
        >
          <div className="map-modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="map-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '1.02rem', color: 'var(--kseb-navy-dark)' }}>
                  Precision Location Picker
                </h3>
                <span className="muted" style={{ fontSize: '0.78rem' }}>
                  Click anywhere or drag the pin to auto-fill Area &amp; Address. Switch to Satellite for rooftop/pole accuracy.
                </span>
              </div>
              <button
                type="button"
                className="btn btn-success btn-sm"
                onClick={() => setExpanded(false)}
              >
                <Check size={14} /> Use This Location
              </button>
            </div>

            <div className="map-modal-toolbar">{toolbarContent}</div>

            <div className="map-modal-canvas">
              <div ref={modalSlotRef} style={{ width: '100%', height: '100%' }} />
              {mapOverlayControls(true)}
            </div>

            <div className="map-modal-footer">
              <div style={{ flex: 1, minWidth: 200, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {resolving ? (
                  <span>Looking up address…</span>
                ) : address ? (
                  <span>
                    <strong style={{ color: 'var(--kseb-navy-dark)' }}>Address:</strong> {address}
                  </span>
                ) : (
                  <span>No pin selected yet — click on the map above.</span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {accuracy !== null && (
                  <span className={`accuracy-pill ${accuracyClass}`}>±{accuracy} m</span>
                )}
                {hasCoords && (
                  <a
                    href={googleMapsPinUrl(numericLat, numericLng)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline btn-sm"
                  >
                    Google Maps <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="picker-meta-row">
        {accuracy !== null && (
          <span className={`accuracy-pill ${accuracyClass}`}>
            GPS Accuracy: ±{accuracy} m
          </span>
        )}
        <button
          type="button"
          className="picker-inline-expand"
          onClick={() => setExpanded(true)}
        >
          <Maximize2 size={12} /> Enlarge for precision
        </button>
        {hasCoords && (
          <a
            href={googleMapsPinUrl(numericLat, numericLng)}
            target="_blank"
            rel="noreferrer"
            className="picker-gmaps-link"
          >
            Verify on Google Maps <ExternalLink size={12} />
          </a>
        )}
      </div>

      {statusMsg.text && (
        <div
          className={`alert ${
            statusMsg.type === 'error'
              ? 'alert-error'
              : statusMsg.type === 'success'
                ? 'alert-success'
                : 'alert-info'
          }`}
          style={{ padding: '0.48rem 0.72rem', fontSize: '0.78rem' }}
        >
          {statusMsg.text}
        </div>
      )}

      <div className="form-row-2">
        <input
          type="number"
          step="any"
          placeholder="Latitude (e.g. 10.026100)"
          value={lat}
          onChange={(e) => onChange?.(e.target.value, lng)}
          aria-label="Latitude"
        />
        <input
          type="number"
          step="any"
          placeholder="Longitude (e.g. 76.312500)"
          value={lng}
          onChange={(e) => onChange?.(lat, e.target.value)}
          aria-label="Longitude"
        />
      </div>
    </div>
  );
}
