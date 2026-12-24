import { PhasePoint, PhaseSpaceState } from '../types/phaseSpace';
import { rk4Step } from './integrators';

export interface BlobSnapshot {
  time: number;
  points: PhasePoint[];
  area: number;
  theoreticalArea: number;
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

/**
 * Advect a closed blob of phase points forward in time under Hamilton's + damping flow.
 * Demonstrates exact Liouville area preservation (damping = 0) and exponential contraction (damping > 0).
 */
export function advectPhaseBlob(
  state: PhaseSpaceState,
  elapsedTime: number,
  radiusQ = 0.4,
  radiusP = 0.34,
  vertexCount = 48
): BlobSnapshot {
  const safeT = Math.max(0, Math.min(8, Number.isFinite(elapsedTime) ? elapsedTime : 0));
  const initial = createPhaseBlob(state.q, state.p, radiusQ, radiusP, vertexCount);
  const area0 = computePolygonArea(initial);
  const dt = 0.025;
  const steps = Math.round(safeT / dt);
  const gamma = Math.max(0, state.damping);
  const m = Math.max(0.2, state.mass);

  const evolved = initial.map((pt) => {
    let q = pt.q;
    let p = pt.p;
    let t = 0;
    for (let s = 0; s < steps; s++) {
      const next = rk4Step(q, p, t, dt, state, false);
      q = next.q;
      p = next.p;
      t = next.t;
      if (!Number.isFinite(q) || !Number.isFinite(p) || Math.abs(q) > 25 || Math.abs(p) > 25) {
        break;
      }
    }
    return { q, p, t: safeT };
  });

  const area = computePolygonArea(evolved);
  const theoreticalArea = area0 * Math.exp((-gamma / m) * safeT);
  return {
    time: safeT,
    points: evolved,
    area,
    theoreticalArea,
  };
}
