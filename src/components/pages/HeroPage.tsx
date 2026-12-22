import { ArrowRight } from 'lucide-react';
import { PageId, PhaseSpaceState } from '../../types/phaseSpace';
import { MathText } from '../MathText';
import { PhaseCanvas } from '../PhaseCanvas';

interface HeroPageProps {
  state: PhaseSpaceState;
  onNavigate: (page: PageId) => void;
  onSeedClick: (q: number, p: number) => void;
}

const MODULES: Array<{
  id: PageId;
  index: string;
  title: string;
  tex: string;
  summary: string;
}> = [
  {
    id: 'fixed-points',
    index: '01',
    title: 'Fixed Points & Linearization',
    tex: '\\det(\\mathbf{J} - \\lambda \\mathbf{I}) = 0',
    summary: 'Equilibria, Jacobian eigenvalues, stable and unstable manifolds, and cusp bifurcation breakdown.',
  },
  {
    id: 'separatrices',
    index: '02',
    title: 'Separatrices & Topology',
    tex: 'T(E) \\sim \\frac{1}{\\omega_0} \\ln\\left|\\frac{E_s}{E_s - E}\\right|',
    summary: 'Homoclinic and heteroclinic orbits, period divergence near saddles, and relativistic distortion.',
  },
  {
    id: 'adiabatic',
    index: '03',
    title: 'Adiabatic Invariants & Crossing',
    tex: 'I = \\frac{1}{2\\pi}\\oint p\\,dq',
    summary: 'Slow parameter modulation, action-angle area conservation, and sensitive separatrix capture.',
  },
  {
    id: 'friction',
    index: '04',
    title: 'Rolling-with-Slip Friction',
    tex: 's(q,p) = v_{\\mathrm{cm}} - R\\omega = 0',
    summary: 'Amontons-Coulomb switching surfaces, static friction cones, stick-slip locks, and energy loss.',
  },
  {
    id: 'poincare',
    index: '05',
    title: 'Poincaré Cuts & Driven Flow',
    tex: '\\nabla \\cdot \\mathbf{F} = -\\gamma_d / m',
    summary: 'Stroboscopic sampling, Liouville area preservation, resonant islands, and damped attractors.',
  },
  {
    id: 'navier-stokes',
    index: '06',
    title: 'Navier–Stokes & Fluid Topology',
    tex: '\\nabla\\cdot\\mathbf{u} = 0,\\; Q = \\Omega^2 - S^2',
    summary: 'Incompressible streamlines, strain–vorticity competition, Okubo–Weiss saddles, and viscous decay.',
  },
];

const BOTTLENECKS = [
  {
    title: 'Non-linear saddle flow',
    tex: '\\dot{q} = \\frac{\\partial H}{\\partial p},\\; \\dot{p} = -\\frac{\\partial H}{\\partial q}',
    text: 'Small-angle SHM replaces curved separatrices with ellipses. Near an unstable equilibrium, trajectories slow sharply and branch along stable and unstable eigendirections.',
  },
  {
    title: 'Separatrix capture & escape',
    tex: '\\Delta E = E - E_s',
    text: 'Crossing a critical energy contour switches motion abruptly between bound libration and unbounded rotation—turning adiabatic invariants invalid as the period diverges.',
  },
  {
    title: 'Piecewise-smooth switching',
    tex: '|f_s| \\le \\mu_s N',
    text: 'Coulomb friction creates a codimension-1 manifold where the vector field jumps discontinuously. Pure rolling exists only where the required static force lies inside the cone.',
  },
  {
    title: 'Driven stroboscopic cuts',
    tex: 't_n = t_0 + \\frac{2\\pi n}{\\Omega}',
    text: 'Periodic forcing breaks energy conservation. Sampling once per drive period converts a tangled 3D flow into a clean 2D map revealing invariant tori and attractors.',
  },
];

