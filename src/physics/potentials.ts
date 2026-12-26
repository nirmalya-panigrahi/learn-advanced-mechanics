import { FixedPointInfo, PhaseSpaceState, PotentialPreset, ViewportBounds } from '../types/phaseSpace';

export interface PotentialMeta {
  id: PotentialPreset;
  label: string;
  formulaTex: string;
  defaultBounds: ViewportBounds;
  shortNote: string;
}

export const POTENTIAL_META: Record<PotentialPreset, PotentialMeta> = {
  pendulum: {
    id: 'pendulum',
    label: 'Pendulum',
    formulaTex: 'V(q) = k(1 - \\cos q)',
    defaultBounds: { qMin: -Math.PI * 2.1, qMax: Math.PI * 2.1, pMin: -3.2, pMax: 3.2 },
    shortNote: 'Periodic heteroclinic separatrices connecting alternating saddles.',
  },
  duffing: {
    id: 'duffing',
    label: 'Duffing Well',
    formulaTex: 'V(q) = k\\left(\\tfrac{1}{4}q^4 - \\tfrac{1}{2}q^2\\right)',
    defaultBounds: { qMin: -2.4, qMax: 2.4, pMin: -2.2, pMax: 2.2 },
    shortNote: 'Double well with a figure-eight homoclinic separatrix at the origin.',
  },
  washboard: {
    id: 'washboard',
    label: 'Washboard',
    formulaTex: 'V(q) = k(1 - \\cos q) - \\tau q',
    defaultBounds: { qMin: -Math.PI * 1.6, qMax: Math.PI * 2.4, pMin: -3.2, pMax: 3.2 },
    shortNote: 'Tilted periodic potential exhibiting saddle-node collision at |tau| = k.',
  },
  centrifugal: {
    id: 'centrifugal',
    label: 'Centrifugal',
    formulaTex: 'V_{\\mathrm{eff}}(q) = -\\frac{k}{q} + \\frac{L^2}{2mq^2}',
    defaultBounds: { qMin: 0.35, qMax: 5.5, pMin: -2.2, pMax: 2.2 },
    shortNote: 'Effective radial barrier separating bound orbits from hyperbolic escape.',
  },
};

export function clampFinite(value: number, fallback: number, min = -1e6, max = 1e6): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function evalPotential(q: number, state: PhaseSpaceState): number {
  const k = Math.max(0.05, state.barrier);
  switch (state.potential) {
    case 'pendulum':
      return k * (1 - Math.cos(q));
    case 'duffing':
      return k * (0.25 * q * q * q * q - 0.5 * q * q);
    case 'washboard':
      return k * (1 - Math.cos(q)) - state.tilt * q;
    case 'centrifugal': {
      const r = Math.max(0.22, q);
      const m = Math.max(0.2, state.mass);
      const L = state.angMomentum;
      return -k / r + (L * L) / (2 * m * r * r);
    }
  }
}

export function evalForce(q: number, state: PhaseSpaceState): number {
  const k = Math.max(0.05, state.barrier);
  switch (state.potential) {
    case 'pendulum':
      return -k * Math.sin(q);
    case 'duffing':
      return -k * (q * q * q - q);
    case 'washboard':
      return -k * Math.sin(q) + state.tilt;
    case 'centrifugal': {
      const r = Math.max(0.22, q);
      const m = Math.max(0.2, state.mass);
      const L = state.angMomentum;
      return -k / (r * r) + (L * L) / (m * r * r * r);
    }
  }
}

export function evalPotentialSecondDeriv(q: number, state: PhaseSpaceState): number {
  const k = Math.max(0.05, state.barrier);
  switch (state.potential) {
    case 'pendulum':
      return k * Math.cos(q);
    case 'duffing':
      return k * (3 * q * q - 1);
    case 'washboard':
      return k * Math.cos(q);
    case 'centrifugal': {
      const r = Math.max(0.22, q);
      const m = Math.max(0.2, state.mass);
      const L = state.angMomentum;
      return -2 * k / (r * r * r) + (3 * L * L) / (m * r * r * r * r);
    }
  }
}

