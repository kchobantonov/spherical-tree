import type { TreeNode } from '../TreeNode.js';
function record(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}
function validLabel(v: unknown) {
  return typeof v === 'string'
    ? v.length > 0
    : record(v) &&
        Object.keys(v).length > 0 &&
        Object.values(v).every((s) => typeof s === 'string' && s.length > 0);
}
const validators: Record<string, (v: unknown) => boolean> = {
  id: () => true,
  label: validLabel,
  tooltip: validLabel,
  data: record,
  children: Array.isArray,
};
function required(v: unknown): v is Record<string, unknown> & { id: string } {
  return record(v) && typeof v.id === 'string' && v.id.length > 0;
}
/**
 * Validate an already-decoded JSON value as a tree. Use `JSON.parse` or `Response.json()` first when starting with JSON text.
 *
 * @param value - Untrusted root value to check.
 * @returns The original root object as a typed tree. No clone or normalization is performed.
 * @throws {@link TypeError} for invalid node fields or duplicate IDs.
 */
export function parseTree(value: unknown): TreeNode {
  const ids = new Set<string>();
  function visit(v: unknown) {
    if (!required(v) || !('label' in v)) throw new TypeError('Expected a node with id and label');
    if (ids.has(v.id)) throw new TypeError('Duplicate node id: ' + v.id);
    ids.add(v.id);
    for (const [key, value] of Object.entries(v)) {
      if (!Object.hasOwn(validators, key) || !validators[key](value))
        throw new TypeError('Invalid ' + key + ' on ' + v.id);
    }
    if (Array.isArray(v.children)) v.children.forEach(visit);
  }
  visit(value);
  return value as TreeNode;
}
