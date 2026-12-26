import { useEffect, useMemo, useRef } from 'react';
import { simulateRollingWithSlip } from '../../physics/integrators';
import { useCanvasSize } from '../../hooks/useCanvasSize';
import { FrictionState, PhaseSpaceState } from '../../types/phaseSpace';
import { OLYMPIAD_PROBLEMS } from '../../data/olympiadProblems';
import { MathText } from '../MathText';
import { OlympiadSection } from '../OlympiadSection';
import { SliderField } from '../SliderField';

interface FrictionPageProps {
  state: PhaseSpaceState;
  onUpdateFriction: (patch: Partial<FrictionState>) => void;
}

const BODY_PRESETS: Array<{ label: string; chi: number }> = [
  { label: 'Solid Sphere (2/5)', chi: 0.4 },
  { label: 'Cylinder (1/2)', chi: 0.5 },
  { label: 'Hollow Ring (1)', chi: 1.0 },
];

export function FrictionPage({ state, onUpdateFriction }: FrictionPageProps) {
  const { friction } = state;
  const samples = useMemo(() => simulateRollingWithSlip(friction, 6.0, 0.015), [friction]);

  const criticalMu = useMemo(() => {
    const chi = friction.inertiaFactor;
    return (chi / (1 + chi)) * Math.tan(friction.inclineAngle);
  }, [friction.inertiaFactor, friction.inclineAngle]);

  const canStick = friction.muStatic >= Math.abs(criticalMu);
  const firstStick = samples.find((s) => s.regime === 'stick');
  const initialEnergy = samples[0]?.energy ?? 0;
  const finalEnergy = samples[samples.length - 1]?.energy ?? 0;
  const dissipated = Math.max(0, initialEnergy - finalEnergy);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(wrapperRef, 410);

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

    const padL = 52;
    const padR = 20;
    const padT = 20;
    const padB = 38;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const vs = samples.map((s) => s.v);
    const ws = samples.map((s) => s.rOmega);
    const minVal = Math.min(-1, ...vs, ...ws) - 0.8;
    const maxVal = Math.max(3, ...vs, ...ws) + 0.8;

    const sx = (v: number) => padL + ((v - minVal) / (maxVal - minVal)) * plotW;
    const sy = (ro: number) => padT + (1 - (ro - minVal) / (maxVal - minVal)) * plotH;

    // Subtle grid
    ctx.strokeStyle = '#ECEFEB';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i++) {
      const val = minVal + (i / 6) * (maxVal - minVal);
      ctx.beginPath();
      ctx.moveTo(sx(val), padT);
      ctx.lineTo(sx(val), h - padB);
      ctx.moveTo(padL, sy(val));
      ctx.lineTo(w - padR, sy(val));
      ctx.stroke();
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, plotW, plotH);
    ctx.clip();

    // Shade half-planes s > 0 (slip+) and s < 0 (slip-)
    ctx.fillStyle = 'rgba(194, 65, 12, 0.045)';
    ctx.beginPath();
    ctx.moveTo(sx(minVal), sy(minVal));
    ctx.lineTo(sx(maxVal), sy(maxVal));
    ctx.lineTo(sx(maxVal), sy(minVal));
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(29, 78, 216, 0.045)';
    ctx.beginPath();
    ctx.moveTo(sx(minVal), sy(minVal));
    ctx.lineTo(sx(maxVal), sy(maxVal));
    ctx.lineTo(sx(minVal), sy(maxVal));
    ctx.closePath();
    ctx.fill();

    // Switching surface s(q, p) = v - R*omega = 0
    ctx.strokeStyle = canStick ? '#0F766E' : '#B45309';
    ctx.lineWidth = 2.2;
    ctx.setLineDash(canStick ? [] : [6, 5]);
    ctx.beginPath();
    ctx.moveTo(sx(minVal), sy(minVal));
    ctx.lineTo(sx(maxVal), sy(maxVal));
    ctx.stroke();
    ctx.setLineDash([]);

    // Label switching manifold
    ctx.fillStyle = canStick ? '#0F766E' : '#B45309';
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.fillText(
      canStick ? 's = 0 (sliding/rolling manifold)' : 's = 0 (unstable: breaks away)',
      sx(minVal + (maxVal - minVal) * 0.12),
      sy(minVal + (maxVal - minVal) * 0.12) - 10
    );

    // Draw trajectory segmented by regime
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1];
      const b = samples[i];
      ctx.strokeStyle =
        b.regime === 'stick' ? '#0F766E' : b.regime === 'slip+' ? '#C2410C' : '#1D4ED8';
      ctx.lineWidth = b.regime === 'stick' ? 3.2 : 2.2;
      ctx.beginPath();
      ctx.moveTo(sx(a.v), sy(a.rOmega));
      ctx.lineTo(sx(b.v), sy(b.rOmega));
      ctx.stroke();
    }

    // Start marker
    const s0 = samples[0];
    ctx.beginPath();
    ctx.arc(sx(s0.v), sy(s0.rOmega), 6, 0, Math.PI * 2);
    ctx.fillStyle = '#141918';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    // End marker
    const sEnd = samples[samples.length - 1];
    ctx.beginPath();
    ctx.arc(sx(sEnd.v), sy(sEnd.rOmega), 5, 0, Math.PI * 2);
    ctx.fillStyle = sEnd.regime === 'stick' ? '#0F766E' : '#C2410C';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();

    // Border & ticks
    ctx.strokeStyle = '#CFD6D0';
    ctx.lineWidth = 1;
    ctx.strokeRect(padL, padT, plotW, plotH);

    ctx.fillStyle = '#52605C';
    ctx.font = '400 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i <= 4; i++) {
      const val = minVal + (i / 4) * (maxVal - minVal);
      ctx.fillText(val.toFixed(1), sx(val), h - padB + 15);
    }
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const val = minVal + (i / 4) * (maxVal - minVal);
      ctx.fillText(val.toFixed(1), padL - 7, sy(val) + 4);
    }

    ctx.fillStyle = '#313D39';
    ctx.font = 'italic 500 12px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('v (center-of-mass velocity)', padL + plotW / 2, h - 7);
    ctx.save();
    ctx.translate(15, padT + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Rω (rim speed)', 0, 0);
    ctx.restore();
  }, [size, samples, canStick]);

  // Compact SVG plot of v_rel(t) and mechanical energy E(t)
  const relPlot = useMemo(() => {
    const w = 420;
    const h = 148;
    const padL = 38;
    const padR = 12;
    const padT = 14;
    const padB = 24;
    const tMax = samples[samples.length - 1]?.t ?? 6;
    const vrVals = samples.map((s) => s.vRel);
    const vMin = Math.min(-0.5, ...vrVals);
    const vMax = Math.max(0.5, ...vrVals);
    const sx = (t: number) => padL + (t / Math.max(0.1, tMax)) * (w - padL - padR);
    const sy = (vr: number) => padT + (1 - (vr - vMin) / Math.max(0.2, vMax - vMin)) * (h - padT - padB);
    const pathD = samples
      .filter((_, idx) => idx % 3 === 0)
      .map((s, i) => `${i === 0 ? 'M' : 'L'} ${sx(s.t).toFixed(1)} ${sy(s.vRel).toFixed(1)}`)
      .join(' ');
    return { w, h, padL, padR, padT, padB, y0: sy(0), pathD };
  }, [samples]);

  return (
    <div className="space-y-8 pb-16">
      <section className="space-y-2 pt-4">
        <p className="text-xs font-medium text-[#52605C]">06 · Rolling-with-Slip Friction</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#141918] sm:text-4xl">
          Piecewise-smooth switching at v_rel = 0
        </h1>
        <p className="max-w-3xl text-[15px] leading-relaxed text-[#43504C]">
          Amontons-Coulomb friction cuts the velocity phase plane <MathText tex="(v, R\omega)" />{' '}
          along the diagonal switching surface <MathText tex="s = v - R\omega = 0" />. Above and
          below it, kinetic friction reverses sign abruptly; on it, pure rolling holds only when
          the required static force stays inside the friction cone.
        </p>
      </section>

      {/* Body Inertia Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E6E1] pb-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#E9EDE9] p-1">
          {BODY_PRESETS.map((preset) => {
            const active = Math.abs(friction.inertiaFactor - preset.chi) < 0.02;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onUpdateFriction({ inertiaFactor: preset.chi })}
                className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active ? 'bg-white text-[#141918] shadow-xs' : 'text-[#52605C] hover:text-[#141918]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <span className="text-xs font-medium text-[#313D39]">
          Rolling criterion:{' '}
          <span className={firstStick ? 'text-[#0F766E]' : canStick ? 'text-[#B45309]' : 'text-[#C2410C]'}>
            μₛ = {friction.muStatic.toFixed(2)} {canStick ? '≥' : '<'} {Math.abs(criticalMu).toFixed(2)}{' '}
            {firstStick
              ? `(Locks at t = ${firstStick.t.toFixed(2)} s)`
              : canStick
                ? '(Static cone allows stick, but low μₖ / short window prevents lock-in)'
                : '(Continuous slip)'}
          </span>
        </span>
      </div>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          <div ref={wrapperRef} className="h-[410px] w-full overflow-hidden rounded-lg border border-[#DCE2DC] bg-white">
            <canvas
              ref={canvasRef}
              role="img"
              aria-label="Piecewise-smooth velocity phase plane for rolling with slip"
              className="block h-full w-full"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#DCE2DC] bg-white p-4 sm:grid-cols-4">
            <div>
              <p className="text-xs text-[#52605C]">Final Regime</p>
              <p className="mt-0.5 text-sm font-semibold text-[#141918]">
                {samples[samples.length - 1]?.regime === 'stick'
                  ? 'Pure Rolling (Stick)'
                  : 'Kinetic Slip'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#52605C]">Lock-in Time</p>
              <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#0F766E]">
                {firstStick ? `${firstStick.t.toFixed(2)} s` : 'Never'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#52605C]">Initial v_rel</p>
              <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#C2410C]">
                {(friction.v0 - friction.rOmega0).toFixed(2)} m/s
              </p>
            </div>
            <div>
              <p className="text-xs text-[#52605C]">Energy Dissipated</p>
              <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#1D4ED8]">
                {dissipated.toFixed(2)} J/kg
              </p>
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <div className="space-y-4 rounded-lg border border-[#DCE2DC] bg-white p-5">
            <h2 className="font-display text-lg font-semibold text-[#141918]">Contact Parameters</h2>
            <SliderField
              id="fr-mus"
              label="Static friction"
              symbolTex="\mu_s"
              value={friction.muStatic}
              min={0.05}
              max={0.9}
              step={0.02}
              onChange={(muStatic) => onUpdateFriction({ muStatic })}
            />
            <SliderField
              id="fr-muk"
              label="Kinetic friction"
              symbolTex="\mu_k"
              value={friction.muKinetic}
              min={0.02}
              max={friction.muStatic}
              step={0.02}
              onChange={(muKinetic) => onUpdateFriction({ muKinetic })}
            />
            <SliderField
              id="fr-angle"
              label="Incline angle"
              symbolTex="\theta"
              value={(friction.inclineAngle * 180) / Math.PI}
              min={0}
              max={45}
              step={1}
              unit="°"
              decimals={0}
              onChange={(deg) => onUpdateFriction({ inclineAngle: (deg * Math.PI) / 180 })}
            />
            <SliderField
              id="fr-v0"
              label="Initial CM speed"
              symbolTex="v_0"
              value={friction.v0}
              min={-2.5}
              max={5.0}
              step={0.1}
              unit="m/s"
              decimals={1}
              onChange={(v0) => onUpdateFriction({ v0 })}
            />
            <SliderField
              id="fr-w0"
              label="Initial rim speed"
              symbolTex="R\omega_0"
              value={friction.rOmega0}
              min={-4.0}
              max={4.0}
              step={0.1}
              unit="m/s"
              decimals={1}
              onChange={(rOmega0) => onUpdateFriction({ rOmega0 })}
            />
          </div>

          <div className="rounded-lg border border-[#DCE2DC] bg-white p-3">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium text-[#313D39]">Slip Velocity v_rel(t)</span>
              <span className="font-mono text-[#0F766E]">s = 0</span>
            </div>
            <svg viewBox={`0 0 ${relPlot.w} ${relPlot.h}`} className="h-auto w-full" role="img" aria-label="Relative slip velocity versus time">
              <rect
                x={relPlot.padL}
                y={relPlot.padT}
                width={relPlot.w - relPlot.padL - relPlot.padR}
                height={relPlot.h - relPlot.padT - relPlot.padB}
                fill="#FAFBFA"
                stroke="#E4E9E4"
              />
              <line x1={relPlot.padL} y1={relPlot.y0} x2={relPlot.w - relPlot.padR} y2={relPlot.y0} stroke="#0F766E" strokeDasharray="4 4" />
              <path d={relPlot.pathD} fill="none" stroke="#C2410C" strokeWidth="2" />
              <text x={relPlot.padL - 5} y={relPlot.y0 + 3} textAnchor="end" fontSize="9" fill="#0F766E" fontFamily="IBM Plex Mono, monospace">
                0
              </text>
              <text x={relPlot.w - relPlot.padR} y={relPlot.h - 7} textAnchor="end" fontSize="9" fill="#52605C" fontFamily="IBM Plex Mono, monospace">
                t (s) →
              </text>
            </svg>
          </div>
        </aside>
      </section>

      <section className="grid grid-cols-1 gap-8 border-t border-[#DDE2DD] pt-8 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#141918]">
            Filippov sliding manifold & static cone
          </h2>
          <p className="text-sm leading-relaxed text-[#43504C]">
            Let <MathText tex="\chi = I/(mR^2)" /> be the dimensionless inertia factor. Along the
            switching line <MathText tex="v = R\omega" />, both vector fields point inward when the
            static friction required to enforce zero slip lies inside the Coulomb cone:
          </p>
          <div className="rounded-lg border border-[#DCE2DC] bg-white px-4 py-3 text-sm">
            <MathText
              display
              tex="|f_s| = \frac{\chi}{1+\chi}\,mg\sin\theta \le \mu_s mg\cos\theta \;\Longleftrightarrow\; \mu_s \ge \frac{\chi}{1+\chi}\tan\theta"
            />
          </div>
          <p className="text-sm leading-relaxed text-[#43504C]">
            When <MathText tex="\mu_s" /> falls below this threshold, trajectories cross or leave the
            diagonal and stay in perpetual kinetic slip.
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#141918]">
            Energy dissipation & angular momentum
          </h2>
          <p className="text-sm leading-relaxed text-[#43504C]">
            While slipping, kinetic friction does negative net work directly proportional to the
            relative velocity at the contact patch:
          </p>
          <div className="rounded-lg border border-[#DCE2DC] bg-white px-4 py-3 text-sm">
            <MathText
              display
              tex="\dot{E} = f_k\,v_{\mathrm{rel}} = -\mu_k mg\cos\theta\,|v - R\omega| \le 0"
            />
          </div>
          <p className="text-sm leading-relaxed text-[#43504C]">
            On a horizontal floor (<MathText tex="\theta = 0" />), torque about the contact line
            vanishes, so <MathText tex="v + \chi R\omega" /> is strictly conserved—giving a straight
            trajectory of slope <MathText tex="-1/\chi" /> straight onto the rolling line.
          </p>
        </div>
      </section>

      <OlympiadSection problems={OLYMPIAD_PROBLEMS.friction} />
    </div>
  );
}
