import {
  AdiabaticEnsembleMember,
  FrictionSample,
  FrictionState,
  PhasePoint,
  PhaseSpaceState,
} from '../types/phaseSpace';
import {
  evalForce,
  evalHamiltonian,
  evalPotential,
  evalVelocity,
  getSeparatrixEnergy,
  momentumFromEnergy,
} from './potentials';

export interface StepResult {
  q: number;
  p: number;
  t: number;
}

/**
 * Single RK4 step for the autonomous or periodically driven Hamiltonian+damped system.
 */
export function rk4Step(
  q: number,
  p: number,
  t: number,
  dt: number,
  state: PhaseSpaceState,
  includeDrive = false
): StepResult {
  const gamma = Math.max(0, state.damping);
  const eps = includeDrive ? state.epsilon : 0;
  const omega = state.omegaDrive;

  const rhs = (qq: number, pp: number, tt: number): [number, number] => {
    const v = evalVelocity(pp, state);
    const drive = eps !== 0 ? eps * Math.cos(omega * tt) : 0;
    let f = evalForce(qq, state);
    if (state.potential === 'centrifugal' && qq < 0.23 && pp < 0) {
      f = Math.max(f, 0);
    }
    return [v, f - gamma * v + drive];
  };

  const [k1q, k1p] = rhs(q, p, t);
  const [k2q, k2p] = rhs(q + 0.5 * dt * k1q, p + 0.5 * dt * k1p, t + 0.5 * dt);
  const [k3q, k3p] = rhs(q + 0.5 * dt * k2q, p + 0.5 * dt * k2p, t + 0.5 * dt);
  const [k4q, k4p] = rhs(q + dt * k3q, p + dt * k3p, t + dt);

  let nextQ = q + (dt / 6) * (k1q + 2 * k2q + 2 * k3q + k4q);
  const nextP = p + (dt / 6) * (k1p + 2 * k2p + 2 * k3p + k4p);

  if (state.potential === 'centrifugal' && nextQ < 0.24) {
    nextQ = 0.24;
  }

  return { q: nextQ, p: nextP, t: t + dt };
}

/**
 * Symplectic Stormer-Verlet step when damping == 0 and non-driven (preserves phase area exactly).
 */
export function symplecticStep(
  q: number,
  p: number,
  t: number,
  dt: number,
  state: PhaseSpaceState
): StepResult {
  if (state.damping > 1e-6) {
    return rk4Step(q, p, t, dt, state, false);
  }
  const f0 = evalForce(q, state);
  const pHalf = p + 0.5 * dt * f0;
  let nextQ = q + dt * evalVelocity(pHalf, state);
  if (state.potential === 'centrifugal' && nextQ < 0.24) {
    nextQ = 0.24;
  }
  const f1 = evalForce(nextQ, state);
  const nextP = pHalf + 0.5 * dt * f1;
  return { q: nextQ, p: nextP, t: t + dt };
}

/**
 * Compute full autonomous trajectory forward and backward from (q0, p0).
 */
export function integrateTrajectory(
  q0: number,
  p0: number,
  state: PhaseSpaceState,
  steps = 450,
  dt = 0.03,
  includeDrive = false
): PhasePoint[] {
  const pts: PhasePoint[] = [{ q: q0, p: p0, t: 0 }];
  let q = q0;
  let p = p0;
  let t = 0;

  for (let i = 0; i < steps; i++) {
    const res = includeDrive
      ? rk4Step(q, p, t, dt, state, true)
      : symplecticStep(q, p, t, dt, state);
    q = res.q;
    p = res.p;
    t = res.t;
    if (!Number.isFinite(q) || !Number.isFinite(p) || Math.abs(q) > 25 || Math.abs(p) > 25) {
      break;
    }
    pts.push({ q, p, t });
  }
  return pts;
}

/**
 * Compute Poincare stroboscopic section samples at t_n = n * (2*pi / Omega).
 */
