import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { MathText } from './components/MathText';

describe('PhaseLab integration tests', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders the hero basics and navigates all 8 progressive chapters via sidebar', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { name: /Phase space turns differential equations into geometry/i })
    ).toBeInTheDocument();

    const sidebarNav = screen.getByRole('navigation', { name: 'Primary' });
    const clickNav = (pattern: RegExp) => {
      const btn = Array.from(sidebarNav.querySelectorAll('button')).find((b) =>
        pattern.test(b.textContent ?? '')
      );
      expect(btn).toBeTruthy();
      fireEvent.click(btn!);
    };

    clickNav(/Hamiltonian Basics/i);
    expect(
      screen.getByRole('heading', { name: /Generalized coordinates, conjugate momentum, and phase portraits/i })
    ).toBeInTheDocument();

    clickNav(/Fixed Points/i);
    expect(
      screen.getByRole('heading', { name: /Equilibria, Jacobian flow, and bifurcation breakdown/i })
    ).toBeInTheDocument();

    clickNav(/Separatrices/i);
    expect(
      screen.getByRole('heading', { name: /Homoclinic loops, rotation, and period divergence/i })
    ).toBeInTheDocument();

    clickNav(/Liouville & Area/i);
    expect(
      screen.getByRole('heading', { name: /Incompressible phase fluid and dissipative contraction/i })
    ).toBeInTheDocument();

    clickNav(/Adiabatic Crossing/i);
    expect(
      screen.getByRole('heading', { name: /Action area conservation and separatrix capture/i })
    ).toBeInTheDocument();

    clickNav(/Stick-Slip Friction/i);
    expect(
      screen.getByRole('heading', { name: /Piecewise-smooth switching at v_rel = 0/i })
    ).toBeInTheDocument();

    clickNav(/Poincaré & Chaos/i);
    expect(
      screen.getByRole('heading', { name: /Stroboscopic maps, Liouville area, and attractors/i })
    ).toBeInTheDocument();

    clickNav(/Navier–Stokes/i);
    expect(
      screen.getByRole('heading', { name: /Incompressible flow, strain–vorticity geometry, and viscous decay/i })
    ).toBeInTheDocument();
  });

  it('toggles Olympiad hints and worked solutions progressively', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Start Chapter 01/i }));
    const hintBtn = screen.getAllByRole('button', { name: /Show hint/i })[0];
    fireEvent.click(hintBtn);
    expect(screen.getByText(/Geometric hint/i)).toBeInTheDocument();

    const solBtn = screen.getAllByRole('button', { name: /Show solution/i })[0];
    fireEvent.click(solBtn);
    expect(screen.getByText(/^Worked derivation$/i)).toBeInTheDocument();
  });

  it('preserves shared potential preset across chapters and resets cleanly', () => {
    render(<App />);
    const sidebarNav = screen.getByRole('navigation', { name: 'Primary' });
    const clickNav = (pattern: RegExp) => {
      const btn = Array.from(sidebarNav.querySelectorAll('button')).find((b) =>
        pattern.test(b.textContent ?? '')
      );
      fireEvent.click(btn!);
    };

    clickNav(/Fixed Points/i);
    fireEvent.click(screen.getByRole('button', { name: 'Duffing Well' }));

    clickNav(/Separatrices/i);
    expect(screen.getByRole('button', { name: 'Duffing Well' }).className).toContain('bg-white');

    fireEvent.click(screen.getByRole('button', { name: /Reset State/i }));
    expect(screen.getByRole('button', { name: 'Pendulum' }).className).toContain('bg-white');
  });

  it('recovers gracefully from corrupted localStorage JSON (Red Pill)', () => {
    window.localStorage.setItem('phaselab_shared_state_v1', '{not valid json');
    render(<App />);
    expect(screen.getAllByText('PhaseLab').length).toBeGreaterThan(0);
  });

  it('renders malformed LaTeX safely without throwing in MathText (Red Pill)', () => {
    const { container } = render(<MathText tex="\unknowncommand{broken" />);
    expect(container.textContent).toBeTruthy();
  });
});
