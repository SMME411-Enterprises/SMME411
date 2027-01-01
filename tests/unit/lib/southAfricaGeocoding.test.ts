import { geocodeLocationText, projectToCanvas, haversineDistanceKm } from '../../../src/lib/geo/southAfricaGeocoding';

describe('geocodeLocationText', () => {
  it('matches a known township by substring, case-insensitively', () => {
    const point = geocodeLocationText('123 Vilakazi St, Soweto, Gauteng');
    expect(point).not.toBeNull();
    expect(point?.precision).toBe('township');
    expect(point?.label).toBe('Soweto');
  });

  it('falls back to a province match when no township matches', () => {
    const point = geocodeLocationText('Unknown province, Gauteng, South Africa');
    expect(point).not.toBeNull();
    expect(point?.precision).toBe('province');
    expect(point?.label).toBe('Gauteng');
  });

  it('returns null rather than a fabricated position for unrecognized text', () => {
    expect(geocodeLocationText('Nowhere in particular')).toBeNull();
    expect(geocodeLocationText(undefined)).toBeNull();
    expect(geocodeLocationText(null)).toBeNull();
    expect(geocodeLocationText('')).toBeNull();
  });
});

describe('projectToCanvas', () => {
  it('keeps points within the canvas bounds for real South African coordinates', () => {
    // Soweto
    const point = projectToCanvas(-26.2485, 27.854, 400, 300);
    expect(point.x).toBeGreaterThanOrEqual(0);
    expect(point.x).toBeLessThanOrEqual(400);
    expect(point.y).toBeGreaterThanOrEqual(0);
    expect(point.y).toBeLessThanOrEqual(300);
  });

  it('places a more southerly point lower on the canvas than a more northerly one', () => {
    const north = projectToCanvas(-23, 28, 400, 300); // Limpopo-ish
    const south = projectToCanvas(-34, 18.6, 400, 300); // Cape Town-ish
    expect(south.y).toBeGreaterThan(north.y);
  });
});

describe('haversineDistanceKm', () => {
  it('returns 0 for identical coordinates', () => {
    expect(haversineDistanceKm(-26.2485, 27.854, -26.2485, 27.854)).toBeCloseTo(0, 5);
  });

  it('returns a real, sane distance between two known townships', () => {
    // Soweto to Tembisa -- real cities, roughly 45-55km apart as the crow flies
    const km = haversineDistanceKm(-26.2485, 27.854, -25.9964, 28.2268);
    expect(km).toBeGreaterThan(30);
    expect(km).toBeLessThan(70);
  });
});
