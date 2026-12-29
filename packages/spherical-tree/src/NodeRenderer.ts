import type { Point } from '@chobantonov/spherical-tree-core';

export type { Box };

/** Position the button over a projected node and use a marker when an unselected label would overlap or run past the viewport. */
export function renderNode(
  b: HTMLButtonElement,
  active: boolean,
  p: Point & { scale: number },
  { w, h, boxes, scale }: { w: number; h: number; boxes: Box[]; scale: number },
  size: { width: number; height: number },
) {
  positionNode(b, p, w, h, scale);
  const box = { ...p, w: (size.width * scale) / 2, h: (size.height * scale) / 2 };
  const compact = !active && crowded(box, boxes, w, h);
  b.classList.toggle('compact', compact);
  updateAppearance(b, active, compact);
  if (!compact) boxes.push(box);
}

function updateAppearance(b: HTMLButtonElement, active: boolean, compact: boolean) {
  b.style.zIndex = String(active ? 3 : compact ? 1 : 2);
}
/** Label bounds relative to the viewport center. `w` and `h` are half-extents in CSS pixels. */
interface Box extends Point {
  w: number;
  h: number;
}
function crowded(b: Box, boxes: Box[], width: number, height: number) {
  if (Math.abs(b.x) + b.w > width / 2 || Math.abs(b.y) + b.h > height / 2) return true;
  return boxes.some(
    (a) => Math.abs(a.x - b.x) < a.w + b.w + 3 && Math.abs(a.y - b.y) < a.h + b.h + 3,
  );
}
export function positionNode(
  button: HTMLButtonElement,
  p: Point,
  w: number,
  h: number,
  scale: number,
) {
  const x = w / 2 + p.x;
  const y = h / 2 + p.y;
  // Keep the layout position fixed so moving a button does not require a layout pass.
  button.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;
}

/** Keep a readable minimum size for distant nodes unless the caller requests uniform sizing. */
export function nodeScale(depthScale: number, uniform: boolean) {
  return uniform ? 1 : 0.52 + 0.48 * depthScale;
}
