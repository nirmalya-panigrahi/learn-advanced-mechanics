import { useCallback, useEffect, useState } from 'react';
import {
  FrictionState,
  OverlayState,
  PhasePoint,
  PhaseSpaceState,
  PotentialPreset,
} from '../types/phaseSpace';
import { clampFinite } from '../physics/potentials';

export const DEFAULT_PHASE_STATE: PhaseSpaceState = {
  q: 1.35,
  p: 0.65,
  mass: 1.0,
  relativistic: false,
  cScale: 2.2,
  potential: 'pendulum',
  tilt: 0.35,
  barrier: 1.0,
  angMomentum: 1.4,
  epsilon: 0.32,
  omegaDrive: 1.15,
  damping: 0.0,
  friction: {
    muStatic: 0.38,
    muKinetic: 0.28,
    inertiaFactor: 0.5,
    inclineAngle: 0.32,
    v0: 2.8,
    rOmega0: -0.6,
  },
  overlays: {
    showContours: true,
    showEigendirections: true,
    showActionShading: true,
    showPoincarePlane: false,
    showHistory: true,
  },
  history: [],
};

const STORAGE_KEY = 'phaselab_shared_state_v1';

function loadInitialState(): PhaseSpaceState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PHASE_STATE;
    const parsed = JSON.parse(raw) as Partial<PhaseSpaceState>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_PHASE_STATE;
    const validPotentials: PotentialPreset[] = ['pendulum', 'duffing', 'washboard', 'centrifugal'];
    const potential = validPotentials.includes(parsed.potential as PotentialPreset)
      ? (parsed.potential as PotentialPreset)
      : DEFAULT_PHASE_STATE.potential;
    return {
      ...DEFAULT_PHASE_STATE,
      ...parsed,
      potential,
      q: clampFinite(parsed.q ?? DEFAULT_PHASE_STATE.q, DEFAULT_PHASE_STATE.q, -10, 10),
      p: clampFinite(parsed.p ?? DEFAULT_PHASE_STATE.p, DEFAULT_PHASE_STATE.p, -10, 10),
      mass: clampFinite(parsed.mass ?? DEFAULT_PHASE_STATE.mass, DEFAULT_PHASE_STATE.mass, 0.25, 5),
      cScale: clampFinite(parsed.cScale ?? DEFAULT_PHASE_STATE.cScale, DEFAULT_PHASE_STATE.cScale, 0.9, 8),
      barrier: clampFinite(parsed.barrier ?? DEFAULT_PHASE_STATE.barrier, DEFAULT_PHASE_STATE.barrier, 0.2, 3),
      tilt: clampFinite(parsed.tilt ?? DEFAULT_PHASE_STATE.tilt, DEFAULT_PHASE_STATE.tilt, -1.6, 1.6),
      angMomentum: clampFinite(parsed.angMomentum ?? DEFAULT_PHASE_STATE.angMomentum, DEFAULT_PHASE_STATE.angMomentum, 0.6, 3),
      epsilon: clampFinite(parsed.epsilon ?? DEFAULT_PHASE_STATE.epsilon, DEFAULT_PHASE_STATE.epsilon, 0, 1.6),
      omegaDrive: clampFinite(parsed.omegaDrive ?? DEFAULT_PHASE_STATE.omegaDrive, DEFAULT_PHASE_STATE.omegaDrive, 0.3, 3.5),
      damping: clampFinite(parsed.damping ?? DEFAULT_PHASE_STATE.damping, DEFAULT_PHASE_STATE.damping, 0, 1.2),
      friction: {
        ...DEFAULT_PHASE_STATE.friction,
        ...(parsed.friction ?? {}),
      },
      overlays: {
        ...DEFAULT_PHASE_STATE.overlays,
        ...(parsed.overlays ?? {}),
      },
      history: [],
    };
  } catch {
    return DEFAULT_PHASE_STATE;
  }
}

export function usePhaseSpaceState() {
  const [state, setState] = useState<PhaseSpaceState>(() => loadInitialState());

  useEffect(() => {
    try {
      const toPersist = { ...state, history: [] };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toPersist));
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }, [state]);

  const updateState = useCallback((patch: Partial<PhaseSpaceState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  const setPotential = useCallback((potential: PotentialPreset) => {
    setState((prev) => {
      const defaultSeed =
        potential === 'centrifugal'
          ? { q: 2.3, p: 0.45 }
          : potential === 'duffing'
            ? { q: 0.85, p: 0.45 }
            : { q: 1.35, p: 0.65 };
      return { ...prev, potential, ...defaultSeed, history: [] };
    });
  }, []);

  const toggleOverlay = useCallback((key: keyof OverlayState) => {
    setState((prev) => ({
      ...prev,
      overlays: { ...prev.overlays, [key]: !prev.overlays[key] },
    }));
  }, []);

  const updateFriction = useCallback((patch: Partial<FrictionState>) => {
    setState((prev) => {
      const nextMuS = clampFinite(patch.muStatic ?? prev.friction.muStatic, prev.friction.muStatic, 0, 1.2);
      const rawMuK = clampFinite(patch.muKinetic ?? prev.friction.muKinetic, prev.friction.muKinetic, 0, 1.2);
      const nextMuK = Math.min(nextMuS, rawMuK);
      return {
        ...prev,
        friction: {
          ...prev.friction,
          ...patch,
          muStatic: nextMuS,
          muKinetic: nextMuK,
        },
      };
    });
  }, []);

  const setSeed = useCallback((q: number, p: number) => {
    setState((prev) => ({
      ...prev,
      q: clampFinite(q, prev.q, -12, 12),
      p: clampFinite(p, prev.p, -12, 12),
    }));
  }, []);

  const setHistory = useCallback((history: PhasePoint[]) => {
    setState((prev) => ({ ...prev, history }));
  }, []);

  const resetState = useCallback(() => {
    setState(DEFAULT_PHASE_STATE);
  }, []);

  return {
    state,
    updateState,
    setPotential,
    toggleOverlay,
    updateFriction,
    setSeed,
    setHistory,
    resetState,
  };
}
