import { project, type Point, type Position } from '@chobantonov/spherical-tree-core';
import { drawEdge } from './EdgeRenderer.js';

const colors = ['#007e76', '#5561be', '#ad5734', '#8b4c98', '#3975a9', '#93700e'];

/**
 * Return the default palette color for a top-level branch.
 *
 * @param branch - Zero-based branch index. Use `-1` for the root color.
 */
export function branchColor(branch: number) {
  return colors[branch % colors.length] ?? '#18384c';
}
/**
 * Convert a viewport and radius fraction into the two radii of the projected ellipse.
 *
 * @param viewport - Viewport width and height in CSS pixels.
 * @param radius - Fraction of each dimension used as its radius. Defaults to `0.46`.
 * @returns Horizontal and vertical radii in CSS pixels, each at least one pixel.
 */
export function viewportRadii(
  { width, height }: { width: number; height: number },
  radius = 0.46,
): Point {
  return { x: Math.max(1, width * radius), y: Math.max(1, height * radius) };
}

/** Camera and drawing options for a single canvas frame. */
interface Viewport {
  /** Canvas display width in CSS pixels. */
  width: number;
  /** Canvas display height in CSS pixels. */
  height: number;
  /** Point on the layout plane that maps to the center of the display. */
  camera: Point;
  /** Positive magnification applied before projection. */
  zoom: number;
  /** Fraction of viewport dimensions used for the projection radii. */
  radius?: number;
  /** Edge color, width in CSS pixels, and opacity from 0 to 1. Use `false` to suppress edges. An omitted color uses the branch palette. */
  edges?: { color?: string; width: number; opacity: number } | false;
}

/** Draws projected edges on a high-DPI canvas. The caller owns node labels and interactions. */
export class CanvasRenderer {
  /** @param canvas - The canvas whose drawing surface this renderer owns. */
  constructor(private readonly canvas: HTMLCanvasElement) {}

  private prepare(w: number, h: number) {
    const ratio = devicePixelRatio;
    const ctx = this.canvas.getContext('2d')!;
    if (this.canvas.width !== Math.round(w * ratio)) this.canvas.width = Math.round(w * ratio);
    if (this.canvas.height !== Math.round(h * ratio)) this.canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, (w * ratio) / 2, (h * ratio) / 2);
    ctx.clearRect(-w / 2, -h / 2, w, h);
    return ctx;
  }

  /**
   * Clear the canvas, project the current layout, and draw visible connections.
   *
   * @param items - Visible positions produced by the core layout.
   * @param viewport - Dimensions, camera, magnification, and appearance for this frame.
   * @returns The canvas context and projected nodes in nearest-first order, or `undefined` for a zero-sized viewport.
   */
  render<T extends object>(items: readonly Position<T>[], viewport: Viewport) {
    const { width, height, camera, zoom } = viewport;
    if (Math.min(width, height) === 0) return;
    const context = this.prepare(width, height);
    const radii = viewportRadii(viewport, viewport.radius);
    const point = (x: number, y: number) =>
      project({ x: x - camera.x, y: y - camera.y }, radii, zoom);
    const nodes = items.map((item) => ({ item, point: point(item.x, item.y) }));
    nodes.sort((a, b) => b.point.scale - a.point.scale);
    const edges = viewport.edges ?? { width: 1.6, opacity: 0.52 };
    if (edges) drawEdges(context, nodes, point, edges);
    return { context, nodes };
  }
}

function drawEdges(
  context: CanvasRenderingContext2D,
  nodes: readonly { item: Position<object> }[],
  projectPoint: (x: number, y: number) => Point,
  style: Exclude<Viewport['edges'], false | undefined>,
) {
  context.globalAlpha = style.opacity;
  context.lineWidth = style.width;
  for (const { item } of nodes) {
    if (item.parent)
      drawEdge(context, item, item.parent, style.color || branchColor(item.branch), projectPoint);
  }
  context.globalAlpha = 1;
}
