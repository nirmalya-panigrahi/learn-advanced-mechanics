import { useMemo } from 'react';
import {
  getFixedPoints,
  POTENTIAL_META,
} from '../../physics/potentials';
import { OverlayState, PhaseSpaceState, PotentialPreset } from '../../types/phaseSpace';
import { OLYMPIAD_PROBLEMS } from '../../data/olympiadProblems';
import { MathText } from '../MathText';
import { OlympiadSection } from '../OlympiadSection';
import { PhaseCanvas } from '../PhaseCanvas';
import { PotentialCurveChart } from '../PotentialCurveChart';
import { SharedToolbar } from '../SharedToolbar';
import { SliderField } from '../SliderField';

interface FixedPointsPageProps {
  state: PhaseSpaceState;
  onUpdate: (patch: Partial<PhaseSpaceState>) => void;
  onSelectPotential: (preset: PotentialPreset) => void;
  onToggleOverlay: (key: keyof OverlayState) => void;
  onSeedClick: (q: number, p: number) => void;
}

const TYPE_LABEL: Record<string, { label: string; color: string }> = {
  center: { label: 'Center (Neutral)', color: 'text-[#0F766E]' },
  saddle: { label: 'Saddle (Hyperbolic)', color: 'text-[#C2410C]' },
  'focus-stable': { label: 'Stable Focus', color: 'text-[#0F766E]' },
  'node-stable': { label: 'Stable Node', color: 'text-[#0F766E]' },
  cusp: { label: 'Non-hyperbolic Cusp', color: 'text-[#B45309]' },
};

