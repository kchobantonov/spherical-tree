import type { TreeNode } from '@chobantonov/spherical-tree-core';

/** Link each ancestor to its node so a search result can be explored in context. */
export function showPath(
  container: HTMLElement,
  node: TreeNode,
  parents: ReadonlyMap<TreeNode, TreeNode>,
  label: (node: TreeNode) => string,
  focus: (id: string) => void,
) {
  const ancestors: TreeNode[] = [];
  for (let parent = parents.get(node); parent; parent = parents.get(parent)) {
    ancestors.unshift(parent);
  }
  container.replaceChildren(
    ...ancestors.map((ancestor) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label(ancestor);
      button.onclick = () => focus(ancestor.id);
      return button;
    }),
  );
}
