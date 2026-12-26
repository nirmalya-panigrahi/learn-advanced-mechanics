import { useEffect, useMemo, useRef, useState } from 'react';
import { computeActionIntegral, simulateAdiabaticCapture } from '../../physics/integrators';
import { evalHamiltonian } from '../../physics/potentials';
import { useCanvasSize } from '../../hooks/useCanvasSize';
import { OverlayState, PhaseSpaceState, PotentialPreset } from '../../types/phaseSpace';
import { OLYMPIAD_PROBLEMS } from '../../data/olympiadProblems';
import { MathText } from '../MathText';
import { OlympiadSection } from '../OlympiadSection';
import { PhaseCanvas } from '../PhaseCanvas';
import { SharedToolbar } from '../SharedToolbar';
import { SliderField } from '../SliderField';

interface AdiabaticPageProps {
  state: PhaseSpaceState;
  onUpdate: (patch: Partial<PhaseSpaceState>) => void;
  onSelectPotential: (preset: PotentialPreset) => void;
  onToggleOverlay: (key: keyof OverlayState) => void;
  onSeedClick: (q: number, p: number) => void;
}

export function AdiabaticPage({
  state,
  onUpdate,
  onSelectPotential,
  onToggleOverlay,
  onSeedClick,
}: AdiabaticPageProps) {
  const [rampRate, setRampRate] = useState(0.06);
  const [initEnergy, setInitEnergy] = useState(0.55);
  const [ensembleCount, setEnsembleCount] = useState(16);

  const energy = evalHamiltonian(state.q, state.p, state);
  const actionInfo = useMemo(
    () => computeActionIntegral(energy, { ...state, damping: 0 }, 200),
    [energy, state]
  );

  const ensemble = useMemo(
    () => simulateAdiabaticCapture(rampRate, initEnergy, ensembleCount),
    [rampRate, initEnergy, ensembleCount]
  );

  const adiabaticRatio = useMemo(() => {
    const T = actionInfo.period ?? 12;
    return rampRate * T;
  }, [rampRate, actionInfo.period]);

  // Draw the ensemble capture canvas
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(wrapperRef, 270);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width: w, height: h, dpr } = size;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    const padL = 42;
    const padR = 16;
    const padT = 16;
    const padB = 30;
    const qMin = -2.1;
    const qMax = 2.1;
    const pMin = -1.9;
    const pMax = 1.9;

    const sx = (q: number) => padL + ((q - qMin) / (qMax - qMin)) * (w - padL - padR);
    const sy = (p: number) => padT + (1 - (p - pMin) / (pMax - pMin)) * (h - padT - padB);

    // Axes
    ctx.strokeStyle = '#ECEFEB';
    ctx.lineWidth = 1;
    ctx.strokeRect(padL, padT, w - padL - padR, h - padT - padB);
    ctx.strokeStyle = '#BAC4BE';
    ctx.beginPath();
    ctx.moveTo(sx(0), padT);
    ctx.lineTo(sx(0), h - padB);
    ctx.moveTo(padL, sy(0));
    ctx.lineTo(w - padR, sy(0));
    ctx.stroke();

    // Draw final double-well separatrix hint
    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, w - padL - padR, h - padT - padB);
    ctx.clip();

    ctx.strokeStyle = 'rgba(194, 65, 12, 0.35)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.4;
    for (const sign of [1, -1]) {
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= 180; i++) {
        const q = qMin + (i / 180) * (qMax - qMin);
        const p2 = 1.3 * q * q - 0.5 * q * q * q * q;
        if (p2 < 0) {
          started = false;
          continue;
        }
        const cx = sx(q);
        const cy = sy(sign * Math.sqrt(p2));
        if (!started) {
          ctx.moveTo(cx, cy);
          started = true;
        } else ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Draw ensemble trajectories colored by captured well
    for (const m of ensemble.members) {
      const color = m.outcome === 'left' ? 'rgba(29, 78, 216, 0.45)' : 'rgba(15, 118, 110, 0.45)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      m.history.forEach((pt, idx) => {
        const cx = sx(pt.q);
        const cy = sy(pt.p);
        if (idx === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.stroke();

      // Final point
      ctx.beginPath();
      ctx.arc(sx(m.q), sy(m.p), 3.6, 0, Math.PI * 2);
      ctx.fillStyle = m.outcome === 'left' ? '#1D4ED8' : '#0F766E';
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = '#52605C';
    ctx.font = '400 10.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('q (captured into left q < 0 or right q > 0 well)', padL + (w - padL - padR) / 2, h - 8);
  }, [size, ensemble]);

  return (
    <div className="space-y-8 pb-16">
      <section className="space-y-2 pt-4">
        <p className="text-xs font-medium text-[#52605C]">05 · Adiabatic Invariants & Crossing</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#141918] sm:text-4xl">
          Action area conservation and separatrix capture
        </h1>
        <p className="max-w-3xl text-[15px] leading-relaxed text-[#43504C]">
          When a system&apos;s parameter changes slowly compared to its oscillation period, the
          enclosed phase-space area <MathText tex="I = \frac{1}{2\pi}\oint p\,dq" /> stays nearly
          constant. Approaching a separatrix forces <MathText tex="T \to \infty" />, breaking
          adiabaticity and turning well selection ultra-sensitive to initial phase.
        </p>
      </section>

      <SharedToolbar
        state={state}
        onSelectPotential={onSelectPotential}
        onToggleOverlay={onToggleOverlay}
        onToggleRelativistic={() => onUpdate({ relativistic: !state.relativistic })}
      />

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <PhaseCanvas
            state={{
              ...state,
              damping: 0,
              overlays: { ...state.overlays, showActionShading: true },
            }}
            height={360}
            onSeedClick={onSeedClick}
            ariaLabel="Action integral shaded phase-space loop"
          />

          <div className="space-y-2 rounded-lg border border-[#DCE2DC] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#141918]">
                Separatrix Crossing Ensemble (a: +1.0 → {ensemble.finalA.toFixed(2)}, T = {ensemble.duration.toFixed(1)}s)
              </span>
              <span className="font-mono tabular-nums text-[#52605C]">
                <span className="text-[#1D4ED8]">Left: {ensemble.leftCount}</span>
                {' · '}
                <span className="text-[#0F766E]">Right: {ensemble.rightCount}</span>
                {ensemble.pendingCount > 0 && (
                  <>
                    {' · '}
                    <span className="text-[#B45309]">Above Eₛ: {ensemble.pendingCount}</span>
                  </>
                )}
              </span>
            </div>
            <div ref={wrapperRef} className="h-[270px] w-full overflow-hidden rounded border border-[#E6EAE6]">
              <canvas
                ref={canvasRef}
                role="img"
                aria-label="Ensemble of trajectories splitting into left and right wells during adiabatic separatrix crossing"
                className="block h-full w-full"
              />
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <div className="space-y-4 rounded-lg border border-[#DCE2DC] bg-white p-5">
            <h2 className="font-display text-lg font-semibold text-[#141918]">Action Readout</h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded bg-[#F6F7F5] p-3">
                <p className="text-[#52605C]">Action I</p>
                <p className="mt-1 font-mono text-base font-medium tabular-nums text-[#0F766E]">
                  {actionInfo.action > 0 ? actionInfo.action.toFixed(3) : 'Unbound'}
                </p>
              </div>
              <div className="rounded bg-[#F6F7F5] p-3">
                <p className="text-[#52605C]">Loop Area 2πI</p>
                <p className="mt-1 font-mono text-base font-medium tabular-nums text-[#1D4ED8]">
                  {actionInfo.action > 0 ? (2 * Math.PI * actionInfo.action).toFixed(3) : '—'}
                </p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[#52605C]">
              Adiabatic criterion <MathText tex="\dot{\lambda} T / \lambda" />:{' '}
              <span className={`font-mono tabular-nums ${adiabaticRatio < 0.4 ? 'text-[#0F766E]' : 'text-[#C2410C]'}`}>
                {adiabaticRatio.toFixed(2)} {adiabaticRatio < 0.4 ? '(slow)' : '(breaks down)'}
              </span>
            </p>
          </div>

          <div className="space-y-4 rounded-lg border border-[#DCE2DC] bg-white p-5">
            <h2 className="font-display text-lg font-semibold text-[#141918]">Sweep Controls</h2>
            <SliderField
              id="ad-ramp"
              label="Parameter ramp rate"
              symbolTex="\varepsilon_{\text{ramp}}"
              value={rampRate}
              min={0.01}
              max={0.25}
              step={0.01}
              onChange={setRampRate}
            />
            <SliderField
              id="ad-energy"
              label="Initial energy"
              symbolTex="E_0"
              value={initEnergy}
              min={0.25}
              max={1.4}
              step={0.05}
              onChange={setInitEnergy}
            />
            <SliderField
              id="ad-count"
              label="Ensemble ring size"
              symbolTex="N"
              value={ensembleCount}
              min={6}
              max={30}
              step={2}
              decimals={0}
              onChange={setEnsembleCount}
            />
          </div>
        </aside>
      </section>

      <section className="grid grid-cols-1 gap-8 border-t border-[#DDE2DD] pt-8 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#141918]">
            Action-angle invariance
          </h2>
          <p className="text-sm leading-relaxed text-[#43504C]">
            For any slowly modulated 1-DOF bound oscillator with parameter{' '}
            <MathText tex="\alpha(\epsilon t)" />, Hamilton&apos;s equations imply that the action
            integral is conserved to all algebraic orders in <MathText tex="\epsilon" />:
          </p>
          <div className="rounded-lg border border-[#DCE2DC] bg-white px-4 py-3 text-sm">
            <MathText
              display
              tex="I = \frac{1}{2\pi}\oint p\,dq = \frac{E}{\omega} \;\text{(for SHM)}, \qquad \frac{\Delta I}{I} \sim e^{-c/\epsilon}"
            />
          </div>
          <p className="text-sm leading-relaxed text-[#43504C]">
            Geometrically, the shaded area in the phase portrait remains rigid even as the shape of
            the energy contour stretches or compresses under slow changes in barrier height or mass.
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#141918]">
            Deterministic vs. probabilistic capture
          </h2>
          <p className="text-sm leading-relaxed text-[#43504C]">
            When a double-well barrier rises slowly beneath a single-well orbit, the phase area
            inside the emerging separatrix grows at rates <MathText tex="\dot{A}_L" /> and{' '}
            <MathText tex="\dot{A}_R" />. Although the dynamics are strictly deterministic, the
            finite transit time near the saddle scrambles the phase angle{' '}
            <MathText tex="\theta" />, giving an effective capture probability:
          </p>
          <div className="rounded-lg border border-[#DCE2DC] bg-white px-4 py-3 text-sm">
            <MathText
              display
              tex="P_{\text{left}} = \frac{\dot{A}_L}{\dot{A}_L + \dot{A}_R}, \qquad \dot{\alpha}\,T(E) \not\ll \alpha \;\text{ as }\; E \to E_s"
            />
          </div>
        </div>
      </section>

      <OlympiadSection problems={OLYMPIAD_PROBLEMS.adiabatic} />
    </div>
  );
}
