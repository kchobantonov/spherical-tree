import { expect, it } from 'vite-plus/test';
import {
  layout,
  parseTree,
  project,
  translate,
  unproject,
} from '../packages/spherical-tree-core/src/index';
const leaf = { id: 'a', label: 'A' };
const root = {
  id: 'root',
  label: 'Root',
  children: [leaf, { id: 'b', label: 'B', children: [{ id: 'c', label: 'C' }] }],
};
it('resolves regional labels and configured fallback', () => {
  const label = { en: 'Hello', de: 'Hallo', 'de-AT': 'Servus' };
  expect(translate(label, 'de-at')).toBe('Servus');
  expect(translate(label, 'de-CH')).toBe('Hallo');
  expect(translate(label, 'fr', 'de')).toBe('Hallo');
  expect(translate('A', 'fr')).toBe('A');
});
it('rejects malformed trees and duplicate IDs', () => {
  expect(parseTree(root)).toBe(root);
  for (const invalid of [
    null,
    {},
    { ...root, label: {} },
    { ...root, children: [leaf, leaf] },
    { ...root, children: 'bad' },
    { ...root, data: [] },
  ]) {
    expect(() => parseTree(invalid)).toThrow();
  }
});
it('allocates wider sectors for larger subtrees and preserves the input on collapse', () => {
  const items = layout(root);
  expect(items[1].x).toBeCloseTo(Math.cos(-Math.PI / 2 + Math.PI / 2.5));
  expect(items[3].parent).toBe(items[2]);
  expect(layout(root, new Set(['b']))).toHaveLength(3);
  expect(layout(root)).toHaveLength(4);
});
it('round trips off-center projections and excludes the rim', () => {
  const r = { x: 440, y: 215 };
  for (const zoom of [0.5, 1, 2]) {
    const p = project({ x: -1.4, y: 2.1 }, r, zoom);
    const result = unproject(p, r, zoom)!;
    expect(result.x).toBeCloseTo(-1.4);
    expect(result.y).toBeCloseTo(2.1);
    expect(p.scale).toBeLessThan(1);
  }
  expect(unproject({ x: 440, y: 0 }, r)).toBeNull();
});
