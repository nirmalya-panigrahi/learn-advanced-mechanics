import { describe, expect, it } from 'vitest';
import { DEFAULT_PHASE_STATE } from '../hooks/usePhaseSpaceState';
import {
  clampFinite,
  evalGamma,
  evalHamiltonian,
  evalKinetic,
  evalPotential,
  evalVelocity,
  getFixedPoints,
  getLocalWellMinimum,
  getSeparatrixEnergy,
  getSlipIndicatorLabel,
  momentumFromEnergy,
} from './potentials';

describe('potentials & Hamiltonian (Blue Pill happy paths)', () => {
  it('computes classical pendulum energy and separatrix threshold accurately', () => {
    const state = { ...DEFAULT_PHASE_STATE, potential: 'pendulum' as const, barrier: 1.5, mass: 1 };
    expect(getSeparatrixEnergy(state)).toBeCloseTo(3.0, 6);
    expect(evalHamiltonian(0, 0, state)).toBeCloseTo(0, 6);
    expect(evalHamiltonian(Math.PI, 0, state)).toBeCloseTo(3.0, 6);
    expect(momentumFromEnergy(0, 2.0, state)).toBeCloseTo(2.0, 6);
  });

  it('classifies Duffing double-well saddle at origin and centers at ±1', () => {
    const state = { ...DEFAULT_PHASE_STATE, potential: 'duffing' as const, damping: 0 };
    const fps = getFixedPoints(state);
    expect(fps).toHaveLength(3);
    const origin = fps.find((f) => Math.abs(f.q) < 1e-6);
    const right = fps.find((f) => Math.abs(f.q - 1) < 1e-6);
    expect(origin?.type).toBe('saddle');
    expect(right?.type).toBe('center');
  });

  it('turns an undamped center into a stable focus when damping > 0', () => {
    const state = { ...DEFAULT_PHASE_STATE, potential: 'pendulum' as const, damping: 0.25 };
    const fps = getFixedPoints(state);
    const origin = fps.find((f) => Math.abs(f.q) < 1e-6);
    expect(origin?.type).toBe('focus-stable');
  });

  it('satisfies relativistic velocity saturation |v| < c and gamma >= 1', () => {
    const state = { ...DEFAULT_PHASE_STATE, relativistic: true, cScale: 2.0, mass: 1.0 };
    const vLarge = evalVelocity(100, state);
    expect(Math.abs(vLarge)).toBeLessThan(2.0);
    expect(evalGamma(0, state)).toBeCloseTo(1.0, 6);
    expect(evalGamma(2.0, state)).toBeCloseTo(Math.SQRT2, 6);
    expect(evalKinetic(0, state)).toBeCloseTo(0, 6);
  });

  it('selects the lower adjacent saddle for negative-tilt washboard', () => {
    const state = { ...DEFAULT_PHASE_STATE, potential: 'washboard' as const, barrier: 1.0, tilt: -0.35 };
    const eSep = getSeparatrixEnergy(state);
    const q0 = Math.asin(-0.35);
    const eLeft = evalPotential(-Math.PI - q0, state);
    const eRight = evalPotential(Math.PI - q0, state);
    expect(eSep).not.toBeNull();
    expect(eSep!).toBeCloseTo(Math.min(eLeft, eRight), 6);
    expect(eSep!).toBeCloseTo(0.96, 1);
    expect(eSep!).toBeLessThan(eRight);
  });

  it('places local well minimum strictly below separatrix energy across all 4 presets', () => {
    const presets: Array<{ potential: 'pendulum' | 'duffing' | 'washboard' | 'centrifugal'; tilt?: number }> = [
      { potential: 'pendulum' },
      { potential: 'duffing' },
      { potential: 'washboard', tilt: -0.35 },
      { potential: 'washboard', tilt: 0.35 },
      { potential: 'centrifugal' },
    ];
    for (const preset of presets) {
      const state = {
        ...DEFAULT_PHASE_STATE,
        potential: preset.potential,
        barrier: 1.0,
        tilt: preset.tilt ?? 0,
      };
      const qMin = getLocalWellMinimum(state);
      const eSep = getSeparatrixEnergy(state);
      expect(qMin).not.toBeNull();
      expect(eSep).not.toBeNull();
      if (qMin !== null && eSep !== null) {
        const eMin = evalPotential(qMin, state);
        expect(eMin).toBeLessThan(eSep);
      }
    }
  });
});

describe('potentials & edge cases (Red Pill adversarial scenarios)', () => {
  it('returns null momentum inside classically forbidden regions', () => {
    const state = { ...DEFAULT_PHASE_STATE, potential: 'pendulum' as const, barrier: 1.0 };
    expect(momentumFromEnergy(Math.PI, 0.5, state)).toBeNull();
  });

  it('detects saddle-node annihilation on washboard when |tilt| > barrier', () => {
    const state = { ...DEFAULT_PHASE_STATE, potential: 'washboard' as const, barrier: 1.0, tilt: 1.4 };
    expect(getFixedPoints(state)).toHaveLength(0);
    expect(getSeparatrixEnergy(state)).toBeNull();
  });

  it('reports no ghost cusp equilibria just past saddle-node at tilt = 1.02', () => {
    const state = { ...DEFAULT_PHASE_STATE, potential: 'washboard' as const, barrier: 1.0, tilt: 1.02 };
    expect(getFixedPoints(state)).toHaveLength(0);
  });

  it('detects cusp bifurcation right at |tilt| = barrier', () => {
    const state = { ...DEFAULT_PHASE_STATE, potential: 'washboard' as const, barrier: 1.0, tilt: 1.0 };
    const fps = getFixedPoints(state);
    expect(fps.some((f) => f.type === 'cusp')).toBe(true);
  });

  it('safely clamps NaN, Infinity, and out-of-range parameters', () => {
    expect(clampFinite(Number.NaN, 1.5, 0, 5)).toBe(1.5);
    expect(clampFinite(Number.POSITIVE_INFINITY, 1.5, 0, 5)).toBe(1.5);
    expect(clampFinite(-999, 1.5, -10, 10)).toBe(-10);
    expect(clampFinite(999, 1.5, -10, 10)).toBe(10);
  });

  it('classifies slip surface signs accurately near zero', () => {
    expect(getSlipIndicatorLabel(0)).toBe('stick');
    expect(getSlipIndicatorLabel(0.01)).toBe('stick');
    expect(getSlipIndicatorLabel(0.4)).toBe('slip+');
    expect(getSlipIndicatorLabel(-0.4)).toBe('slip-');
  });
});
