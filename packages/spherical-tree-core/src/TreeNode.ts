/** Display text or a map from locale tags such as `en` and `de-AT` to translated text. */
export type Label = string | Record<string, string>;
/**
 * A node in the JSON hierarchy. Supply a single root and unique IDs across the entire tree.
 *
 * @typeParam T - Shape of the optional application metadata attached to each node.
 */
export interface TreeNode<T extends object = Record<string, unknown>> {
  /** Stable, nonempty identifier used for selection, collapse, and focus. */
  id: string;
  /** Text shown on the node and announced as its button label. */
  label: Label;
  /** Optional text shown on hover. The component uses the label when this is omitted. */
  tooltip?: Label;
  /** Application metadata. The core and renderers do not interpret this object. */
  data?: T;
  /** Child nodes in display order. Omit this field or use an empty array for a leaf. */
  children?: TreeNode<T>[];
}
