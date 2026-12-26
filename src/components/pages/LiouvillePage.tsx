import React, { useEffect, useMemo, useRef, useState } from 'react';
import { OLYMPIAD_PROBLEMS } from '../../data/olympiadProblems';
import { useCanvasSize } from '../../hooks/useCanvasSize';
import { advectPhaseBlob } from '../../physics/liouville';
import { POTENTIAL_META } from '../../physics/potentials';
import { OverlayState, PhaseSpaceState, PotentialPreset } from '../../types/phaseSpace';
import { MathText } from '../MathText';
import { OlympiadSection } from '../OlympiadSection';
import { SharedToolbar } from '../SharedToolbar';
import { SliderField } from '../SliderField';

interface LiouvillePageProps {
  state: PhaseSpaceState;
  onUpdate: (patch: Partial<PhaseSpaceState>) => void;
  onSelectPotential: (preset: PotentialPreset) => void;
  onToggleOverlay: (key: keyof OverlayState) => void;
  onSeedClick: (q: number, p: number) => void;
}

export function LiouvillePage({
  state,
  onUpdate,
  onSelectPotential,
  onToggleOverlay,
  onSeedClick,
}: LiouvillePageProps) {
  const [elapsed, setElapsed] = useState(2.2);
  const view = POTENTIAL_META[state.potential].defaultBounds;

  const initialBlob = useMemo(
    () => advectPhaseBlob(state, 0, 0.36, 0.32, 48),
    [state]
  );
  const evolvedBlob = useMemo(
    () => advectPhaseBlob(state, elapsed, 0.36, 0.32, 48),
    [state, elapsed]
  );

  const areaRatio = initialBlob.area > 0 ? evolvedBlob.area / initialBlob.area : 1;
  const theoRatio = initialBlob.area > 0 ? evolvedBlob.theoreticalArea / initialBlob.area : 1;
  const divF = -state.damping / Math.max(0.2, state.mass);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(wrapperRef, 430);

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

    const padL = 46;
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
    for (let i = 0; i <= 8; i++) {
      const q = view.qMin + (i / 8) * (view.qMax - view.qMin);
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

    // Principal axes
    ctx.strokeStyle = '#BAC4BE';
    ctx.lineWidth = 1.2;
    if (view.qMin <= 0 && view.qMax >= 0) {
      ctx.beginPath();
      ctx.moveTo(sx(0), padT);
      ctx.lineTo(sx(0), h - padB);
      ctx.stroke();
    }
    if (view.pMin <= 0 && view.pMax >= 0) {
      ctx.beginPath();
      ctx.moveTo(padL, sy(0));
      ctx.lineTo(w - padR, sy(0));
      ctx.stroke();
    }

    // Initial phase fluid blob A(0)
    if (initialBlob.points.length > 2) {
      ctx.beginPath();
      initialBlob.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(sx(pt.q), sy(pt.p));
        else ctx.lineTo(sx(pt.q), sy(pt.p));
      });
      ctx.closePath();
      ctx.fillStyle = 'rgba(29, 78, 216, 0.14)';
      ctx.fill();
      ctx.strokeStyle = '#1D4ED8';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Advected blob A(t)
    if (evolvedBlob.points.length > 2) {
      ctx.beginPath();
      evolvedBlob.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(sx(pt.q), sy(pt.p));
        else ctx.lineTo(sx(pt.q), sy(pt.p));
      });
      ctx.closePath();
      ctx.fillStyle = state.damping > 0 ? 'rgba(194, 65, 12, 0.22)' : 'rgba(15, 118, 110, 0.22)';
      ctx.fill();
      ctx.strokeStyle = state.damping > 0 ? '#C2410C' : '#0F766E';
      ctx.lineWidth = 2.2;
      ctx.stroke();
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
    ctx.fillText('q (generalized coordinate)', padL + plotW / 2, h - 6);
    ctx.save();
    ctx.translate(14, padT + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('p (conjugate momentum)', 0, 0);
    ctx.restore();
  }, [size, view, initialBlob, evolvedBlob, state.damping]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const padL = 46;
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
        <p className="text-xs font-medium text-[#52605C]">04 · Liouville & Phase Area</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#141918] sm:text-4xl">
          Incompressible phase fluid and dissipative contraction
        </h1>
        <p className="max-w-3xl text-[15px] leading-relaxed text-[#43504C]">
          Before using adiabatic invariants or Poincaré maps, inspect how an entire region of
          initial conditions evolves. Hamiltonian flow may shear and stretch the patch dramatically,
          yet its total area <MathText tex="A = \iint dq\,dp" /> remains strictly constant unless
          dissipation is present.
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
          <div
            ref={wrapperRef}
            className="h-[430px] w-full overflow-hidden rounded-lg border border-[#DCE2DC] bg-white"
          >
            <canvas
              ref={canvasRef}
              role="img"
              aria-label="Liouville phase fluid blob showing area preservation under Hamiltonian shear and contraction with damping"
              onClick={handleCanvasClick}
              className="block h-full w-full cursor-crosshair"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#DCE2DC] bg-white p-4 sm:grid-cols-4">
            <div>
              <p className="text-xs text-[#52605C]">Initial Area A(0)</p>
              <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#1D4ED8]">
                {initialBlob.area.toFixed(3)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#52605C]">Evolved Area A(t)</p>
              <p
                className={`mt-0.5 font-mono text-sm font-medium tabular-nums ${
                  state.damping > 0 ? 'text-[#C2410C]' : 'text-[#0F766E]'
                }`}
              >
                {evolvedBlob.area.toFixed(3)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#52605C]">Area Ratio A(t)/A₀</p>
              <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#141918]">
                {(areaRatio * 100).toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-xs text-[#52605C]">
                {state.relativistic ? 'Theory ∫ −γ_d/(mγ³) dt' : 'Theory e^(−γt/m)'}
              </p>
              <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#52605C]">
                {(theoRatio * 100).toFixed(1)}%
              </p>
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <div className="space-y-4 rounded-lg border border-[#DCE2DC] bg-white p-5">
            <h2 className="font-display text-lg font-semibold text-[#141918]">Fluid Patch Controls</h2>
            <SliderField
              id="lio-t"
              label="Evolution time"
              symbolTex="t"
              value={elapsed}
              min={0}
              max={6.0}
              step={0.1}
              unit="s"
              decimals={1}
              onChange={setElapsed}
            />
            <SliderField
              id="lio-damp"
              label="Linear damping"
              symbolTex="\gamma_d"
              value={state.damping}
              min={0}
              max={0.8}
              step={0.02}
              onChange={(damping) => onUpdate({ damping })}
            />
            <SliderField
              id="lio-barrier"
              label="Potential scale"
              symbolTex="k"
              value={state.barrier}
              min={0.3}
              max={2.4}
              step={0.05}
              onChange={(barrier) => onUpdate({ barrier })}
            />
            <p className="text-xs leading-relaxed text-[#52605C]">
              Divergence at seed:{' '}
              <span className="font-mono tabular-nums text-[#141918]">
                ∇·F = {state.relativistic ? `−γ_d/(mγ³)` : `${divF.toFixed(3)} s⁻¹`}
              </span>
              {' · '}Boundary vertices: <span className="font-mono tabular-nums">{evolvedBlob.vertexCount}</span>
              . Adaptive refinement tracks stretched filaments accurately.
            </p>
          </div>

          <div className="space-y-2 rounded-lg border border-[#DCE2DC] bg-white p-5 text-xs leading-relaxed text-[#43504C]">
            <p className="font-medium text-[#141918]">Why this bridges the curriculum</p>
            <p>
              <strong>→ Adiabatic Crossing (05):</strong> Slowly deforming a closed orbit preserves
              its enclosed phase area, yielding <MathText tex="I = \frac{1}{2\pi}\oint p\,dq" />.
            </p>
            <p>
              <strong>→ Poincaré & Chaos (07):</strong> Stroboscopic maps preserve area when{' '}
              <MathText tex="\gamma_d = 0" /> and contract onto zero-area attractors when{' '}
              <MathText tex="\gamma_d > 0" />.
            </p>
          </div>
        </aside>
      </section>

      <section className="grid grid-cols-1 gap-8 border-t border-[#DDE2DD] pt-8 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#141918]">
            Proof of Liouville&apos;s theorem
          </h2>
          <p className="text-sm leading-relaxed text-[#43504C]">
            For any smooth Hamiltonian <MathText tex="H(q, p, t)" /> — even explicitly time-dependent
            or relativistic — mixed partial derivatives commute, forcing phase velocity divergence to
            vanish identically:
          </p>
          <div className="rounded-lg border border-[#DCE2DC] bg-white px-4 py-3 text-sm">
            <MathText
              display
              tex="\nabla\cdot\mathbf{F} = \frac{\partial}{\partial q}\!\left(\frac{\partial H}{\partial p}\right) + \frac{\partial}{\partial p}\!\left(-\frac{\partial H}{\partial q}\right) = \frac{\partial^2 H}{\partial q\partial p} - \frac{\partial^2 H}{\partial p\partial q} = 0"
            />
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#141918]">
            Shear, filamentation, and dissipation
          </h2>
          <p className="text-sm leading-relaxed text-[#43504C]">
            Area invariance does <em>not</em> mean shape invariance. Near a separatrix, inner orbits
            circulate faster than outer ones, stretching the patch into a thin winding filament.
            With viscous damping <MathText tex="\gamma_d > 0" />, the divergence theorem gives:
          </p>
          <div className="rounded-lg border border-[#DCE2DC] bg-white px-4 py-3 text-sm">
            <MathText
              display
              tex="\frac{dA}{dt} = \iint_{\Omega(t)} (\nabla\cdot\mathbf{F})\,dq\,dp = -\frac{\gamma_d}{m}\,A(t) \implies A(t) = A_0 e^{-\gamma_d t/m}"
            />
          </div>
        </div>
      </section>

      <OlympiadSection problems={OLYMPIAD_PROBLEMS.liouville} />
    </div>
  );
}
