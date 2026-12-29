import {
  layout,
  parseTree,
  translate,
  type Position,
  type Point,
  type TreeNode,
  type Label,
} from '@chobantonov/spherical-tree-core';

type Item = Position<Record<string, unknown>>;
/**
 * Custom label resolver used for both node labels and tooltips.
 *
 * @param label - Plain text or the locale map from the data.
 * @param locale - Active language from the element, an ancestor, or browser settings.
 * @returns Display text for the supplied label.
 */
export type Translator = (label: Label, locale: string) => string;
/** Payload for `spherical-tree-select`. `detail.node` is the selected input node. The event bubbles and crosses the shadow boundary. */
export type NodeSelection = CustomEvent<{ node: TreeNode }>;
declare global {
  interface HTMLElementTagNameMap {
    'spherical-tree': SphericalTreeElement;
  }
  interface HTMLElementEventMap {
    'spherical-tree-select': NodeSelection;
  }
}

import {
  CanvasRenderer,
  branchColor,
  viewportRadii,
} from '@chobantonov/spherical-tree-renderer-canvas';
import { nodeScale, renderNode, type Box } from './NodeRenderer.js';
import { AnimationController } from './AnimationController.js';
import { navigationTarget, pan, panLimits } from './InteractionController.js';
import { numericOptions, readOption } from './Configuration.js';
import { treeStyles } from './styles.js';
import { PanPreview } from './PanPreview.js';

/**
 * Displays a localized, interactive JSON tree as `<spherical-tree>`.
 *
 * @remarks Assign {@link SphericalTreeElement.data | data} to load the tree. Use HTML attributes for behavior and CSS custom properties or shadow parts for appearance. Import the package entry point to register the element.
 *
 * @example
 * ```ts
 * import '@chobantonov/spherical-tree';
 * const tree = document.querySelector('spherical-tree')!;
 * tree.data = { id: 'root', label: { en: 'World', de: 'Welt' } };
 * tree.addEventListener('spherical-tree-select', event => console.log(event.detail.node.id));
 * ```
 */
export class SphericalTreeElement extends HTMLElement {
  /** Attribute names the browser forwards to the component. Language attributes refresh text, and appearance and layout attributes update the view. */
  static observedAttributes = [
    'lang',
    'fallback-lang',
    'theme',
    'hide-edges',
    'uniform-nodes',
    ...Object.keys(numericOptions),
  ];
  private layer = this.attachShadow({ mode: 'open' });
  private canvas = document.createElement('canvas');
  private renderer = new CanvasRenderer(this.canvas);
  private animation = new AnimationController();
  private nodes = document.createElement('div');
  private observer = new ResizeObserver(() => this.refreshAppearance());
  private items: Item[] = [];
  private buttons = new Map<string, HTMLButtonElement>();
  private labelSizes = new Map<HTMLButtonElement, { width: number; height: number }>();
  private collapsed = new Set<string>();
  private camera: Point = { x: 0, y: 0 };
  private selected = '';
  private drag?: { pointerId: number; point: Point; scale: Point };
  private pendingDraw = 0;
  private panPreview?: PanPreview;
  private limits = panLimits([]);
  private magnification: number = numericOptions.zoom[0];
  private translator?: (label: Label, locale: string) => string;

  /** Create the shadow DOM, canvas, label container, and input handlers. */
  constructor() {
    super();
    const style = document.createElement('style');
    style.textContent = treeStyles;
    this.canvas.part.add('canvas');
    this.canvas.setAttribute('aria-hidden', 'true');
    this.layer.append(style, this.canvas, this.nodes);
    this.canvas.onpointerdown = (event) => this.startPan(event);
    this.canvas.onpointermove = (event) => this.movePan(event);
    this.canvas.onlostpointercapture = (event) => {
      if (this.drag?.pointerId === event.pointerId) this.finishPan();
    };
    this.addEventListener('keydown', (e) => {
      const current = this.items.findIndex(
        (i) => this.buttons.get(i.node.id) === this.layer.activeElement,
      );
      const next = (
        {
          ArrowUp: current - 1,
          ArrowDown: current + 1,
          Home: 0,
          End: this.items.length - 1,
        } as Record<string, number>
      )[e.key];
      const item = this.items[current];
      if (!item) return;
      const target = navigationTarget(this.items, item, e.key, next);
      if (target) {
        e.preventDefault();
        this.buttons.get(target.node.id)!.focus({ preventScroll: true });
      }
    });
  }
  private startPan(event: PointerEvent) {
    if (event.button !== 0 || this.drag) return;
    this.animation.cancel();
    const radii = viewportRadii(this.viewport, readOption(this, 'surface-radius'));
    const speed = readOption(this, 'drag-speed') / this.zoom;
    this.drag = {
      pointerId: event.pointerId,
      point: { x: event.clientX, y: event.clientY },
      scale: { x: speed / radii.x, y: speed / radii.y },
    };
    if (this.items.length >= 200) this.panPreview = new PanPreview(this, this.buttons.values());
    this.canvas.setPointerCapture(event.pointerId);
  }

