/** Default, minimum, and maximum values for each numeric HTML attribute, in that order. */
export const numericOptions = {
  zoom: [0.87, 0.25, 3],
  'branch-weight': [0.5, 0, 1],
  'drag-speed': [0.85, 0.1, 2],
  'animation-duration': [360, 0, 2000],
  'surface-radius': [0.46, 0.25, 0.49],
} as const;

/** Name of a supported numeric HTML attribute. */
export type NumericOption = keyof typeof numericOptions;

/**
 * Read and clamp a numeric attribute, falling back to its default for a missing or nonfinite value.
 *
 * @param element - Host element that owns the configuration attributes.
 * @param name - Numeric option to read.
 */
export function readOption(element: HTMLElement, name: NumericOption): number {
  const [fallback, min, max] = numericOptions[name];
  const value = element.getAttribute(name)?.trim();
  const number = value ? Number(value) : NaN;
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}
