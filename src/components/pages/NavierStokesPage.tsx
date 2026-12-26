import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  computeOkuboWeissAtPoint,
  DEFAULT_FLUID_PARAMS,
  evalFluidField,
  FLUID_PRESET_META,
  FluidParams,
  FluidPreset,
  getStagnationEigenvectors,
  integrateFluidTracer,
  simulateViscousEnergy,
} from '../../physics/navierStokes';
import { OLYMPIAD_PROBLEMS } from '../../data/olympiadProblems';
import { useCanvasSize } from '../../hooks/useCanvasSize';
import { MathText } from '../MathText';
import { OlympiadSection } from '../OlympiadSection';
import { SliderField } from '../SliderField';

const PRESETS: FluidPreset[] = ['stagnation', 'taylor-green', 'shear'];

export function NavierStokesPage() {
  const [params, setParams] = useState<FluidParams>(DEFAULT_FLUID_PARAMS);
  const [seed, setSeed] = useState<{ x: number; y: number }>({ x: 0.75, y: 0.45 });
  const [showVorticity, setShowVorticity] = useState(true);
  const [showEigendirs, setShowEigendirs] = useState(true);

  const meta = FLUID_PRESET_META[params.preset];
  const bounds = meta.bounds;
  const okubo = useMemo(
    () => computeOkuboWeissAtPoint(params, seed.x, seed.y),
    [params, seed.x, seed.y]
  );
  const tracer = useMemo(
    () => integrateFluidTracer(seed.x, seed.y, params, 240, 0.035),
    [seed, params]
  );
  const energySeries = useMemo(() => simulateViscousEnergy(params, 8.0, 60), [params]);
  const eigenDirs = useMemo(
    () => (params.preset === 'stagnation' ? getStagnationEigenvectors(params) : []),
    [params]
  );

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

    const padL = 46;
    const padR = 18;
    const padT = 18;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const sx = (x: number) => padL + ((x - bounds.xMin) / (bounds.xMax - bounds.xMin)) * plotW;
    const sy = (y: number) => padT + (1 - (y - bounds.yMin) / (bounds.yMax - bounds.yMin)) * plotH;

    // Optional subtle vorticity tint field
    if (showVorticity) {
      const nx = 32;
      const ny = 22;
      const cellW = plotW / nx;
      const cellH = plotH / ny;
      for (let i = 0; i < nx; i++) {
        const x = bounds.xMin + ((i + 0.5) / nx) * (bounds.xMax - bounds.xMin);
        for (let j = 0; j < ny; j++) {
          const y = bounds.yMin + ((j + 0.5) / ny) * (bounds.yMax - bounds.yMin);
          const { omega } = evalFluidField(x, y, params);
          const norm = Math.max(-1, Math.min(1, omega / 2.2));
          if (Math.abs(norm) < 0.03) continue;
          ctx.fillStyle =
            norm > 0
              ? `rgba(15, 118, 110, ${(norm * 0.14).toFixed(3)})`
              : `rgba(194, 65, 12, ${(-norm * 0.14).toFixed(3)})`;
          ctx.fillRect(
            padL + i * cellW,
            padT + plotH - (j + 1) * cellH,
            cellW + 0.5,
            cellH + 0.5
          );
        }
      }
    }

    // Subtle coordinate grid
    ctx.strokeStyle = 'rgba(20, 25, 24, 0.06)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i++) {
      const gx = padL + (i / 6) * plotW;
      ctx.beginPath();
      ctx.moveTo(gx, padT);
      ctx.lineTo(gx, h - padB);
      ctx.stroke();
    }
    for (let j = 0; j <= 6; j++) {
      const gy = padT + (j / 6) * plotH;
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(w - padR, gy);
      ctx.stroke();
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, plotW, plotH);
    ctx.clip();

    // Principal axes
    ctx.strokeStyle = '#BAC4BE';
    ctx.lineWidth = 1.1;
    if (bounds.xMin <= 0 && bounds.xMax >= 0) {
      ctx.beginPath();
      ctx.moveTo(sx(0), padT);
      ctx.lineTo(sx(0), h - padB);
      ctx.stroke();
    }
    if (bounds.yMin <= 0 && bounds.yMax >= 0) {
      ctx.beginPath();
      ctx.moveTo(padL, sy(0));
      ctx.lineTo(w - padR, sy(0));
      ctx.stroke();
    }

    // Background streamlines
    ctx.strokeStyle = 'rgba(67, 80, 76, 0.28)';
    ctx.lineWidth = 1.1;
    const gridSeeds = 5;
    for (let i = 0; i < gridSeeds; i++) {
      for (let j = 0; j < gridSeeds; j++) {
        const x0 = bounds.xMin + ((i + 0.5) / gridSeeds) * (bounds.xMax - bounds.xMin);
        const y0 = bounds.yMin + ((j + 0.5) / gridSeeds) * (bounds.yMax - bounds.yMin);
        const line = integrateFluidTracer(x0, y0, params, 55, 0.04);
        if (line.length < 2) continue;
        ctx.beginPath();
        line.forEach((pt, idx) => {
          const cx = sx(pt.x);
          const cy = sy(pt.y);
          if (idx === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        });
        ctx.stroke();
      }
    }

    // Velocity vector arrows
    ctx.strokeStyle = 'rgba(20, 25, 24, 0.36)';
    ctx.lineWidth = 1;
    const cols = 13;
    const rows = 9;
    for (let i = 0; i < cols; i++) {
      const x = bounds.xMin + ((i + 0.5) / cols) * (bounds.xMax - bounds.xMin);
      for (let j = 0; j < rows; j++) {
        const y = bounds.yMin + ((j + 0.5) / rows) * (bounds.yMax - bounds.yMin);
        const { u, v } = evalFluidField(x, y, params);
        const mag = Math.hypot(u, v);
        if (mag < 1e-4) continue;
        const len = Math.min(13, 4.5 + 3.5 * Math.log1p(mag));
        const ux = (u / mag) * len;
        const uy = -(v / mag) * len;
        const cx = sx(x);
        const cy = sy(y);
        ctx.beginPath();
        ctx.moveTo(cx - ux * 0.45, cy - uy * 0.45);
        ctx.lineTo(cx + ux * 0.55, cy + uy * 0.55);
        ctx.stroke();
        const angle = Math.atan2(uy, ux);
        ctx.beginPath();
        ctx.moveTo(cx + ux * 0.55, cy + uy * 0.55);
        ctx.lineTo(cx + ux * 0.55 - 3.3 * Math.cos(angle - 0.55), cy + uy * 0.55 - 3.3 * Math.sin(angle - 0.55));
        ctx.moveTo(cx + ux * 0.55, cy + uy * 0.55);
        ctx.lineTo(cx + ux * 0.55 - 3.3 * Math.cos(angle + 0.55), cy + uy * 0.55 - 3.3 * Math.sin(angle + 0.55));
        ctx.stroke();
      }
    }

    // Stagnation saddle eigendirections (strain vs. compression axes)
    if (showEigendirs && eigenDirs.length > 0) {
      const cx0 = sx(0);
      const cy0 = sy(0);
      for (const d of eigenDirs) {
        ctx.strokeStyle = d.unstable ? '#C2410C' : '#0F766E';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        const span = 180;
        ctx.beginPath();
        ctx.moveTo(cx0 - d.vec[0] * span, cy0 + d.vec[1] * span);
        ctx.lineTo(cx0 + d.vec[0] * span, cy0 - d.vec[1] * span);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // Stagnation origin marker
    if (params.preset === 'stagnation') {
      const cx0 = sx(0);
      const cy0 = sy(0);
      ctx.beginPath();
      if (okubo.regime === 'saddle') {
        ctx.moveTo(cx0, cy0 - 6.5);
        ctx.lineTo(cx0 + 6.5, cy0);
        ctx.lineTo(cx0, cy0 + 6.5);
        ctx.lineTo(cx0 - 6.5, cy0);
        ctx.closePath();
        ctx.fillStyle = '#C2410C';
      } else if (okubo.regime === 'shear') {
        ctx.rect(cx0 - 5.5, cy0 - 5.5, 11, 11);
        ctx.fillStyle = '#B45309';
      } else {
        ctx.arc(cx0, cy0, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = '#0F766E';
      }
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Active tracer trajectory
    if (tracer.length > 1) {
      ctx.strokeStyle = '#1D4ED8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      tracer.forEach((pt, idx) => {
        const cx = sx(pt.x);
        const cy = sy(pt.y);
        if (idx === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.stroke();
    }

    // Seed dot
    ctx.beginPath();
    ctx.arc(sx(seed.x), sy(seed.y), 6, 0, Math.PI * 2);
    ctx.fillStyle = '#1D4ED8';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();

    ctx.strokeStyle = '#CFD6D0';
    ctx.lineWidth = 1;
    ctx.strokeRect(padL, padT, plotW, plotH);

    // Axis ticks
    ctx.fillStyle = '#52605C';
    ctx.font = '400 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i <= 4; i++) {
      const xv = bounds.xMin + (i / 4) * (bounds.xMax - bounds.xMin);
      ctx.fillText(xv.toFixed(1), sx(xv), h - padB + 15);
    }
    ctx.textAlign = 'right';
    for (let j = 0; j <= 4; j++) {
      const yv = bounds.yMin + (j / 4) * (bounds.yMax - bounds.yMin);
      ctx.fillText(yv.toFixed(1), padL - 7, sy(yv) + 4);
    }

    ctx.fillStyle = '#313D39';
    ctx.font = 'italic 500 12px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('x (horizontal position)', padL + plotW / 2, h - 6);
    ctx.save();
    ctx.translate(14, padT + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('y (vertical position)', 0, 0);
    ctx.restore();
  }, [size, bounds, params, seed, tracer, showVorticity, showEigendirs, eigenDirs, okubo.regime]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const padL = 46;
    const padR = 18;
    const padT = 18;
    const padB = 34;
    const worldX = bounds.xMin + ((x - padL) / (size.width - padL - padR)) * (bounds.xMax - bounds.xMin);
    const worldY = bounds.yMin + (1 - (y - padT) / (size.height - padT - padB)) * (bounds.yMax - bounds.yMin);
    if (worldX >= bounds.xMin && worldX <= bounds.xMax && worldY >= bounds.yMin && worldY <= bounds.yMax) {
      setSeed({ x: worldX, y: worldY });
    }
  };

  // Compact SVG kinetic energy & dissipation chart
  const energyChart = useMemo(() => {
    const w = 420;
    const h = 152;
    const padL = 38;
    const padR = 14;
    const padT = 16;
    const padB = 26;
    const tMax = energySeries[energySeries.length - 1]?.t ?? 8;
    const kMax = Math.max(0.5, ...energySeries.map((p) => p.kinetic)) * 1.1;
    const sx = (t: number) => padL + (t / tMax) * (w - padL - padR);
    const sy = (k: number) => padT + (1 - k / kMax) * (h - padT - padB);
    const pathD = energySeries
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.t).toFixed(1)} ${sy(p.kinetic).toFixed(1)}`)
      .join(' ');
    const inviscidY = sy(energySeries[0]?.kinetic ?? 0.5);
    return { w, h, padL, padR, padT, padB, pathD, inviscidY, kMax };
  }, [energySeries]);

  const initialDiss = energySeries[0]?.dissipationRate ?? 0;

  return (
    <div className="space-y-8 pb-16">
      <section className="space-y-2 pt-4">
        <p className="text-xs font-medium text-[#52605C]">08 · Navier–Stokes & Fluid Topology</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#141918] sm:text-4xl">
          Incompressible flow, strain–vorticity geometry, and viscous decay
        </h1>
        <p className="max-w-3xl text-[15px] leading-relaxed text-[#43504C]">
          Enforcing incompressibility <MathText tex="\nabla \cdot \mathbf{u} = 0" /> turns every 2D
          Euler or Navier–Stokes velocity field into a locally area-preserving phase portrait. The
          competition between rate-of-strain <MathText tex="S" /> and vorticity{' '}
          <MathText tex="\Omega" /> determines whether fluid parcels circulate in closed vortices or
          stretch apart along hyperbolic saddles.
        </p>
      </section>

      {/* Preset & Overlay Toolbar */}
      <div className="flex flex-col gap-3 border-b border-[#E2E6E1] pb-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#E9EDE9] p-1">
          {PRESETS.map((preset) => {
            const active = params.preset === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setParams((prev) => ({ ...prev, preset }));
                  setSeed(preset === 'taylor-green' ? { x: 1.2, y: 1.0 } : { x: 0.75, y: 0.45 });
                }}
                className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active ? 'bg-white text-[#141918] shadow-xs' : 'text-[#52605C] hover:text-[#141918]'
                }`}
              >
                {FLUID_PRESET_META[preset].label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={showVorticity}
            onClick={() => setShowVorticity((v) => !v)}
            className={`min-h-[36px] rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              showVorticity
                ? 'border-[#0F766E]/40 bg-[#F0FDFA] text-[#0F766E]'
                : 'border-[#DCE2DC] bg-white text-[#52605C] hover:text-[#141918]'
            }`}
          >
            Vorticity Field
          </button>
          <button
            type="button"
            aria-pressed={showEigendirs}
            onClick={() => setShowEigendirs((v) => !v)}
            className={`min-h-[36px] rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              showEigendirs
                ? 'border-[#1D4ED8]/40 bg-[#EEF2FF] text-[#1D4ED8]'
                : 'border-[#DCE2DC] bg-white text-[#52605C] hover:text-[#141918]'
            }`}
          >
            Strain Axes
          </button>
        </div>
      </div>

      {/* Main Interactive Split Stage */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          <div ref={wrapperRef} className="h-[440px] w-full overflow-hidden rounded-lg border border-[#DCE2DC] bg-white">
            <canvas
              ref={canvasRef}
              role="img"
              aria-label="Interactive 2D incompressible Navier-Stokes flow and streamline phase portrait"
              onClick={handleCanvasClick}
              className="block h-full w-full cursor-crosshair"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#DCE2DC] bg-white p-4 sm:grid-cols-4">
            <div>
              <p className="text-xs text-[#52605C]">Flow Topology</p>
              <p className="mt-0.5 text-sm font-semibold text-[#141918]">{okubo.label}</p>
            </div>
            <div>
              <p className="text-xs text-[#52605C]">
                {params.preset === 'stagnation' ? 'Okubo–Weiss Q' : 'Local Q(x₀, y₀)'}
              </p>
              <p
                className={`mt-0.5 font-mono text-sm font-medium tabular-nums ${
                  okubo.regime === 'vortex'
                    ? 'text-[#0F766E]'
                    : okubo.regime === 'saddle'
                      ? 'text-[#C2410C]'
                      : 'text-[#B45309]'
                }`}
              >
                {okubo.Q >= 0 ? `+${okubo.Q.toFixed(2)}` : okubo.Q.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#52605C]">Local ∇·u</p>
              <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#0F766E]">
                {Math.abs(okubo.divergence) < 1e-4 ? '0.000' : okubo.divergence.toFixed(3)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#52605C]">
                {params.preset === 'taylor-green' ? 'Dissipation νE' : 'Reynolds Number'}
              </p>
              <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#1D4ED8]">
                {params.preset === 'taylor-green'
                  ? initialDiss.toFixed(3)
                  : `Re = ${okubo.reynolds.toFixed(1)}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52605C]">
            <span>Click anywhere inside the flow to release a Lagrangian tracer particle.</span>
            <span className="font-mono tabular-nums text-[#313D39]">
              (x₀, y₀) = ({seed.x.toFixed(2)}, {seed.y.toFixed(2)})
            </span>
          </div>
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <div className="space-y-4 rounded-lg border border-[#DCE2DC] bg-white p-5">
            <h2 className="font-display text-lg font-semibold text-[#141918]">Flow Parameters</h2>

            <SliderField
              id="ns-strain"
              label="Strain rate"
              symbolTex="S"
              value={params.strain}
              min={0}
              max={1.5}
              step={0.05}
              onChange={(strain) => setParams((p) => ({ ...p, strain }))}
            />
            <SliderField
              id="ns-vorticity"
              label="Vorticity"
              symbolTex="\Omega"
              value={params.vorticity}
              min={-1.5}
              max={1.5}
              step={0.05}
              onChange={(vorticity) => setParams((p) => ({ ...p, vorticity }))}
            />
            <SliderField
              id="ns-viscosity"
              label="Kinematic viscosity"
              symbolTex="\nu"
              value={params.viscosity}
              min={0}
              max={0.6}
              step={0.02}
              onChange={(viscosity) => setParams((p) => ({ ...p, viscosity }))}
            />
            <SliderField
              id="ns-vel"
              label="Velocity scale"
              symbolTex="U"
              value={params.velocityScale}
              min={0.3}
              max={2.2}
              step={0.05}
              onChange={(velocityScale) => setParams((p) => ({ ...p, velocityScale }))}
            />
            <SliderField
              id="ns-forcing"
              label="Forcing power"
              symbolTex="P_{\text{in}}"
              value={params.forcing}
              min={0}
              max={0.8}
              step={0.02}
              onChange={(forcing) => setParams((p) => ({ ...p, forcing }))}
            />
          </div>

          {params.preset === 'taylor-green' ? (
            <div className="rounded-lg border border-[#DCE2DC] bg-white p-3">
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-medium text-[#313D39]">Exact Energy ⟨K(t)⟩</span>
                <span className="font-mono text-[#1D4ED8]">
                  {params.viscosity === 0 ? 'Euler (conserved)' : 'dK/dt = −4νK + P'}
                </span>
              </div>
              <svg
                viewBox={`0 0 ${energyChart.w} ${energyChart.h}`}
                className="h-auto w-full"
                role="img"
                aria-label="Exact viscous kinetic energy decay of the 2D Taylor-Green vortex"
              >
                <rect
                  x={energyChart.padL}
                  y={energyChart.padT}
                  width={energyChart.w - energyChart.padL - energyChart.padR}
                  height={energyChart.h - energyChart.padT - energyChart.padB}
                  fill="#FAFBFA"
                  stroke="#E4E9E4"
                />
                <line
                  x1={energyChart.padL}
                  y1={energyChart.inviscidY}
                  x2={energyChart.w - energyChart.padR}
                  y2={energyChart.inviscidY}
                  stroke="#9AA5A1"
                  strokeDasharray="4 4"
                />
                <path d={energyChart.pathD} fill="none" stroke="#1D4ED8" strokeWidth="2.2" />
                <text
                  x={energyChart.padL - 5}
                  y={energyChart.padT + 9}
                  textAnchor="end"
                  fontSize="9"
                  fill="#52605C"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {energyChart.kMax.toFixed(2)}
                </text>
                <text
                  x={energyChart.w - energyChart.padR}
                  y={energyChart.h - 7}
                  textAnchor="end"
                  fontSize="9"
                  fill="#52605C"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  t (s) →
                </text>
              </svg>
            </div>
          ) : (
            <div className="space-y-2 rounded-lg border border-[#DCE2DC] bg-white p-4 text-xs leading-relaxed text-[#43504C]">
              <p className="font-medium text-[#141918]">Global Energy Decay</p>
              <p>
                {params.preset === 'stagnation'
                  ? 'Linear stagnation flow grows linearly with distance (|u| ∝ r), so total kinetic energy is unbounded on ℝ² and has no single exponential decay rate.'
                  : 'The cat’s-eye shear layer is a multi-mode nonlinear flow without an exact single-mode exponential decay law.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setParams((p) => ({ ...p, preset: 'taylor-green' }));
                  setSeed({ x: 1.2, y: 1.0 });
                }}
                className="min-h-[34px] rounded-md border border-[#1D4ED8]/40 bg-[#EEF2FF] px-3 py-1 text-xs font-medium text-[#1D4ED8] cursor-pointer hover:bg-[#E0E7FF]"
              >
                Switch to Taylor–Green for exact K(t)
              </button>
            </div>
          )}
        </aside>
      </section>

      {/* Deep Math Explanation */}
      <section className="grid grid-cols-1 gap-8 border-t border-[#DDE2DD] pt-8 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#141918]">
            Incompressible Navier–Stokes as a constraint equation
          </h2>
          <p className="text-sm leading-relaxed text-[#43504C]">
            In a constant-density fluid, pressure <MathText tex="p" /> acts like a geometric
            Lagrange multiplier enforcing zero divergence at every instant. Taking the curl removes
            pressure entirely and yields the vorticity transport law:
          </p>
          <div className="rounded-lg border border-[#DCE2DC] bg-white px-4 py-3 text-sm">
            <MathText
              display
              tex="\frac{\partial \mathbf{u}}{\partial t} + (\mathbf{u}\cdot\nabla)\mathbf{u} = -\frac{1}{\rho}\nabla p + \nu\nabla^2\mathbf{u} + \mathbf{f}, \qquad \nabla\cdot\mathbf{u} = 0"
            />
          </div>
          <p className="text-sm leading-relaxed text-[#43504C]">
            In 2D, the vortex-stretching term <MathText tex="(\boldsymbol{\omega}\cdot\nabla)\mathbf{u}" />{' '}
            vanishes identically. That keeps scalar vorticity materially conserved in inviscid Euler
            flow (<MathText tex="\nu = 0" />), acting just like energy contours in a 1-DOF
            Hamiltonian system with streamfunction <MathText tex="\psi(x,y)" /> playing the role of{' '}
            <MathText tex="H(q,p)" />.
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#141918]">
            Okubo–Weiss criterion & viscous energy dissipation
          </h2>
          <p className="text-sm leading-relaxed text-[#43504C]">
            Because <MathText tex="\mathrm{tr}(\nabla\mathbf{u}) = 0" />, local streamline topology
            depends solely on the determinant <MathText tex="Q = \Omega^2 - S^2" /> — the exact same
            Jacobian rule from Fixed Points:
          </p>
          <div className="rounded-lg border border-[#DCE2DC] bg-white px-4 py-3 text-sm">
            <MathText
              display
              tex="\frac{dK}{dt} = -\nu \mathcal{E} + P_{\mathrm{in}}, \qquad \mathcal{E} = \int |\boldsymbol{\omega}|^2\,dV, \qquad \mathrm{Re} = \frac{UL}{\nu}"
            />
          </div>
          <p className="text-sm leading-relaxed text-[#43504C]">
            When <MathText tex="\Omega > S" /> (<MathText tex="Q > 0" />), fluid elements rotate
            around elliptic centers. When <MathText tex="S > \Omega" /> (<MathText tex="Q < 0" />),
            hyperbolic stretching pulls gradients thinner, dramatically amplifying viscous
            dissipation <MathText tex="-\nu\mathcal{E}" /> at high Reynolds numbers.
          </p>
        </div>
      </section>

      <OlympiadSection problems={OLYMPIAD_PROBLEMS['navier-stokes']} />
    </div>
  );
}