export function evalKinetic(p: number, state: PhaseSpaceState): number {
  const m = Math.max(0.2, state.mass);
  if (!state.relativistic) {
    return (p * p) / (2 * m);
  }
  const c = Math.max(0.8, state.cScale);
  const mc2 = m * c * c;
  return Math.sqrt(p * p * c * c + mc2 * mc2) - mc2;
}

export function evalVelocity(p: number, state: PhaseSpaceState): number {
  const m = Math.max(0.2, state.mass);
  if (!state.relativistic) {
    return p / m;
  }
  const c = Math.max(0.8, state.cScale);
  const denom = Math.sqrt(m * m + (p * p) / (c * c));
  return p / denom;
}

export function evalGamma(p: number, state: PhaseSpaceState): number {
  if (!state.relativistic) return 1;
  const m = Math.max(0.2, state.mass);
  const c = Math.max(0.8, state.cScale);
  return Math.sqrt(1 + (p * p) / (m * m * c * c));
}

export function evalHamiltonian(q: number, p: number, state: PhaseSpaceState): number {
  return evalKinetic(p, state) + evalPotential(q, state);
}

/**
 * Inverse kinetic momentum |p| for a target energy E at position q.
 * Returns null if classically forbidden (E < V(q)).
 */
export function momentumFromEnergy(q: number, E: number, state: PhaseSpaceState): number | null {
  const K = E - evalPotential(q, state);
  if (K < -1e-9) return null;
  const kPos = Math.max(0, K);
  const m = Math.max(0.2, state.mass);
  if (!state.relativistic) {
    return Math.sqrt(2 * m * kPos);
  }
  const c = Math.max(0.8, state.cScale);
  const mc2 = m * c * c;
  const total = kPos + mc2;
  const p2c2 = total * total - mc2 * mc2;
  return p2c2 > 0 ? Math.sqrt(p2c2) / c : 0;
}

/**
 * Separatrix critical energy E_s for the active potential preset.
 * For the tilted washboard, chooses the lower adjacent saddle (escape barrier).
 */
export function getSeparatrixEnergy(state: PhaseSpaceState): number | null {
  const k = Math.max(0.05, state.barrier);
  switch (state.potential) {
    case 'pendulum':
      return 2 * k;
    case 'duffing':
      return 0;
    case 'washboard': {
      const ratio = state.tilt / k;
      if (Math.abs(ratio) >= 1) return null;
      const q0 = Math.asin(ratio);
      const qRight = Math.PI - q0;
      const qLeft = -Math.PI - q0;
      return Math.min(evalPotential(qRight, state), evalPotential(qLeft, state));
    }
    case 'centrifugal':
      return 0;
  }
}

/**
 * Primary stable equilibrium coordinate q_min for the active potential (or null if none exists).
 */
export function getLocalWellMinimum(state: PhaseSpaceState): number | null {
  const k = Math.max(0.05, state.barrier);
  switch (state.potential) {
    case 'pendulum':
      return 0;
    case 'duffing':
      return 1;
    case 'washboard': {
      const ratio = state.tilt / k;
      if (Math.abs(ratio) >= 1) return null;
      return Math.asin(ratio);
    }
    case 'centrifugal': {
      const m = Math.max(0.2, state.mass);
      return (state.angMomentum * state.angMomentum) / (m * k);
    }
  }
}

