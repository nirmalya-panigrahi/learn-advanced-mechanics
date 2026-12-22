import { RefObject, useEffect, useState } from 'react';

export interface CanvasSize {
  width: number;
  height: number;
  dpr: number;
}

export function useCanvasSize(ref: RefObject<HTMLDivElement | null>, fallbackHeight = 440): CanvasSize {
  const [size, setSize] = useState<CanvasSize>({ width: 640, height: fallbackHeight, dpr: 1 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(240, Math.round(rect.width || 640));
      const height = Math.max(220, Math.round(rect.height || fallbackHeight));
      setSize((prev) =>
        prev.width === width && prev.height === height && prev.dpr === dpr
          ? prev
          : { width, height, dpr }
      );
    };

    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [ref, fallbackHeight]);

  return size;
}