export function computePoincareSection(
  state: PhaseSpaceState,
  q0: number,
  p0: number,
  periods = 180,
  subSteps = 40
): { section: PhasePoint[]; ribbon: PhasePoint[] } {
  const omega = Math.max(0.25, state.omegaDrive);
  const period = (2 * Math.PI) / omega;
  const dt = period / subSteps;
  const section: PhasePoint[] = [];
  const ribbon: PhasePoint[] = [{ q: q0, p: p0, t: 0 }];

  let q = q0;
  let p = p0;
  let t = 0;

  for (let n = 0; n < periods; n++) {
    for (let s = 0; s < subSteps; s++) {
      const res = rk4Step(q, p, t, dt, state, true);
      q = res.q;
      p = res.p;
      t = res.t;
      if (state.potential === 'pendulum' || state.potential === 'washboard') {
        if (q > Math.PI) q -= 2 * Math.PI;
        if (q < -Math.PI) q += 2 * Math.PI;
      }
      if (n < 6 && s % 2 === 0 && Number.isFinite(q) && Number.isFinite(p)) {
        ribbon.push({ q, p, t });
      }
      if (!Number.isFinite(q) || !Number.isFinite(p) || Math.abs(q) > 30 || Math.abs(p) > 30) {
        return { section, ribbon };
      }
    }
    section.push({ q, p, t });
  }
  return { section, ribbon };
}

/**
 * Compute closed-loop action integral I = (1/2pi) * oint p dq and period T(E).
 * Uses trigonometric substitution q = qMid + A*sin(theta) to remove the turning-point
 * square-root singularity, giving high accuracy for both period and action.
 */