function classifyEigen(
  traceJ: number,
  detJ: number,
  d2Hdp2: number,
  Vpp: number
): Pick<FixedPointInfo, 'type' | 'eigenvalues' | 'eigenvectors'> {
  const disc = traceJ * traceJ - 4 * detJ;

  if (Math.abs(detJ) < 1e-3 && Math.abs(Vpp) < 1e-2) {
    return {
      type: 'cusp',
      eigenvalues: ['0', `${traceJ.toFixed(2)}`],
      eigenvectors: [[1, 0]],
    };
  }

  if (detJ < 0) {
    const sq = Math.sqrt(Math.max(0, disc));
    const l1 = 0.5 * (traceJ + sq);
    const l2 = 0.5 * (traceJ - sq);
    const v1: [number, number] = [d2Hdp2, l1];
    const v2: [number, number] = [d2Hdp2, l2];
    const norm1 = Math.hypot(v1[0], v1[1]) || 1;
    const norm2 = Math.hypot(v2[0], v2[1]) || 1;
    return {
      type: 'saddle',
      eigenvalues: [l1.toFixed(2), l2.toFixed(2)],
      eigenvectors: [
        [v1[0] / norm1, v1[1] / norm1],
        [v2[0] / norm2, v2[1] / norm2],
      ],
    };
  }

  if (Math.abs(traceJ) < 1e-4) {
    const omega = Math.sqrt(Math.max(0, detJ));
    return {
      type: 'center',
      eigenvalues: [`+${omega.toFixed(2)}i`, `-${omega.toFixed(2)}i`],
      eigenvectors: [
        [1, 0],
        [0, 1],
      ],
    };
  }

  if (disc < 0) {
    const re = 0.5 * traceJ;
    const im = 0.5 * Math.sqrt(-disc);
    return {
      type: 'focus-stable',
      eigenvalues: [`${re.toFixed(2)}+${im.toFixed(2)}i`, `${re.toFixed(2)}-${im.toFixed(2)}i`],
      eigenvectors: [],
    };
  }

  const sq = Math.sqrt(disc);
  const l1 = 0.5 * (traceJ + sq);
  const l2 = 0.5 * (traceJ - sq);
  return {
    type: 'node-stable',
    eigenvalues: [l1.toFixed(2), l2.toFixed(2)],
    eigenvectors: [
      [d2Hdp2, l1],
      [d2Hdp2, l2],
    ],
  };
}

/**
 * Analytic fixed points for the autonomous system (qDot = v(p), pDot = -V'(q) - damping*v(p)).
 */
export function getFixedPoints(state: PhaseSpaceState): FixedPointInfo[] {
  const m = Math.max(0.2, state.mass);
  const d2Hdp2 = 1 / m; // At p = 0, gamma = 1 so d^2H/dp^2 = 1/m even relativistically
  const traceJ = -Math.max(0, state.damping) / m;
  const qs: number[] = [];

  if (state.potential === 'pendulum') {
    qs.push(-2 * Math.PI, -Math.PI, 0, Math.PI, 2 * Math.PI);
  } else if (state.potential === 'duffing') {
    qs.push(-1, 0, 1);
  } else if (state.potential === 'washboard') {
    const k = Math.max(0.05, state.barrier);
    const ratio = state.tilt / k;
    if (Math.abs(ratio) < 1 - 1e-4) {
      const q0 = Math.asin(ratio);
      const qS = Math.PI - q0;
      qs.push(q0 - 2 * Math.PI, qS - 2 * Math.PI, q0, qS, q0 + 2 * Math.PI);
    } else if (Math.abs(Math.abs(ratio) - 1) <= 1e-4) {
      const qCusp = ratio > 0 ? Math.PI / 2 : -Math.PI / 2;
      qs.push(qCusp - 2 * Math.PI, qCusp, qCusp + 2 * Math.PI);
    }
  } else if (state.potential === 'centrifugal') {
    const k = Math.max(0.05, state.barrier);
    const rMin = (state.angMomentum * state.angMomentum) / (m * k);
    if (rMin > 0.2 && rMin < 8) {
      qs.push(rMin);
    }
  }

  return qs.map((q) => {
    const Vpp = evalPotentialSecondDeriv(q, state);
    const detJ = d2Hdp2 * Vpp;
    const classified = classifyEigen(traceJ, detJ, d2Hdp2, Vpp);
    return {
      q,
      p: 0,
      energy: evalHamiltonian(q, 0, state),
      detJ,
      traceJ,
      ...classified,
    };
  });
}

export function getSlipIndicatorLabel(vRel: number, eps = 0.02): 'stick' | 'slip+' | 'slip-' {
  if (Math.abs(vRel) <= eps) return 'stick';
  return vRel > 0 ? 'slip+' : 'slip-';
}
