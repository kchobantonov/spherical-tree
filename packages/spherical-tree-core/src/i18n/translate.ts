import type { Label } from '../TreeNode.js';
/**
 * Resolve a label using case-insensitive locale matching and progressively shorter locale tags.
 *
 * @param label - Plain text or a nonempty locale map.
 * @param locale - Preferred locale, such as `de-AT`.
 * @param fallback - Locale to try next, defaulting to `en`.
 * @returns Plain text unchanged, the closest translation, or the first map value when neither locale matches.
 */
export function translate(label: Label, locale: string, fallback = 'en'): string {
  if (typeof label === 'string') return label;
  const entries = Object.entries(label);
  for (const lang of [locale, fallback]) {
    let key = lang.toLowerCase();
    while (key) {
      const match = entries.find(([tag]) => tag.toLowerCase() === key);
      if (match) return match[1];
      const i = key.lastIndexOf('-');
      if (i < 0) break;
      key = key.slice(0, i);
    }
  }
  return entries[0][1];
}
