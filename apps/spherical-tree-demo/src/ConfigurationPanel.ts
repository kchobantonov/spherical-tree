import type { SphericalTreeElement } from '@chobantonov/spherical-tree';

const translations: Record<string, Record<string, string>> = {
  de: {
    customize: 'Baum konfigurieren',
    theme: 'Farbschema',
    light: 'Hell',
    dark: 'Dunkel',
    font: 'Schrift',
    size: 'Schriftgröße',
    shape: 'Eckenradius',
    accent: 'Auswahlfarbe',
    surface: 'Oberflächenradius',
    speed: 'Ziehgeschwindigkeit',
    weight: 'Teilbaumgewicht',
    animation: 'Fokusanimation',
    edges: 'Kanten ausblenden',
    uniform: 'Einheitliche Knotengröße',
  },
  bg: {
    customize: 'Настройки на дървото',
    theme: 'Тема',
    light: 'Светла',
    dark: 'Тъмна',
    font: 'Шрифт',
    size: 'Размер на текста',
    shape: 'Радиус на ъглите',
    accent: 'Цвят на избора',
    surface: 'Радиус на повърхността',
    speed: 'Скорост на преместване',
    weight: 'Тегло на поддървото',
    animation: 'Анимация при фокус',
    edges: 'Скриване на връзките',
    uniform: 'Еднакъв размер на възлите',
  },
};

export function configurePanel(panel: HTMLDetailsElement, tree: SphericalTreeElement) {
  const markup = panel.querySelector('code')!;
  const labels = Array.from(panel.querySelectorAll<HTMLElement>('[data-i18n]'), (element) => ({
    element,
    english: element.textContent,
  }));

  function updateMarkup() {
    const attributes = tree.getAttributeNames().map((name) => {
      const value = tree.getAttribute(name);
      return value ? `  ${name}="${value}"` : `  ${name}`;
    });
    markup.textContent = ['<spherical-tree', ...attributes, '></spherical-tree>'].join('\n');
  }

  for (const control of panel.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
    '[data-css], [data-attribute]',
  )) {
    control.addEventListener('input', () => {
      apply(control, tree);
      updateMarkup();
    });
  }

  return (locale: string) => {
    for (const { element, english } of labels) {
      element.textContent = translations[locale]?.[element.dataset.i18n!] ?? english;
    }
    updateMarkup();
  };
}

function apply(control: HTMLInputElement | HTMLSelectElement, tree: SphericalTreeElement) {
  const { attribute, css, unit = '' } = control.dataset;
  if (css) {
    tree.style.setProperty(css, control.value + unit);
    tree.refreshAppearance();
  } else if (control instanceof HTMLInputElement && control.type === 'checkbox') {
    tree.toggleAttribute(attribute!, control.checked);
  } else {
    tree.setAttribute(attribute!, control.value);
  }
}
