export type FluidPreset = 'stagnation' | 'taylor-green' | 'shear';

export interface FluidParams {
  preset: FluidPreset;
  /** Symmetric rate-of-strain parameter S */
  strain: number;
  /** Antisymmetric rotation / vorticity parameter Omega */
  vorticity: number;
  /** Kinematic viscosity nu */
  viscosity: number;
  /** Characteristic velocity / perturbation scale U */
  velocityScale: number;
  /** Steady body forcing power input */
  forcing: number;
}

export interface FluidVector {
  u: number;
  v: number;
  omega: number;
}

export interface FluidSample {
  x: number;
  y: number;
  t: number;
}

export interface EnergyPoint {
  t: number;
  kinetic: number;
  enstrophy: number;
  dissipationRate: number;
}

export const DEFAULT_FLUID_PARAMS: FluidParams = {
  preset: 'stagnation',
  strain: 0.75,
  vorticity: 0.45,
  viscosity: 0.12,
  velocityScale: 1.0,
  forcing: 0.0,
};

export const FLUID_PRESET_META: Record<
  FluidPreset,
  { label: string; formulaTex: string; bounds: { xMin: number; xMax: number; yMin: number; yMax: number } }
> = {
  stagnation: {
    label: 'Stagnation',
    formulaTex: '\\dot{x} = Sx - \\Omega y,\\quad \\dot{y} = \\Omega x - Sy',
    bounds: { xMin: -2.4, xMax: 2.4, yMin: -2.4, yMax: 2.4 },
  },
  'taylor-green': {
    label: 'Taylor–Green',
    formulaTex: 'u = U\\sin x\\cos y,\\quad v = -U\\cos x\\sin y',
    bounds: { xMin: -Math.PI, xMax: Math.PI, yMin: -Math.PI, yMax: Math.PI },
  },
  shear: {
    label: 'Shear Layer',
    formulaTex: 'u = U\\tanh(y) + \\varepsilon\\sin x,\\quad v = \\varepsilon\\cos x\\,\\mathrm{sech}^2(y)',
    bounds: { xMin: -Math.PI, xMax: Math.PI, yMin: -2.4, yMax: 2.4 },
  },
};

/**
 * Evaluate the divergence-free 2D velocity field u(x, y) and scalar vorticity omega = dv/dx - du/dy.
 */
export function evalFluidField(x: number, y: number, params: FluidParams): FluidVector {
  const S = Number.isFinite(params.strain) ? params.strain : 0;
  const W = Number.isFinite(params.vorticity) ? params.vorticity : 0;
  const U = Number.isFinite(params.velocityScale) ? params.velocityScale : 1;

  if (params.preset === 'stagnation') {
    // Traceless Jacobian A = [[S, -W], [W, -S]] => det(A) = W^2 - S^2
    return {
      u: S * x - W * y,
      v: W * x - S * y,
      omega: 2 * W,
    };
  }

  if (params.preset === 'taylor-green') {
    const u = U * Math.sin(x) * Math.cos(y);
    const v = -U * Math.cos(x) * Math.sin(y);
    const omega = 2 * U * Math.sin(x) * Math.sin(y);
    return { u, v, omega };
  }

  // Kelvin-Helmholtz style shear layer with solenoidal cat's-eye perturbation
  const tanhY = Math.tanh(y);
  const sech2 = 1 - tanhY * tanhY;
  const eps = 0.35 * S;
  const u = U * tanhY + eps * (1 - 2 * tanhY * tanhY) * Math.sin(x);
  const v = -eps * sech2 * Math.cos(x) + 0.15 * W * Math.sin(x) * sech2;
  // Approximate scalar vorticity (exact for base shear + perturbation leading term)
  const omega = -U * sech2 + eps * sech2 * Math.sin(x);
  return { u, v, omega };
}

/**
 * Okubo-Weiss determinant Q = Omega^2 - S^2 for the linear stagnation gradient tensor.
 * Q > 0: elliptic vortex center; Q < 0: hyperbolic strain saddle; Q == 0: degenerate pure shear.
 */
