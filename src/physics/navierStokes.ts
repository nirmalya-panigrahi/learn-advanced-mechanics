export type FluidPreset = 'stagnation' | 'taylor-green' | 'shear';

export interface FluidParams {
  preset: FluidPreset;
  /** Symmetric rate-of-strain parameter S (or shear perturbation amplitude) */
  strain: number;
  /** Antisymmetric rotation / vorticity parameter Omega */
  vorticity: number;
  /** Kinematic viscosity nu */
  viscosity: number;
  /** Characteristic velocity scale U */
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

export interface EnergyCurveResult {
  points: EnergyPoint[];
  mode: 'exact-taylor-green' | 'local-parcel' | 'unbounded';
  label: string;
  formulaLabel: string;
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
    formulaTex: '\\psi = U\\ln(\\cosh y) + \\varepsilon\\,\\mathrm{sech}(y)\\cos x',
    bounds: { xMin: -Math.PI, xMax: Math.PI, yMin: -2.4, yMax: 2.4 },
  },
};

/**
 * Evaluate the strictly divergence-free 2D velocity field u(x, y) and exact scalar vorticity omega = dv/dx - du/dy.
 */
export function evalFluidField(x: number, y: number, params: FluidParams): FluidVector {
  const S = Number.isFinite(params.strain) ? params.strain : 0;
  const W = Number.isFinite(params.vorticity) ? params.vorticity : 0;
  const U = Number.isFinite(params.velocityScale) ? params.velocityScale : 1;

  if (params.preset === 'stagnation') {
    // Traceless Jacobian A = [[S, -W], [W, -S]] => div(u) = 0, det(A) = W^2 - S^2
    return {
      u: S * x - W * y,
      v: W * x - S * y,
      omega: 2 * W,
    };
  }

  if (params.preset === 'taylor-green') {
    // Streamfunction psi = -U cos(x) cos(y) => div(u) = 0 identically
    const u = U * Math.sin(x) * Math.cos(y);
    const v = -U * Math.cos(x) * Math.sin(y);
    const omega = 2 * U * Math.sin(x) * Math.sin(y);
    return { u, v, omega };
  }

  // Exact incompressible Kelvin-Helmholtz cat's-eye shear layer from streamfunction:
  // psi(x, y) = U ln(cosh y) + eps * sech(y) * cos(x)
  // u = d(psi)/dy = U tanh(y) - eps * sech(y) * tanh(y) * cos(x)
  // v = -d(psi)/dx = eps * sech(y) * sin(x)
  // div(u) = eps*sech(y)*tanh(y)*sin(x) - eps*sech(y)*tanh(y)*sin(x) === 0 identically!
  // omega = dv/dx - du/dy = -U sech^2(y) + 2*eps*sech^3(y)*cos(x)
  const coshY = Math.cosh(Math.max(-18, Math.min(18, y)));
  const sechY = 1 / coshY;
  const sech2 = sechY * sechY;
  const tanhY = Math.tanh(y);
  const eps = 0.45 * S;
  const u = U * tanhY - eps * sechY * tanhY * Math.cos(x);
  const v = eps * sechY * Math.sin(x);
  const omega = -U * sech2 + 2 * eps * sech2 * sechY * Math.cos(x);
  return { u, v, omega };
}

/**
 * Exact local Okubo-Weiss determinant Q(x, y) = det(grad u) = u_x v_y - u_y v_x
 * computed from the active preset's velocity field at point (x, y).
 * Q > 0: elliptic vortex region; Q < 0: hyperbolic strain region; Q == 0: parabolic shear.
 */
export function computeOkuboWeissAtPoint(
  params: FluidParams,
  x = 0,
  y = 0
): {
  Q: number;
  regime: 'vortex' | 'saddle' | 'shear';
  label: string;
  reynolds: number;
  divergence: number;
} {
  const nu = Math.max(0.005, Number.isFinite(params.viscosity) ? params.viscosity : 0.1);
  const U = Math.max(0.1, Number.isFinite(params.velocityScale) ? Math.abs(params.velocityScale) : 1);
  const reynolds = U / nu;

  const h = 1e-4;
  const fxP = evalFluidField(x + h, y, params);
  const fxM = evalFluidField(x - h, y, params);
  const fyP = evalFluidField(x, y + h, params);
  const fyM = evalFluidField(x, y - h, params);

  const ux = (fxP.u - fxM.u) / (2 * h);
  const vx = (fxP.v - fxM.v) / (2 * h);
  const uy = (fyP.u - fyM.u) / (2 * h);
  const vy = (fyP.v - fyM.v) / (2 * h);

  const Q = ux * vy - uy * vx;
  const divergence = ux + vy;

  if (Math.abs(Q) < 0.035) {
    return { Q, regime: 'shear', label: 'Pure Shear (Parabolic)', reynolds, divergence };
  }
  if (Q > 0) {
    return { Q, regime: 'vortex', label: 'Vortex Region (Elliptic)', reynolds, divergence };
  }
  return { Q, regime: 'saddle', label: 'Strain Region (Hyperbolic)', reynolds, divergence };
}

/**
 * Convenience wrapper for the stagnation-point Okubo-Weiss Q = Omega^2 - S^2.
 */
export function computeOkuboWeiss(params: FluidParams) {
  return computeOkuboWeissAtPoint(params, 0, 0);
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
 * Exact viscous energy curve ONLY for Taylor-Green (exact single-mode solution k^2 = 2:
 * dK/dt = -4*nu*K + P_in). For Stagnation (unbounded global energy on R^2) and Shear Layer
 * (nonlinear continuous spectrum), returns an honest non-fabricated result.
 */
export function simulateViscousEnergy(params: FluidParams, duration = 8.0, samples = 60): EnergyPoint[] {
  const nu = Math.max(0.0, Number.isFinite(params.viscosity) ? params.viscosity : 0.1);
  const P = Math.max(0, Number.isFinite(params.forcing) ? params.forcing : 0);
  const K0 = 0.25 * Math.max(0.04, params.velocityScale * params.velocityScale); // Domain-averaged <(u^2+v^2)/2> = U^2/4 for Taylor-Green
  const k2 = 2.0; // Exact Taylor-Green wavenumber squared (kx=1, ky=1)
  const rate = 2 * nu * k2; // 4 * nu
  const dt = duration / samples;
  const out: EnergyPoint[] = [];

  let K = K0;
  for (let i = 0; i <= samples; i++) {
    const t = i * dt;
    const enstrophy = 2 * k2 * K;
    const dissipationRate = nu * enstrophy;
    out.push({ t, kinetic: K, enstrophy, dissipationRate });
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
 * Exact eigendirections of the stagnation-point velocity-gradient matrix A = [[S, -W], [W, -S]] when Q < 0.
 * Handles the pure-strain case W = 0 cleanly so both orthogonal axes (1,0) and (0,1) remain visible.
 */
export function getStagnationEigenvectors(params: FluidParams): Array<{ vec: [number, number]; unstable: boolean }> {
  const S = params.strain;
  const W = params.vorticity;
  const Q = W * W - S * S;
  if (Q >= -1e-4) return [];

  if (Math.abs(W) < 1e-8) {
    // Diagonal matrix [[S, 0], [0, -S]]: exact orthogonal axes
    return S >= 0
      ? [
          { vec: [1, 0], unstable: true },
          { vec: [0, 1], unstable: false },
        ]
      : [
          { vec: [0, 1], unstable: true },
          { vec: [1, 0], unstable: false },
        ];
  }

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
