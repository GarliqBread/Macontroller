import { useState } from "react";
import { Slider } from "@base-ui/react/slider";

interface TickSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onCommit: (value: number) => void;
}

export default function TickSlider({
  label,
  value,
  min,
  max,
  unit,
  onCommit,
}: TickSliderProps) {
  const [draft, setDraft] = useState<number | null>(null);
  const shown = draft ?? value;

  return (
    <div className="flex items-center gap-2.5">
      <span className="text-[11px] font-medium tracking-[-0.01em] text-[#9aa1b2]">
        {label}
      </span>
      <Slider.Root
        value={shown}
        min={min}
        max={max}
        onValueChange={(next) => setDraft(next)}
        onValueCommitted={(next) => {
          onCommit(next);
          setDraft(null);
        }}
        className="w-20.5"
      >
        <Slider.Control className="relative flex h-5 w-full cursor-pointer touch-none items-center">
          <Slider.Track className="relative h-[3.5px] w-full rounded-full bg-white/10">
            <Slider.Indicator className="h-full rounded-full bg-accent" />
            <Slider.Thumb
              aria-label={label}
              className="size-3.25 rounded-full border border-black/40 bg-ink shadow-[0_1px_2px_rgba(0,0,0,0.45)] outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-accent"
            />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
      <span className="w-6.5 text-right font-mono text-[10.5px] tabular-nums text-[#cbd5e1]">
        {shown}
        {unit}
      </span>
    </div>
  );
}