export function computeOkuboWeiss(params: FluidParams): {
  Q: number;
  regime: 'vortex' | 'saddle' | 'shear';
  label: string;
  reynolds: number;
} {
  const S = Number.isFinite(params.strain) ? params.strain : 0;
  const W = Number.isFinite(params.vorticity) ? params.vorticity : 0;
  const nu = Math.max(0.005, Number.isFinite(params.viscosity) ? params.viscosity : 0.1);
  const U = Math.max(0.1, Number.isFinite(params.velocityScale) ? Math.abs(params.velocityScale) : 1);

  const Q = W * W - S * S;
  const reynolds = U / nu;

  if (Math.abs(Q) < 0.035) {
    return { Q, regime: 'shear', label: 'Pure Shear (Parabolic)', reynolds };
  }
  if (Q > 0) {
    return { Q, regime: 'vortex', label: 'Vortex Center (Elliptic)', reynolds };
  }
  return { Q, regime: 'saddle', label: 'Strain Saddle (Hyperbolic)', reynolds };
}

/**
 * Integrate a Lagrangian tracer particle path using RK4 in the 2D velocity field.
 */
export function integrateFluidTracer(
  x0: number,
  y0: number,
  params: FluidParams,
  steps = 220,
  dt = 0.035
): FluidSample[] {
  const bounds = FLUID_PRESET_META[params.preset].bounds;
  const pts: FluidSample[] = [{ x: x0, y: y0, t: 0 }];
  let x = x0;
  let y = y0;
  let t = 0;

  for (let i = 0; i < steps; i++) {
    const f1 = evalFluidField(x, y, params);
    const f2 = evalFluidField(x + 0.5 * dt * f1.u, y + 0.5 * dt * f1.v, params);
    const f3 = evalFluidField(x + 0.5 * dt * f2.u, y + 0.5 * dt * f2.v, params);
    const f4 = evalFluidField(x + dt * f3.u, y + dt * f3.v, params);

    x += (dt / 6) * (f1.u + 2 * f2.u + 2 * f3.u + f4.u);
    y += (dt / 6) * (f1.v + 2 * f2.v + 2 * f3.v + f4.v);
    t += dt;

    if (!Number.isFinite(x) || !Number.isFinite(y)) break;
    if (
      Math.abs(x) > Math.max(Math.abs(bounds.xMin), Math.abs(bounds.xMax)) * 1.4 ||
      Math.abs(y) > Math.max(Math.abs(bounds.yMin), Math.abs(bounds.yMax)) * 1.4
    ) {
      break;
    }
    pts.push({ x, y, t });
  }
  return pts;
}

/**
 * Exact viscous decay profile for a single Fourier mode (Taylor-Green vortex):
 * dK/dt = -2 * nu * k^2 * K + forcing, with enstrophy E = k^2 * K (k^2 = 2).
 */
export function simulateViscousEnergy(params: FluidParams, duration = 8.0, samples = 60): EnergyPoint[] {
  const nu = Math.max(0.0, Number.isFinite(params.viscosity) ? params.viscosity : 0.1);
  const k2 = params.preset === 'taylor-green' ? 2.0 : 1.0 + params.strain * params.strain;
  const P = Math.max(0, Number.isFinite(params.forcing) ? params.forcing : 0);
  const K0 = 0.5 * Math.max(0.1, params.velocityScale * params.velocityScale);
  const rate = 2 * nu * k2;
  const dt = duration / samples;
  const out: EnergyPoint[] = [];

  let K = K0;
  for (let i = 0; i <= samples; i++) {
    const t = i * dt;
    const enstrophy = 2 * k2 * K;
    const dissipationRate = nu * enstrophy;
    out.push({ t, kinetic: K, enstrophy, dissipationRate });
    // Analytical sub-step update for unconditional stability at high viscosity
    if (rate > 1e-6) {
      const kEq = P / rate;
      K = kEq + (K - kEq) * Math.exp(-rate * dt);
    } else {
      K = Math.min(20, K + P * dt);
    }
  }
  return out;
}

/**
 * Eigendirections of the stagnation-point velocity-gradient matrix A = [[S, -W], [W, -S]] when Q < 0.
 */
export function getStagnationEigenvectors(params: FluidParams): Array<{ vec: [number, number]; unstable: boolean }> {
  const S = params.strain;
  const W = params.vorticity;
  const Q = W * W - S * S;
  if (Q >= -1e-4) return [];
  const lam = Math.sqrt(-Q);
  const vUnstable: [number, number] = [S + lam, W];
  const vStable: [number, number] = [S - lam, W];
  const n1 = Math.hypot(vUnstable[0], vUnstable[1]) || 1;
  const n2 = Math.hypot(vStable[0], vStable[1]) || 1;
  return [
    { vec: [vUnstable[0] / n1, vUnstable[1] / n1], unstable: true },
    { vec: [vStable[0] / n2, vStable[1] / n2], unstable: false },
  ];
}
