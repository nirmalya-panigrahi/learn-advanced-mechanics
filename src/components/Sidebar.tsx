import { useState } from 'react';
import { Menu, RotateCcw, X } from 'lucide-react';
import { PageId } from '../types/phaseSpace';

export interface NavItem {
  id: PageId;
  index: string;
  label: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Part I · Foundations',
    items: [
      { id: 'foundations', index: '01', label: 'Hamiltonian Basics' },
      { id: 'fixed-points', index: '02', label: 'Fixed Points' },
    ],
  },
  {
    title: 'Part II · Topology & Area',
    items: [
      { id: 'separatrices', index: '03', label: 'Separatrices' },
      { id: 'liouville', index: '04', label: 'Liouville & Area' },
      { id: 'adiabatic', index: '05', label: 'Adiabatic Crossing' },
    ],
  },
  {
    title: 'Part III · Non-Smooth & Driven',
    items: [
      { id: 'friction', index: '06', label: 'Stick-Slip Friction' },
      { id: 'poincare', index: '07', label: 'Poincaré & Chaos' },
    ],
  },
  {
    title: 'Part IV · Continuum Flow',
    items: [
      { id: 'navier-stokes', index: '08', label: 'Navier–Stokes' },
    ],
  },
];

interface SidebarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  onReset: () => void;
}

export function Sidebar({ activePage, onNavigate, onReset }: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (page: PageId) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  const renderNavContent = () => (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-6">
        {/* Brand */}
        <div className="px-2">
          <button
            type="button"
            onClick={() => handleSelect('hero')}
            className="font-display text-2xl font-semibold tracking-tight text-[#141918] cursor-pointer hover:text-[#1D4ED8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-sm"
          >
            PhaseLab
          </button>
          <p className="mt-0.5 text-xs text-[#5E6D68]">Classical Mechanics Atlas</p>
        </div>

        {/* Overview Link */}
        <nav aria-label="Primary" className="space-y-5">
          <div>
            <button
              type="button"
              onClick={() => handleSelect('hero')}
              className={`flex min-h-[40px] w-full items-center gap-2.5 rounded-md px-2.5 text-left text-sm font-medium cursor-pointer transition-colors ${
                activePage === 'hero'
                  ? 'bg-[#EEF2FF] text-[#1D4ED8]'
                  : 'text-[#43504C] hover:bg-[#ECEFEA] hover:text-[#141918]'
              }`}
            >
              <span className="font-mono text-[11px] tabular-nums opacity-75">00</span>
              <span className="truncate">Overview & Basics</span>
            </button>
          </div>

          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <p className="px-2.5 text-[11px] font-medium tracking-wide text-[#667570]">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={`flex min-h-[40px] w-full items-center gap-2.5 rounded-md px-2.5 text-left text-sm font-medium cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-[#EEF2FF] text-[#1D4ED8]'
                          : 'text-[#43504C] hover:bg-[#ECEFEA] hover:text-[#141918]'
                      }`}
                    >
                      <span className="font-mono text-[11px] tabular-nums opacity-75">
                        {item.index}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Action */}
      <div className="border-t border-[#E2E6E1] pt-4">
        <button
          type="button"
          onClick={() => {
            onReset();
            setMobileOpen(false);
          }}
          className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-md border border-[#CBD3CD] bg-white px-3 text-xs font-medium text-[#141918] cursor-pointer hover:bg-[#EDF0EC] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset State
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Compact Header */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#DDE2DD] bg-[#F6F7F5]/95 px-4 backdrop-blur-sm lg:hidden">
        <button
          type="button"
          onClick={() => handleSelect('hero')}
          className="font-display text-xl font-semibold tracking-tight text-[#141918] cursor-pointer"
        >
          PhaseLab
        </button>
        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((o) => !o)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#CBD3CD] bg-white text-[#141918] cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button
            type="button"
            aria-label="Dismiss navigation"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-[#141918]/30 cursor-pointer"
          />
          <aside className="relative z-50 h-full w-72 max-w-[82vw] overflow-y-auto border-r border-[#DDE2DD] bg-[#F6F7F5] p-5">
            {renderNavContent()}
          </aside>
        </div>
      )}

      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:w-[264px] lg:flex-col lg:overflow-y-auto lg:border-r lg:border-[#DDE2DD] lg:bg-[#F3F5F2] lg:px-4 lg:py-6">
        {renderNavContent()}
      </aside>
    </>
  );
}
