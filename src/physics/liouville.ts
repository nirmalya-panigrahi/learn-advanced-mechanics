import { PhasePoint, PhaseSpaceState } from '../types/phaseSpace';
import { rk4Step } from './integrators';
import { evalGamma } from './potentials';

export interface BlobSnapshot {
  time: number;
  points: PhasePoint[];
  area: number;
  theoreticalArea: number;
  vertexCount: number;
}

/**
 * Shoelace formula for the signed magnitude of a 2D polygon area in (q, p).
 */
export function computePolygonArea(points: PhasePoint[]): number {
  if (points.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.q * b.p - b.q * a.p;
  }
  return Math.abs(sum) * 0.5;
}

/**
 * Build an initial ring of phase-space vertices around (q0, p0).
 */
export function createPhaseBlob(
  q0: number,
  p0: number,
  radiusQ = 0.42,
  radiusP = 0.36,
  vertexCount = 48
): PhasePoint[] {
  const n = Math.max(8, vertexCount);
  const pts: PhasePoint[] = [];
  for (let i = 0; i < n; i++) {
    const theta = (2 * Math.PI * i) / n;
    pts.push({
      q: q0 + radiusQ * Math.cos(theta),
      p: p0 + radiusP * Math.sin(theta),
      t: 0,
    });
  }
  return pts;
}

function integrateBoundaryPoint(
  theta: number,
  q0: number,
  p0: number,
  radiusQ: number,
  radiusP: number,
  safeT: number,
  state: PhaseSpaceState
): { q: number; p: number; t: number; logAreaFactor: number } {
  let q = q0 + radiusQ * Math.cos(theta);
  let p = p0 + radiusP * Math.sin(theta);
  let t = 0;
  let logAreaFactor = 0;
  const gammaDamp = Math.max(0, state.damping);
  const m = Math.max(0.2, state.mass);

  const steps = Math.max(0, Math.round(safeT / 0.03));
  const dt = steps > 0 ? safeT / steps : 0;

  for (let s = 0; s < steps; s++) {
    // Accumulate exact phase-space divergence: -gamma_d / (m * gamma^3)
    // (reduces to -gamma_d / m when relativistic == false because gamma === 1)
    if (gammaDamp > 0) {
      const gStart = evalGamma(p, state);
      const divStart = -gammaDamp / (m * gStart * gStart * gStart);
      const next = rk4Step(q, p, t, dt, state, false);
      const gEnd = evalGamma(next.p, state);
      const divEnd = -gammaDamp / (m * gEnd * gEnd * gEnd);
      logAreaFactor += 0.5 * (divStart + divEnd) * dt;
      q = next.q;
      p = next.p;
      t = next.t;
    } else {
      const next = rk4Step(q, p, t, dt, state, false);
      q = next.q;
      p = next.p;
      t = next.t;
    }
    if (!Number.isFinite(q) || !Number.isFinite(p) || Math.abs(q) > 35 || Math.abs(p) > 35) {
      break;
    }
  }
  return { q, p, t: safeT, logAreaFactor };
}

/**
 * Advect a closed blob of phase points with adaptive boundary refinement so
 * stretched filaments near separatrices maintain accurate shoelace area (true Liouville invariance).
 * Also integrates the exact relativistic divergence -gamma_d / (m * gamma^3).
 */
export function advectPhaseBlob(
  state: PhaseSpaceState,
  elapsedTime: number,
  radiusQ = 0.4,
  radiusP = 0.34,
  initialVertexCount = 96
): BlobSnapshot {
  const safeT = Math.max(0, Math.min(8, Number.isFinite(elapsedTime) ? elapsedTime : 0));
  const n0 = Math.max(24, initialVertexCount);
  const area0 = Math.PI * radiusQ * radiusP;

  type Node = { theta: number; q: number; p: number; logAreaFactor: number };
  let nodes: Node[] = [];
  for (let i = 0; i < n0; i++) {
    const theta = (2 * Math.PI * i) / n0;
    const res = integrateBoundaryPoint(theta, state.q, state.p, radiusQ, radiusP, safeT, state);
    nodes.push({ theta, q: res.q, p: res.p, logAreaFactor: res.logAreaFactor });
  }

  // Adaptive midpoint refinement along the initial circle wherever adjacent evolved points stretched apart
  if (safeT > 0) {
    const maxSegLen = 0.065;
    const maxNodes = 2400;
    for (let pass = 0; pass < 6 && nodes.length < maxNodes; pass++) {
      let inserted = false;
      const nextNodes: Node[] = [];
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        const b = nodes[(i + 1) % nodes.length];
        nextNodes.push(a);
        const dist = Math.hypot(b.q - a.q, b.p - a.p);
        if (dist > maxSegLen && nextNodes.length < maxNodes) {
          const thetaB = i === nodes.length - 1 ? 2 * Math.PI : b.theta;
          const midTheta = 0.5 * (a.theta + thetaB);
          const res = integrateBoundaryPoint(midTheta, state.q, state.p, radiusQ, radiusP, safeT, state);
          nextNodes.push({ theta: midTheta, q: res.q, p: res.p, logAreaFactor: res.logAreaFactor });
          inserted = true;
        }
      }
      nodes = nextNodes;
      if (!inserted) break;
    }
  }

  const points: PhasePoint[] = nodes.map((nd) => ({ q: nd.q, p: nd.p, t: safeT }));
  const area = computePolygonArea(points);

  // Average exact area contraction factor along the evolved boundary
  const avgExp =
    nodes.reduce((acc, nd) => acc + Math.exp(nd.logAreaFactor), 0) / Math.max(1, nodes.length);
  const theoreticalArea = state.damping > 0 ? area0 * avgExp : area0;

  return {
    time: safeT,
    points,
    area,
    theoreticalArea,
    vertexCount: points.length,
  };
}
