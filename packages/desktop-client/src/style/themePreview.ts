import { useEffect, useRef } from 'react';

import { validateThemeCssSafely } from './customThemes';
import type { BaseTheme, InstalledTheme } from './customThemes';
import { themes } from './theme';

export type ThemePreview = {
  base: BaseTheme;
  custom?: InstalledTheme;
};

export function getThemePreviewCss(preview: ThemePreview) {
  return `${themes[preview.base].colors}\n${validateThemeCssSafely(preview.custom?.cssContent)}`;
}

export function getThemePreviewVariables(preview: ThemePreview) {
  const element = document.createElement('div');
  const css = getThemePreviewCss(preview);
  for (const match of css.matchAll(/:root\s*\{([^}]*)\}/g)) {
    const declarations = document.createElement('div');
    declarations.style.cssText = match[1];
    for (const property of declarations.style) {
      if (property.startsWith('--')) {
        element.style.setProperty(
          property,
          declarations.style.getPropertyValue(property),
        );
      }
    }
  }
  return Object.fromEntries(
    Array.from(element.style, property => [
      property,
      element.style.getPropertyValue(property),
    ]),
  );
}

export function useThemePreview() {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const style = useRef<HTMLStyleElement | undefined>(undefined);

  function clearPreview() {
    clearTimeout(timer.current);
    style.current?.remove();
    style.current = undefined;
  }

  function previewTheme(preview: ThemePreview) {
    clearPreview();
    timer.current = setTimeout(() => {
      const element = document.createElement('style');
      element.dataset.themePreview = 'true';
      element.textContent = getThemePreviewCss(preview);
      document.body.append(element);
      style.current = element;
    }, 120);
  }

  useEffect(() => clearPreview, []);
  return { previewTheme, clearPreview };
}
