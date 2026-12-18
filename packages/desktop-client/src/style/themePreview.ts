import { useEffect, useRef } from 'react';

import { useGlobalPref } from '#hooks/useGlobalPref';

import {
  usesRedesignSidebarPalette,
  validateThemeCssSafely,
} from './customThemes';
import type { BaseTheme, InstalledTheme } from './customThemes';
import { sidebarRedesignLightCss, themes } from './theme';

export type ThemePreview = {
  base: BaseTheme;
  custom?: InstalledTheme;
};

export function getThemePreviewCss(preview: ThemePreview, override?: string) {
  const custom = validateThemeCssSafely(preview.custom?.cssContent);
  const overrideCss = validateThemeCssSafely(override);
  const sidebar =
    preview.base === 'light' &&
    usesRedesignSidebarPalette([custom, overrideCss].join('\n'))
      ? sidebarRedesignLightCss
      : '';
  return [themes[preview.base].colors, sidebar, custom, overrideCss].join('\n');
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
  const [override] = useGlobalPref('customCssOverride');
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
      element.textContent = getThemePreviewCss(preview, override);
      document.body.append(element);
      style.current = element;
    }, 120);
  }

  useEffect(() => clearPreview, []);
  return { previewTheme, clearPreview };
}
