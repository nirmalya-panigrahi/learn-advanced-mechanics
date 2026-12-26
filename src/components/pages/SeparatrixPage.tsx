import { useMemo } from 'react';
import {
  computeActionIntegral,
  computePeriodDivergence,
} from '../../physics/integrators';
import {
  evalGamma,
  evalHamiltonian,
  evalPotential,
  getLocalWellMinimum,
  getSeparatrixEnergy,
  momentumFromEnergy,
} from '../../physics/potentials';
import { OverlayState, PhaseSpaceState, PotentialPreset } from '../../types/phaseSpace';
import { OLYMPIAD_PROBLEMS } from '../../data/olympiadProblems';
import { MathText } from '../MathText';
import { OlympiadSection } from '../OlympiadSection';
import { PhaseCanvas } from '../PhaseCanvas';
import { PotentialCurveChart } from '../PotentialCurveChart';
import { SharedToolbar } from '../SharedToolbar';
import { SliderField } from '../SliderField';

interface SeparatrixPageProps {
  state: PhaseSpaceState;
  onUpdate: (patch: Partial<PhaseSpaceState>) => void;
  onSelectPotential: (preset: PotentialPreset) => void;
  onToggleOverlay: (key: keyof OverlayState) => void;
  onSeedClick: (q: number, p: number) => void;
}

