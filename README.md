# Spherical Tree

Explore nested JSON on a curved surface. A weighted radial layout gives more space to larger branches. Dragging moves the camera across the underlying plane. The renderer projects the nodes and samples each edge along the curve.

## Run locally

Use Node 22.23.3 and pnpm 10.28.2. From the workspace root run

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Follow the local URL printed by Vite+. The demo loads three fictional datasets from [apps/spherical-tree-demo/src](apps/spherical-tree-demo/src). Revenue and support illustrate small trees. The parcel network has 517 nodes across six regions, 30 hubs, 120 services, and 360 stations. Its leaf metrics are illustrative parcel volumes for two months.

On **Parcel network**, search for `ber-sortation-2` or `BER · Sortation 2` to jump directly to a station. Press Enter to use the first partial match. Use the breadcrumb above the detail heading to move back through the service, hub, and region. Where labels would overlap, the canvas view keeps nodes as compact markers. The demo supports English, German, and Bulgarian.

## Use the component

The [core](packages/spherical-tree-core/src) works without browser APIs. The [canvas renderer](packages/spherical-tree-renderer-canvas/src) draws projected curves. The [Web Component](packages/spherical-tree/src) manages input, animation, and native buttons for interactive labels. All three libraries ship ES modules and TypeScript declarations. The demo imports the workspace packages by name.

### In an npm application

Install the component. The package manager also installs the core and canvas renderer.

```sh
npm install @chobantonov/spherical-tree
```

Import the package once in your browser entry point to register `<spherical-tree>`. Give the element a height and assign the root object to its `data` property.

```html
<spherical-tree
  lang="de-AT"
  fallback-lang="en"
  theme="dark"
  zoom="0.87"
  surface-radius="0.46"
  branch-weight="0.5"
  drag-speed="0.85"
  animation-duration="260"
  style="height: 520px; --tree-font-family: Georgia, serif; --tree-font-size: 15px"
></spherical-tree>
```

```ts
import '@chobantonov/spherical-tree';

const tree = document.querySelector('spherical-tree')!;
tree.data = {
  id: 'world',
  label: { en: 'World', de: 'Welt' },
  children: [
    {
      id: 'at',
      label: { en: 'Austria', de: 'Österreich' },
      tooltip: { en: 'View Austria', de: 'Österreich anzeigen' },
      data: { code: 'AT' },
    },
    { id: 'ca', label: 'Canada' },
  ],
};
tree.addEventListener('spherical-tree-select', (event) => {
  console.log(event.detail.node.id);
});
tree.focusNode('at');
```

### In plain HTML

