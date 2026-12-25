import L from 'leaflet';

export const DEFAULT_CENTER = [9.9816, 76.2999]; // Central Kochi / Ernakulam, Kerala

export function createBaseLayers() {
  const street = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors',
  });

  // Google Maps–style Hybrid Satellite (Esri World Imagery + road/place labels)
  const imagery = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    {
      maxZoom: 19,
      attribution: 'Tiles &copy; Esri',
    }
  );
  const labels = L.tileLayer(
    'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    {
      maxZoom: 19,
      pane: 'overlayPane',
    }
  );
  const roads = L.tileLayer(
    'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
    {
      maxZoom: 19,
      pane: 'overlayPane',
      opacity: 0.72,
    }
  );
  const satellite = L.layerGroup([imagery, roads, labels]);

  return { street, satellite };
}

/**
 * Renders a crisp teardrop pin marker styled like modern navigation maps.
 */
export function createTeardropIcon({ color = '#0b4f8c', selected = false, label = '' }) {
  const size = selected ? 38 : 28;
  const height = Math.round(size * 1.28);
  const ring = selected
    ? `<span class="kseb-pin-pulse" style="background:${color};"></span>`
    : '';
  const tag = label
    ? `<span class="kseb-pin-label ${selected ? 'selected' : ''}">${escapeHtml(label)}</span>`
    : '';

  return L.divIcon({
    className: 'kseb-pin-wrapper',
    html: `
      <div class="kseb-pin-inner">
        ${ring}
        <svg width="${size}" height="${height}" viewBox="0 0 32 42" fill="none" xmlns="http://www.w3.org/2000/svg" class="kseb-pin-svg">
          <path d="M16 1C7.72 1 1 7.72 1 16C1 27.25 16 41 16 41C16 41 31 27.25 31 16C31 7.72 24.28 1 16 1Z"
            fill="${color}" stroke="${selected ? '#062b4d' : '#ffffff'}" stroke-width="${selected ? '2.8' : '2.2'}"/>
          <circle cx="16" cy="15.5" r="6" fill="#ffffff"/>
          <circle cx="16" cy="15.5" r="2.7" fill="${color}"/>
        </svg>
        ${tag}
      </div>
    `,
    iconSize: [size, height],
    iconAnchor: [size / 2, height - 2],
    popupAnchor: [0, -(height - 4)],
  });
}

export function createAccuracyCircleStyle(accuracyMeters) {
  const isPrecise = accuracyMeters <= 25;
  const isModerate = accuracyMeters <= 100;
  const color = isPrecise ? '#0f7648' : isModerate ? '#d99100' : '#b91c1c';
  return {
    color,
    weight: 1.5,
    fillColor: color,
    fillOpacity: 0.14,
  };
}

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function googleMapsPinUrl(lat, lng) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;
}

export function googleMapsDirectionsUrl(lat, lng) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lng}`)}`;
}
