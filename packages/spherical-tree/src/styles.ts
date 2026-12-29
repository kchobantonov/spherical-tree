/** Shadow DOM stylesheet and built-in theme defaults. Consumer CSS custom properties override these defaults. */
export const treeStyles = `
 :host {
   display: block;
   position: relative;
   overflow: hidden;
   min-height: 220px;
   isolation: isolate;
   touch-action: none;
   user-select: none;
   cursor: grab;
   background: var(--tree-background, transparent);
 }
 :host(:active) { cursor: grabbing; }
 :host([theme='dark']) {
   --_text: #dcecf4;
   --_node: #1c3444;
   --_border: #547080;
   --_accent: #255e70;
   --_edge: #93bdc9;
   --_focus: #80e4ce;
   background: var(--tree-background, #112631);
 }
 canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
 button {
   position: absolute;
   top: 0;
   left: 0;
   width: max-content;
   cursor: pointer;
   color: var(--tree-text, var(--_text, #203749));
   background: var(--tree-node, var(--_node, white));
   border: var(--tree-border-width, 1px) solid var(--tree-border, var(--_border, #c9d7de));
   box-shadow: var(--tree-shadow, 0 3px 8px #273a5510);
   padding: var(--tree-node-padding, 9px 14px);
   border-radius: var(--tree-node-radius, 30px);
   font: var(--tree-font-weight, 600) var(--tree-font-size, 14px)/1.3 var(--tree-font-family, system-ui);
   max-width: min(var(--tree-label-width, 165px), 45%);
   white-space: nowrap;
   overflow: hidden;
   text-overflow: ellipsis;
 }
 button::before {
   content: '';
   display: inline-block;
   background: var(--tree-marker, var(--branch));
   width: 8px;
   height: 8px;
   border-radius: 50%;
   margin-inline-end: 7px;
 }
 button[aria-pressed='true'] {
   background: var(--tree-accent, var(--_accent, #163448));
   color: var(--tree-selected-text, white);
   border-color: var(--tree-selected-border, transparent);
   padding: var(--tree-selected-padding, 13px 19px);
   font-size: var(--tree-selected-font-size, 16px);
 }
 button[aria-pressed='true']::before { background: var(--tree-selected-marker, #70e7c2); }
 button.compact:not(:focus-visible):not(:hover) {
   clip-path: circle(var(--tree-compact-radius, 10px));
   color: transparent;
   background: var(--tree-marker, var(--branch));
 }
 button.compact:not(:focus-visible):not(:hover)::before { visibility: hidden; }
 .pan-preview button.compact:not(:focus-visible) { visibility: hidden; }
 button:hover, button:focus-visible {
   outline: 3px solid var(--tree-focus, var(--_focus, var(--branch)));
   outline-offset: 2px;
   z-index: 4 !important;
 }
`;
