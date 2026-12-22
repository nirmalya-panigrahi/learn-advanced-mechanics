import { evalHamiltonian, evalPotential, POTENTIAL_META } from '../physics/potentials';
import { PhaseSpaceState, ViewportBounds } from '../types/phaseSpace';

interface PotentialCurveChartProps {
  state: PhaseSpaceState;
  bounds?: ViewportBounds;
  title?: string;
}

export function PotentialCurveChart({ state, bounds, title = 'Potential Landscape V(q)' }: PotentialCurveChartProps) {
  const view = bounds ?? POTENTIAL_META[state.potential].defaultBounds;
  const w = 420;
  const h = 156;
  const padL = 38;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const samples = 120;

  const qs: number[] = [];
  const vs: number[] = [];
  for (let i = 0; i <= samples; i++) {
    const q = view.qMin + (i / samples) * (view.qMax - view.qMin);
    const v = evalPotential(q, state);
    qs.push(q);
    vs.push(Number.isFinite(v) ? Math.max(-8, Math.min(8, v)) : 0);
  }

  const E = evalHamiltonian(state.q, state.p, state);
  const vMin = Math.min(...vs, E) - 0.3;
  const vMax = Math.max(...vs, E) + 0.35;
  const spanV = Math.max(0.5, vMax - vMin);

  const sx = (q: number) => padL + ((q - view.qMin) / (view.qMax - view.qMin)) * (w - padL - padR);
  const sy = (v: number) => padT + (1 - (v - vMin) / spanV) * (h - padT - padB);

  const pathD = qs
    .map((q, i) => `${i === 0 ? 'M' : 'L'} ${sx(q).toFixed(1)} ${sy(vs[i]).toFixed(1)}`)
    .join(' ');

  const eClamped = Math.max(vMin, Math.min(vMax, E));
  const ey = sy(eClamped);
  const qx = sx(Math.max(view.qMin, Math.min(view.qMax, state.q)));
  const qy = sy(Math.max(vMin, Math.min(vMax, evalPotential(state.q, state))));

  return (
    <div className="rounded-lg border border-[#DCE2DC] bg-white p-3">
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="font-medium text-[#313D39]">{title}</span>
        <span className="font-mono tabular-nums text-[#1D4ED8]">E = {E.toFixed(2)}</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" role="img" aria-label="Potential energy curve with total energy line">
        <rect x={padL} y={padT} width={w - padL - padR} height={h - padT - padB} fill="#FAFBFA" stroke="#E4E9E4" />
        <line x1={padL} y1={ey} x2={w - padR} y2={ey} stroke="#1D4ED8" strokeWidth="1.5" strokeDasharray="5 4" />
        <path d={pathD} fill="none" stroke="#313D39" strokeWidth="2" />
        <line x1={qx} y1={ey} x2={qx} y2={qy} stroke="#0F766E" strokeWidth="1.5" />
        <circle cx={qx} cy={qy} r="3.5" fill="#0F766E" />
        <circle cx={qx} cy={ey} r="3.5" fill="#1D4ED8" />
        <text x={padL - 5} y={ey + 3.5} textAnchor="end" fontSize="9.5" fill="#1D4ED8" fontFamily="IBM Plex Mono, monospace">
          E
        </text>
        <text x={w - padR} y={h - 8} textAnchor="end" fontSize="9.5" fill="#52605C" fontFamily="IBM Plex Mono, monospace">
          q
        </text>
        <text x={padL} y={h - 8} textAnchor="start" fontSize="9.5" fill="#52605C" fontFamily="IBM Plex Mono, monospace">
          {view.qMin.toFixed(1)}
        </text>
        <text x={padL + (w - padL - padR) / 2} y={h - 8} textAnchor="middle" fontSize="9.5" fill="#52605C" fontFamily="IBM Plex Mono, monospace">
          {(0.5 * (view.qMin + view.qMax)).toFixed(1)}
        </text>
      </svg>
    </div>
  );
}
