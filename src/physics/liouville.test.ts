import { describe, expect, it } from 'vitest';
import { DEFAULT_PHASE_STATE } from '../hooks/usePhaseSpaceState';
import { advectPhaseBlob, computePolygonArea, createPhaseBlob } from './liouville';

describe('Liouville phase-area physics (Blue Pill happy paths)', () => {
  it('computes accurate shoelace area for a known square and elliptical blob', () => {
    const square = [
      { q: 0, p: 0 },
      { q: 2, p: 0 },
      { q: 2, p: 3 },
      { q: 0, p: 3 },
    ];
    expect(computePolygonArea(square)).toBeCloseTo(6, 6);

    const blob = createPhaseBlob(0, 0, 1.0, 2.0, 120);
    expect(computePolygonArea(blob)).toBeCloseTo(Math.PI * 2.0, 2);
  });

  it('preserves phase-space area under undamped Hamiltonian flow', () => {
    const state = { ...DEFAULT_PHASE_STATE, potential: 'pendulum' as const, damping: 0, q: 0.4, p: 0.3 };
    const t0 = advectPhaseBlob(state, 0, 0.25, 0.25, 48);
    const t2 = advectPhaseBlob(state, 2.0, 0.25, 0.25, 48);
    expect(t2.area / t0.area).toBeCloseTo(1.0, 1);
  });

  it('contracts area exponentially in agreement with exp(-gamma*t/m) when damped', () => {
    const state = { ...DEFAULT_PHASE_STATE, potential: 'pendulum' as const, damping: 0.4, mass: 1.0, q: 0.4, p: 0.3 };
    const t2 = advectPhaseBlob(state, 2.0, 0.25, 0.25, 48);
    expect(t2.area).toBeLessThan(t2.theoreticalArea * 1.15);
    expect(t2.area).toBeGreaterThan(t2.theoreticalArea * 0.85);
  });
});

describe('Liouville edge cases (Red Pill adversarial scenarios)', () => {
  it('returns 0 area for degenerate polygons with fewer than 3 points', () => {
    expect(computePolygonArea([])).toBe(0);
    expect(computePolygonArea([{ q: 1, p: 1 }, { q: 2, p: 2 }])).toBe(0);
  });

  it('clamps negative or NaN evolution times safely to 0', () => {
    const snap = advectPhaseBlob(DEFAULT_PHASE_STATE, Number.NaN, 0.2, 0.2, 24);
    expect(snap.time).toBe(0);
    expect(Number.isFinite(snap.area)).toBe(true);
  });
});
