import { useState } from 'react';
import { Header } from './components/Header';
import { AdiabaticPage } from './components/pages/AdiabaticPage';
import { FixedPointsPage } from './components/pages/FixedPointsPage';
import { FrictionPage } from './components/pages/FrictionPage';
import { HeroPage } from './components/pages/HeroPage';
import { NavierStokesPage } from './components/pages/NavierStokesPage';
import { PoincarePage } from './components/pages/PoincarePage';
import { SeparatrixPage } from './components/pages/SeparatrixPage';
import { usePhaseSpaceState } from './hooks/usePhaseSpaceState';
import { integrateTrajectory } from './physics/integrators';
import { PageId } from './types/phaseSpace';

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('hero');
  const {
    state,
    updateState,
    setPotential,
    toggleOverlay,
    updateFriction,
    setSeed,
    setHistory,
    resetState,
  } = usePhaseSpaceState();

  const handleSeedClick = (q: number, p: number) => {
    const prevTraj = integrateTrajectory(state.q, state.p, state, 260, 0.03, false);
    setHistory(prevTraj);
    setSeed(q, p);
  };

  const handleNavigate = (page: PageId) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F6F7F5] text-[#141918] flex flex-col">
      <Header activePage={activePage} onNavigate={handleNavigate} onReset={resetState} />

      <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 sm:px-6 lg:px-8 pt-4">
        {activePage === 'hero' && (
          <HeroPage state={state} onNavigate={handleNavigate} onSeedClick={handleSeedClick} />
        )}
        {activePage === 'fixed-points' && (
          <FixedPointsPage
            state={state}
            onUpdate={updateState}
            onSelectPotential={setPotential}
            onToggleOverlay={toggleOverlay}
            onSeedClick={handleSeedClick}
          />
        )}
        {activePage === 'separatrices' && (
          <SeparatrixPage
            state={state}
            onUpdate={updateState}
            onSelectPotential={setPotential}
            onToggleOverlay={toggleOverlay}
            onSeedClick={handleSeedClick}
          />
        )}
        {activePage === 'adiabatic' && (
          <AdiabaticPage
            state={state}
            onUpdate={updateState}
            onSelectPotential={setPotential}
            onToggleOverlay={toggleOverlay}
            onSeedClick={handleSeedClick}
          />
        )}
        {activePage === 'friction' && (
          <FrictionPage state={state} onUpdateFriction={updateFriction} />
        )}
        {activePage === 'poincare' && (
          <PoincarePage
            state={state}
            onUpdate={updateState}
            onSelectPotential={setPotential}
            onToggleOverlay={toggleOverlay}
            onSeedClick={handleSeedClick}
          />
        )}
        {activePage === 'navier-stokes' && <NavierStokesPage />}
      </main>

      <footer className="border-t border-[#DDE2DD] bg-[#F6F7F5]">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-3 px-4 py-6 text-xs text-[#52605C] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>PhaseLab · Geometric Phase-Space Lab for Classical Mechanics</span>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => handleNavigate('hero')} className="hover:text-[#141918] cursor-pointer">
              Overview
            </button>
            <button type="button" onClick={() => handleNavigate('fixed-points')} className="hover:text-[#141918] cursor-pointer">
              Fixed Points
            </button>
            <button type="button" onClick={() => handleNavigate('separatrices')} className="hover:text-[#141918] cursor-pointer">
              Separatrices
            </button>
            <button type="button" onClick={() => handleNavigate('adiabatic')} className="hover:text-[#141918] cursor-pointer">
              Adiabatic
            </button>
            <button type="button" onClick={() => handleNavigate('friction')} className="hover:text-[#141918] cursor-pointer">
              Stick-Slip
            </button>
            <button type="button" onClick={() => handleNavigate('poincare')} className="hover:text-[#141918] cursor-pointer">
              Poincaré
            </button>
            <button type="button" onClick={() => handleNavigate('navier-stokes')} className="hover:text-[#141918] cursor-pointer">
              Navier–Stokes
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
