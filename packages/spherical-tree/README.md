# Spherical Tree Web Component

Use `<spherical-tree>` to display and explore hierarchical JSON. Set the element's height and assign a root node to its `data` property.

## npm application

```sh
npm install @chobantonov/spherical-tree
```

```html
<spherical-tree id="tree" lang="en" style="height: 480px"></spherical-tree>
```

```ts
import '@chobantonov/spherical-tree';

const tree = document.querySelector('spherical-tree')!;
tree.data = {
  id: 'world',
  label: { en: 'World', de: 'Welt' },
  children: [{ id: 'bg', label: { en: 'Bulgaria', de: 'Bulgarien' } }],
};

tree.addEventListener('spherical-tree-select', ({ detail }) => {
  console.log(detail.node.id);
});
```

## Plain HTML with jsDelivr or UNPKG

After publishing the three packages, pin the same released version in all three URLs. Put the import map before the module script. This example uses version `0.1.0`.

```html
<script type="importmap">
  {
    "imports": {
      "@chobantonov/spherical-tree": "https://cdn.jsdelivr.net/npm/@chobantonov/spherical-tree@0.1.0/dist/index.js",
      "@chobantonov/spherical-tree-core": "https://cdn.jsdelivr.net/npm/@chobantonov/spherical-tree-core@0.1.0/dist/index.js",
      "@chobantonov/spherical-tree-renderer-canvas": "https://cdn.jsdelivr.net/npm/@chobantonov/spherical-tree-renderer-canvas@0.1.0/dist/index.js"
    }
  }
</script>

<spherical-tree id="tree" lang="en" style="height: 480px"></spherical-tree>

<script type="module">
  import '@chobantonov/spherical-tree';

  document.querySelector('#tree').data = {
    id: 'world',
    label: { en: 'World', de: 'Welt' },
    children: [{ id: 'bg', label: { en: 'Bulgaria', de: 'Bulgarien' } }],
  };
</script>
```

To use UNPKG, replace `https://cdn.jsdelivr.net/npm/` with `https://unpkg.com/` in all three URLs. Keep the import map when loading from either CDN. The npm entry point imports the core and canvas renderer by package name. [jsDelivr documentation](https://www.jsdelivr.com/documentation) · [UNPKG documentation](https://unpkg.com/)

See the [project README](https://github.com/kchobantonov/spherical-tree#use-the-component) for the data schema, configuration attributes, theming, and interaction methods.
