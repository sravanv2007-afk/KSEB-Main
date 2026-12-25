const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';

/**
 * Forward geocoding via OpenStreetMap Nominatim (no API key required).
 * Biased toward Kerala, India for fast, locally relevant KSEB lookups.
 */
export async function searchPlaces(query) {
  const q = query.trim();
  if (q.length < 3) return [];

  const params = new URLSearchParams({
    q,
    format: 'jsonv2',
    addressdetails: '1',
    limit: '5',
    countrycodes: 'in',
    viewbox: '74.8,12.8,77.5,8.1', // Kerala bounding box
    bounded: '0',
  });

  const res = await fetch(`${NOMINATIM_BASE}/search?${params.toString()}`, {
    headers: {
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error('Address search service is temporarily unavailable.');
  }

  const data = await res.json();
  return (data || []).map((item) => ({
    id: item.place_id,
    lat: Number(item.lat),
    lng: Number(item.lon),
    displayName: item.display_name,
    area: extractAreaName(item.address, item.name || item.display_name),
  }));
}

/**
 * Reverse geocoding to resolve exact street address and locality from lat/lng.
 */
export async function reverseGeocode(lat, lng) {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lng),
    format: 'jsonv2',
    addressdetails: '1',
    zoom: '18',
  });

  const res = await fetch(`${NOMINATIM_BASE}/reverse?${params.toString()}`, {
    headers: {
      Accept: 'application/json',
    },
  });

  if (!res.ok) return null;

  const data = await res.json();
  if (!data || data.error) return null;

  return {
    displayName: data.display_name || '',
    area: extractAreaName(data.address, ''),
    road: data.address?.road || '',
    postcode: data.address?.postcode || '',
  };
}

function extractAreaName(address = {}, fallback = '') {
  const candidate =
    address.suburb ||
    address.neighbourhood ||
    address.quarter ||
    address.village ||
    address.town ||
    address.city_district ||
    address.hamlet ||
    address.city ||
    address.county ||
    '';

  if (candidate) return candidate.slice(0, 120);
  if (!fallback) return '';
  return fallback.split(',')[0].trim().slice(0, 120);
}
