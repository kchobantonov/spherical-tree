import type { Point } from '../geometry/Point2D.js';
import type { TreeNode } from '../TreeNode.js';
/** A visible node's position on the unprojected layout plane, in ring units. */
export interface Position<T extends object> extends Point {
  /** Reference to the input node. */
  node: TreeNode<T>;
  /** Position of the parent, omitted for the root. */
  parent?: Position<T>;
  /** Number of edges from the root. Also the radius of the node's ring. */
  depth: number;
  /** Zero-based index of the top-level branch containing this node, or `-1` at the root. */
  branch: number;
}

/**
 * Arrange visible nodes on concentric rings, splitting each parent's angular sector among its children.
 *
 * @param root - Root of a validated tree.
 * @param collapsed - IDs whose descendants are hidden. Each collapsed node stays visible.
 * @param weight - Descendant influence in the range 0–1. At zero, siblings get equal angular space.
 * @returns Positions in preorder. Translate or project them for display without recomputing the layout.
 */
export function layout<T extends object>(
  root: TreeNode<T>,
  collapsed: ReadonlySet<string> = new Set(),
  weight = 0.5,
) {
  const children = (n: TreeNode<T>) => (collapsed.has(n.id) ? [] : (n.children ?? []));
  const weights = new Map<TreeNode<T>, number>();
  function measure(n: TreeNode<T>): number {
    const w = 1 + weight * children(n).reduce((sum, c) => sum + measure(c), 0);
    weights.set(n, w);
    return w;
  }
  measure(root);
  const result: Position<T>[] = [];
  function place(
    node: TreeNode<T>,
    start: number,
    end: number,
    branch: number,
    parent?: Position<T>,
  ) {
    const depth = parent ? parent.depth + 1 : 0;
    const angle = (start + end) / 2;
    const p = {
      node,
      parent,
      depth,
      branch,
      x: depth * Math.cos(angle),
      y: depth * Math.sin(angle),
    };
    result.push(p);
    const list = children(node);
    const total = list.reduce((sum, c) => sum + weights.get(c)!, 0);
    let cursor = start;
    list.forEach((child, i) => {
      const next = cursor + ((end - start) * weights.get(child)!) / total;
      place(child, cursor, next, parent ? branch : i, p);
      cursor = next;
    });
  }
  place(root, -Math.PI / 2, Math.PI * 1.5, -1);
  return result;
}