export function computeActionIntegral(
  E: number,
  state: PhaseSpaceState,
  samples = 200
): { action: number; period: number | null; polygon: PhasePoint[]; isRotation?: boolean } {
  const eSep = getSeparatrixEnergy(state);
  let qLeft = -Math.PI;
  let qRight = Math.PI;

  if (state.potential === 'pendulum') {
    const k = Math.max(0.05, state.barrier);
    if (E <= 0) return { action: 0, period: null, polygon: [] };
    if (E > 2 * k) {
      // Unbound periodic rotation over one full 2*pi cycle (finite period!)
      const dq = (2 * Math.PI) / samples;
      let area = 0;
      let rotPeriod = 0;
      for (let i = 0; i < samples; i++) {
        const qMid = -Math.PI + (i + 0.5) * dq;
        const pMid = momentumFromEnergy(qMid, E, state) ?? 0;
        area += pMid * dq;
        const vMid = evalVelocity(pMid, state);
        if (vMid > 1e-9) rotPeriod += dq / vMid;
      }
      return {
        action: area / (2 * Math.PI),
        period: rotPeriod > 0 ? rotPeriod : null,
        polygon: [],
        isRotation: true,
      };
    }
    if (Math.abs(E - 2 * k) < 1e-9) return { action: 0, period: null, polygon: [] };
    const maxA = Math.acos(1 - E / k);
    qLeft = -maxA;
    qRight = maxA;
  } else if (state.potential === 'duffing') {
    const k = Math.max(0.05, state.barrier);
    if (E >= 0 || E <= -0.25 * k) {
      if (E > 0) {
        // Large symmetric loop above separatrix
        const disc = 1 + (4 * E) / k;
        const qMax = Math.sqrt(1 + Math.sqrt(disc));
        qLeft = -qMax;
        qRight = qMax;
      } else {
        return { action: 0, period: null, polygon: [] };
      }
    } else {
      // Right well loop
      const d = Math.sqrt(Math.max(0, 1 + (4 * E) / k));
      qLeft = Math.sqrt(Math.max(0, 1 - d));
      qRight = Math.sqrt(1 + d);
    }
  } else if (state.potential === 'centrifugal') {
    if (E >= 0) return { action: 0, period: null, polygon: [] };
    const k = Math.max(0.05, state.barrier);
    const m = Math.max(0.2, state.mass);
    const L = state.angMomentum;
    const disc = k * k + (2 * E * L * L) / m;
    if (disc <= 0) return { action: 0, period: null, polygon: [] };
    qLeft = (-k - Math.sqrt(disc)) / (2 * E);
    qRight = (-k + Math.sqrt(disc)) / (2 * E);
    if (qLeft > qRight) [qLeft, qRight] = [qRight, qLeft];
  } else {
    // Washboard local minimum around q0, bounded by the lower adjacent saddle
    const k = Math.max(0.05, state.barrier);
    if (Math.abs(state.tilt) >= k || eSep === null || E >= eSep) {
      return { action: 0, period: null, polygon: [] };
    }
    const q0 = Math.asin(state.tilt / k);
    const vMin = evalPotential(q0, state);
    if (E <= vMin) return { action: 0, period: null, polygon: [] };
    // Bisection between the two adjacent saddles (-pi - q0) and (pi - q0)
    const qSaddleLeft = -Math.PI - q0;
    const qSaddleRight = Math.PI - q0;

    let lo = qSaddleLeft;
    let hi = q0;
    if (evalPotential(lo, state) > E) {
      for (let i = 0; i < 40; i++) {
        const mid = 0.5 * (lo + hi);
        if (evalPotential(mid, state) > E) lo = mid;
        else hi = mid;
      }
      qLeft = hi;
    } else {
      // Find turning point further left only if energy is above left saddle (already excluded by eSep)
      qLeft = qSaddleLeft;
    }

    lo = q0;
    hi = qSaddleRight;
    for (let i = 0; i < 40; i++) {
      const mid = 0.5 * (lo + hi);
      if (evalPotential(mid, state) > E) hi = mid;
      else lo = mid;
    }
    qRight = lo;
  }

  const qMidCenter = 0.5 * (qLeft + qRight);
  const halfAmp = 0.5 * (qRight - qLeft);
  if (halfAmp <= 1e-8) return { action: 0, period: null, polygon: [] };

  // Singularity-canceling substitution: q(theta) = qMidCenter + halfAmp * sin(theta), theta in [-pi/2, pi/2]
  const dTheta = Math.PI / samples;
  let area = 0;
  let halfPeriod = 0;
  const upper: PhasePoint[] = [];
  const lower: PhasePoint[] = [];

  for (let i = 0; i <= samples; i++) {
    const theta = -0.5 * Math.PI + i * dTheta;
    const q = qMidCenter + halfAmp * Math.sin(theta);
    const pVal = momentumFromEnergy(q, E, state) ?? 0;
    upper.push({ q, p: pVal });
    lower.push({ q, p: -pVal });
    if (i < samples) {
      const thMid = theta + 0.5 * dTheta;
      const cosT = Math.cos(thMid);
      const qM = qMidCenter + halfAmp * Math.sin(thMid);
      const dqDt = halfAmp * cosT * dTheta;
      const pM = momentumFromEnergy(qM, E, state) ?? 0;
      area += 2 * pM * dqDt;
      const vM = evalVelocity(pM, state);
      if (vM > 1e-9) {
        halfPeriod += dqDt / vM;
      }
    }
  }

  return {
    action: area / (2 * Math.PI),
    period: halfPeriod > 0 ? 2 * halfPeriod : null,
    polygon: [...upper, ...lower.reverse()],
  };
}

/**
 * Compute T(E) curve approaching the separatrix for the actual active potential (including tilted washboard).
 */
