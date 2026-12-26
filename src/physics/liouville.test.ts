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

  it('preserves phase-space area near 100% on stretched filament near saddle (q=3, p=0, t=6)', () => {
    const state = { ...DEFAULT_PHASE_STATE, potential: 'pendulum' as const, damping: 0, q: 3.0, p: 0 };
    const t0 = advectPhaseBlob(state, 0, 0.25, 0.25);
    const t6 = advectPhaseBlob(state, 6.0, 0.25, 0.25);
    expect(t6.vertexCount).toBeGreaterThan(100);
    expect(t6.area / t0.area).toBeGreaterThan(0.95);
    expect(t6.area / t0.area).toBeLessThan(1.05);
  });

  it('uses relativistic divergence -gamma_d/(m*gamma^3) when relativity and damping are both on', () => {
    const state = {
      ...DEFAULT_PHASE_STATE,
      potential: 'pendulum' as const,
      relativistic: true,
      cScale: 2.0,
      damping: 0.5,
      mass: 1.0,
      q: 0.2,
      p: 2.6,
    };
    const t0 = advectPhaseBlob(state, 0, 0.2, 0.2);
    const t2 = advectPhaseBlob(state, 2.0, 0.2, 0.2);
    const naiveClassicalArea = t0.area * Math.exp((-state.damping * 2.0) / state.mass);
    expect(t2.theoreticalArea).toBeGreaterThan(naiveClassicalArea * 1.2);
    expect(t2.area / t2.theoreticalArea).toBeGreaterThan(0.9);
    expect(t2.area / t2.theoreticalArea).toBeLessThan(1.1);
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
