import { describe, expect, it } from 'vitest';
import {
  computeOkuboWeiss,
  DEFAULT_FLUID_PARAMS,
  evalFluidField,
  getStagnationEigenvectors,
  integrateFluidTracer,
  simulateViscousEnergy,
} from './navierStokes';

describe('Navier-Stokes physics (Blue Pill happy paths)', () => {
  it('classifies vortex center, strain saddle, and degenerate shear via Okubo-Weiss Q', () => {
    expect(computeOkuboWeiss({ ...DEFAULT_FLUID_PARAMS, strain: 0.4, vorticity: 0.9 }).regime).toBe('vortex');
    expect(computeOkuboWeiss({ ...DEFAULT_FLUID_PARAMS, strain: 1.0, vorticity: 0.3 }).regime).toBe('saddle');
    expect(computeOkuboWeiss({ ...DEFAULT_FLUID_PARAMS, strain: 0.7, vorticity: 0.7 }).regime).toBe('shear');
  });

  it('produces divergence-free stagnation velocity field and exact scalar vorticity 2*Omega', () => {
    const params = { ...DEFAULT_FLUID_PARAMS, preset: 'stagnation' as const, strain: 0.8, vorticity: 0.5 };
    const f = evalFluidField(1.0, 2.0, params);
    expect(f.u).toBeCloseTo(0.8 * 1 - 0.5 * 2, 6);
    expect(f.v).toBeCloseTo(0.5 * 1 - 0.8 * 2, 6);
    expect(f.omega).toBeCloseTo(1.0, 6);
  });

  it('conserves Taylor-Green energy when viscosity = 0 and decays when viscosity > 0', () => {
    const inviscid = simulateViscousEnergy({ ...DEFAULT_FLUID_PARAMS, preset: 'taylor-green', viscosity: 0, forcing: 0 }, 5, 20);
    expect(inviscid[inviscid.length - 1].kinetic).toBeCloseTo(inviscid[0].kinetic, 6);

    const viscous = simulateViscousEnergy({ ...DEFAULT_FLUID_PARAMS, preset: 'taylor-green', viscosity: 0.2, forcing: 0 }, 5, 20);
    expect(viscous[viscous.length - 1].kinetic).toBeLessThan(viscous[0].kinetic);
  });

  it('returns two normalized orthogonal-style eigendirections for hyperbolic saddle', () => {
    const dirs = getStagnationEigenvectors({ ...DEFAULT_FLUID_PARAMS, strain: 1.0, vorticity: 0.2 });
    expect(dirs).toHaveLength(2);
    expect(Math.hypot(dirs[0].vec[0], dirs[0].vec[1])).toBeCloseTo(1, 6);
    expect(dirs.some((d) => d.unstable)).toBe(true);
    expect(dirs.some((d) => !d.unstable)).toBe(true);
  });
});

describe('Navier-Stokes edge cases (Red Pill adversarial scenarios)', () => {
  it('handles zero viscosity safely when computing Reynolds number without Infinity', () => {
    const res = computeOkuboWeiss({ ...DEFAULT_FLUID_PARAMS, viscosity: 0 });
    expect(Number.isFinite(res.reynolds)).toBe(true);
    expect(res.reynolds).toBeGreaterThan(0);
  });

  it('returns no hyperbolic eigenvectors inside a vortex center (Q > 0)', () => {
    expect(getStagnationEigenvectors({ ...DEFAULT_FLUID_PARAMS, strain: 0.2, vorticity: 1.0 })).toHaveLength(0);
  });

  it('stops tracer integration cleanly without NaN when coordinates are finite', () => {
    const trace = integrateFluidTracer(0.5, 0.5, { ...DEFAULT_FLUID_PARAMS, preset: 'shear' }, 80, 0.04);
    expect(trace.length).toBeGreaterThan(10);
    expect(trace.every((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y))).toBe(true);
  });
});
