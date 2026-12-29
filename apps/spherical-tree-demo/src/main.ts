import '@chobantonov/spherical-tree';
import { parseTree, translate, type TreeNode } from '@chobantonov/spherical-tree-core';
import revenue from './revenue.json';
import support from './support.json';
import parcelNetwork from './parcel-network.json';
import { showPath } from './NetworkNavigation';
import { configurePanel } from './ConfigurationPanel';

const tree = document.querySelector('spherical-tree')!;
const locale = document.querySelector<HTMLSelectElement>('#locale')!;
const search = document.querySelector('input')!;
const el = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const refreshPanel = configurePanel(document.querySelector('details')!, tree);
const datasets = [parseTree(revenue), parseTree(support), parseTree(parcelNetwork)];
let root = datasets[0];
const parents = new Map<TreeNode, TreeNode>();
const all: TreeNode[] = [];
const name = (n: TreeNode) => translate(n.label, locale.value);
const text = (en: string, de: string, bg: string) => translate({ en, de, bg }, locale.value);
function total(n: TreeNode, key: 'value' | 'previous'): number {
  return n.children?.reduce((v, c) => v + total(c, key), 0) ?? Number(n.data?.[key]);
}
function show(n: TreeNode) {
  const currency = root === datasets[0];
  const format = new Intl.NumberFormat(
    locale.value,
    currency ? { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 } : {},
  );
  const previous = total(n, 'previous'),
    value = total(n, 'value');
  const diff = (value - previous) / previous;
  el('small').textContent = name(root) + ' · ' + text('June', 'Juni', 'Юни') + ' 2026';
  el('h1').textContent = name(n);
  showPath(el('#path'), n, parents, name, (id) => tree.focusNode(id));
  el('b').textContent = format.format(value);
  const change = el('p');
  change.textContent =
    new Intl.NumberFormat(locale.value, {
      style: 'percent',
      signDisplay: 'exceptZero',
      maximumFractionDigits: 1,
    }).format(diff) +
    ' ' +
    text('vs. May', 'ggü. Mai', 'спрямо май');
  change.className = (root === datasets[1] ? -diff : diff) >= 0 ? 'good' : 'bad';
  breakdown(n, value, format);
}
function breakdown(n: TreeNode, value: number, format: Intl.NumberFormat) {
  const rows = el('#rows');
  rows.replaceChildren();
  for (const child of n.children ?? []) {
    const row = document.createElement('button');
    const number = document.createElement('span');
    const amount = total(child, 'value');
    number.textContent = format.format(amount);
    row.append(name(child), number);
    row.style.setProperty('--share', (amount / value) * 100 + '%');
    row.onclick = () => tree.focusNode(child.id);
    rows.append(row);
  }
}
function refresh() {
  document.documentElement.lang = tree.lang = locale.value;
  refreshPanel(locale.value);
  const tabs = [el('#markets'), el('#cases'), el('#network')];
  tabs[0].textContent = text('Revenue by market', 'Umsatz nach Markt', 'Приходи по пазари');
  tabs[1].textContent = text('Support workload', 'Supportanfragen', 'Заявки за поддръжка');
  const count = new Intl.NumberFormat(locale.value).format(all.length);
  const networkLabel = text('Parcel network', 'Paketnetz', 'Мрежа за пратки');
  tabs[2].textContent = networkLabel;
  el('#path').ariaLabel = text(
    'Path to selected node',
    'Pfad zum ausgewählten Knoten',
    'Път до избрания възел',
  );
  tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(root === datasets[i])));
  el('#reset').textContent = text('Reset', 'Zurücksetzen', 'Начало');
  el('#minus').ariaLabel = text('Zoom out', 'Verkleinern', 'Намаляване');
  el('#plus').ariaLabel = text('Zoom in', 'Vergrößern', 'Увеличаване');
  el('footer').textContent = text(
    'Drag to explore · Select a node for details · Sample data',
    'Ziehen zum Erkunden · Knoten für Details auswählen · Beispieldaten',
    'Плъзнете за преглед · Изберете възел за детайли · Примерни данни',
  );
  el('footer').append(' · ' + text(`${count} nodes`, `${count} Knoten`, `${count} възела`));
  search.value = '';
  search.ariaLabel = search.placeholder = text('Find a node', 'Knoten suchen', 'Търсене');
  el('datalist').replaceChildren(...all.map((n) => new Option(name(n), name(n))));
  show(tree.selectedNode!);
}
function load(n: TreeNode) {
  root = n;
  parents.clear();
  all.length = 0;
  function visit(node: TreeNode) {
    all.push(node);
    node.children?.forEach((child) => {
      parents.set(child, node);
      visit(child);
    });
  }
  visit(n);
  tree.data = root;
  tree.zoom = Number(tree.getAttribute('zoom'));
  refresh();
}
tree.addEventListener('spherical-tree-select', (e) => show(e.detail.node));
function matchNode(query: string, partial: boolean) {
  const localName = (node: TreeNode) => name(node).toLocaleLowerCase(locale.value);
  const exact = all.find((node) => node.id === query || localName(node) === query);
  return exact ?? (partial ? all.find((node) => localName(node).includes(query)) : undefined);
}

function findNode(partial: boolean) {
  const query = search.value.trim().toLocaleLowerCase(locale.value);
  if (!query) return;
  const result = matchNode(query, partial);
  if (result) tree.focusNode(result.id);
}

search.oninput = () => findNode(false);
search.onkeydown = (event) => {
  if (event.key === 'Enter') findNode(true);
};
locale.onchange = refresh;
el('#markets').onclick = () => load(datasets[0]);
el('#cases').onclick = () => load(datasets[1]);
el('#network').onclick = () => load(datasets[2]);
el('#minus').onclick = () => (tree.zoom /= 1.2);
el('#plus').onclick = () => (tree.zoom *= 1.2);
el('#reset').onclick = () => load(root);
load(root);
