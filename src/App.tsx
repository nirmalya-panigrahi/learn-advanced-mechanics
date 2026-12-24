import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { AdiabaticPage } from './components/pages/AdiabaticPage';
import { FixedPointsPage } from './components/pages/FixedPointsPage';
import { FoundationsPage } from './components/pages/FoundationsPage';
import { FrictionPage } from './components/pages/FrictionPage';
import { HeroPage } from './components/pages/HeroPage';
import { LiouvillePage } from './components/pages/LiouvillePage';
import { NavierStokesPage } from './components/pages/NavierStokesPage';
import { PoincarePage } from './components/pages/PoincarePage';
import { SeparatrixPage } from './components/pages/SeparatrixPage';
import { usePhaseSpaceState } from './hooks/usePhaseSpaceState';
import { integrateTrajectory } from './physics/integrators';
import { PageId } from './types/phaseSpace';

const PAGE_ORDER: Array<{ id: PageId; label: string }> = [
  { id: 'hero', label: '00 · Overview & Basics' },
  { id: 'foundations', label: '01 · Hamiltonian Basics' },
  { id: 'fixed-points', label: '02 · Fixed Points' },
  { id: 'separatrices', label: '03 · Separatrices' },
  { id: 'liouville', label: '04 · Liouville & Area' },
  { id: 'adiabatic', label: '05 · Adiabatic Crossing' },
  { id: 'friction', label: '06 · Stick-Slip Friction' },
  { id: 'poincare', label: '07 · Poincaré & Chaos' },
  { id: 'navier-stokes', label: '08 · Navier–Stokes' },
];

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

  const currentIdx = PAGE_ORDER.findIndex((p) => p.id === activePage);
  const prevPage = currentIdx > 0 ? PAGE_ORDER[currentIdx - 1] : null;
  const nextPage = currentIdx < PAGE_ORDER.length - 1 ? PAGE_ORDER[currentIdx + 1] : null;

  return (
    <div className="min-h-screen bg-[#F6F7F5] text-[#141918]">
      <Sidebar activePage={activePage} onNavigate={handleNavigate} onReset={resetState} />

      <div className="flex min-h-screen flex-col lg:pl-[264px]">
        <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 sm:px-6 lg:px-10 pt-4 lg:pt-6">
          {activePage === 'hero' && (
            <HeroPage state={state} onNavigate={handleNavigate} onSeedClick={handleSeedClick} />
          )}
          {activePage === 'foundations' && (
            <FoundationsPage
              state={state}
              onUpdate={updateState}
              onSelectPotential={setPotential}
              onToggleOverlay={toggleOverlay}
              onSeedClick={handleSeedClick}
            />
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
          {activePage === 'liouville' && (
            <LiouvillePage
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

        {/* Sequential Previous / Next chapter bar + quiet footer */}
        <footer className="border-t border-[#DDE2DD] bg-[#F6F7F5]">
          <div className="mx-auto flex max-w-[1160px] flex-col gap-4 px-4 py-6 sm:px-6 lg:px-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {prevPage ? (
                <button
                  type="button"
                  onClick={() => handleNavigate(prevPage.id)}
                  className="text-xs font-medium text-[#43504C] hover:text-[#1D4ED8] cursor-pointer transition-colors"
                >
                  ← {prevPage.label}
                </button>
              ) : (
                <span />
              )}
              {nextPage && (
                <button
                  type="button"
                  onClick={() => handleNavigate(nextPage.id)}
                  className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer transition-colors"
                >
                  Next: {nextPage.label} →
                </button>
              )}
            </div>
            <p className="text-xs text-[#667570]">
              PhaseLab · Classical Mechanics &amp; Phase-Space Geometry Atlas
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
