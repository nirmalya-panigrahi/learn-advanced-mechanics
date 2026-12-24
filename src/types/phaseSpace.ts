export type PageId =
  | 'hero'
  | 'foundations'
  | 'fixed-points'
  | 'separatrices'
  | 'liouville'
  | 'adiabatic'
  | 'friction'
  | 'poincare'
  | 'navier-stokes';

export type PotentialPreset = 'pendulum' | 'duffing' | 'washboard' | 'centrifugal';

export interface PhasePoint {
  q: number;
  p: number;
  t?: number;
}

export interface OverlayState {
  showContours: boolean;
  showEigendirections: boolean;
  showActionShading: boolean;
  showPoincarePlane: boolean;
  showHistory: boolean;
}

export interface FrictionState {
  muStatic: number;
  muKinetic: number;
  /** Dimensionless rotational inertia factor I / (m R^2), e.g., 0.5 solid cylinder, 0.4 solid sphere, 1.0 ring */
  inertiaFactor: number;
  /** Incline tilt angle in radians */
  inclineAngle: number;
  /** Initial CM velocity */
  v0: number;
  /** Initial angular velocity times R (R * omega_0) */
  rOmega0: number;
}

/**
 * Unified Shared Canvas State Contract.
 * Switching pages or toggling overlays never resets the underlying manifold.
 */
export interface PhaseSpaceState {
  // Coordinates & Metric
  q: number;
  p: number;
  mass: number;
  relativistic: boolean;
  /** Effective speed-of-light scale parameter c for relativistic distortions */
  cScale: number;

  // Potential & Drive
  potential: PotentialPreset;
  /** Washboard tilt / bifurcation control parameter */
  tilt: number;
  /** Duffing asymmetry / barrier height scale */
  barrier: number;
  /** Angular momentum L for centrifugal effective potential */
  angMomentum: number;
  /** External periodic forcing amplitude epsilon */
  epsilon: number;
  /** External periodic forcing frequency Omega */
  omegaDrive: number;
  /** Linear viscous damping gamma_d */
  damping: number;

  // Friction & Switching
  friction: FrictionState;

  // Overlays
  overlays: OverlayState;

  // Shared trajectory history buffer
  history: PhasePoint[];
}

export interface FixedPointInfo {
  q: number;
  p: number;
  type: 'center' | 'saddle' | 'focus-stable' | 'node-stable' | 'cusp';
  eigenvalues: [string, string];
  eigenvectors: Array<[number, number]>;
  energy: number;
  detJ: number;
  traceJ: number;
}

export interface ViewportBounds {
  qMin: number;
  qMax: number;
  pMin: number;
  pMax: number;
}

export interface FrictionSample {
  t: number;
  x: number;
  v: number;
  rOmega: number;
  vRel: number;
  energy: number;
  regime: 'slip+' | 'slip-' | 'stick';
  frictionForce: number;
}

export interface AdiabaticEnsembleMember {
  id: number;
  q: number;
  p: number;
  initialPhase: number;
  outcome: 'left' | 'right' | 'pending';
  history: PhasePoint[];
}
