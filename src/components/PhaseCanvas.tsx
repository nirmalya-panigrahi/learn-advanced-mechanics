import React, { useEffect, useRef } from 'react';
import {
  evalForce,
  evalHamiltonian,
  evalVelocity,
  getFixedPoints,
  getSeparatrixEnergy,
  momentumFromEnergy,
  POTENTIAL_META,
} from '../physics/potentials';
import { computeActionIntegral, integrateTrajectory } from '../physics/integrators';
import { PhasePoint, PhaseSpaceState, ViewportBounds } from '../types/phaseSpace';
import { useCanvasSize } from '../hooks/useCanvasSize';

interface PhaseCanvasProps {
  state: PhaseSpaceState;
  bounds?: ViewportBounds;
  height?: number;
  highlightSeparatrix?: boolean;
  showVectorField?: boolean;
  showLinearizationAround?: { q: number; p: number } | null;
  activeTrajectory?: PhasePoint[];
  onSeedClick?: (q: number, p: number) => void;
  ariaLabel?: string;
}

export function PhaseCanvas({
  state,
  bounds,
  height = 430,
  highlightSeparatrix = true,
  showVectorField = true,
  showLinearizationAround = null,
  activeTrajectory,
  onSeedClick,
  ariaLabel = 'Interactive phase space portrait',
}: PhaseCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(wrapperRef, height);
  const view = bounds ?? POTENTIAL_META[state.potential].defaultBounds;

  const toCanvas = (q: number, p: number, w: number, h: number): [number, number] => {
    const padL = 46;
    const padR = 18;
    const padT = 18;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const x = padL + ((q - view.qMin) / (view.qMax - view.qMin)) * plotW;
    const y = padT + (1 - (p - view.pMin) / (view.pMax - view.pMin)) * plotH;
    return [x, y];
  };

  const fromCanvas = (x: number, y: number, w: number, h: number): { q: number; p: number } => {
    const padL = 46;
    const padR = 18;
    const padT = 18;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const q = view.qMin + ((x - padL) / plotW) * (view.qMax - view.qMin);
    const p = view.pMin + (1 - (y - padT) / plotH) * (view.pMax - view.pMin);
    return { q, p };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width: w, height: h, dpr } = size;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Clear paper surface
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    const padL = 46;
    const padR = 18;
    const padT = 18;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    // Subtle grid
    ctx.strokeStyle = '#ECEFEB';
    ctx.lineWidth = 1;
    const xTicks = 8;
    const yTicks = 6;
    for (let i = 0; i <= xTicks; i++) {
      const q = view.qMin + (i / xTicks) * (view.qMax - view.qMin);
      const [cx] = toCanvas(q, 0, w, h);
      ctx.beginPath();
      ctx.moveTo(cx, padT);
      ctx.lineTo(cx, h - padB);
      ctx.stroke();
    }
    for (let j = 0; j <= yTicks; j++) {
      const p = view.pMin + (j / yTicks) * (view.pMax - view.pMin);
      const [, cy] = toCanvas(0, p, w, h);
      ctx.beginPath();
      ctx.moveTo(padL, cy);
      ctx.lineTo(w - padR, cy);
      ctx.stroke();
    }

    // Clip to plot area
    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, plotW, plotH);
    ctx.clip();

    // Principal axes q=0 and p=0
    ctx.strokeStyle = '#BAC4BE';
    ctx.lineWidth = 1.25;
    if (view.qMin <= 0 && view.qMax >= 0) {
      const [x0] = toCanvas(0, 0, w, h);
      ctx.beginPath();
      ctx.moveTo(x0, padT);
      ctx.lineTo(x0, h - padB);
      ctx.stroke();
    }
    if (view.pMin <= 0 && view.pMax >= 0) {
      const [, y0] = toCanvas(0, 0, w, h);
      ctx.beginPath();
      ctx.moveTo(padL, y0);
      ctx.lineTo(w - padR, y0);
      ctx.stroke();
    }

    // Optional action-angle shaded region for the active seed energy
    const seedEnergy = evalHamiltonian(state.q, state.p, state);
    if (state.overlays.showActionShading) {
      const { polygon } = computeActionIntegral(seedEnergy, state, 180);
      if (polygon.length > 4) {
        ctx.beginPath();
        polygon.forEach((pt, idx) => {
          const [cx, cy] = toCanvas(pt.q, pt.p, w, h);
          if (idx === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        });
        ctx.closePath();
        ctx.fillStyle = 'rgba(15, 118, 110, 0.11)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 118, 110, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Energy contours H(q, p) = E
    if (state.overlays.showContours) {
      const eSep = getSeparatrixEnergy(state);
      const levels: number[] = [];
      const k = Math.max(0.05, state.barrier);
      if (state.potential === 'pendulum') {
        for (const f of [0.25, 0.6, 1.0, 1.45, 1.85, 2.35, 3.0, 3.9]) levels.push(f * k);
      } else if (state.potential === 'duffing') {
        for (const f of [-0.21, -0.15, -0.09, -0.03, 0.12, 0.35, 0.7, 1.15]) levels.push(f * k);
      } else if (state.potential === 'washboard') {
        const base = eSep ?? 0;
        for (let i = -3; i <= 5; i++) levels.push(base + i * 0.55 * k);
      } else {
        for (const e of [-0.45, -0.32, -0.2, -0.1, 0.08, 0.25, 0.55, 0.95]) levels.push(e * k);
      }

      const drawContour = (E: number, stroke: string, lw: number, dashed = false) => {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.setLineDash(dashed ? [6, 4] : []);
        const samples = 260;
        const dq = (view.qMax - view.qMin) / samples;
        for (const sign of [1, -1]) {
          let drawing = false;
          ctx.beginPath();
          for (let i = 0; i <= samples; i++) {
            const q = view.qMin + i * dq;
            const pMag = momentumFromEnergy(q, E, state);
            if (pMag === null) {
              drawing = false;
              continue;
            }
            const [cx, cy] = toCanvas(q, sign * pMag, w, h);
            if (!drawing) {
              ctx.moveTo(cx, cy);
              drawing = true;
            } else {
              ctx.lineTo(cx, cy);
            }
          }
          ctx.stroke();
        }
        ctx.setLineDash([]);
      };

      for (const E of levels) {
        drawContour(E, 'rgba(67, 80, 76, 0.26)', 1);
      }

      if (highlightSeparatrix && eSep !== null) {
        drawContour(eSep, '#C2410C', 2.0, true);
      }
    }

    // Vector field arrows
    if (showVectorField) {
      const cols = 15;
      const rows = 9;
      ctx.strokeStyle = 'rgba(20, 25, 24, 0.28)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= cols; i++) {
        const q = view.qMin + ((i + 0.5) / (cols + 1)) * (view.qMax - view.qMin);
        for (let j = 0; j <= rows; j++) {
          const p = view.pMin + ((j + 0.5) / (rows + 1)) * (view.pMax - view.pMin);
          const v = evalVelocity(p, state);
          const f = evalForce(q, state) - state.damping * v;
          const mag = Math.hypot(v, f);
          if (mag < 1e-4) continue;
          const len = Math.min(13, 5 + 3.5 * Math.log1p(mag));
          const ux = (v / mag) * len;
          const uy = -(f / mag) * len;
          const [cx, cy] = toCanvas(q, p, w, h);
          ctx.beginPath();
          ctx.moveTo(cx - ux * 0.45, cy - uy * 0.45);
          ctx.lineTo(cx + ux * 0.55, cy + uy * 0.55);
          ctx.stroke();
          // Tiny arrowhead
          const angle = Math.atan2(uy, ux);
          ctx.beginPath();
          ctx.moveTo(cx + ux * 0.55, cy + uy * 0.55);
          ctx.lineTo(cx + ux * 0.55 - 3.5 * Math.cos(angle - 0.55), cy + uy * 0.55 - 3.5 * Math.sin(angle - 0.55));
          ctx.moveTo(cx + ux * 0.55, cy + uy * 0.55);
          ctx.lineTo(cx + ux * 0.55 - 3.5 * Math.cos(angle + 0.55), cy + uy * 0.55 - 3.5 * Math.sin(angle + 0.55));
          ctx.stroke();
        }
      }
    }

    // Poincare section plane overlay (q = 0 or p = 0 strobe line)
    if (state.overlays.showPoincarePlane) {
      const planeQ = state.potential === 'centrifugal' ? 2.0 : 0;
      const [px] = toCanvas(planeQ, 0, w, h);
      ctx.save();
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 1.75;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(px, padT);
      ctx.lineTo(px, h - padB);
      ctx.stroke();
      ctx.fillStyle = '#B45309';
      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.fillText('Σ plane', px + 6, padT + 14);
      ctx.restore();
    }

    // Linearization tangent ellipse / cross-hair if requested
    if (showLinearizationAround) {
      const [cx, cy] = toCanvas(showLinearizationAround.q, showLinearizationAround.p, w, h);
      ctx.save();
      ctx.strokeStyle = 'rgba(29, 78, 216, 0.35)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(cx, cy, 46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Fixed points & local eigendirections
    const fps = getFixedPoints(state);
    for (const fp of fps) {
      if (fp.q < view.qMin - 0.5 || fp.q > view.qMax + 0.5) continue;
      const [fx, fy] = toCanvas(fp.q, fp.p, w, h);

      if (state.overlays.showEigendirections && fp.type === 'saddle') {
        fp.eigenvectors.forEach((vec, idx) => {
          const isUnstable = idx === 0;
          ctx.strokeStyle = isUnstable ? '#C2410C' : '#0F766E';
          ctx.lineWidth = 2;
          const scale = 58;
          ctx.beginPath();
          ctx.moveTo(fx - vec[0] * scale, fy + vec[1] * scale);
          ctx.lineTo(fx + vec[0] * scale, fy - vec[1] * scale);
          ctx.stroke();
        });
      }

      // Draw marker with distinct geometry for color-blind accessibility
      ctx.beginPath();
      if (fp.type === 'saddle') {
        ctx.moveTo(fx, fy - 6.5);
        ctx.lineTo(fx + 6.5, fy);
        ctx.lineTo(fx, fy + 6.5);
        ctx.lineTo(fx - 6.5, fy);
        ctx.closePath();
        ctx.fillStyle = '#C2410C';
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (fp.type === 'cusp') {
        ctx.rect(fx - 5.5, fy - 5.5, 11, 11);
        ctx.fillStyle = '#B45309';
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
        ctx.arc(fx, fy, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#0F766E';
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Trajectory history buffer
    if (state.overlays.showHistory && state.history.length > 1) {
      ctx.strokeStyle = 'rgba(29, 78, 216, 0.25)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      state.history.forEach((pt, idx) => {
        const [cx, cy] = toCanvas(pt.q, pt.p, w, h);
        if (idx === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.stroke();
    }

    // Primary active trajectory
    const traj = activeTrajectory ?? integrateTrajectory(state.q, state.p, state, 380, 0.03, false);
    if (traj.length > 1) {
      ctx.strokeStyle = '#1D4ED8';
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      let lastX = 0;
      let lastY = 0;
      traj.forEach((pt, idx) => {
        const [cx, cy] = toCanvas(pt.q, pt.p, w, h);
        if (idx === 0 || Math.hypot(cx - lastX, cy - lastY) > plotW * 0.65) {
          ctx.moveTo(cx, cy);
        } else {
          ctx.lineTo(cx, cy);
        }
        lastX = cx;
        lastY = cy;
      });
      ctx.stroke();
    }

    // Active seed point (q, p)
    const [sx, sy] = toCanvas(state.q, state.p, w, h);
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#1D4ED8';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();

    // Plot frame border
    ctx.strokeStyle = '#CFD6D0';
    ctx.lineWidth = 1;
    ctx.strokeRect(padL, padT, plotW, plotH);

    // Axis ticks and numeric labels
    ctx.fillStyle = '#52605C';
    ctx.font = '400 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i <= 4; i++) {
      const q = view.qMin + (i / 4) * (view.qMax - view.qMin);
      const [cx] = toCanvas(q, 0, w, h);
      ctx.fillText(q.toFixed(1), cx, h - padB + 15);
    }

    ctx.textAlign = 'right';
    for (let j = 0; j <= 4; j++) {
      const p = view.pMin + (j / 4) * (view.pMax - view.pMin);
      const [, cy] = toCanvas(0, p, w, h);
      ctx.fillText(p.toFixed(1), padL - 7, cy + 4);
    }

    // Axis titles
    ctx.fillStyle = '#313D39';
    ctx.font = 'italic 500 12px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('q (generalized coordinate)', padL + plotW / 2, h - 6);

    ctx.save();
    ctx.translate(14, padT + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('p (conjugate momentum)', 0, 0);
    ctx.restore();
  }, [size, state, view, highlightSeparatrix, showVectorField, showLinearizationAround, activeTrajectory]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!onSeedClick || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const { q, p } = fromCanvas(x, y, size.width, size.height);
    if (q >= view.qMin && q <= view.qMax && p >= view.pMin && p <= view.pMax) {
      onSeedClick(q, p);
    }
  };

  return (
    <div
      ref={wrapperRef}
      style={{ height }}
      className="relative w-full overflow-hidden rounded-lg border border-[#DCE2DC] bg-white"
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={ariaLabel}
        onClick={handleClick}
        className={`block h-full w-full ${onSeedClick ? 'cursor-crosshair' : ''}`}
      />
    </div>
  );
}
