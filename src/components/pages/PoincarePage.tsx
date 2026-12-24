import { useEffect, useMemo, useRef } from 'react';
import { computePoincareSection } from '../../physics/integrators';
import { POTENTIAL_META } from '../../physics/potentials';
import { useCanvasSize } from '../../hooks/useCanvasSize';
import { OverlayState, PhaseSpaceState, PotentialPreset } from '../../types/phaseSpace';
import { OLYMPIAD_PROBLEMS } from '../../data/olympiadProblems';
import { MathText } from '../MathText';
import { OlympiadSection } from '../OlympiadSection';
import { SharedToolbar } from '../SharedToolbar';
import { SliderField } from '../SliderField';

interface PoincarePageProps {
  state: PhaseSpaceState;
  onUpdate: (patch: Partial<PhaseSpaceState>) => void;
  onSelectPotential: (preset: PotentialPreset) => void;
  onToggleOverlay: (key: keyof OverlayState) => void;
  onSeedClick: (q: number, p: number) => void;
}

export function PoincarePage({
  state,
  onUpdate,
  onSelectPotential,
  onToggleOverlay,
  onSeedClick,
}: PoincarePageProps) {
  const effectivePotential: PotentialPreset =
    state.potential === 'centrifugal' ? 'duffing' : state.potential;

  const simState = useMemo(
    () => ({ ...state, potential: effectivePotential }),
    [state, effectivePotential]
  );

  const { section, ribbon } = useMemo(
    () => computePoincareSection(simState, simState.q, simState.p, 240, 32),
    [simState]
  );

  const secondary = useMemo(
    () => computePoincareSection(simState, -simState.q * 0.65, -simState.p * 0.55, 160, 28),
    [simState]
  );

  const divergence = -simState.damping / Math.max(0.2, simState.mass);
  const view =
    effectivePotential === 'duffing'
      ? { qMin: -2.2, qMax: 2.2, pMin: -2.0, pMax: 2.0 }
      : { qMin: -Math.PI, qMax: Math.PI, pMin: -3.2, pMax: 3.2 };

  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(wrapperRef, 440);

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

    const padL = 48;
    const padR = 18;
    const padT = 18;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const sx = (q: number) => padL + ((q - view.qMin) / (view.qMax - view.qMin)) * plotW;
    const sy = (p: number) => padT + (1 - (p - view.pMin) / (view.pMax - view.pMin)) * plotH;

    // Grid
    ctx.strokeStyle = '#ECEFEB';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i++) {
      const q = view.qMin + (i / 6) * (view.qMax - view.qMin);
      ctx.beginPath();
      ctx.moveTo(sx(q), padT);
      ctx.lineTo(sx(q), h - padB);
      ctx.stroke();
    }
    for (let j = 0; j <= 6; j++) {
      const p = view.pMin + (j / 6) * (view.pMax - view.pMin);
      ctx.beginPath();
      ctx.moveTo(padL, sy(p));
      ctx.lineTo(w - padR, sy(p));
      ctx.stroke();
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, plotW, plotH);
    ctx.clip();

    // Axes
    ctx.strokeStyle = '#BAC4BE';
    ctx.beginPath();
    ctx.moveTo(sx(0), padT);
    ctx.lineTo(sx(0), h - padB);
    ctx.moveTo(padL, sy(0));
    ctx.lineTo(w - padR, sy(0));
    ctx.stroke();

    // Optional Poincare section plane marker
    if (state.overlays.showPoincarePlane) {
      ctx.strokeStyle = '#B45309';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx(0), padT);
      ctx.lineTo(sx(0), h - padB);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Continuous short trajectory ribbon (history)
    if (state.overlays.showHistory && ribbon.length > 1) {
      ctx.strokeStyle = 'rgba(29, 78, 216, 0.16)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      let lastX = sx(ribbon[0].q);
      ctx.moveTo(lastX, sy(ribbon[0].p));
      for (let i = 1; i < ribbon.length; i++) {
        const cx = sx(ribbon[i].q);
        const cy = sy(ribbon[i].p);
        if (Math.abs(cx - lastX) > plotW * 0.5) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
        lastX = cx;
      }
      ctx.stroke();
    }

    // Secondary orbit dots (shows separate islands or global basin)
    for (const pt of secondary.section) {
      ctx.beginPath();
      ctx.arc(sx(pt.q), sy(pt.p), 2.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 118, 110, 0.65)';
      ctx.fill();
    }

    // Primary stroboscopic Poincare points
    for (let i = 0; i < section.length; i++) {
      const pt = section[i];
      const isLate = i > section.length * 0.25;
      ctx.beginPath();
      ctx.arc(sx(pt.q), sy(pt.p), isLate ? 3.2 : 2.3, 0, Math.PI * 2);
      ctx.fillStyle = isLate ? '#C2410C' : 'rgba(29, 78, 216, 0.55)';
      ctx.fill();
    }

    ctx.restore();

    ctx.strokeStyle = '#CFD6D0';
    ctx.strokeRect(padL, padT, plotW, plotH);

    ctx.fillStyle = '#52605C';
    ctx.font = '400 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i <= 4; i++) {
      const q = view.qMin + (i / 4) * (view.qMax - view.qMin);
      ctx.fillText(q.toFixed(1), sx(q), h - padB + 15);
    }
    ctx.textAlign = 'right';
    for (let j = 0; j <= 4; j++) {
      const p = view.pMin + (j / 4) * (view.pMax - view.pMin);
      ctx.fillText(p.toFixed(1), padL - 7, sy(p) + 4);
    }

    ctx.fillStyle = '#313D39';
    ctx.font = 'italic 500 12px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('q(tₙ) at drive phase 0 mod 2π', padL + plotW / 2, h - 6);
    ctx.save();
    ctx.translate(14, padT + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('p(tₙ)', 0, 0);
    ctx.restore();
  }, [size, section, secondary.section, ribbon, state.overlays, view]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const padL = 48;
    const padR = 18;
    const padT = 18;
    const padB = 34;
    const q = view.qMin + ((x - padL) / (size.width - padL - padR)) * (view.qMax - view.qMin);
    const p = view.pMin + (1 - (y - padT) / (size.height - padT - padB)) * (view.pMax - view.pMin);
    if (q >= view.qMin && q <= view.qMax && p >= view.pMin && p <= view.pMax) {
      onSeedClick(q, p);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      <section className="space-y-2 pt-4">
        <p className="text-xs font-medium text-[#52605C]">07 · Poincaré Cuts & Driven Flow</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#141918] sm:text-4xl">
          Stroboscopic maps, Liouville area, and attractors
        </h1>
        <p className="max-w-3xl text-[15px] leading-relaxed text-[#43504C]">
          Adding periodic forcing <MathText tex="\varepsilon \cos(\Omega t)" /> breaks energy
          conservation and lifts motion into 3D extended phase space{' '}
          <MathText tex="(q, p, \phi)" />. Sampling once per drive period{' '}
          <MathText tex="T = 2\pi/\Omega" /> projects trajectories back onto a crisp 2D map.
        </p>
      </section>

      <SharedToolbar
        state={simState}
        onSelectPotential={(preset) => onSelectPotential(preset === 'centrifugal' ? 'duffing' : preset)}
        onToggleOverlay={onToggleOverlay}
        hideRelativistic
      />

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          <div ref={wrapperRef} className="h-[440px] w-full overflow-hidden rounded-lg border border-[#DCE2DC] bg-white">
            <canvas
              ref={canvasRef}
              role="img"
              aria-label="Stroboscopic Poincare map of a periodically driven oscillator"
              onClick={handleCanvasClick}
              className="block h-full w-full cursor-crosshair"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52605C]">
            <span>
              Click to re-seed <MathText tex="(q_0, p_0)" /> · Potential:{' '}
              {POTENTIAL_META[effectivePotential].label}
            </span>
            <span className="font-mono tabular-nums text-[#313D39]">
              Sampled points: {section.length + secondary.section.length}
            </span>
          </div>
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <div className="space-y-4 rounded-lg border border-[#DCE2DC] bg-white p-5">
            <h2 className="font-display text-lg font-semibold text-[#141918]">Drive & Damping</h2>
            <SliderField
              id="po-eps"
              label="Forcing amplitude"
              symbolTex="\varepsilon"
              value={state.epsilon}
              min={0}
              max={1.2}
              step={0.02}
              onChange={(epsilon) => onUpdate({ epsilon })}
            />
            <SliderField
              id="po-omega"
              label="Drive frequency"
              symbolTex="\Omega"
              value={state.omegaDrive}
              min={0.5}
              max={2.8}
              step={0.05}
              onChange={(omegaDrive) => onUpdate({ omegaDrive })}
            />
            <SliderField
              id="po-damp"
              label="Viscous damping"
              symbolTex="\gamma_d"
              value={state.damping}
              min={0}
              max={0.6}
              step={0.02}
              onChange={(damping) => onUpdate({ damping })}
            />

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => onUpdate({ potential: 'duffing', damping: 0, epsilon: 0.28, omegaDrive: 1.15, q: 0.8, p: 0.2 })}
                className="min-h-[38px] rounded-md border border-[#DCE2DC] bg-[#F6F7F5] px-2.5 text-xs font-medium text-[#141918] cursor-pointer hover:bg-[#EDF0EC]"
              >
                Symplectic Islands
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ potential: 'duffing', damping: 0.22, epsilon: 0.36, omegaDrive: 1.2, q: 0.5, p: 0.4 })}
                className="min-h-[38px] rounded-md border border-[#C2410C]/40 bg-[#FFF7ED] px-2.5 text-xs font-medium text-[#C2410C] cursor-pointer hover:bg-[#FFEDD5]"
              >
                Chaotic Attractor
              </button>
            </div>
          </div>

          <div className="space-y-2 rounded-lg border border-[#DCE2DC] bg-white p-5">
            <h2 className="font-display text-lg font-semibold text-[#141918]">Liouville Area Rate</h2>
            <p className="font-mono text-2xl font-medium tabular-nums text-[#141918]">
              {divergence.toFixed(3)} <span className="text-xs font-normal text-[#52605C]">s⁻¹</span>
            </p>
            <p className="text-xs leading-relaxed text-[#52605C]">
              {state.damping === 0
                ? 'Area-preserving (symplectic): phase-space volumes remain strictly constant under every stroboscopic map step.'
                : 'Dissipative contraction: phase area shrinks exponentially as A(t) = A₀ exp(−γ_d t / m), collapsing orbits onto attractors.'}
            </p>
          </div>
        </aside>
      </section>

      <section className="grid grid-cols-1 gap-8 border-t border-[#DDE2DD] pt-8 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#141918]">
            Liouville&apos;s theorem & symplectic structure
          </h2>
          <p className="text-sm leading-relaxed text-[#43504C]">
            The divergence of the phase velocity field determines whether the stroboscopic return
            map preserves area:
          </p>
          <div className="rounded-lg border border-[#DCE2DC] bg-white px-4 py-3 text-sm">
            <MathText
              display
              tex="\nabla \cdot \mathbf{F} = \frac{\partial \dot{q}}{\partial q} + \frac{\partial \dot{p}}{\partial p} = -\frac{\gamma_d}{m}, \qquad \frac{dA}{dt} = -\frac{\gamma_d}{m}\,A"
            />
          </div>
          <p className="text-sm leading-relaxed text-[#43504C]">
            When <MathText tex="\gamma_d = 0" />, closed invariant curves (KAM tori) and resonant
            island chains survive around elliptic points, while the separatrix splits into a
            chaotic <strong>homoclinic tangle</strong>.
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#141918]">
            Damping-induced attractors
          </h2>
          <p className="text-sm leading-relaxed text-[#43504C]">
            With <MathText tex="\gamma_d > 0" />, phase-space area contracts continuously so no
            invariant torus can fill a 2D region. Long-term motion collapses onto a zero-area
            subset:
          </p>
          <ul className="space-y-1.5 text-sm leading-relaxed text-[#43504C]">
            <li><strong>Period-1 limit cycle:</strong> one fixed point on the stroboscopic plane.</li>
            <li><strong>Period-doubling:</strong> two or four alternating dots before chaos.</li>
            <li><strong>Strange attractor:</strong> fractal ribbon folded continuously by forcing yet flattened by damping.</li>
          </ul>
        </div>
      </section>

      <OlympiadSection problems={OLYMPIAD_PROBLEMS.poincare} />
    </div>
  );
}
