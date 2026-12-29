import type { Point, Position } from '@chobantonov/spherical-tree-core';

/** Extent of the visible layout plane before the camera's overshoot allowance. */
interface PanLimits {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * Convert pointer movement to camera movement at a constant scale, then clamp it close to the visible layout.
 *
 * @param camera - Current camera position in layout units.
 * @param delta - Pointer movement in CSS pixels since the last sample.
 * @param scale - Conversion from CSS pixels to layout units for each axis.
 * @param limits - Measured extents of the visible layout.
 */
export function panLimits(items: readonly Position<object>[]): PanLimits {
  const limits = { minX: 0, maxX: 0, minY: 0, maxY: 0 };
  for (const { x, y } of items) {
    limits.minX = Math.min(limits.minX, x);
    limits.maxX = Math.max(limits.maxX, x);
    limits.minY = Math.min(limits.minY, y);
    limits.maxY = Math.max(limits.maxY, y);
  }
  return limits;
}

/** Convert pixel deltas at the center's scale everywhere, including near the projected rim. */
export function pan(camera: Point, delta: Point, scale: Point, limits: PanLimits): Point {
  const margin = 0.2;
  return {
    x: Math.min(limits.maxX + margin, Math.max(limits.minX - margin, camera.x - delta.x * scale.x)),
    y: Math.min(limits.maxY + margin, Math.max(limits.minY - margin, camera.y - delta.y * scale.y)),
  };
}

/**
 * Choose a focus destination for tree keyboard navigation.
 *
 * @param items - Visible positions in preorder.
 * @param item - The position associated with the focused button.
 * @param key - Arrow, Home, or End key reported by the browser.
 * @param next - Preorder index for vertical navigation or the Home/End destination.
 * @returns The next focus target, or `undefined` at a boundary or for an unrelated key.
 */
export function navigationTarget<T extends object>(
  items: readonly Position<T>[],
  item: Position<T>,
  key: string,
  next: number,
) {
  return key === 'ArrowLeft'
    ? item.parent
    : key === 'ArrowRight'
      ? items.find((i) => i.parent === item)
      : items[next];
}
