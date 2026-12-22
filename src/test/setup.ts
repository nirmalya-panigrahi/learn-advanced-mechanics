import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Provide a minimal 2D canvas mock for jsdom integration tests
const noop = () => {};
const mockCtx = {
  setTransform: noop,
  fillRect: noop,
  strokeRect: noop,
  clearRect: noop,
  beginPath: noop,
  closePath: noop,
  moveTo: noop,
  lineTo: noop,
  arc: noop,
  rect: noop,
  fill: noop,
  stroke: noop,
  save: noop,
  restore: noop,
  clip: noop,
  setLineDash: noop,
  translate: noop,
  rotate: noop,
  fillText: noop,
  fillStyle: '',
  strokeStyle: '',
  lineWidth: 1,
  lineJoin: 'round',
  font: '',
  textAlign: 'left',
};

HTMLCanvasElement.prototype.getContext = vi.fn(() => mockCtx as unknown as CanvasRenderingContext2D) as unknown as typeof HTMLCanvasElement.prototype.getContext;
window.scrollTo = vi.fn();
