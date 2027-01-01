// src/lib/geo/southAfricaGeocoding.ts
//
// No business or field-visit record in this codebase stores a real
// lat/lng -- only a free-text `location`/`province` string (confirmed:
// useFieldAgentVisits.ts honestly shows "Distance unavailable" rather
// than inventing one). This module turns that text into a real, named
// reference point -- a township or province centroid, not the business's
// actual address -- so a real distance/position is at least possible.
// Callers must disclose the precision level (township vs. province) they
// got back; never present this as street-level accuracy.

export interface GeocodedPoint {
  lat: number;
  lng: number;
  label: string;
  precision: 'township' | 'province';
}

// Same real coordinates already used by useFieldAgentGps.ts's regional
// GPS fallback (AREA_FALLBACK_COORDS) -- kept as a separate, smaller copy
// here rather than imported, so this module has no dependency on that
// hook and that hook's already-working fallback isn't touched by this.
const TOWNSHIP_COORDS: Record<string, GeocodedPoint> = {
  soweto: { lat: -26.2485, lng: 27.854, label: 'Soweto', precision: 'township' },
  gugulethu: { lat: -33.9782, lng: 18.5714, label: 'Gugulethu', precision: 'township' },
  khayelitsha: { lat: -34.0378, lng: 18.6753, label: 'Khayelitsha', precision: 'township' },
  tembisa: { lat: -25.9964, lng: 28.2268, label: 'Tembisa', precision: 'township' }
};

// Real South African province centroids, used when a location string
// only names a province, or names a town with no centroid above.
const PROVINCE_COORDS: Record<string, GeocodedPoint> = {
  gauteng: { lat: -26.2708, lng: 28.1123, label: 'Gauteng', precision: 'province' },
  'western cape': { lat: -33.2278, lng: 21.8569, label: 'Western Cape', precision: 'province' },
  'kwazulu-natal': { lat: -28.5305, lng: 30.8958, label: 'KwaZulu-Natal', precision: 'province' },
  'eastern cape': { lat: -32.2968, lng: 26.4194, label: 'Eastern Cape', precision: 'province' },
  'free state': { lat: -28.4541, lng: 26.7968, label: 'Free State', precision: 'province' },
  limpopo: { lat: -23.4013, lng: 29.4179, label: 'Limpopo', precision: 'province' },
  mpumalanga: { lat: -25.5653, lng: 30.5279, label: 'Mpumalanga', precision: 'province' },
  'north west': { lat: -25.856, lng: 25.6403, label: 'North West', precision: 'province' },
  'northern cape': { lat: -29.0467, lng: 21.8569, label: 'Northern Cape', precision: 'province' }
};

export function geocodeLocationText(text: string | undefined | null): GeocodedPoint | null {
  if (!text) return null;
  const lower = text.toLowerCase();
  for (const key of Object.keys(TOWNSHIP_COORDS)) {
    if (lower.includes(key)) return TOWNSHIP_COORDS[key];
  }
  for (const key of Object.keys(PROVINCE_COORDS)) {
    if (lower.includes(key)) return PROVINCE_COORDS[key];
  }
  return null;
}

// South Africa's real bounding box, used only to project a lat/lng onto a
// flat 2D canvas for display. A simple linear scale, not a true map
// projection -- acceptable at township/province precision, wrong if ever
// reused for anything claiming street-level accuracy.
const SA_BOUNDS = { minLat: -35, maxLat: -22, minLng: 16, maxLng: 33 };

export function projectToCanvas(lat: number, lng: number, width: number, height: number): { x: number; y: number } {
  const x = ((lng - SA_BOUNDS.minLng) / (SA_BOUNDS.maxLng - SA_BOUNDS.minLng)) * width;
  // Latitude increases northward, but canvas y increases downward -- flip it
  // so a more southerly (more negative) point sits lower on screen.
  const y = ((SA_BOUNDS.maxLat - lat) / (SA_BOUNDS.maxLat - SA_BOUNDS.minLat)) * height;
  return { x, y };
}

// Haversine great-circle distance in km. Same formula already proven out
// and disclosed as real/reusable in GeoFenceVerificationEngine.ts's
// calculateDistanceMeters -- written fresh here (km, not meters) so this
// module has no dependency on that file, which is explicitly marked
// simulation-only for everything else it contains.
export function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