Use the [CDN example in the package README](packages/spherical-tree/README.md#plain-html-with-jsdelivr-or-unpkg) to load the component from jsDelivr or UNPKG after the packages are published. The example uses an import map to resolve the component's two runtime dependencies.

## JSON and translation

Use a single root object. Each node requires a unique, nonempty string ID and a label. Optional fields are `tooltip`, `children` and a `data` object for application metadata. The component validates assignments before replacing the current tree. Use `parseTree(unknownValue)` from `@chobantonov/spherical-tree-core` for standalone validation. The [JSON Schema](packages/spherical-tree-core/tree.schema.json) describes the recursive format. Runtime validation also checks ID uniqueness.

Labels and tooltips can be strings or locale maps. Lookup ignores case and tries progressively shorter tags, then the configured fallback (English by default), then the first available entry. Assign `tree.lang` to switch languages. To integrate an external message catalog, assign `tree.translateLabel = (label, locale) => ...` and return a string. Set it to undefined to restore built-in lookup.

## Configuration

Open **Configure the tree** in the demo to try settings and inspect the generated HTML.

| Attribute            | Default | Effect                                                                                    |
| -------------------- | ------- | ----------------------------------------------------------------------------------------- |
| `theme`              | `light` | Set to `dark` for the dark palette. CSS custom properties override either palette.        |
| `zoom`               | `0.87`  | Magnification from 0.25 to 3. Attribute changes update the live `zoom` property.          |
| `surface-radius`     | `0.46`  | Projection radius as a fraction of each viewport dimension, from 0.25 to 0.49.            |
| `branch-weight`      | `0.5`   | Subtree influence on angular space, from 0 to 1. Zero gives sibling branches equal space. |
| `drag-speed`         | `0.85`  | Pointer movement multiplier from 0.1 to 2.                                                |
| `animation-duration` | `360`   | Focus animation from 0 to 2000 milliseconds. Zero centers immediately.                    |
| `hide-edges`         | Absent  | Hide connections when present.                                                            |
| `uniform-nodes`      | Absent  | Apply the same depth scale to all nodes when present.                                     |

Out-of-range numbers are clamped. Missing or invalid numeric values use defaults. Remove a boolean attribute to turn it off.

### Theme and styling

Set custom properties on the host or an enclosing element. Sizes take CSS lengths. Edge width is a number in CSS pixels, and edge opacity ranges from 0 to 1.

| Area                | CSS custom properties                                                                                                                                    |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Surface             | `--tree-background`                                                                                                                                      |
| Typography          | `--tree-font-family`, `--tree-font-weight`, `--tree-font-size`, `--tree-selected-font-size`                                                              |
| Nodes               | `--tree-text`, `--tree-node`, `--tree-border`, `--tree-border-width`, `--tree-shadow`, `--tree-node-padding`, `--tree-node-radius`, `--tree-label-width` |
| Selection and focus | `--tree-accent`, `--tree-selected-text`, `--tree-selected-border`, `--tree-selected-padding`, `--tree-selected-marker`, `--tree-focus`                   |
| Markers and edges   | `--tree-marker`, `--tree-compact-radius`, `--tree-edge-color`, `--tree-edge-width`, `--tree-edge-opacity`                                                |

Use `::part(node)`, `::part(root)`, `::part(selected)`, and `::part(canvas)` for additional CSS rules. Call `tree.refreshAppearance()` after changing inherited custom properties at runtime or after a web font loads. This redraws the canvas and measures the updated labels.

## Interactions

- Drag a blank area to pan. Click a node or press Enter or Space to select and center it. Arrow keys move focus through the hierarchy. Home and End jump to the first and last visible nodes.
- Compact markers reveal labels on hover or keyboard focus. The component respects reduced motion.
- `focusNode(id, animated = true)` selects a visible node and returns false for an unknown or collapsed-away ID. Read `selectedNode` for the current node.
- `setCollapsed(id, true)` hides descendants and selects their parent. Pass false to reopen that branch.
- Set the live `zoom` property from a toolbar button or other application control.
- Treat input as immutable. Reassign `data` to refresh the layout and reset selection and collapse state.

## Development

Run `pnpm build:libs` after editing library code while the demo is running. Run `pnpm build` for declarations and a production demo in `apps/spherical-tree-demo/dist`.

Install Chromium once with `pnpm exec playwright install chromium` if needed. Run `pnpm check` for formatting, lint, build, strict test type checking, TypeScript unit tests, TypeScript Playwright checks and Fallow. Use `pnpm format` to apply formatting.

## Releases and GitHub Pages

The three public libraries share a release version. Run `pnpm changeset` when a pull request changes a public package, and commit the generated entry with the change. After the entry reaches `master`, the release workflow creates a version pull request with changelogs. Merging the version pull request lets the workflow publish to npm and create GitHub releases. The demo stays private.

The GitHub repository needs an `NPM_TOKEN` Actions secret with permission to publish the scoped packages. Enable **Allow GitHub Actions to create and approve pull requests** in the repository's Actions settings so Changesets can open the version pull request.

CI runs `pnpm check` and checks that the libraries can be packed. Pull requests also get a changed-code Fallow audit. Set the GitHub Pages source to **GitHub Actions** to deploy the demo from `master`. The build uses relative asset URLs so it also works under the repository's Pages path.
