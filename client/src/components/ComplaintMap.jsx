import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Layers, MapPin, Navigation } from 'lucide-react';
import { FAULT_TYPE_LABELS, STATUS_COLORS, STATUS_LABELS } from '../utils/format';
import {
  DEFAULT_CENTER,
  createBaseLayers,
  createTeardropIcon,
  escapeHtml,
  googleMapsDirectionsUrl,
  googleMapsPinUrl,
} from './mapTiles';

const GOOGLE_MAPS_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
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

export default function ComplaintMap({
  complaints = [],
  selectedId,
  onSelect,
  height = 440,
  showLegend = true,
  compact = false,
}) {
  const containerRef = useRef(null);
  const leafletMapRef = useRef(null);
  const baseLayersRef = useRef(null);
  const markersLayerRef = useRef(null);
  const markerByIdRef = useRef(new Map());
  const googleMapRef = useRef(null);
  const googleMarkersRef = useRef([]);
  const didInitialFitRef = useRef(false);

  const [layerMode, setLayerMode] = useState('street'); // 'street' | 'satellite'
  const [mapsError, setMapsError] = useState('');

  const useGoogleMaps = Boolean(GOOGLE_MAPS_KEY && !mapsError);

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

  // Initialize Leaflet real Street / Satellite map (zero API key needed)
  useEffect(() => {
    if (useGoogleMaps || !containerRef.current) return undefined;

    const map = L.map(containerRef.current, {
      center: DEFAULT_CENTER,
      zoom: 12,
      zoomControl: false,
      scrollWheelZoom: true,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ imperial: false, position: 'bottomright' }).addTo(map);

    const layers = createBaseLayers();
    layers.street.addTo(map);

    const markersLayer = L.layerGroup().addTo(map);

    leafletMapRef.current = map;
    baseLayersRef.current = layers;
    markersLayerRef.current = markersLayer;
    didInitialFitRef.current = false;

    // Ensure tiles render cleanly inside flex/grid transitions
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      leafletMapRef.current = null;
      baseLayersRef.current = null;
      markersLayerRef.current = null;
      markerByIdRef.current.clear();
    };
  }, [useGoogleMaps]);

  // Switch between Street and Hybrid Satellite layers
  useEffect(() => {
    if (useGoogleMaps || !leafletMapRef.current || !baseLayersRef.current) return;
    const map = leafletMapRef.current;
    const { street, satellite } = baseLayersRef.current;

    if (layerMode === 'satellite') {
      if (map.hasLayer(street)) map.removeLayer(street);
      if (!map.hasLayer(satellite)) satellite.addTo(map);
    } else {
      if (map.hasLayer(satellite)) map.removeLayer(satellite);
      if (!map.hasLayer(street)) street.addTo(map);
    }
  }, [layerMode, useGoogleMaps]);

  // Update Leaflet markers when complaints or selectedId change
  useEffect(() => {
    if (useGoogleMaps || !leafletMapRef.current || !markersLayerRef.current) return;
    const map = leafletMapRef.current;
    const layer = markersLayerRef.current;
    layer.clearLayers();
    markerByIdRef.current.clear();

    const bounds = [];

    mappable.forEach((item) => {
      const color = STATUS_COLORS[item.status] || '#0b4f8c';
      const isSelected = item.id === selectedId;
      const latLng = [item.numLat, item.numLng];
      bounds.push(latLng);

      const marker = L.marker(latLng, {
        icon: createTeardropIcon({
          color,
          selected: isSelected,
          label: compact ? '' : item.area,
        }),
        zIndexOffset: isSelected ? 1000 : 0,
        title: `${item.code} — ${item.area}`,
      });

      const popupHtml = `
        <div class="kseb-popup">
          <div class="kseb-popup-top">
            <span class="kseb-popup-code">${escapeHtml(item.code)}</span>
            <span class="kseb-popup-status" style="color:${color};">${escapeHtml(STATUS_LABELS[item.status] || item.status)}</span>
          </div>
          <div class="kseb-popup-title">${escapeHtml(FAULT_TYPE_LABELS[item.fault_type] || item.fault_type)}</div>
          <div class="kseb-popup-meta">${escapeHtml(item.area)}</div>
          <div class="kseb-popup-coords">${item.numLat.toFixed(6)}, ${item.numLng.toFixed(6)}</div>
          ${item.technician_name ? `<div class="kseb-popup-meta">Tech: <strong>${escapeHtml(item.technician_name)}</strong></div>` : ''}
          <div class="kseb-popup-links">
            <a href="${googleMapsPinUrl(item.numLat, item.numLng)}" target="_blank" rel="noreferrer">Open in Google Maps ↗</a>
            <a href="${googleMapsDirectionsUrl(item.numLat, item.numLng)}" target="_blank" rel="noreferrer">Directions ↗</a>
          </div>
        </div>
      `;
      marker.bindPopup(popupHtml, { maxWidth: 260, closeButton: true });
      marker.on('click', () => onSelect?.(item.id));
      marker.addTo(layer);
      markerByIdRef.current.set(item.id, marker);
    });

    if (bounds.length > 0 && !didInitialFitRef.current) {
      didInitialFitRef.current = true;
      if (bounds.length === 1) {
        map.setView(bounds[0], compact ? 16 : 14);
      } else {
        map.fitBounds(bounds, { padding: [46, 46], maxZoom: 15 });
      }
    } else if (selectedId && markerByIdRef.current.has(selectedId)) {
      const target = markerByIdRef.current.get(selectedId);
      const pos = target.getLatLng();
      map.panTo(pos, { animate: true, duration: 0.45 });
    }
  }, [mappable, selectedId, onSelect, useGoogleMaps, compact]);

  // Optional live Google Maps JS API path when VITE_GOOGLE_MAPS_API_KEY is configured
  useEffect(() => {
    if (!useGoogleMaps || !containerRef.current) return undefined;
    let cancelled = false;

    loadGoogleMapsScript(GOOGLE_MAPS_KEY)
      .then((maps) => {
        if (cancelled || !containerRef.current) return;

        if (!googleMapRef.current) {
          googleMapRef.current = new maps.Map(containerRef.current, {
            center: { lat: DEFAULT_CENTER[0], lng: DEFAULT_CENTER[1] },
            zoom: compact ? 16 : 12,
            mapTypeId: layerMode === 'satellite' ? 'hybrid' : 'roadmap',
            mapTypeControl: false,
            streetViewControl: true,
            fullscreenControl: true,
          });
        } else {
          googleMapRef.current.setMapTypeId(layerMode === 'satellite' ? 'hybrid' : 'roadmap');
        }

        googleMarkersRef.current.forEach((m) => m.setMap(null));
        googleMarkersRef.current = [];

        const map = googleMapRef.current;
        const bounds = new maps.LatLngBounds();

        mappable.forEach((item) => {
          const position = { lat: item.numLat, lng: item.numLng };
          const isSelected = item.id === selectedId;
          const marker = new maps.Marker({
            position,
            map,
            title: `${item.code} — ${item.area}`,
            zIndex: isSelected ? 100 : 1,
          });
          marker.addListener('click', () => onSelect?.(item.id));
          googleMarkersRef.current.push(marker);
          bounds.extend(position);
        });

        if (mappable.length > 1) {
          map.fitBounds(bounds, 55);
        } else if (mappable.length === 1) {
          map.setCenter({ lat: mappable[0].numLat, lng: mappable[0].numLng });
          map.setZoom(compact ? 16 : 14);
        }
      })
      .catch((err) => {
        if (!cancelled) setMapsError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [mappable, selectedId, onSelect, useGoogleMaps, layerMode, compact]);

  const selectedItem = mappable.find((c) => c.id === selectedId) || (mappable.length === 1 ? mappable[0] : null);

  return (
    <div
      className="map-container"
      style={{ height: `${height}px` }}
      aria-label="Interactive complaint locations map"
    >
      <div ref={containerRef} style={{ width: '100%', height: '100%', zIndex: 1 }} />

      <div className="map-banner">
        <span className="map-chip" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.32rem' }}>
          <MapPin size={13} />
          {mappable.length} GPS pin{mappable.length === 1 ? '' : 's'}
        </span>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', pointerEvents: 'auto' }}>
          <div className="map-layer-toggle" role="group" aria-label="Map layer">
            <button
              type="button"
              className={layerMode === 'street' ? 'active' : ''}
              onClick={() => setLayerMode('street')}
            >
              <Layers size={12} /> Street
            </button>
            <button
              type="button"
              className={layerMode === 'satellite' ? 'active' : ''}
              onClick={() => setLayerMode('satellite')}
            >
              Satellite
            </button>
          </div>

          {selectedItem && (
            <a
              href={googleMapsDirectionsUrl(selectedItem.numLat, selectedItem.numLng)}
              target="_blank"
              rel="noreferrer"
              className="map-chip map-chip-link"
              title="Open directions in Google Maps"
            >
              <Navigation size={12} /> Google Maps
            </a>
          )}
        </div>
      </div>

      {showLegend && !compact && (
        <div className="map-legend">
          {Object.entries(STATUS_LABELS).map(([key, label]) => (
            <span key={key} className="legend-item">
              <span className="legend-dot" style={{ background: STATUS_COLORS[key] }} />
              {label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
