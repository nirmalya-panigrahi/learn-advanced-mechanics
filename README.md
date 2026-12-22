# PhaseLab — Interactive Phase-Space Geometry Lab

![React](https://img.shields.io/badge/React-19-1D4ED8?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-0F766E?style=flat-square&logo=tailwindcss&logoColor=white)
![KaTeX](https://img.shields.io/badge/Math-KaTeX-141918?style=flat-square)
![Vitest](https://img.shields.io/badge/Tests-Vitest-C2410C?style=flat-square)

An interactive, math-first phase-space laboratory designed for classical mechanics and Olympiad physics. Instead of treating $(q, p)$ plots as decorative sketches, **PhaseLab** models phase space as a geometric constraint engine covering the core bottlenecks that linear SHM leaves out.

## Core Modules

1. **Overview (Hero)** — Contrasts small-angle SHM with global Hamiltonian geometry, featuring an interactive click-to-seed portrait.
2. **Fixed Points & Linearization** — Equilibria, Jacobian eigenvalues, stable/unstable manifolds ($E^s, E^u$), and saddle-node cusp bifurcation breakdown on the tilted washboard.
3. **Separatrices & Topology** — Homoclinic (Duffing) and heteroclinic (pendulum) orbits, logarithmic period divergence near saddles, centrifugal escape barriers, and relativistic $\gamma$ distortion.
4. **Adiabatic Invariants & Crossing** — Closed-loop action integral $I = \frac{1}{2\pi}\oint p\,dq$, area shading, and a multi-trajectory ensemble demonstrating sensitive left/right well capture.
5. **Rolling-with-Slip Friction** — Piecewise-smooth Amontons-Coulomb switching surface $s = v - R\omega = 0$, static friction cone criterion, sliding manifolds, and energy dissipation $\dot{E} = f_k v_{\mathrm{rel}}$.
6. **Poincaré Cuts & Driven Flow** — Stroboscopic sampling at drive period $T = 2\pi/\Omega$, Liouville area preservation ($\gamma_d = 0$) vs. dissipative contraction onto periodic and chaotic attractors.
7. **Navier–Stokes & Fluid Topology** — Divergence-free 2D flow geometry, Okubo–Weiss strain vs. vorticity criterion ($Q = \Omega^2 - S^2$), stagnation/Taylor–Green/shear presets, and viscous enstrophy dissipation $dK/dt = -\nu\mathcal{E} + P_{\text{in}}$.

## Architecture

```mermaid
flowchart TD
    State["usePhaseSpaceState\n(Shared Canvas State Contract)"]
    Physics["Physics Engine\npotentials.ts · integrators.ts"]
    UI["Shared UI\nPhaseCanvas · MathText (KaTeX) · SharedToolbar"]

    State --> Hero["Hero Overview"]
    State --> FP["01. Fixed Points"]
    State --> Sep["02. Separatrices"]
    State --> Ad["03. Adiabatic"]
    State --> Fr["04. Stick-Slip"]
    State --> Po["05. Poincaré"]
    NS["navierStokes.ts"] --> NSPage["06. Navier–Stokes"]

    Physics --> FP
    Physics --> Sep
    Physics --> Ad
    Physics --> Fr
    Physics --> Po

    UI --> Hero
    UI --> FP
    UI --> Sep
    UI --> Ad
    UI --> Fr
    UI --> Po
    UI --> NSPage
```

## Shared State Contract

All modules bind to one persistent `PhaseSpaceState` schema stored safely in memory (with `localStorage` persistence for preferences):

- **Coordinates & Metric**: generalized coordinate $q$, conjugate momentum $p$, mass $m$, relativistic toggle and speed scale $c$.
- **Potential & Drive**: `pendulum`, `duffing`, `washboard`, and `centrifugal` presets; barrier scale $k$, tilt $\tau$, angular momentum $L$, drive amplitude $\varepsilon$, drive frequency $\Omega$, damping $\gamma_d$.
- **Friction & Switching**: $\mu_s, \mu_k$, inertia factor $\chi = I/(mR^2)$, incline angle $\theta$, and switching indicator $s(q, p) = v_{\mathrm{rel}}$.
- **Overlays**: energy contours, eigendirections, action-angle shading, Poincaré section plane, and trajectory history buffer.

## Local Development

```bash
npm install
npm run dev
```

## Testing & Verification

```bash
npm run test     # Vitest unit and integration suite
npm run lint     # TypeScript type-check
npm run build    # Production Vite bundle
```

## Deployment

Automated GitHub Pages deployment is configured via `.github/workflows/deploy.yml` on every push to `main`. `vite.config.ts` sets `base` conditionally when running inside GitHub Actions so static assets resolve reliably both locally and on GitHub Pages.
