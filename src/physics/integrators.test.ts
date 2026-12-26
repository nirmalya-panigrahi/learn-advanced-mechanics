import { describe, expect, it } from 'vitest';
import { DEFAULT_PHASE_STATE } from '../hooks/usePhaseSpaceState';
import {
  computeActionIntegral,
  computeEnergyResidual,
  computePeriodDivergence,
  computePoincareSection,
  integrateTrajectory,
  simulateAdiabaticCapture,
  simulateRollingWithSlip,
} from './integrators';

describe('integrators (Blue Pill happy paths)', () => {
  it('conserves energy tightly under symplectic undamped pendulum integration', () => {
    const state = { ...DEFAULT_PHASE_STATE, potential: 'pendulum' as const, damping: 0 };
    const pts = integrateTrajectory(0.9, 0.4, state, 300, 0.03, false);
    expect(pts.length).toBe(301);
    expect(computeEnergyResidual(pts, state)).toBeLessThan(0.01);
  });

  it('computes positive action integral and shows increasing period toward separatrix', () => {
    const state = { ...DEFAULT_PHASE_STATE, potential: 'pendulum' as const, barrier: 1.0, mass: 1.0, damping: 0 };
    const res = computeActionIntegral(0.5, state, 200);
    expect(res.action).toBeGreaterThan(0.4);
    expect(res.period).not.toBeNull();

    // Small-angle period must match 2*pi*sqrt(m/k) accurately (no turning-point underestimation)
    const small = computeActionIntegral(0.01, state, 240);
    expect(small.period).not.toBeNull();
    expect(Math.abs(small.period! - 2 * Math.PI) / (2 * Math.PI)).toBeLessThan(0.006);

    const curve = computePeriodDivergence(state);
    expect(curve.length).toBeGreaterThan(10);
    // Closest to separatrix (smallest deltaE) must have larger period than deep well
    const deep = curve[0];
    const near = curve[curve.length - 1];
    expect(near.period).toBeGreaterThan(deep.period);
  });

  it('computes true tilted washboard period curve distinct from the pendulum', () => {
    const pend = computePeriodDivergence({ ...DEFAULT_PHASE_STATE, potential: 'pendulum', barrier: 1.0, tilt: 0 });
    const wash = computePeriodDivergence({ ...DEFAULT_PHASE_STATE, potential: 'washboard', barrier: 1.0, tilt: 0.45 });
    expect(wash.length).toBeGreaterThan(5);
    expect(Math.abs(wash[0].period - pend[0].period)).toBeGreaterThan(0.1);
  });

  it('splits adiabatic crossing ensemble across both Duffing wells including slow ramps', () => {
    const rates = [0.01, 0.02, 0.05, 0.07];
    const results = rates.map((rate) => simulateAdiabaticCapture(rate, 0.55, 16));
    for (const res of results) {
      expect(res.members).toHaveLength(16);
      expect(res.finalA).toBeLessThan(-1.0);
      expect(res.leftCount + res.rightCount + res.pendingCount).toBe(16);
      expect(res.leftCount + res.rightCount).toBeGreaterThan(0);
    }
    const signatures = new Set(results.map((r) => `${r.leftCount}-${r.rightCount}-${r.pendingCount}`));
    expect(signatures.size).toBeGreaterThan(1);
    expect(results.some((r) => r.leftCount !== r.rightCount)).toBe(true);
  });

  it('locks onto pure rolling (stick) when mu_s exceeds critical incline threshold', () => {
    const samples = simulateRollingWithSlip(
      { muStatic: 0.5, muKinetic: 0.35, inertiaFactor: 0.5, inclineAngle: 0.25, v0: 2.5, rOmega0: -0.5 },
      5.0,
      0.015
    );
    const last = samples[samples.length - 1];
    expect(last.regime).toBe('stick');
    expect(Math.abs(last.vRel)).toBeLessThan(0.02);
    // Mechanical energy decreases due to kinetic friction dissipation during slip
    expect(last.energy).toBeLessThan(samples[0].energy);
  });

  it('generates bounded Poincare stroboscopic section samples', () => {
    const state = {
      ...DEFAULT_PHASE_STATE,
      potential: 'duffing' as const,
      damping: 0.15,
      epsilon: 0.3,
      omegaDrive: 1.2,
    };
    const { section } = computePoincareSection(state, 0.8, 0.2, 40, 20);
    expect(section.length).toBe(40);
    expect(section.every((pt) => Number.isFinite(pt.q) && Number.isFinite(pt.p))).toBe(true);
  });
});

describe('integrators (Red Pill adversarial scenarios)', () => {
  it('stays in kinetic slip when static friction is below the rolling cone threshold', () => {
    const samples = simulateRollingWithSlip(
      { muStatic: 0.08, muKinetic: 0.06, inertiaFactor: 1.0, inclineAngle: 0.55, v0: 1.5, rOmega0: 0 },
      3.0,
      0.02
    );
    expect(samples[samples.length - 1].regime).not.toBe('stick');
  });

  it('returns finite rotation period and positive action for unbound pendulum rotation above E_s', () => {
    const state = { ...DEFAULT_PHASE_STATE, potential: 'pendulum' as const, barrier: 1.0, mass: 1.0 };
    const res = computeActionIntegral(4.0, state, 120);
    expect(res.isRotation).toBe(true);
    expect(res.period).not.toBeNull();
    expect(Number.isFinite(res.period!)).toBe(true);
    expect(res.period!).toBeGreaterThan(0);
    expect(res.action).toBeGreaterThan(0);
  });

  it('handles mu_k > mu_s defensively by clamping kinetic friction <= static friction', () => {
    const samples = simulateRollingWithSlip(
      { muStatic: 0.2, muKinetic: 0.9, inertiaFactor: 0.5, inclineAngle: 0.1, v0: 2.0, rOmega0: 0 },
      2.0,
      0.02
    );
    expect(samples.length).toBeGreaterThan(20);
    expect(samples.every((s) => Number.isFinite(s.energy))).toBe(true);
  });
});
