import type { Point } from '../geometry/Point2D.js';
/**
 * Project a camera-relative point from the layout plane onto the near side of an ellipsoid.
 *
 * @param p - Offset from the camera, in layout units.
 * @param radii - Positive horizontal and vertical radii, in CSS pixels.
 * @param zoom - Positive multiplier applied before projection.
 * @returns Center-relative screen coordinates and a depth scale from 0 to 1. The center has scale 1.
 */
export function project(p: Point, radii: Point, zoom = 1) {
  const scale = 1 / Math.hypot(1, p.x * zoom, p.y * zoom);
  return { x: p.x * zoom * scale * radii.x, y: p.y * zoom * scale * radii.y, scale };
}
/**
 * Recover a camera-relative layout point from a projected screen point.
 *
 * @param p - Screen coordinates relative to the viewport center, in CSS pixels.
 * @param radii - The same positive radii passed to {@link project}.
 * @param zoom - The same positive magnification passed to {@link project}.
 * @returns The layout offset, or `null` at or outside the projected rim. Near the rim the inverse is sensitive to small pixel movements.
 */
export function unproject(p: Point, radii: Point, zoom = 1): Point | null {
  const x = p.x / radii.x,
    y = p.y / radii.y;
  const d = 1 - x * x - y * y;
  if (d <= 0) return null;
  const factor = 1 / (zoom * Math.sqrt(d));
  return { x: x * factor, y: y * factor };
}
