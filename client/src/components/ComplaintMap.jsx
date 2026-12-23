import { useEffect, useMemo, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { FAULT_TYPE_LABELS, STATUS_COLORS, STATUS_LABELS } from '../utils/format';

const GOOGLE_MAPS_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
const DEFAULT_CENTER = { lat: 9.9312, lng: 76.2673 }; // Kochi, Kerala

let mapsLoaderPromise = null;

function loadGoogleMapsScript(apiKey) {
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (mapsLoaderPromise) return mapsLoaderPromise;

  mapsLoaderPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google.maps);
    script.onerror = () => {
      mapsLoaderPromise = null;
      reject(new Error('Failed to load Google Maps API script.'));
    };
    document.head.appendChild(script);
  });

  return mapsLoaderPromise;
}

export default function ComplaintMap({ complaints = [], selectedId, onSelect }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const [mapsError, setMapsError] = useState('');

  const mappable = useMemo(
    () =>
      complaints
        .map((c) => ({
          ...c,
          numLat: c.lat !== null && c.lat !== '' ? Number(c.lat) : null,
          numLng: c.lng !== null && c.lng !== '' ? Number(c.lng) : null,
        }))
        .filter(
          (c) =>
            Number.isFinite(c.numLat) &&
            Number.isFinite(c.numLng) &&
            Math.abs(c.numLat) <= 90 &&
            Math.abs(c.numLng) <= 180
        ),
    [complaints]
  );

  // Google Maps live integration when VITE_GOOGLE_MAPS_API_KEY is present
  useEffect(() => {
    if (!GOOGLE_MAPS_KEY || !mapRef.current) return undefined;
    let cancelled = false;

    loadGoogleMapsScript(GOOGLE_MAPS_KEY)
      .then((maps) => {
        if (cancelled || !mapRef.current) return;

        if (!mapInstanceRef.current) {
          mapInstanceRef.current = new maps.Map(mapRef.current, {
            center: DEFAULT_CENTER,
            zoom: 11,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: true,
          });
        }

        // Clear existing markers
        markersRef.current.forEach((m) => m.setMap(null));
        markersRef.current = [];

        const map = mapInstanceRef.current;
        const bounds = new maps.LatLngBounds();

        mappable.forEach((item) => {
          const position = { lat: item.numLat, lng: item.numLng };
          const color = STATUS_COLORS[item.status] || '#3b82f6';
          const isSelected = item.id === selectedId;

          const marker = new maps.Marker({
            position,
            map,
            title: `${item.code} — ${item.area}`,
            zIndex: isSelected ? 100 : 1,
            icon: {
              path: maps.SymbolPath.CIRCLE,
              fillColor: color,
              fillOpacity: 0.95,
              strokeColor: isSelected ? '#0f2d4a' : '#ffffff',
              strokeWeight: isSelected ? 3.5 : 2,
              scale: isSelected ? 11 : 8,
            },
          });

          marker.addListener('click', () => onSelect?.(item.id));
          markersRef.current.push(marker);
          bounds.extend(position);
        });

        if (mappable.length > 1) {
          map.fitBounds(bounds, 55);
        } else if (mappable.length === 1) {
          map.setCenter({ lat: mappable[0].numLat, lng: mappable[0].numLng });
          map.setZoom(13);
        }
      })
      .catch((err) => {
        if (!cancelled) setMapsError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [mappable, selectedId, onSelect]);

  // Fallback schematic pin layout (normalized lat/lng -> SVG canvas)
  const fallbackPins = useMemo(() => {
    if (mappable.length === 0) return [];
    const lats = mappable.map((c) => c.numLat);
    const lngs = mappable.map((c) => c.numLng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const latSpan = Math.max(maxLat - minLat, 0.02);
    const lngSpan = Math.max(maxLng - minLng, 0.02);

    return mappable.map((c) => {
      const x = 14 + ((c.numLng - minLng) / lngSpan) * 72;
      const y = 78 - ((c.numLat - minLat) / latSpan) * 56;
      return { ...c, x, y };
    });
  }, [mappable]);

  const useGoogleMaps = Boolean(GOOGLE_MAPS_KEY && !mapsError);

  return (
    <div className="map-container" aria-label="Complaint locations map">
      {useGoogleMaps ? (
        <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
      ) : (
        <svg
          className="map-fallback-svg"
          viewBox="0 0 100 100"
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label="Interactive fallback pin map of complaints"
        >
          <defs>
            <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#d5e1ed" strokeWidth="0.35" />
            </pattern>
            <linearGradient id="water" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#d7e7f5" />
              <stop offset="100%" stopColor="#e8f1f8" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill="url(#water)" />
          <path
            d="M 10 0 Q 25 22 18 45 T 28 100 L 100 100 L 100 0 Z"
            fill="#f4f8fb"
            stroke="#c6d8e8"
            strokeWidth="0.6"
          />
          <rect width="100" height="100" fill="url(#grid)" />

          {/* Stylised feeder lines */}
          <path
            d="M 22 18 L 48 40 L 76 32 M 48 40 L 56 72 L 80 65"
            fill="none"
            stroke="#cbd9e7"
            strokeWidth="0.8"
            strokeDasharray="2 1.5"
          />

          {fallbackPins.length === 0 ? (
            <text x="50" y="50" textAnchor="middle" fill="#64748b" fontSize="3.4">
              No complaints with GPS coordinates to plot
            </text>
          ) : (
            fallbackPins.map((pin) => {
              const color = STATUS_COLORS[pin.status] || '#3b82f6';
              const isSelected = pin.id === selectedId;
              return (
                <g
                  key={pin.id}
                  transform={`translate(${pin.x}, ${pin.y})`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => onSelect?.(pin.id)}
                  role="button"
                  tabIndex={0}
                  aria-label={`${pin.code} at ${pin.area} (${STATUS_LABELS[pin.status]})`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') onSelect?.(pin.id);
                  }}
                >
                  {isSelected && (
                    <circle r="4.6" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="0.5" />
                  )}
                  <circle
                    r={isSelected ? 2.6 : 2.1}
                    fill={color}
                    stroke="#ffffff"
                    strokeWidth="0.7"
                  />
                  <rect
                    x="-11.5"
                    y={isSelected ? -7.8 : -6.8}
                    width="23"
                    height="3.9"
                    rx="1"
                    fill={isSelected ? '#0f2d4a' : 'rgba(255,255,255,0.92)'}
                    stroke={isSelected ? '#0f2d4a' : '#cfdbe7'}
                    strokeWidth="0.25"
                  />
                  <text
                    x="0"
                    y={isSelected ? -5.15 : -4.15}
                    textAnchor="middle"
                    fontSize="1.9"
                    fontWeight="700"
                    fill={isSelected ? '#ffffff' : '#0f2d4a'}
                  >
                    {pin.code.replace('KSEB-', '')} · {pin.area.slice(0, 9)}
                  </text>
                  <title>
                    {`${pin.code} | ${pin.area} | ${FAULT_TYPE_LABELS[pin.fault_type] || pin.fault_type} | ${STATUS_LABELS[pin.status]}`}
                  </title>
                </g>
              );
            })
          )}
        </svg>
      )}

      <div className="map-banner">
        <span className="map-chip" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
          <MapPin size={13} />
          {mappable.length} pinned location{mappable.length === 1 ? '' : 's'}
        </span>
        {!useGoogleMaps && (
          <span className="map-chip" title="Set VITE_GOOGLE_MAPS_API_KEY in client/.env to enable live Google Maps tiles">
            {mapsError ? 'Fallback map (Maps key error)' : 'Local pin view · add VITE_GOOGLE_MAPS_API_KEY for Google Maps'}
          </span>
        )}
      </div>

      <div className="map-legend">
        {Object.entries(STATUS_LABELS).map(([key, label]) => (
          <span key={key} className="legend-item">
            <span className="legend-dot" style={{ background: STATUS_COLORS[key] }} />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