export function computePeriodDivergence(state: PhaseSpaceState): Array<{ deltaE: number; period: number }> {
  const eSep = getSeparatrixEnergy(state);
  if (eSep === null) return [];
  const baseState: PhaseSpaceState = { ...state, damping: 0 };
  const k = Math.max(0.05, baseState.barrier);

  let eMin = 0;
  if (baseState.potential === 'pendulum') {
    eMin = 0.02 * k;
  } else if (baseState.potential === 'duffing') {
    eMin = -0.24 * k;
  } else if (baseState.potential === 'washboard') {
    const q0 = Math.asin(baseState.tilt / k);
    eMin = evalPotential(q0, baseState) + 0.02 * (eSep - evalPotential(q0, baseState));
  } else {
    const m = Math.max(0.2, baseState.mass);
    const rMin = (baseState.angMomentum * baseState.angMomentum) / (m * k);
    eMin = evalPotential(rMin, baseState) + 0.04 * Math.abs(evalPotential(rMin, baseState));
  }

  const eTop = eSep;
  if (eTop <= eMin + 1e-6) return [];

  const points: Array<{ deltaE: number; period: number }> = [];
  const count = 34;
  for (let i = 0; i < count; i++) {
    // Log-spaced approach to E_s so the divergence tail is resolved cleanly
    const t = i / (count - 1);
    const deltaFrac = Math.pow(10, -2.6 * t - 0.08);
    const e = eTop - deltaFrac * (eTop - eMin);
    const { period } = computeActionIntegral(e, baseState, 200);
    if (period !== null && Number.isFinite(period) && period < 60) {
      points.push({ deltaE: Math.max(1e-4, eTop - e), period });
    }
  }
  return points;
}

/**
 * Simulate an ensemble crossing the Duffing separatrix as a(t) sweeps all the way
 * from a0 = +1 (single well) down to aEnd = -1.3 (deep double well).
 * Uses a deterministic non-symmetric initial phase offset so finite-phase capture
 * sensitivity produces realistic asymmetric left/right counts instead of exact 50/50 symmetry.
 */
export function simulateAdiabaticCapture(
  rampRate: number,
  initialEnergy: number,
  count = 16,
  phaseOffset = 0.27
): {
  members: AdiabaticEnsembleMember[];
  leftCount: number;
  rightCount: number;
  pendingCount: number;
  finalA: number;
  duration: number;
} {
  const safeRate = Math.max(0.005, Math.min(0.4, rampRate));
  const a0 = 1.0;
  const aEnd = -1.3;
  // Always complete the sweep past the pitchfork bifurcation into the deep double well
  const sweepSpeed = safeRate * 1.4;
  const totalTime = (a0 - aEnd) / sweepSpeed;
  // Cap total integration steps cleanly while adjusting dt slightly for very slow ramps
  const targetSteps = Math.min(6000, Math.max(600, Math.round(totalTime / 0.04)));
  const dt = totalTime / targetSteps;
  const recordStride = Math.max(1, Math.floor(targetSteps / 140));

  const members: AdiabaticEnsembleMember[] = [];
  let leftCount = 0;
  let rightCount = 0;
  let pendingCount = 0;

  for (let idx = 0; idx < count; idx++) {
    // Non-uniform offset breaks exact (q, p) <-> (-q, -p) inversion symmetry
    const phase = phaseOffset + (2 * Math.PI * idx) / count + 0.08 * Math.sin(idx * 1.7);
    const radius = Math.sqrt(Math.max(0.2, 2 * initialEnergy));
    let q = radius * Math.cos(phase);
    let p = radius * Math.sin(phase);
    const history: PhasePoint[] = [{ q, p, t: 0 }];

    for (let s = 0; s < targetSteps; s++) {
      const t = s * dt;
      const a = a0 - sweepSpeed * t;
      const pHalf = p + 0.5 * dt * -(q * q * q + a * q);
      q = q + dt * pHalf;
      const aNext = a0 - sweepSpeed * (t + dt);
      p = pHalf + 0.5 * dt * -(q * q * q + aNext * q);

      if ((s % recordStride === 0 || s === targetSteps - 1) && Number.isFinite(q) && Number.isFinite(p)) {
        history.push({ q, p, t: t + dt });
      }
    }

    const finalA = a0 - sweepSpeed * totalTime;
    const isWellFormed = finalA < -0.05;
    // Check if the particle settled inside the left or right well (below the saddle energy 0)
    const finalEnergy = 0.5 * p * p + 0.25 * q * q * q * q + 0.5 * finalA * q * q;
    let outcome: 'left' | 'right' | 'pending';
    if (!isWellFormed || finalEnergy >= 0) {
      outcome = 'pending';
      pendingCount++;
    } else if (q < 0) {
      outcome = 'left';
      leftCount++;
    } else {
      outcome = 'right';
      rightCount++;
    }

    members.push({
      id: idx,
      q,
      p,
      initialPhase: phase,
      outcome,
      history,
    });
  }

  return {
    members,
    leftCount,
    rightCount,
    pendingCount,
    finalA: a0 - sweepSpeed * totalTime,
    duration: totalTime,
  };
}

