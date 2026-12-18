import type { DarkTheme, LightTheme } from '@actual-app/core/types/prefs';

import { useGlobalPref } from '#hooks/useGlobalPref';
import {
  usePreferredDarkTheme,
  usePreferredLightTheme,
  useTheme,
} from '#style';
import {
  parseInstalledTheme,
  parseSavedCustomThemes,
  serializeInstalledTheme,
} from '#style/customThemes';
import type { InstalledTheme } from '#style/customThemes';
import type { ThemePreview } from '#style/themePreview';

export type ThemeMode = 'light' | 'dark';
export type ThemeChoice = ThemePreview & {
  id: string;
  name: string;
  mode: ThemeMode;
};

const builtInThemes: ThemeChoice[] = [
  { id: 'light', name: 'Light', mode: 'light', base: 'light' },
  { id: 'dark', name: 'Dark', mode: 'dark', base: 'dark' },
  { id: 'midnight', name: 'Midnight', mode: 'dark', base: 'midnight' },
  { id: 'graphite', name: 'Graphite', mode: 'dark', base: 'graphite' },
  { id: 'paper', name: 'Paper', mode: 'light', base: 'paper' },
];

function customChoices(
  custom: InstalledTheme | null,
  mode: ThemeMode,
): ThemeChoice[] {
  return custom
    ? [
        {
          id: `custom-${mode}-${custom.id}`,
          name: custom.name,
          mode,
          base: custom.baseTheme ?? mode,
          custom,
        },
      ]
    : [];
}

export function useThemeChoices() {
  const [appearance, setAppearance] = useTheme();
  const [light, setLight] = usePreferredLightTheme();
  const [dark, setDark] = usePreferredDarkTheme();
  const [lightJson, setLightJson] = useGlobalPref('installedCustomLightTheme');
  const [darkJson, setDarkJson] = useGlobalPref('installedCustomDarkTheme');
  const [savedJson] = useGlobalPref('savedCustomThemes');

  const lightCustom = parseInstalledTheme(lightJson);
  const darkCustom = parseInstalledTheme(darkJson);
  const savedThemes = parseSavedCustomThemes(savedJson);
  const savedIds = new Set(savedThemes.map(item => item.id));
  const choices: ThemeChoice[] = [
    ...builtInThemes,
    ...savedThemes.flatMap(item =>
      customChoices(
        {
          id: item.id,
          name: item.name,
          repo: `local/${item.id}`,
          cssContent: item.cssContent,
          baseTheme: item.mode,
        },
        item.mode,
      ),
    ),
    ...(lightCustom && !savedIds.has(lightCustom.id)
      ? customChoices(lightCustom, 'light')
      : []),
    ...(darkCustom && !savedIds.has(darkCustom.id)
      ? customChoices(darkCustom, 'dark')
      : []),
  ];

  const effectiveLight = appearance === 'paper' ? 'paper' : light;
  const effectiveDark =
    appearance === 'midnight' || appearance === 'graphite' ? appearance : dark;

  function isSelected(choice: ThemeChoice) {
    const custom = choice.mode === 'light' ? lightCustom : darkCustom;
    return choice.custom
      ? choice.custom.id === custom?.id
      : !custom &&
          choice.base ===
            (choice.mode === 'light' ? effectiveLight : effectiveDark);
  }

  function selectChoice(choice: ThemeChoice) {
    const activeMode =
      appearance === 'light' || appearance === 'paper' ? 'light' : 'dark';
    if (
      appearance !== 'auto' &&
      activeMode === choice.mode &&
      appearance !== choice.mode
    ) {
      setAppearance(choice.mode);
    }
    if (choice.mode === 'light') {
      setLightJson(serializeInstalledTheme(choice.custom ?? null));
      if (!choice.custom) setLight(choice.base as LightTheme);
    } else {
      setDarkJson(serializeInstalledTheme(choice.custom ?? null));
      if (!choice.custom) setDark(choice.base as DarkTheme);
    }
  }

  return { choices, isSelected, selectChoice };
}
