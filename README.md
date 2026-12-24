# PhaseLab — Interactive Phase-Space Geometry Atlas

![React](https://img.shields.io/badge/React-19-1D4ED8?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-0F766E?style=flat-square&logo=tailwindcss&logoColor=white)
![KaTeX](https://img.shields.io/badge/Math-KaTeX-141918?style=flat-square)
![Vitest](https://img.shields.io/badge/Tests-Vitest-C2410C?style=flat-square)

An interactive, math-first phase-space laboratory designed for classical mechanics and Olympiad physics. Organized with a progressive **left side navigation bar** across four parts and eight chapters—each featuring live interactive graphics, KaTeX derivations, and **16 worked Olympiad problems** with expandable hints and solutions.

## Learning Progression (00–08)

- **00 · Overview & Basics (Hero)** — Fundamentals of $(q, p)$ state space, energy level maps, flow direction, and the complete roadmap.
- **Part I · Foundations**
  - **01 · Hamiltonian Basics** — Generalized coordinates, conjugate momentum $p = \partial L/\partial\dot{q}$, Legendre transform, turning points, and uniqueness.
  - **02 · Fixed Points & Linearization** — Equilibria, Jacobian eigenvalues, stable/unstable manifolds ($E^s, E^u$), and saddle-node cusp bifurcations.
- **Part II · Topology & Area**
  - **03 · Separatrices & Topology** — Homoclinic (Duffing) and heteroclinic (pendulum) orbits, logarithmic period divergence, centrifugal & relativistic $\gamma$ distortion.
  - **04 · Liouville & Phase Area** — Live phase-fluid patch advection, shoelace area calculation, divergence theorem, and exponential dissipative contraction.
  - **05 · Adiabatic Invariants & Crossing** — Closed-loop action integral $I = \frac{1}{2\pi}\oint p\,dq$, adiabatic breakdown at saddles, and capture probability ensemble.
- **Part III · Non-Smooth & Driven**
  - **06 · Rolling-with-Slip Friction** — Piecewise-smooth Amontons–Coulomb switching surface $s = v - R\omega = 0$, static friction cone, and energy dissipation.
  - **07 · Poincaré Cuts & Driven Flow** — Stroboscopic sampling at $T = 2\pi/\Omega$, KAM resonant islands, homoclinic tangles, and chaotic attractors.
- **Part IV · Continuum Flow**
  - **08 · Navier–Stokes & Fluid Topology** — Divergence-free 2D flow geometry, Okubo–Weiss $Q = \Omega^2 - S^2$ criterion, Taylor–Green exact decay, and shear layers.

## Architecture

```mermaid
flowchart LR
    Sidebar["Sidebar Navigation\n(Parts I–IV · 00–08)"] --> App["App Shell\n(usePhaseSpaceState)"]
    App --> Physics["Physics Engine\npotentials · integrators · liouville · navierStokes"]
    App --> Problems["Olympiad Bank\n16 Worked Problems (KaTeX)"]
    Physics --> Pages["Interactive Concept Pages (01–08)"]
    Problems --> Pages
```

## Local Development & Verification

```bash
npm install
npm run dev      # Start Vite dev server
npm run test     # Vitest unit & integration suite
npm run lint     # TypeScript type-check
npm run build    # Production build
```

## Deployment

Automated GitHub Pages deployment is configured via `.github/workflows/deploy.yml` on push to `main`.