  private movePan(event: PointerEvent) {
    if (this.drag?.pointerId !== event.pointerId) return;
    const point = { x: event.clientX, y: event.clientY };
    const delta = { x: point.x - this.drag.point.x, y: point.y - this.drag.point.y };
    this.drag.point = point;
    this.camera = pan(this.camera, delta, this.drag.scale, this.limits);
    this.scheduleDraw();
  }

  private finishPan() {
    this.drag = undefined;
    this.clearPanPreview();
    this.scheduleDraw();
  }

  private clearPanPreview() {
    this.panPreview = undefined;
    this.nodes.classList.remove('pan-preview');
  }

  /** Start observing viewport size and refresh localized labels when attached to the DOM. */
  connectedCallback() {
    this.observer.observe(this);
    this.updateLabels();
  }
  /** Release resize observation and cancel active interaction when detached. */
  disconnectedCallback() {
    this.observer.disconnect();
    this.drag = undefined;
    this.clearPanPreview();
    this.cancelScheduledDraw();
    this.animation.cancel();
  }
  /**
   * Apply changes reported by the custom element lifecycle.
   *
   * @param name - Changed attribute listed in {@link SphericalTreeElement.observedAttributes}.
   */
  attributeChangedCallback(name: string) {
    if (['lang', 'fallback-lang'].includes(name)) {
      this.updateLabels();
      return;
    }
    if (name === 'zoom') {
      this.zoom = readOption(this, 'zoom');
      return;
    }
    if (name === 'branch-weight') this.updateLayout();
    this.refreshAppearance();
  }

  /** Remeasure labels and redraw the canvas. Call after changing CSS custom properties at runtime or after a custom font loads. */
  refreshAppearance() {
    this.labelSizes.clear();
    this.draw();
  }

  private updateLabels() {
    for (const { node } of this.items) {
      const button = this.buttons.get(node.id)!;
      button.textContent = this.localize(node.label);
      button.title = this.localize(node.tooltip ?? node.label);
    }
    this.refreshAppearance();
  }
  /**
   * Install a custom resolver and update the visible text immediately.
   *
   * @param fn - Resolver for labels and tooltips. Set to `undefined` to restore locale-map lookup.
   */
  set translateLabel(fn: Translator | undefined) {
    this.translator = fn;
    this.updateLabels();
  }
  /** The custom resolver, or `undefined` when built-in locale-map lookup is active. */
  get translateLabel(): Translator | undefined {
    return this.translator;
  }
  private get localeCode() {
    return (
      this.lang || this.parentElement?.closest<HTMLElement>('[lang]')?.lang || navigator.language
    );
  }
  private localize(label: Label) {
    const locale = this.localeCode;
    return (
      this.translator?.(label, locale) ??
      translate(label, locale, this.getAttribute('fallback-lang') || 'en')
    );
  }
  /** The assigned root, or `undefined` before a tree is loaded. */
  get data(): TreeNode | undefined {
    return this.items[0]?.node;
  }
  /**
   * Load a tree, select its root, and clear collapse state. Treat the tree as immutable after assignment and reassign it after editing.
   *
   * @param value - Root of the new JSON-compatible tree.
   * @throws {@link TypeError} if validation fails. Validation runs before replacing current state.
   */
  set data(value: TreeNode) {
    const root = parseTree(value);
    this.collapsed.clear();
    this.selected = root.id;
    this.camera = { x: 0, y: 0 };
    this.rebuild(root);
  }
  /** The selected input node, or `undefined` before a tree is loaded. */
  get selectedNode() {
    return this.items.find((i) => i.node.id === this.selected)?.node;
  }
  /** Current magnification. The `zoom` attribute can also set it declaratively. */
  get zoom() {
    return this.magnification;
  }
  /**
   * Set live magnification and redraw without changing the `zoom` attribute.
   *
   * @param v - Finite magnification clamped to 0.25–3. Nonfinite values are ignored.
   */
  set zoom(v: number) {
    if (Number.isFinite(v)) {
      this.magnification = Math.max(0.25, Math.min(3, v));
      this.draw();
    }
  }
  /**
   * Hide or show a visible node's descendants, then select and center that node. Leaf or unavailable IDs are ignored.
   *
   * @param id - ID of a visible node with children.
   * @param closed - `true` to hide descendants or `false` to show them.
   */
  setCollapsed(id: string, closed: boolean) {
    const item = this.items.find((i) => i.node.id === id);
    if (!item?.node.children?.length) return;
    if (closed) this.collapsed.add(id);
    else this.collapsed.delete(id);
    this.rebuild(this.data!);
    this.focusNode(id, false);
  }
  /** Recompute positions and camera limits from the visible hierarchy. */
  private updateLayout(root = this.data) {
    if (!root) return;
    this.animation.cancel();
    this.items = layout(root, this.collapsed, readOption(this, 'branch-weight'));
    this.limits = panLimits(this.items);
  }

