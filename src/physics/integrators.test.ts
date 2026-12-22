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
    const state = { ...DEFAULT_PHASE_STATE, potential: 'pendulum' as const, barrier: 1.0, damping: 0 };
    const res = computeActionIntegral(0.5, state, 200);
    expect(res.action).toBeGreaterThan(0.4);
    expect(res.period).not.toBeNull();

    const curve = computePeriodDivergence(state);
    expect(curve.length).toBeGreaterThan(10);
    // Closest to separatrix (smallest deltaE) must have larger period than deep well
    const deep = curve[0];
    const near = curve[curve.length - 1];
    expect(near.period).toBeGreaterThan(deep.period);
  });

  it('splits adiabatic crossing ensemble across both Duffing wells', () => {
    const { members, leftCount, rightCount } = simulateAdiabaticCapture(0.07, 0.6, 16);
    expect(members).toHaveLength(16);
    expect(leftCount + rightCount).toBe(16);
    expect(leftCount).toBeGreaterThan(0);
    expect(rightCount).toBeGreaterThan(0);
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

  it('returns zero action for unbound pendulum rotation above E_s', () => {
    const state = { ...DEFAULT_PHASE_STATE, potential: 'pendulum' as const, barrier: 1.0 };
    const res = computeActionIntegral(4.0, state, 120);
    expect(res.action).toBe(0);
    expect(res.polygon).toHaveLength(0);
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
