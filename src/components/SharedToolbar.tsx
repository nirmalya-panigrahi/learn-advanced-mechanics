import { POTENTIAL_META } from '../physics/potentials';
import { OverlayState, PhaseSpaceState, PotentialPreset } from '../types/phaseSpace';

interface SharedToolbarProps {
  state: PhaseSpaceState;
  onSelectPotential: (preset: PotentialPreset) => void;
  onToggleOverlay: (key: keyof OverlayState) => void;
  onToggleRelativistic?: () => void;
  hidePotential?: boolean;
  hideRelativistic?: boolean;
}

const PRESETS: PotentialPreset[] = ['pendulum', 'duffing', 'washboard', 'centrifugal'];

const OVERLAY_OPTIONS: Array<{ key: keyof OverlayState; label: string }> = [
  { key: 'showContours', label: 'Contours' },
  { key: 'showEigendirections', label: 'Eigenvectors' },
  { key: 'showActionShading', label: 'Action Area' },
  { key: 'showPoincarePlane', label: 'Poincaré Cut' },
  { key: 'showHistory', label: 'History' },
];

export function SharedToolbar({
  state,
  onSelectPotential,
  onToggleOverlay,
  onToggleRelativistic,
  hidePotential = false,
  hideRelativistic = false,
}: SharedToolbarProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-[#E2E6E1] pb-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      {!hidePotential && (
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#E9EDE9] p-1">
          {PRESETS.map((preset) => {
            const active = state.potential === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => onSelectPotential(preset)}
                className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-white text-[#141918] shadow-xs'
                    : 'text-[#52605C] hover:text-[#141918]'
                }`}
              >
                {POTENTIAL_META[preset].label}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        {OVERLAY_OPTIONS.map((opt) => {
          const active = state.overlays[opt.key];
          return (
            <button
              key={opt.key}
              type="button"
              aria-pressed={active}
              onClick={() => onToggleOverlay(opt.key)}
              className={`min-h-[36px] rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'border-[#1D4ED8]/40 bg-[#EEF2FF] text-[#1D4ED8]'
                  : 'border-[#DCE2DC] bg-white text-[#52605C] hover:border-[#BFC8C1] hover:text-[#141918]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}

        {!hideRelativistic && onToggleRelativistic && (
          <button
            type="button"
            aria-pressed={state.relativistic}
            onClick={onToggleRelativistic}
            className={`min-h-[36px] rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              state.relativistic
                ? 'border-[#C2410C]/40 bg-[#FFF7ED] text-[#C2410C]'
                : 'border-[#DCE2DC] bg-white text-[#52605C] hover:border-[#BFC8C1] hover:text-[#141918]'
            }`}
          >
            Relativistic γ
          </button>
        )}
      </div>
    </div>
  );
}