export function SeparatrixPage({
  state,
  onUpdate,
  onSelectPotential,
  onToggleOverlay,
  onSeedClick,
}: SeparatrixPageProps) {
  const energy = evalHamiltonian(state.q, state.p, state);
  const eSep = getSeparatrixEnergy(state);
  const gamma = evalGamma(state.p, state);

  const regime = useMemo(() => {
    if (eSep === null) return 'Running (No Barrier)';
    const diff = energy - eSep;
    if (Math.abs(diff) < 0.04) return 'Near Separatrix';
    return diff < 0 ? 'Bound Libration' : 'Unbound Rotation / Escape';
  }, [energy, eSep]);

  const divergenceData = useMemo(() => computePeriodDivergence(state), [state]);
  const currentLoop = useMemo(() => computeActionIntegral(energy, { ...state, damping: 0 }, 160), [energy, state]);

  const periodChart = useMemo(() => {
    if (divergenceData.length < 2) return null;
    const w = 420;
    const h = 160;
    const padL = 42;
    const padR = 14;
    const padT = 16;
    const padB = 28;
    const xVals = divergenceData.map((d) => Math.log10(d.deltaE));
    const xMin = Math.min(...xVals);
    const xMax = Math.max(...xVals);
    const yMin = 0;
    const yMax = Math.max(...divergenceData.map((d) => d.period), 8) * 1.08;
    const sx = (x: number) => padL + ((x - xMin) / Math.max(0.1, xMax - xMin)) * (w - padL - padR);
    const sy = (y: number) => padT + (1 - (y - yMin) / (yMax - yMin)) * (h - padT - padB);
    const pathD = divergenceData
      .map((d, i) => `${i === 0 ? 'M' : 'L'} ${sx(Math.log10(d.deltaE)).toFixed(1)} ${sy(d.period).toFixed(1)}`)
      .join(' ');
    return { w, h, padL, padR, padT, padB, pathD, yMax };
  }, [divergenceData]);

  return (
    <div className="space-y-8 pb-16">
      <section className="space-y-2 pt-4">
        <p className="text-xs font-medium text-[#52605C]">03 · Separatrices & Topology</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#141918] sm:text-4xl">
          Homoclinic loops, rotation, and period divergence
        </h1>
        <p className="max-w-3xl text-[15px] leading-relaxed text-[#43504C]">
          A separatrix is the critical energy contour passing through a saddle point. It splits
          phase space into topologically distinct motion classes: closed <strong>libration</strong>{' '}
          inside the well and unbounded <strong>rotation</strong> or hyperbolic escape outside.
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
            height={440}
            highlightSeparatrix
            onSeedClick={onSeedClick}
            ariaLabel="Interactive separatrix topology canvas"
          />
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#DCE2DC] bg-white p-4 sm:grid-cols-4">
            <div>
              <p className="text-xs text-[#52605C]">Topology</p>
              <p className="mt-0.5 text-sm font-semibold text-[#141918]">{regime}</p>
            </div>
            <div>
              <p className="text-xs text-[#52605C]">Seed Energy E</p>
              <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#1D4ED8]">
                {energy.toFixed(3)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#52605C]">Threshold Eₛ</p>
              <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#C2410C]">
                {eSep !== null ? eSep.toFixed(3) : 'None'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#52605C]">
                {currentLoop.isRotation ? 'Rotation Period' : 'Period T(E)'}
              </p>
              <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#0F766E]">
                {currentLoop.period ? `${currentLoop.period.toFixed(2)} s` : '∞ / open'}
              </p>
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <div className="space-y-4 rounded-lg border border-[#DCE2DC] bg-white p-5">
            <h2 className="font-display text-lg font-semibold text-[#141918]">Topology Controls</h2>

            <SliderField
              id="sep-p"
              label="Initial momentum"
              symbolTex="p_0"
              value={state.p}
              min={-3.0}
              max={3.0}
              step={0.04}
              onChange={(p) => onUpdate({ p })}
            />
            <SliderField
              id="sep-barrier"
              label="Barrier height"
              symbolTex="k"
              value={state.barrier}
              min={0.3}
              max={2.4}
              step={0.05}
              onChange={(barrier) => onUpdate({ barrier })}
            />

            {state.relativistic && (
              <div className="space-y-3 border-t border-[#E6EAE6] pt-3">
                <SliderField
                  id="sep-c"
                  label="Light speed scale"
                  symbolTex="c"
                  value={state.cScale}
                  min={1.0}
                  max={6.0}
                  step={0.1}
                  onChange={(cScale) => onUpdate({ cScale })}
                />
                <p className="text-xs text-[#52605C]">
                  Lorentz factor at seed:{' '}
                  <span className="font-mono tabular-nums text-[#C2410C]">
                    γ = {gamma.toFixed(3)}
                  </span>
                </p>
              </div>
            )}

            <button
              type="button"
              disabled={eSep === null}
              onClick={() => {
                const qMin = getLocalWellMinimum(state);
                if (qMin === null || eSep === null) return;
                const vMin = evalPotential(qMin, state);
                const gap = eSep - vMin;
                if (gap <= 1e-5) return;
                const eTarget = eSep - 0.08 * gap;
                const pTarget = momentumFromEnergy(qMin, eTarget, state);
                if (pTarget !== null) {
                  onUpdate({ q: qMin, p: Math.max(0.01, pTarget) });
                }
              }}
              className="min-h-[40px] w-full rounded-md border border-[#C2410C]/40 bg-[#FFF7ED] px-3 py-2 text-xs font-medium text-[#C2410C] cursor-pointer hover:bg-[#FFEDD5] transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
            >
              Seed just below separatrix
            </button>
          </div>

          <PotentialCurveChart state={{ ...state, damping: 0 }} />

          {periodChart && (
            <div className="rounded-lg border border-[#DCE2DC] bg-white p-3">
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-medium text-[#313D39]">Period Divergence near Eₛ</span>
                <span className="font-mono text-[#C2410C]">T → ∞</span>
              </div>
              <svg viewBox={`0 0 ${periodChart.w} ${periodChart.h}`} className="h-auto w-full" role="img" aria-label="Logarithmic divergence of oscillation period near the separatrix">
                <rect
                  x={periodChart.padL}
                  y={periodChart.padT}
                  width={periodChart.w - periodChart.padL - periodChart.padR}
                  height={periodChart.h - periodChart.padT - periodChart.padB}
                  fill="#FAFBFA"
                  stroke="#E4E9E4"
                />
                <path d={periodChart.pathD} fill="none" stroke="#C2410C" strokeWidth="2.2" />
                <text x={periodChart.padL - 5} y={periodChart.padT + 9} textAnchor="end" fontSize="9" fill="#52605C" fontFamily="IBM Plex Mono, monospace">
                  {periodChart.yMax.toFixed(0)}s
                </text>
                <text x={periodChart.padL} y={periodChart.h - 8} textAnchor="start" fontSize="9" fill="#C2410C" fontFamily="IBM Plex Mono, monospace">
                  ← closer to Eₛ
                </text>
                <text x={periodChart.w - periodChart.padR} y={periodChart.h - 8} textAnchor="end" fontSize="9" fill="#52605C" fontFamily="IBM Plex Mono, monospace">
                  log₁₀|Eₛ − E| →
                </text>
              </svg>
            </div>
          )}
        </aside>
      </section>

      <section className="grid grid-cols-1 gap-8 border-t border-[#DDE2DD] pt-8 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#141918]">
            Homoclinic vs. heteroclinic connections
          </h2>
          <p className="text-sm leading-relaxed text-[#43504C]">
            In the <strong>Duffing double-well</strong>, the unstable and stable branches leave and
            return to the <em>same</em> saddle at <MathText tex="(0,0)" />, creating a figure-eight{' '}
            <strong>homoclinic orbit</strong>. In the <strong>pendulum</strong>, each separatrix
            links two <em>distinct</em> saddles at <MathText tex="-\pi" /> and <MathText tex="+\pi" />{' '}
            — a <strong>heteroclinic orbit</strong> on the phase cylinder.
          </p>
          <div className="rounded-lg border border-[#DCE2DC] bg-white px-4 py-3 text-sm">
            <MathText
              display
              tex="T_{\text{pend}} \sim \frac{2}{\lambda}\ln\!\left(\frac{C}{|E_s - E|}\right) \quad\text{vs.}\quad T_{\text{Duffing, 1-well}} \sim \frac{1}{\lambda}\ln\!\left(\frac{C}{|E_s - E|}\right)"
            />
          </div>
          <p className="text-sm leading-relaxed text-[#43504C]">
            Each pass by a saddle contributes <MathText tex="\frac{1}{\lambda}\ln|E_s - E|^{-1}" />{' '}
            (half approaching, half departing). A librating pendulum grazes <em>two</em> saddles
            per period (<MathText tex="2/\lambda" />), while a single inner Duffing well grazes
            the origin saddle <em>once</em> per period (<MathText tex="1/\lambda" />).
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#141918]">
            Relativistic & centrifugal distortion
          </h2>
          <p className="text-sm leading-relaxed text-[#43504C]">
            Toggle <strong>Relativistic γ</strong> above to replace Newtonian kinetic energy with the
            special-relativistic Hamiltonian:
          </p>
          <div className="rounded-lg border border-[#DCE2DC] bg-white px-4 py-3 text-sm">
            <MathText
              display
              tex="H(q,p) = \sqrt{p^2 c^2 + m^2 c^4} - mc^2 + V(q), \qquad \dot{q} = \frac{p}{\gamma m}"
            />
          </div>
          <p className="text-sm leading-relaxed text-[#43504C]">
            Since <MathText tex="|\dot{q}| < c" /> saturates at large momentum, energy contours
            stretch vertically in <MathText tex="p" /> rather than curving parabolically. In the{' '}
            <strong>Centrifugal</strong> preset, the angular-momentum barrier{' '}
            <MathText tex="L^2/(2mq^2)" /> prevents capture at <MathText tex="q=0" /> and sets the
            hyperbolic escape threshold at <MathText tex="E_s = 0" />.
          </p>
        </div>
      </section>

      <OlympiadSection problems={OLYMPIAD_PROBLEMS.separatrices} />
    </div>
  );
}
