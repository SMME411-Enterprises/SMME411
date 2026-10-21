// tests/unit/investment/investment-tracks.test.ts
//
// investmentTracks (src/lib/investment/tracks/index.ts) is the single data
// model behind the investor pitch's track cards, comparison table, and
// capital modeler. It previously listed the Spaza Franchise "Management
// Fees" revenue stream as R120,000/franchisee -- a 10x error: every other
// surface (the card's own "R 1,000/month fees" copy, the comparison table's
// "R 1k/month/shop") and the track's own hardcoded "Year 1" return
// (2,400,000 = 200 franchisees x R12,000/year) agree the real figure is
// R12,000/year (R1,000/month), not R120,000. These tests pin that
// reconciliation down so the 10x error can't silently come back.
import { investmentTracks } from '../../../src/lib/investment/tracks';

function trackById(id: string) {
  const track = investmentTracks.find((t) => t.id === id);
  if (!track) throw new Error(`No investment track with id ${id}`);
  return track;
}

describe('investmentTracks data integrity', () => {
  test('Spaza Franchise management fee is R12,000/year/franchisee (R1,000/month), not R120,000', () => {
    const spaza = trackById('spaza_franchise');
    const managementFee = spaza.revenueStreams.find((s) => s.name === 'Management Fees');
    expect(managementFee?.amount).toBe(12000);
  });

  test("Spaza Franchise Year 1 return reconciles with 200 franchisees x the management fee", () => {
    const spaza = trackById('spaza_franchise');
    const managementFee = spaza.revenueStreams.find((s) => s.name === 'Management Fees');
    const franchiseeCount = 200;
    expect(managementFee?.amount! * franchiseeCount).toBe(spaza.returns['Year 1']);
  });

  test('Full Ecosystem franchise management fee matches the standalone Spaza Franchise track', () => {
    const spaza = trackById('spaza_franchise');
    const ecosystem = trackById('full_ecosystem');
    const spazaFee = spaza.revenueStreams.find((s) => s.name === 'Management Fees');
    const ecosystemFee = ecosystem.revenueStreams.find((s) => s.name === 'Franchise Management Fees');
    expect(ecosystemFee?.amount).toBe(spazaFee?.amount);
  });

  test("Full Ecosystem Year 1 return is the sum of its three component tracks' Year 1 returns", () => {
    const spaza = trackById('spaza_franchise');
    const gateway = trackById('payment_gateway');
    const speedpoint = trackById('speedpoint_devices');
    const ecosystem = trackById('full_ecosystem');

    const combined = spaza.returns['Year 1'] + gateway.returns['Year 1'] + speedpoint.returns['Year 1'];
    expect(ecosystem.returns['Year 1']).toBe(combined);
  });

  test('every track exposes the fields the pitch cards and comparison table render', () => {
    for (const track of investmentTracks) {
      expect(track.maxInvestment).toBeGreaterThan(track.minInvestment);
      expect(track.targetIRR).toBeGreaterThan(0);
      expect(track.targetMOIC).toBeGreaterThan(1);
      expect(track.timeHorizon).toBeGreaterThan(0);
    }
  });
});

describe('investmentTracks exit terms', () => {
  // Every track previously had a duration (timeHorizon) but no described
  // exit mechanism at all for the investor's capital -- these invariants
  // keep every track's exit terms coherent with its own duration.
  test('every track declares exit terms with a lock-up no later than its full-term exit', () => {
    for (const track of investmentTracks) {
      expect(track.exitTerms).toBeDefined();
      expect(track.exitTerms.lockupYears).toBeGreaterThan(0);
      expect(track.exitTerms.lockupYears).toBeLessThanOrEqual(track.timeHorizon);
      expect(track.exitTerms.mechanism.length).toBeGreaterThan(0);
      expect(track.exitTerms.details.length).toBeGreaterThan(0);
    }
  });

  test('each track\'s exit mechanism names a distinct, track-appropriate route (no copy-pasted duplicate text)', () => {
    const mechanisms = investmentTracks.map((t) => t.exitTerms.mechanism);
    expect(new Set(mechanisms).size).toBe(mechanisms.length);
  });
});
