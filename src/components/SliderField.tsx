import { MathText } from './MathText';

interface SliderFieldProps {
  id: string;
  label: string;
  symbolTex?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  decimals?: number;
  onChange: (value: number) => void;
}

export function SliderField({
  id,
  label,
  symbolTex,
  value,
  min,
  max,
  step,
  unit = '',
  decimals = 2,
  onChange,
}: SliderFieldProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <label htmlFor={id} className="font-medium text-[#313D39] flex items-center gap-1.5">
          <span>{label}</span>
          {symbolTex && <MathText tex={symbolTex} className="text-[#52605C]" />}
        </label>
        <span className="font-mono tabular-nums text-[#141918]">
          {value.toFixed(decimals)}
          {unit ? ` ${unit}` : ''}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          const parsed = Number.parseFloat(e.target.value);
          if (Number.isFinite(parsed)) onChange(parsed);
        }}
        className="w-full h-2 cursor-pointer rounded-full bg-[#DCE2DC]"
      />
    </div>
  );
}
