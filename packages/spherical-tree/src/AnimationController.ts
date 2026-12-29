import type { Point } from '@chobantonov/spherical-tree-core';

/** Owns the component's current camera animation and cancels it when another interaction begins. */
export class AnimationController {
  private frame = 0;

  /** Cancel the next scheduled camera update. */
  cancel() {
    cancelAnimationFrame(this.frame);
  }

  /**
   * Interpolate to a target position with cubic ease-out. Reduced motion applies the target immediately.
   *
   * @param origin - Current camera position in layout units.
   * @param target - Final camera position in layout units.
   * @param milliseconds - Animation duration, or zero for an immediate move.
   * @param update - Receives each interpolated camera position.
   */
  move(origin: Point, target: Point, milliseconds: number, update: (point: Point) => void) {
    this.cancel();
    const start = performance.now();
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : milliseconds;
    const step = (time: number) => {
      const t = duration ? Math.min(1, Math.max(0, (time - start) / duration)) : 1;
      const k = (1 - t) ** 3;
      update({
        x: target.x + (origin.x - target.x) * k,
        y: target.y + (origin.y - target.y) * k,
      });
      if (t < 1) this.frame = requestAnimationFrame(step);
    };
    step(start);
  }
}
