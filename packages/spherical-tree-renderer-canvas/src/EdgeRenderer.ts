import type { Point, Position } from '@chobantonov/spherical-tree-core';

/**
 * Draw one connection by projecting samples along the segment from its parent to its child.
 *
 * @param ctx - Canvas context already translated to the viewport center.
 * @param item - Child position on the layout plane.
 * @param parent - Parent position on the layout plane.
 * @param color - CSS stroke color.
 * @param point - Maps a layout coordinate to a center-relative screen coordinate.
 */
export function drawEdge(
  ctx: CanvasRenderingContext2D,
  item: Position<object>,
  parent: Position<object>,
  color: string,
  point: (x: number, y: number) => Point,
) {
  ctx.beginPath();
  for (let i = 0; i <= 16; i++) {
    const q = point(
      parent.x + ((item.x - parent.x) * i) / 16,
      parent.y + ((item.y - parent.y) * i) / 16,
    );
    ctx.lineTo(q.x, q.y);
  }
  ctx.strokeStyle = color;
  ctx.stroke();
}