export function HeroPage({ state, onNavigate, onSeedClick }: HeroPageProps) {
  return (
    <div className="space-y-14 pb-16">
      {/* Hero Split */}
      <section className="grid grid-cols-1 gap-8 pt-6 lg:grid-cols-12 lg:items-stretch lg:pt-10">
        <div className="flex flex-col justify-center space-y-6 lg:col-span-5">
          <p className="text-xs font-medium tracking-wide text-[#52605C]">
            Classical Mechanics · Geometric Constraint Engine
          </p>
          <h1 className="font-display text-[clamp(2.15rem,3.8vw,3.4rem)] font-semibold leading-[1.08] tracking-tight text-[#141918]">
            Phase space turns differential equations into geometry
          </h1>
          <p className="max-w-[54ch] text-[15px] leading-relaxed text-[#43504C]">
            Standard courses stop at linearized simple harmonic motion. In Olympiad mechanics,
            the crucial physics lives in the global topology of{' '}
            <MathText tex="(q, p)" />: saddle manifolds, separatrix thresholds, friction switching
            planes, and stroboscopic maps of driven oscillators.
          </p>

          <div className="rounded-lg border border-[#DCE2DC] bg-white px-4 py-3 text-sm text-[#141918]">
            <MathText
              display
              tex="H(q,p) = T(p) + V(q) \quad\Longrightarrow\quad \dot{q} = \frac{\partial H}{\partial p},\quad \dot{p} = -\frac{\partial H}{\partial q} - \gamma_d \dot{q}"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('fixed-points')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#1E40AF] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              Start with Fixed Points
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('separatrices')}
              className="inline-flex min-h-[44px] items-center rounded-md border border-[#CBD3CD] bg-white px-5 py-2.5 text-sm font-medium text-[#141918] whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#EDF0EC] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              Explore Separatrices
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

      {/* Four Olympiad Bottlenecks */}
      <section className="space-y-6 border-t border-[#DDE2DD] pt-12">
        <div className="max-w-2xl space-y-2">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[#141918] sm:text-3xl">
            Why phase-space geometry matters
          </h2>
          <p className="text-[15px] leading-relaxed text-[#43504C]">
            Instead of solving for <MathText tex="q(t)" /> explicitly, treat energy contours and
            switching surfaces as geometric constraints that dictate every allowed motion.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {BOTTLENECKS.map((item) => (
            <div key={item.title} className="space-y-2.5 border-t border-[#DCE2DC] pt-4">
              <h3 className="font-display text-base font-semibold text-[#141918]">{item.title}</h3>
              <div className="text-xs text-[#1D4ED8]">
                <MathText tex={item.tex} />
              </div>
              <p className="text-sm leading-relaxed text-[#43504C]">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Five Core Modules Directory */}
      <section className="space-y-6 border-t border-[#DDE2DD] pt-12">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#141918] sm:text-3xl">
              Six focused concept pages
            </h2>
            <p className="text-[15px] text-[#43504C]">
              Every module shares one continuous <MathText tex="(q, p, m, \gamma, V, \mu_s, \mu_k)" /> state contract.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((mod) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => onNavigate(mod.id)}
              className="group flex h-full flex-col justify-between rounded-lg border border-[#DCE2DC] bg-white p-5 text-left cursor-pointer transition-colors hover:border-[#1D4ED8]/50 hover:bg-[#FCFDFB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#52605C]">
                  <span className="font-mono tabular-nums">{mod.index}</span>
                  <ArrowRight className="h-4 w-4 text-[#85928E] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1D4ED8]" />
                </div>
                <h3 className="font-display text-lg font-semibold text-[#141918]">{mod.title}</h3>
                <div className="rounded bg-[#F6F7F5] px-3 py-2 text-xs text-[#141918]">
                  <MathText tex={mod.tex} />
                </div>
                <p className="text-sm leading-relaxed text-[#43504C]">{mod.summary}</p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
