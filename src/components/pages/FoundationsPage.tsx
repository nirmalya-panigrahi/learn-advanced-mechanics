import { useMemo } from 'react';
import { OLYMPIAD_PROBLEMS } from '../../data/olympiadProblems';
import { evalHamiltonian, evalPotential, evalVelocity, POTENTIAL_META } from '../../physics/potentials';
import { OverlayState, PhaseSpaceState, PotentialPreset } from '../../types/phaseSpace';
import { MathText } from '../MathText';
import { OlympiadSection } from '../OlympiadSection';
import { PhaseCanvas } from '../PhaseCanvas';
import { PotentialCurveChart } from '../PotentialCurveChart';
import { SharedToolbar } from '../SharedToolbar';
import { SliderField } from '../SliderField';

interface FoundationsPageProps {
  state: PhaseSpaceState;
  onUpdate: (patch: Partial<PhaseSpaceState>) => void;
  onSelectPotential: (preset: PotentialPreset) => void;
  onToggleOverlay: (key: keyof OverlayState) => void;
  onSeedClick: (q: number, p: number) => void;
}

export function FoundationsPage({
  state,
  onUpdate,
  onSelectPotential,
  onToggleOverlay,
  onSeedClick,
}: FoundationsPageProps) {
  const energy = evalHamiltonian(state.q, state.p, state);
  const potentialVal = evalPotential(state.q, state);
  const kineticVal = energy - potentialVal;
  const speed = evalVelocity(state.p, state);
  const slope = useMemo(() => {
    if (Math.abs(speed) < 0.04) return '∞ (vertical)';
    const f = POTENTIAL_META[state.potential] ? -(state.barrier * Math.sin(state.q)) : 0;
    return (f / speed).toFixed(2);
  }, [speed, state.barrier, state.potential, state.q]);

  return (
    <div className="space-y-8 pb-16">
      <section className="space-y-2 pt-4">
        <p className="text-xs font-medium text-[#52605C]">01 · Hamiltonian Basics</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#141918] sm:text-4xl">
          Generalized coordinates, conjugate momentum, and phase portraits
        </h1>
        <p className="max-w-3xl text-[15px] leading-relaxed text-[#43504C]">
          Before classifying saddles or separatrices, build the habit of translating any
          mechanical system from a second-order ODE <MathText tex="\ddot{q} = F(q)/m" /> into a
          first-order geometric flow in the <MathText tex="(q, p)" /> plane where every state is a
          single unique point.
        </p>
      </section>

      <SharedToolbar
        state={state}
        onSelectPotential={onSelectPotential}
        onToggleOverlay={onToggleOverlay}
        onToggleRelativistic={() => onUpdate({ relativistic: !state.relativistic })}
      />

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          <PhaseCanvas
            state={{ ...state, damping: 0 }}
            height={420}
            onSeedClick={onSeedClick}
            ariaLabel="Interactive Hamiltonian basics phase portrait"
          />
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#DCE2DC] bg-white p-4 sm:grid-cols-4">
            <div>
              <p className="text-xs text-[#52605C]">Kinetic T(p)</p>
              <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#1D4ED8]">
                {kineticVal.toFixed(3)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#52605C]">Potential V(q)</p>
              <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#0F766E]">
                {potentialVal.toFixed(3)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#52605C]">Total H(q, p)</p>
              <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#141918]">
                {energy.toFixed(3)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#52605C]">Slope dp/dq</p>
              <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#C2410C]">
                {slope}
              </p>
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <div className="space-y-4 rounded-lg border border-[#DCE2DC] bg-white p-5">
            <h2 className="font-display text-lg font-semibold text-[#141918]">Seed State</h2>
            <SliderField
              id="fn-q"
              label="Coordinate"
              symbolTex="q"
              value={state.q}
              min={POTENTIAL_META[state.potential].defaultBounds.qMin}
              max={POTENTIAL_META[state.potential].defaultBounds.qMax}
              step={0.05}
              onChange={(q) => onUpdate({ q })}
            />
            <SliderField
              id="fn-p"
              label="Conjugate momentum"
              symbolTex="p"
              value={state.p}
              min={-2.8}
              max={2.8}
              step={0.05}
              onChange={(p) => onUpdate({ p })}
            />
            <SliderField
              id="fn-m"
              label="Mass / inertia"
              symbolTex="m"
              value={state.mass}
              min={0.4}
              max={3.0}
              step={0.05}
              onChange={(mass) => onUpdate({ mass })}
            />
            <p className="text-xs leading-relaxed text-[#52605C]">
              Drag <MathText tex="p \to 0" /> to watch the trajectory cross the horizontal axis
              vertically at a classical turning point where <MathText tex="V(q) = E" />.
            </p>
          </div>
          <PotentialCurveChart state={{ ...state, damping: 0 }} />
        </aside>
      </section>

      <section className="grid grid-cols-1 gap-8 border-t border-[#DDE2DD] pt-8 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#141918]">
            From Lagrangian to Hamilton&apos;s equations
          </h2>
          <p className="text-sm leading-relaxed text-[#43504C]">
            Start from the Lagrangian <MathText tex="L(q, \dot{q}, t) = T - V" />. Define the
            canonical momentum conjugate to <MathText tex="q" /> and eliminate velocity via the
            Legendre transform:
          </p>
          <div className="rounded-lg border border-[#DCE2DC] bg-white px-4 py-3 text-sm">
            <MathText
              display
              tex="p = \frac{\partial L}{\partial \dot{q}}, \qquad H(q,p) = p\dot{q} - L, \qquad \dot{q} = \frac{\partial H}{\partial p},\;\; \dot{p} = -\frac{\partial H}{\partial q}"
            />
          </div>
          <p className="text-sm leading-relaxed text-[#43504C]">
            In the upper half-plane (<MathText tex="p > 0" />), points always move right; in the
            lower half-plane (<MathText tex="p < 0" />), points always move left. Every closed
            orbit therefore circulates <strong>clockwise</strong>.
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#141918]">
            Three geometric rules for sketching any portrait
          </h2>
          <ul className="space-y-2 text-sm leading-relaxed text-[#43504C]">
            <li>
              <strong>1. Turning points are perpendicular:</strong> Whenever{' '}
              <MathText tex="p = 0" /> and <MathText tex="V'(q) \neq 0" />, the slope{' '}
              <MathText tex="dp/dq = -mV'(q)/p" /> is vertical.
            </li>
            <li>
              <strong>2. Forbidden zones:</strong> Regions with <MathText tex="V(q) > E" /> admit no
              real momentum <MathText tex="p = \pm\sqrt{2m(E - V)}" />.
            </li>
            <li>
              <strong>3. No self-intersections:</strong> Smooth autonomous vector fields obey
              uniqueness, so two trajectories can never cross except asymptotically at a fixed point.
            </li>
          </ul>
        </div>
      </section>

      <OlympiadSection problems={OLYMPIAD_PROBLEMS.foundations} />
    </div>
  );
}
