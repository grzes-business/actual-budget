import React, { useCallback, useRef, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { SvgCode } from '@actual-app/components/icons/v1';
import { Menu } from '@actual-app/components/menu';
import { Select } from '@actual-app/components/select';
import { theme as themeStyle } from '@actual-app/components/theme';
import { spacing } from '@actual-app/components/tokens';
import { View } from '@actual-app/components/view';
import type {
  DarkTheme,
  LightTheme,
  Theme,
} from '@actual-app/core/types/prefs';
import { css } from '@emotion/css';

import { useGlobalPref } from '#hooks/useGlobalPref';
import {
  darkThemeOptions,
  lightThemeOptions,
  themeOptions,
  usePreferredDarkTheme,
  usePreferredLightTheme,
  useTheme,
} from '#style';
import {
  parseInstalledTheme,
  serializeInstalledTheme,
} from '#style/customThemes';
import type { InstalledTheme, SavedCustomTheme } from '#style/customThemes';

import { SettingsGroup } from './SettingsGroup';
import { SettingsRow } from './SettingsRow';
import { ThemeCreatorPanel } from './ThemeCreatorPanel';
import { ThemeInstaller } from './ThemeInstaller';
import { ThemePicker } from './ThemePicker';

const INSTALL_NEW_VALUE = '__install_new__';
const INSTALL_CUSTOM_LIGHT = '__install_custom_light__';
const INSTALL_CUSTOM_DARK = '__install_custom_dark__';

type InstallerState = {
  slot: 'light' | 'dark';
  catalogMode?: 'light' | 'dark';
  switchThemeOnSuccess?: Theme;
  initialCss?: string;
} | null;

export function ThemeSettings() {
  const { t } = useTranslation();
  const { isNarrowWidth, isWideWidth } = useResponsive();
  const [theme, switchTheme] = useTheme();
  const [lightTheme, switchLightTheme] = usePreferredLightTheme();
  const [darkTheme, switchDarkTheme] = usePreferredDarkTheme();
  const [showInstaller, setShowInstaller] = useState<InstallerState>(null);
  const [creatorMode, setCreatorMode] = useState<'light' | 'dark' | null>(null);
  const [editingTheme, setEditingTheme] = useState<
    SavedCustomTheme | undefined
  >();
  const showInstallerRef = useRef<InstallerState>(null);
  showInstallerRef.current = showInstaller;

  const [installedLightThemeJson, setInstalledLightThemeJson] = useGlobalPref(
    'installedCustomLightTheme',
  );
  const [installedDarkThemeJson, setInstalledDarkThemeJson] = useGlobalPref(
    'installedCustomDarkTheme',
  );
  const [customCssOverride] = useGlobalPref('customCssOverride');
  const hasCustomCssOverride = Boolean(customCssOverride?.trim());

  const installedCustomLightTheme = parseInstalledTheme(
    installedLightThemeJson,
  );
  const installedCustomDarkTheme = parseInstalledTheme(installedDarkThemeJson);

  const activeSlot = ['dark', 'midnight', 'graphite'].includes(theme)
    ? 'dark'
    : 'light';
  const activeCustomTheme =
    activeSlot === 'dark'
      ? installedCustomDarkTheme
      : installedCustomLightTheme;

  const buildOptions = useCallback(() => {
    const options: Array<readonly [string, string] | typeof Menu.line> = [
      ...themeOptions,
    ];

    if (theme !== 'auto' && activeCustomTheme) {
      options.push([
        `custom:${activeCustomTheme.id}`,
        activeCustomTheme.name,
      ] as const);
    }
    options.push(Menu.line);
    options.push([INSTALL_NEW_VALUE, t('Custom theme')] as const);

    return options;
  }, [activeCustomTheme, theme, t]);

  const buildLightOptions = useCallback(() => {
    const options: Array<readonly [string, string] | typeof Menu.line> = [
      ...lightThemeOptions.map(
        ([value, label]) =>
          [value, value === 'light' ? t('Light') : label] as const,
      ),
    ];
    if (installedCustomLightTheme) {
      options.push([
        `custom-light:${installedCustomLightTheme.id}`,
        installedCustomLightTheme.name,
      ] as const);
    }
    options.push(Menu.line);
    options.push([INSTALL_CUSTOM_LIGHT, t('Custom theme')] as const);
    return options;
  }, [installedCustomLightTheme, t]);

  const buildDarkOptions = useCallback(() => {
    const options: Array<readonly [string, string] | typeof Menu.line> = [
      ...darkThemeOptions,
    ];
    if (installedCustomDarkTheme) {
      options.push([
        `custom-dark:${installedCustomDarkTheme.id}`,
        installedCustomDarkTheme.name,
      ] as const);
    }
    options.push(Menu.line);
    options.push([INSTALL_CUSTOM_DARK, t('Custom theme')] as const);
    return options;
  }, [installedCustomDarkTheme, t]);

  const getCurrentValue = useCallback(() => {
    if (activeCustomTheme && theme !== 'auto') {
      return `custom:${activeCustomTheme.id}`;
    }
    return theme;
  }, [activeCustomTheme, theme]);

  const handleThemeChange = useCallback(
    (value: string) => {
      if (value === INSTALL_NEW_VALUE) {
        setShowInstaller({
          slot: activeSlot,
          switchThemeOnSuccess: theme === 'auto' ? 'light' : undefined,
        });
        return;
      }

      if (!value.startsWith('custom:')) {
        setInstalledLightThemeJson(serializeInstalledTheme(null));
        setInstalledDarkThemeJson(serializeInstalledTheme(null));
        switchTheme(value as Theme);
      }
    },
    [
      theme,
      activeSlot,
      setInstalledLightThemeJson,
      setInstalledDarkThemeJson,
      switchTheme,
    ],
  );

  const handleLightThemeChange = useCallback(
    (value: string) => {
      if (value === INSTALL_CUSTOM_LIGHT) {
        setShowInstaller({ slot: 'light', catalogMode: 'light' });
        return;
      }
      if (!value.startsWith('custom-light:')) {
        setInstalledLightThemeJson(serializeInstalledTheme(null));
        switchLightTheme(value as LightTheme);
      }
    },
    [setInstalledLightThemeJson, switchLightTheme],
  );

  const handleDarkThemeChange = useCallback(
    (value: string) => {
      if (value === INSTALL_CUSTOM_DARK) {
        setShowInstaller({ slot: 'dark', catalogMode: 'dark' });
        return;
      }
      if (!value.startsWith('custom-dark:')) {
        setInstalledDarkThemeJson(serializeInstalledTheme(null));
        switchDarkTheme(value as DarkTheme);
      }
    },
    [setInstalledDarkThemeJson, switchDarkTheme],
  );

  const handleInstall = useCallback(
    (newTheme: InstalledTheme) => {
      // Read via ref so a late-resolving install (dialog already closed) is
      // dropped instead of writing to a stale slot.
      const current = showInstallerRef.current;
      if (!current) return;
      if (current.slot === 'dark') {
        setInstalledDarkThemeJson(serializeInstalledTheme(newTheme));
      } else {
        setInstalledLightThemeJson(serializeInstalledTheme(newTheme));
      }
      if (current.switchThemeOnSuccess) {
        switchTheme(current.switchThemeOnSuccess);
      }
    },
    [setInstalledLightThemeJson, setInstalledDarkThemeJson, switchTheme],
  );

  const handleInstallerClose = useCallback(() => {
    setShowInstaller(null);
  }, []);

  const handleEditOverride = useCallback(() => {
    setShowInstaller(
      theme === 'auto'
        ? { slot: 'light', catalogMode: 'light' }
        : { slot: activeSlot },
    );
  }, [theme, activeSlot]);

  if (showInstaller) {
    return (
      <SettingsGroup
        title={t('Themes')}
        description={
          <Trans>
            <span>Themes</span> change the user interface colors.
          </Trans>
        }
      >
        <View style={{ padding: spacing.lg }}>
          <ThemeInstaller
            onInstall={handleInstall}
            onClose={handleInstallerClose}
            installedTheme={
              showInstaller.slot === 'dark'
                ? installedCustomDarkTheme
                : installedCustomLightTheme
            }
            mode={showInstaller.catalogMode}
            initialCss={showInstaller.initialCss}
          />
        </View>
      </SettingsGroup>
    );
  }

  if (!isNarrowWidth) {
    return (
      <SettingsGroup
        title={t('Themes')}
        description={
          <Trans>
            Pick a theme for each appearance. Hover a card to preview it.
          </Trans>
        }
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <ThemePicker
              onInstall={slot => setShowInstaller({ slot, catalogMode: slot })}
              onNewTheme={mode => {
                setEditingTheme(undefined);
                setCreatorMode(mode);
              }}
              onEditTheme={saved => {
                setEditingTheme(saved);
                setCreatorMode(saved.mode);
              }}
            />
          </View>
          {creatorMode && (
            <ThemeCreatorPanel
              mode={creatorMode}
              isCompact={!isWideWidth}
              editing={editingTheme}
              key={editingTheme?.id ?? 'new'}
              onClose={() => {
                setCreatorMode(null);
                setEditingTheme(undefined);
              }}
              onEditTokens={css => {
                const slot = editingTheme?.mode ?? creatorMode;
                setCreatorMode(null);
                setEditingTheme(undefined);
                setShowInstaller({ slot, initialCss: css });
              }}
            />
          )}
        </View>
        {hasCustomCssOverride && (
          <SettingsRow
            title={t('Custom CSS is active')}
            control={
              <Button
                aria-label={t('Custom CSS override active — click to edit')}
                onPress={handleEditOverride}
                style={{ gap: spacing.xs }}
              >
                <Trans>Edit</Trans>
                <SvgCode style={{ width: 14, height: 14 }} />
              </Button>
            }
          />
        )}
      </SettingsGroup>
    );
  }

  return (
    <SettingsGroup
      title={t('Themes')}
      description={
        <Trans>
          <span>Themes</span> change the user interface colors.
        </Trans>
      }
    >
      <SettingsRow
        title={t('Theme')}
        control={
          <Select<string>
            onChange={handleThemeChange}
            value={getCurrentValue()}
            options={buildOptions()}
            className={css({
              '&[data-hovered]': {
                backgroundColor: themeStyle.buttonNormalBackgroundHover,
              },
              maxWidth: '100%',
            })}
          />
        }
      />
      {theme === 'auto' && (
        <SettingsRow
          title={t('Light theme')}
          control={
            <Select<string>
              onChange={handleLightThemeChange}
              value={
                installedCustomLightTheme
                  ? `custom-light:${installedCustomLightTheme.id}`
                  : lightTheme
              }
              options={buildLightOptions()}
              className={css({
                '&[data-hovered]': {
                  backgroundColor: themeStyle.buttonNormalBackgroundHover,
                },
                maxWidth: '100%',
              })}
            />
          }
        />
      )}
      {theme === 'auto' && (
        <SettingsRow
          title={t('Dark theme')}
          control={
            <Select<string>
              onChange={handleDarkThemeChange}
              value={
                installedCustomDarkTheme
                  ? `custom-dark:${installedCustomDarkTheme.id}`
                  : darkTheme
              }
              options={buildDarkOptions()}
              className={css({
                '&[data-hovered]': {
                  backgroundColor: themeStyle.buttonNormalBackgroundHover,
                },
                maxWidth: '100%',
              })}
            />
          }
        />
      )}
      {hasCustomCssOverride && (
        <SettingsRow
          title={t('Custom CSS is active')}
          control={
            <Button
              aria-label={t('Custom CSS override active — click to edit')}
              onPress={handleEditOverride}
              style={{ gap: spacing.xs }}
            >
              <Trans>Edit</Trans>
              <SvgCode style={{ width: 14, height: 14 }} />
            </Button>
          }
        />
      )}
    </SettingsGroup>
  );
}
