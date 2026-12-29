import { SphericalTreeElement } from './SphericalTreeElement.js';

export {
  SphericalTreeElement,
  type NodeSelection,
  type Translator,
} from './SphericalTreeElement.js';

if (!customElements.get('spherical-tree'))
  customElements.define('spherical-tree', SphericalTreeElement);
