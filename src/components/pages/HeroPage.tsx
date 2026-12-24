import { ArrowRight } from 'lucide-react';
import { PageId, PhaseSpaceState } from '../../types/phaseSpace';
import { NAV_GROUPS } from '../Sidebar';
import { MathText } from '../MathText';
import { PhaseCanvas } from '../PhaseCanvas';

interface HeroPageProps {
  state: PhaseSpaceState;
  onNavigate: (page: PageId) => void;
  onSeedClick: (q: number, p: number) => void;
}

const MODULE_DETAILS: Record<
  Exclude<PageId, 'hero'>,
  { tex: string; summary: string }
> = {
  foundations: {
    tex: 'p = \\partial L/\\partial\\dot{q},\\; H = p\\dot{q} - L',
    summary: 'Translate second-order ODEs into first-order flows, read turning points from V(q), and see why orbits never cross.',
  },
  'fixed-points': {
    tex: '\\det(\\mathbf{J} - \\lambda\\mathbf{I}) = 0',
    summary: 'Classify centers, saddles, foci, and cusps via Jacobian eigenvalues and Hartman–Grobman breakdown.',
  },
  separatrices: {
    tex: 'T(E) \\sim \\frac{2}{\\lambda}\\ln\\left|\\frac{C}{E_s - E}\\right|',
    summary: 'Homoclinic and heteroclinic loops, libration vs. rotation, logarithmic period divergence, and relativistic γ.',
  },
  liouville: {
    tex: '\\nabla\\cdot\\mathbf{F} = -\\gamma_d/m',
    summary: 'Watch a phase-fluid patch shear under Hamiltonian flow while preserving exact area—or contract with damping.',
  },
  adiabatic: {
    tex: 'I = \\frac{1}{2\\pi}\\oint p\\,dq',
    summary: 'Slow parameter sweeps, adiabatic invariants, failure at saddles, and sensitive left/right well capture.',
  },
  friction: {
    tex: 's = v - R\\omega = 0,\\; |f_s| \\le \\mu_s N',
    summary: 'Piecewise-smooth Amontons–Coulomb switching, static friction cones, rolling lock-in, and dissipation.',
  },
  poincare: {
    tex: 't_n = t_0 + \\frac{2\\pi n}{\\Omega}',
    summary: 'Stroboscopic cuts of periodically driven systems, KAM resonant islands, homoclinic tangles, and chaos.',
  },
  'navier-stokes': {
    tex: '\\nabla\\cdot\\mathbf{u} = 0,\\; Q = \\Omega^2 - S^2',
    summary: '2D incompressible streamlines, Okubo–Weiss strain vs. vorticity, Taylor–Green exact decay, and enstrophy.',
  },
};

const BASICS = [
  {
    title: 'What is a state?',
    tex: '\\mathbf{z} = (q,\\, p)',
    text: 'Knowing position q alone does not predict the future. Pairing generalized position q with conjugate momentum p uniquely specifies the entire instantaneous state of a 1-DOF system.',
  },
  {
    title: 'Why energy is a map',
    tex: 'H(q, p) = E',
    text: 'For conservative systems, energy stays constant along motion. Plotting level curves of H(q, p) sketches every possible trajectory immediately—without solving for q(t) in closed form.',
  },
  {
    title: 'Direction of flow',
    tex: '\\dot{q} = \\frac{p}{m},\\; \\dot{p} = -V\'(q)',
    text: 'Upper half-plane points (p > 0) always move right; lower half-plane points (p < 0) always move left. Wherever p = 0 and force is non-zero, curves cross the axis vertically.',
  },
  {
    title: 'Why bridges matter',
    tex: 'A(t) = A_0 e^{-\\gamma_d t/m}',
    text: 'Linearization handles small angles well. Adding Hamiltonian Basics (01) and Liouville Area (04) bridges cleanly from textbook SHM all the way to separatrices, chaos, and fluids.',
  },
];