  private rebuild(root: TreeNode) {
    this.clearPanPreview();
    this.updateLayout(root);
    this.buttons.clear();
    this.nodes.replaceChildren();
    for (const { node, branch } of this.items) {
      const b = document.createElement('button');
      b.type = 'button';
      b.part.add('node');
      if (node === root) b.part.add('root');
      b.dir = 'auto';
      b.style.setProperty('--branch', branchColor(branch));
      b.onclick = () => this.focusNode(node.id);
      b.onfocus = () => {
        if (b.matches(':focus-visible')) this.center(node.id, false);
      };
      this.buttons.set(node.id, b);
      this.nodes.append(b);
    }
    this.updateLabels();
  }
  /**
   * Select a visible node, center the camera on it, and dispatch `spherical-tree-select`.
   *
   * @param id - ID of a visible node.
   * @param animated - Whether to use the configured animation. Reduced-motion preferences take precedence.
   * @returns `true` if the node was found, or `false` for an unknown ID or a node hidden by a collapsed ancestor.
   */
  focusNode(id: string, animated = true) {
    const item = this.items.find((i) => i.node.id === id);
    if (!item) return false;
    this.labelSizes.delete(this.buttons.get(this.selected)!);
    this.selected = id;
    this.labelSizes.delete(this.buttons.get(id)!);
    this.center(id, animated);
    this.dispatchEvent(
      new CustomEvent('spherical-tree-select', {
        detail: { node: item.node },
        bubbles: true,
        composed: true,
      }),
    );
    return true;
  }

  private center(id: string, animated: boolean) {
    this.clearPanPreview();
    const target = this.items.find((item) => item.node.id === id)!;
    this.animation.move(
      this.camera,
      target,
      animated ? readOption(this, 'animation-duration') : 0,
      (point) => {
        this.camera = point;
        this.draw();
      },
    );
  }

  private get viewport() {
    return { width: this.clientWidth, height: this.clientHeight };
  }

  /** Coalesce pointer events into a single draw just before the browser paints. */
  private scheduleDraw() {
    if (!this.pendingDraw) this.pendingDraw = requestAnimationFrame(() => this.draw());
  }

  private cancelScheduledDraw() {
    cancelAnimationFrame(this.pendingDraw);
    this.pendingDraw = 0;
  }

  private draw() {
    this.cancelScheduledDraw();
    const { width, height } = this.viewport;
    const frame = this.renderer.render(this.items, {
      width,
      height,
      camera: this.camera,
      zoom: this.zoom,
      radius: readOption(this, 'surface-radius'),
      edges: this.edgeStyle(),
    });
    if (!frame) return;
    if (this.panPreview) {
      this.nodes.classList.add('pan-preview');
      this.panPreview.draw(frame, this.buttons, width, height, this.hasAttribute('uniform-nodes'));
      return;
    }
    this.drawLabels(frame.nodes, width, height);
  }

  private edgeStyle() {
    if (this.hasAttribute('hide-edges')) return false as const;
    const css = getComputedStyle(this);
    const color =
      css.getPropertyValue('--tree-edge-color').trim() || css.getPropertyValue('--_edge').trim();
    return {
      color,
      width: cssNumber(css, '--tree-edge-width', 1.6, 0.25, 20),
      opacity: cssNumber(css, '--tree-edge-opacity', 0.52, 0, 1),
    };
  }

  /** Lay out HTML buttons over the projected positions, compacting labels that overlap. */
  private drawLabels(
    nodes: { item: Item; point: Point & { scale: number } }[],
    width: number,
    height: number,
  ) {
    const uniform = this.hasAttribute('uniform-nodes');
    const labels = nodes.map(({ item, point }) => {
      const button = this.buttons.get(item.node.id)!;
      const active = item.node.id === this.selected;
      if (button.getAttribute('aria-pressed') !== String(active)) {
        button.setAttribute('aria-pressed', String(active));
        button.part.toggle('selected', active);
      }
      return { button, active, point };
    });
    // Measure only when labels or their styling change. Panning reuses the same dimensions.
    const sizes = labels.map(({ button }) => this.measureLabel(button));
    const boxes: Box[] = [];
    labels.forEach(({ button, active, point }, index) => {
      const scale = nodeScale(point.scale, uniform);
      renderNode(button, active, point, { w: width, h: height, boxes, scale }, sizes[index]);
    });
  }
  private measureLabel(button: HTMLButtonElement) {
    const cached = this.labelSizes.get(button);
    if (cached) return cached;
    const size = { width: button.offsetWidth, height: button.offsetHeight };
    this.labelSizes.set(button, size);
    return size;
  }
}

function cssNumber(
  css: CSSStyleDeclaration,
  name: string,
  fallback: number,
  min: number,
  max: number,
) {
  const value = Number.parseFloat(css.getPropertyValue(name));
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}
