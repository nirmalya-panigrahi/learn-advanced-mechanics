import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { MathText } from './components/MathText';

describe('PhaseLab integration tests', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders the hero overview and navigates across all five concept pages', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { name: /Phase space turns differential equations into geometry/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /^Fixed Points$/i })[0]);
    expect(
      screen.getByRole('heading', { name: /Equilibria, Jacobian flow, and bifurcation breakdown/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /^Separatrices$/i })[0]);
    expect(
      screen.getByRole('heading', { name: /Homoclinic loops, rotation, and period divergence/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /^Adiabatic$/i })[0]);
    expect(
      screen.getByRole('heading', { name: /Action area conservation and separatrix capture/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /^Stick-Slip$/i })[0]);
    expect(
      screen.getByRole('heading', { name: /Piecewise-smooth switching at v_rel = 0/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /^Poincaré$/i })[0]);
    expect(
      screen.getByRole('heading', { name: /Stroboscopic maps, Liouville area, and attractors/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /^Navier–Stokes$/i })[0]);
    expect(
      screen.getByRole('heading', { name: /Incompressible flow, strain–vorticity geometry, and viscous decay/i })
    ).toBeInTheDocument();
  });

  it('preserves shared potential preset across tabs and resets cleanly', () => {
    render(<App />);
    fireEvent.click(screen.getAllByRole('button', { name: /^Fixed Points$/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Duffing Well' }));

    // Switch to Separatrices tab: Duffing selection must persist
    fireEvent.click(screen.getAllByRole('button', { name: /^Separatrices$/i })[0]);
    expect(screen.getByRole('button', { name: 'Duffing Well' }).className).toContain('bg-white');

    // Reset state restores pendulum default
    fireEvent.click(screen.getByRole('button', { name: 'Reset State' }));
    expect(screen.getByRole('button', { name: 'Pendulum' }).className).toContain('bg-white');
  });

  it('recovers gracefully from corrupted localStorage JSON (Red Pill)', () => {
    window.localStorage.setItem('phaselab_shared_state_v1', '{not valid json');
    render(<App />);
    expect(screen.getByText('PhaseLab')).toBeInTheDocument();
  });

  it('renders malformed LaTeX safely without throwing in MathText (Red Pill)', () => {
    const { container } = render(<MathText tex="\unknowncommand{broken" />);
    expect(container.textContent).toBeTruthy();
  });
});
