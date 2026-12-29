import type { Point, Position } from '@chobantonov/spherical-tree-core';
import { branchColor } from '@chobantonov/spherical-tree-renderer-canvas';
import { nodeScale, positionNode } from './NodeRenderer.js';

type ProjectedNode = { item: Position<object>; point: Point & { scale: number } };

/** While panning a dense tree, paint compact markers on the canvas and keep the current full labels visible. */
export class PanPreview {
  private readonly compact: Set<HTMLButtonElement>;
  private readonly radius: number;
  private readonly color: string;

  constructor(host: HTMLElement, buttons: Iterable<HTMLButtonElement>) {
    const compact = Array.from(buttons).filter((button) => button.classList.contains('compact'));
    this.compact = new Set(compact);
    this.color = getComputedStyle(host).getPropertyValue('--tree-marker').trim();
    // Read the resolved CSS length so relative units still work for the temporary canvas markers.
    const clip = compact[0] && getComputedStyle(compact[0]).clipPath;
    const radius = clip?.match(/^circle\(([\d.]+)px(?:\)|\s)/)?.[1];
    this.radius = radius === undefined ? 10 : Number(radius);
  }

  draw(
    { context, nodes }: { context: CanvasRenderingContext2D; nodes: readonly ProjectedNode[] },
    buttons: ReadonlyMap<string, HTMLButtonElement>,
    width: number,
    height: number,
    uniform: boolean,
  ) {
    const paths = new Map<string, Path2D>();
    for (const { item, point } of nodes) {
      const button = buttons.get(item.node.id)!;
      const scale = nodeScale(point.scale, uniform);
      if (this.compact.has(button)) {
        const path = markerPath(paths, this.color || branchColor(item.branch));
        const radius = this.radius * scale;
        path.moveTo(point.x + radius, point.y);
        path.arc(point.x, point.y, radius, 0, Math.PI * 2);
      } else {
        positionNode(button, point, width, height, scale);
      }
    }
    paths.forEach((path, color) => {
      context.fillStyle = color;
      context.fill(path);
    });
  }
}

function markerPath(paths: Map<string, Path2D>, color: string) {
  const existing = paths.get(color);
  if (existing) return existing;
  const path = new Path2D();
  paths.set(color, path);
  return path;
}