/**
 * Piecewise-smooth Amontons-Coulomb rolling-with-slip simulator on an inclined plane.
 * Switching surface: s = v_rel = v_cm - R*omega = 0.
 * Equations (m=1, g=1 normalized):
 *   dv/dt = sin(theta) + f
 *   d(R*omega)/dt = -f / chi   where chi = I / (m R^2)
 *   During stick (v_rel = 0): required static friction f_s = -(chi / (1 + chi)) * sin(theta).
 *   Pure rolling persists iff |f_s| <= mu_s * cos(theta).
 */
export function simulateRollingWithSlip(
  friction: FrictionState,
  duration = 10,
  dt = 0.015
): FrictionSample[] {
  const g = 9.81;
  const chi = Math.max(0.1, friction.inertiaFactor);
  const theta = friction.inclineAngle;
  const sinT = Math.sin(theta);
  const cosT = Math.max(0.01, Math.cos(theta));
  const muS = Math.max(0, friction.muStatic);
  const muK = Math.max(0, Math.min(muS, friction.muKinetic));

  let x = 0;
  let v = friction.v0;
  let w = friction.rOmega0; // R * omega
  const steps = Math.max(10, Math.floor(duration / dt));
  const samples: FrictionSample[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    const vRel = v - w;
    const fReq = -(chi / (1 + chi)) * g * sinT;
    const maxStatic = muS * g * cosT;
    const kineticMag = muK * g * cosT;

    let regime: 'slip+' | 'slip-' | 'stick';
    let f: number;

    if (Math.abs(vRel) <= 0.015 && Math.abs(fReq) <= maxStatic) {
      regime = 'stick';
      f = fReq;
      w = v;
    } else if (Math.abs(vRel) <= 0.015) {
      // Breakaway from static cone
      regime = sinT >= 0 ? 'slip+' : 'slip-';
      f = sinT >= 0 ? -kineticMag : kineticMag;
    } else {
      regime = vRel > 0 ? 'slip+' : 'slip-';
      f = vRel > 0 ? -kineticMag : kineticMag;
    }

    // Total mechanical energy per unit mass (kinetic + rotational, referenced to x=0)
    const energy = 0.5 * v * v + 0.5 * chi * w * w - g * sinT * x;

    samples.push({ t, x, v, rOmega: w, vRel, energy, regime, frictionForce: f });

    // Integrate step
    const prevVRel = v - w;
    const aCm = g * sinT + f;
    const aRot = -f / chi;
    v += aCm * dt;
    w += aRot * dt;
    x += v * dt;

    // Exact crossing snap to switching surface s = v_rel = 0 if sign flips and static cone holds
    const newVRel = v - w;
    if (prevVRel * newVRel < 0 && Math.abs(fReq) <= maxStatic) {
      const vRoll = (v + chi * w) / (1 + chi);
      v = vRoll;
      w = vRoll;
    }
  }

  return samples;
}

export function computeEnergyResidual(points: PhasePoint[], state: PhaseSpaceState): number {
  if (points.length < 2) return 0;
  const e0 = evalHamiltonian(points[0].q, points[0].p, state);
  let maxDrift = 0;
  for (let i = 1; i < points.length; i++) {
    const d = Math.abs(evalHamiltonian(points[i].q, points[i].p, state) - e0);
    if (d > maxDrift) maxDrift = d;
  }
  return maxDrift;
}