export function FixedPointsPage({
  state,
  onUpdate,
  onSelectPotential,
  onToggleOverlay,
  onSeedClick,
}: FixedPointsPageProps) {
  const fixedPoints = useMemo(() => getFixedPoints(state), [state]);
  const primaryPoints = useMemo(() => fixedPoints.slice(0, 4), [fixedPoints]);
  const nearestFp = useMemo(() => {
    if (fixedPoints.length === 0) return null;
    return fixedPoints.reduce((best, fp) =>
      Math.hypot(fp.q - state.q, fp.p - state.p) < Math.hypot(best.q - state.q, best.p - state.p)
        ? fp
        : best
    );
  }, [fixedPoints, state.q, state.p]);

  const isBifurcated = state.potential === 'washboard' && Math.abs(state.tilt) > state.barrier;

  return (
    <div className="space-y-8 pb-16">
      {/* Page Title */}
      <section className="space-y-2 pt-4">
        <p className="text-xs font-medium text-[#52605C]">02 · Fixed Points & Linearization</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#141918] sm:text-4xl">
          Equilibria, Jacobian flow, and bifurcation breakdown
        </h1>
        <p className="max-w-3xl text-[15px] leading-relaxed text-[#43504C]">
          Around an equilibrium <MathText tex="(q^*, 0)" />, Taylor-expanding Hamilton&apos;s equations
          gives a local linear matrix <MathText tex="\mathbf{J}" />. Its determinant and trace determine
          whether nearby orbits spiral, oscillate, or split along saddle manifolds—until a cusp
          destroys hyperbolicity altogether.
        </p>
      </section>

      <SharedToolbar
        state={state}
        onSelectPotential={onSelectPotential}
        onToggleOverlay={onToggleOverlay}
        onToggleRelativistic={() => onUpdate({ relativistic: !state.relativistic })}
      />

      {/* Interactive Split Stage */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          <PhaseCanvas
            state={state}
            height={440}
            showLinearizationAround={nearestFp ? { q: nearestFp.q, p: nearestFp.p } : null}
            onSeedClick={onSeedClick}
            ariaLabel="Interactive phase space portrait showing equilibria and Jacobian eigenvectors"
          />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#52605C]">
            <span>● Teal circle: center / stable equilibrium</span>
            <span>◆ Vermilion diamond: saddle point</span>
            <span>■ Amber square: cusp bifurcation</span>
            <span className="text-[#0F766E]">Stable vector Eˢ</span>
            <span className="text-[#C2410C]">Unstable vector Eᵘ</span>
          </div>
        </div>

        <aside className="flex flex-col gap-5 lg:col-span-4">
          <div className="space-y-4 rounded-lg border border-[#DCE2DC] bg-white p-5">
            <h2 className="font-display text-lg font-semibold text-[#141918]">Parameters</h2>

            <SliderField
              id="fp-barrier"
              label="Potential scale"
              symbolTex="k"
              value={state.barrier}
              min={0.3}
              max={2.4}
              step={0.05}
              onChange={(barrier) => onUpdate({ barrier })}
            />
            <SliderField
              id="fp-mass"
              label="Mass / inertia"
              symbolTex="m"
              value={state.mass}
              min={0.4}
              max={3.0}
              step={0.05}
              onChange={(mass) => onUpdate({ mass })}
            />
            <SliderField
              id="fp-damping"
              label="Linear damping"
              symbolTex="\gamma_d"
              value={state.damping}
              min={0}
              max={1.0}
              step={0.02}
              onChange={(damping) => onUpdate({ damping })}
            />

            {state.potential === 'washboard' && (
              <SliderField
                id="fp-tilt"
                label="Tilt parameter"
                symbolTex="\tau"
                value={state.tilt}
                min={-1.5}
                max={1.5}
                step={0.02}
                onChange={(tilt) => onUpdate({ tilt })}
              />
            )}

            {state.potential === 'centrifugal' && (
              <SliderField
                id="fp-ang"
                label="Angular momentum"
                symbolTex="L"
                value={state.angMomentum}
                min={0.7}
                max={2.4}
                step={0.05}
                onChange={(angMomentum) => onUpdate({ angMomentum })}
              />
            )}

            {state.relativistic && (
              <SliderField
                id="fp-c"
                label="Relativistic scale"
                symbolTex="c"
                value={state.cScale}
                min={1.0}
                max={6.0}
                step={0.1}
                onChange={(cScale) => onUpdate({ cScale })}
              />
            )}
          </div>

          <PotentialCurveChart state={state} />
        </aside>
      </section>

      {/* Equilibria Readout Table (responsive cards on mobile, table on desktop) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-[#141918]">
            Classified equilibria for <MathText tex={POTENTIAL_META[state.potential].formulaTex} />
          </h2>
          {isBifurcated && (
            <span className="text-xs font-medium text-[#B45309]">
              No real equilibria exist because |τ| &gt; k (saddle-node annihilation).
            </span>
          )}
        </div>

        {primaryPoints.length === 0 ? (
          <div className="rounded-lg border border-[#DCE2DC] bg-white p-6 text-sm text-[#43504C]">
            All equilibria have collided and annihilated. Lower <MathText tex="|\tau|" /> below{' '}
            <MathText tex="k = " />
            <span className="font-mono tabular-nums">{state.barrier.toFixed(2)}</span> to observe
            the saddle-node pair re-emerge from the cusp point.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#DCE2DC] bg-white">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E6E1] text-xs font-medium text-[#52605C]">
                  <th className="px-4 py-3">Position (q*, 0)</th>
                  <th className="px-4 py-3">Classification</th>
                  <th className="px-4 py-3">det(J)</th>
                  <th className="px-4 py-3">tr(J)</th>
                  <th className="px-4 py-3">Eigenvalues λ₁, λ₂</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1EE]">
                {primaryPoints.map((fp, idx) => {
                  const meta = TYPE_LABEL[fp.type];
                  return (
                    <tr key={`${fp.q}-${idx}`} className="hover:bg-[#FAFBFA]">
                      <td className="px-4 py-3 font-mono tabular-nums text-[#141918]">
                        ({fp.q.toFixed(2)}, 0.00)
                      </td>
                      <td className={`px-4 py-3 font-medium ${meta.color}`}>{meta.label}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[#313D39]">
                        {fp.detJ.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[#313D39]">
                        {fp.traceJ.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[#313D39]">
                        {fp.eigenvalues[0]}, {fp.eigenvalues[1]}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Deep Math Explanation */}
      <section className="grid grid-cols-1 gap-8 border-t border-[#DDE2DD] pt-8 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#141918]">
            Local Jacobian & eigenvalue criterion
          </h2>
          <p className="text-sm leading-relaxed text-[#43504C]">
            Write the phase velocity field as <MathText tex="\dot{\mathbf{z}} = \mathbf{F}(\mathbf{z})" />{' '}
            with <MathText tex="\mathbf{z} = (q, p)^T" />. Perturbing around a fixed point where{' '}
            <MathText tex="V'(q^*) = 0" /> and <MathText tex="p^* = 0" /> gives:
          </p>
          <div className="rounded-lg border border-[#DCE2DC] bg-white px-4 py-3 text-sm">
            <MathText
              display
              tex="\mathbf{J}(q^*,0) = \begin{pmatrix} 0 & \dfrac{1}{m} \\ -V''(q^*) & -\dfrac{\gamma_d}{m} \end{pmatrix}, \qquad \lambda_{\pm} = \frac{-\gamma_d \pm \sqrt{\gamma_d^2 - 4m V''(q^*)}}{2m}"
            />
          </div>
          <p className="text-sm leading-relaxed text-[#43504C]">
            For undamped systems (<MathText tex="\gamma_d = 0" />), <MathText tex="\mathrm{tr}(\mathbf{J}) = 0" />.
            Therefore <MathText tex="V''(q^*) > 0" /> yields purely imaginary eigenvalues (a center),
            while <MathText tex="V''(q^*) < 0" /> yields real opposite eigenvalues (a saddle with
            tangent stable manifold <MathText tex="E^s" /> and unstable manifold <MathText tex="E^u" />).
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#141918]">
            When linearization fails
          </h2>
          <p className="text-sm leading-relaxed text-[#43504C]">
            By the Hartman-Grobman theorem, the linear Jacobian faithfully predicts local topology
            only at <strong>hyperbolic</strong> fixed points (<MathText tex="\mathrm{Re}(\lambda) \neq 0" />).
            Two crucial Olympiad exceptions occur:
          </p>
          <ul className="space-y-2 text-sm leading-relaxed text-[#43504C]">
            <li>
              <strong>Undamped centers:</strong> Purely imaginary eigenvalues sit right on the
              stability boundary. Even infinitesimal damping <MathText tex="\gamma_d > 0" /> turns a
              closed center into an inward spiral focus.
            </li>
            <li>
              <strong>Saddle-node / cusp bifurcations:</strong> Switch to the <em>Washboard</em>{' '}
              preset and drag <MathText tex="\tau" /> toward <MathText tex="k" />. The local minimum
              and saddle collide where <MathText tex="V''(q^*) = 0" />, producing a zero eigenvalue
              and nonlinear drift <MathText tex="\dot{p} \propto (q-q^*)^2" />.
            </li>
          </ul>
        </div>
      </section>

      <OlympiadSection problems={OLYMPIAD_PROBLEMS['fixed-points']} />
    </div>
  );
}
