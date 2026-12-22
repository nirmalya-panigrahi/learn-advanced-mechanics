import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { PageId } from '../types/phaseSpace';

interface HeaderProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  onReset: () => void;
}

const NAV_ITEMS: Array<{ id: PageId; label: string }> = [
  { id: 'fixed-points', label: 'Fixed Points' },
  { id: 'separatrices', label: 'Separatrices' },
  { id: 'adiabatic', label: 'Adiabatic' },
  { id: 'friction', label: 'Stick-Slip' },
  { id: 'poincare', label: 'Poincaré' },
  { id: 'navier-stokes', label: 'Navier–Stokes' },
];

export function Header({ activePage, onNavigate, onReset }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSelect = (page: PageId) => {
    onNavigate(page);
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#DDE2DD] bg-[#F6F7F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('hero')}
          className="font-display text-xl font-semibold tracking-tight text-[#141918] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#1D4ED8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-sm"
        >
          PhaseLab
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-4 lg:gap-6">
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-sm ${
                  isActive
                    ? 'text-[#141918]'
                    : 'text-[#52605C] hover:text-[#141918]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#1D4ED8]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action + mobile menu button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onReset}
            className="hidden sm:inline-flex items-center justify-center rounded-md border border-[#CBD3CD] bg-white px-4 py-2 text-xs font-medium text-[#141918] whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#EDF0EC] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            Reset State
          </button>
          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#CBD3CD] bg-white text-[#141918] md:hidden cursor-pointer hover:bg-[#EDF0EC] transition-colors"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down drawer */}
      {menuOpen && (
        <div className="border-t border-[#DDE2DD] bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => handleSelect('hero')}
              className={`flex min-h-[44px] items-center rounded-md px-3 text-left text-sm font-medium cursor-pointer ${
                activePage === 'hero'
                  ? 'bg-[#EEF2FF] text-[#1D4ED8]'
                  : 'text-[#43504C] hover:bg-[#F6F7F5]'
              }`}
            >
              Overview
            </button>
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`flex min-h-[44px] items-center rounded-md px-3 text-left text-sm font-medium cursor-pointer ${
                  activePage === item.id
                    ? 'bg-[#EEF2FF] text-[#1D4ED8]'
                    : 'text-[#43504C] hover:bg-[#F6F7F5]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="mt-2 border-t border-[#E6EAE6] pt-2">
              <button
                type="button"
                onClick={() => {
                  onReset();
                  setMenuOpen(false);
                }}
                className="flex min-h-[44px] w-full items-center justify-center rounded-md border border-[#CBD3CD] bg-[#F6F7F5] text-sm font-medium text-[#141918] cursor-pointer"
              >
                Reset State
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