export function HeroPage({ state, onNavigate, onSeedClick }: HeroPageProps) {
  return (
    <div className="space-y-12 pb-16">
      {/* Hero Split */}
      <section className="grid grid-cols-1 gap-8 pt-4 lg:grid-cols-12 lg:items-stretch lg:pt-8">
        <div className="flex flex-col justify-center space-y-5 lg:col-span-5">
          <p className="text-xs font-medium tracking-wide text-[#52605C]">
            Classical Mechanics · Guided Phase-Space Atlas
          </p>
          <h1 className="font-display text-[clamp(2rem,3.4vw,3.15rem)] font-semibold leading-[1.08] tracking-tight text-[#141918]">
            Phase space turns differential equations into geometry
          </h1>
          <p className="max-w-[54ch] text-[15px] leading-relaxed text-[#43504C]">
            Start from the fundamentals of <MathText tex="(q, p)" /> coordinates and Hamiltonian
            contours, then progress step by step through saddle bifurcations, separatrices,
            Liouville area, adiabatic crossing, friction switching, Poincaré chaos, and
            incompressible Navier–Stokes flow—each paired with worked Olympiad problems.
          </p>

          <div className="rounded-lg border border-[#DCE2DC] bg-white px-4 py-3 text-sm text-[#141918]">
            <MathText
              display
              tex="H(q,p) = T(p) + V(q) \;\Longrightarrow\; \dot{q} = \frac{\partial H}{\partial p},\quad \dot{p} = -\frac{\partial H}{\partial q} - \gamma_d\dot{q}"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('foundations')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#1E40AF] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              Start Chapter 01
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('separatrices')}
              className="inline-flex min-h-[44px] items-center rounded-md border border-[#CBD3CD] bg-white px-5 py-2.5 text-sm font-medium text-[#141918] whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#EDF0EC] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              Jump to Separatrices
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 lg:col-span-7">
          <PhaseCanvas
            state={{ ...state, overlays: { ...state.overlays, showContours: true, showEigendirections: true } }}
            height={420}
            onSeedClick={onSeedClick}
            ariaLabel="Interactive introductory pendulum phase portrait"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52605C]">
            <span>Click anywhere on the plane to seed a new initial condition.</span>
            <span className="font-mono tabular-nums text-[#313D39]">
              q = {state.q.toFixed(2)} · p = {state.p.toFixed(2)}
            </span>
          </div>
        </div>
      </section>

      {/* Basics Primer */}
      <section className="space-y-6 border-t border-[#DDE2DD] pt-10">
        <div className="max-w-2xl space-y-2">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[#141918] sm:text-3xl">
            Phase-space basics in four rules
          </h2>
          <p className="text-[15px] leading-relaxed text-[#43504C]">
            Every chapter in this atlas builds on the same geometric reading of state space.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {BASICS.map((item) => (
            <div key={item.title} className="space-y-2 border-t border-[#DCE2DC] pt-4">
              <h3 className="font-display text-base font-semibold text-[#141918]">{item.title}</h3>
              <div className="text-xs text-[#1D4ED8]">
                <MathText tex={item.tex} />
              </div>
              <p className="text-sm leading-relaxed text-[#43504C]">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Grouped 4-Part / 8-Chapter Progression */}
      <section className="space-y-8 border-t border-[#DDE2DD] pt-10">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[#141918] sm:text-3xl">
            Recommended learning progression (01–08)
          </h2>
          <p className="text-[15px] text-[#43504C]">
            Two bridge chapters—<em>Hamiltonian Basics (01)</em> and{' '}
            <em>Liouville &amp; Area (04)</em>—close the conceptual gaps between standard textbook
            oscillators, adiabatic capture, chaos, and continuum fluid topology.
          </p>
        </div>

        <div className="space-y-8">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-3">
              <h3 className="text-xs font-semibold tracking-wide text-[#52605C]">{group.title}</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {group.items.map((item) => {
                  const detail = MODULE_DETAILS[item.id as Exclude<PageId, 'hero'>];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavigate(item.id)}
                      className="group flex h-full flex-col justify-between rounded-lg border border-[#DCE2DC] bg-white p-5 text-left cursor-pointer transition-colors hover:border-[#1D4ED8]/50 hover:bg-[#FCFDFB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs text-[#52605C]">
                          <span className="font-mono tabular-nums">{item.index}</span>
                          <ArrowRight className="h-4 w-4 text-[#85928E] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1D4ED8]" />
                        </div>
                        <h4 className="font-display text-lg font-semibold text-[#141918]">
                          {item.label}
                        </h4>
                        <div className="rounded bg-[#F6F7F5] px-3 py-2 text-xs text-[#141918]">
                          <MathText tex={detail.tex} />
                        </div>
                        <p className="text-sm leading-relaxed text-[#43504C]">{detail.summary}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
