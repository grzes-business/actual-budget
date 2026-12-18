import { useEffect, useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { styles } from '@actual-app/components/styles';
import { layout, theme } from '@actual-app/components/theme';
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
  serializeSavedCustomThemes,
} from '#style/customThemes';
import type { InstalledTheme, SavedCustomTheme } from '#style/customThemes';
import { getThemePreviewVariables, useThemePreview } from '#style/themePreview';
import type { ThemePreview } from '#style/themePreview';

type Mode = 'light' | 'dark';
type Choice = ThemePreview & { name: string; mode: Mode; id: string };
type Filter = 'all' | 'dark' | 'light' | 'yours';

const builtIns: Choice[] = [
  { id: 'light', name: 'Light', mode: 'light', base: 'light' },
  { id: 'dark', name: 'Dark', mode: 'dark', base: 'dark' },
  { id: 'midnight', name: 'Midnight', mode: 'dark', base: 'midnight' },
  { id: 'graphite', name: 'Graphite', mode: 'dark', base: 'graphite' },
  { id: 'paper', name: 'Paper', mode: 'light', base: 'paper' },
];

function customChoice(custom: InstalledTheme | null, mode: Mode): Choice[] {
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

export function ThemePicker({
  onInstall,
  onNewTheme,
  onEditTheme,
}: {
  onInstall: (mode: Mode) => void;
  onNewTheme: (mode: Mode) => void;
  onEditTheme?: (theme: SavedCustomTheme) => void;
}) {
  const { t } = useTranslation();
  const [appearance, setAppearance] = useTheme();
  const [light, setLight] = usePreferredLightTheme();
  const [dark, setDark] = usePreferredDarkTheme();
  const [lightJson, setLightJson] = useGlobalPref('installedCustomLightTheme');
  const [darkJson, setDarkJson] = useGlobalPref('installedCustomDarkTheme');
  const [savedJson, setSavedJson] = useGlobalPref('savedCustomThemes');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [systemDark, setSystemDark] = useState(
    () =>
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches),
  );
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return;
    const update = () => setSystemDark(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const { previewTheme, clearPreview } = useThemePreview();
  const lightCustom = parseInstalledTheme(lightJson);
  const darkCustom = parseInstalledTheme(darkJson);
  const savedThemes = parseSavedCustomThemes(savedJson);
  const savedIds = new Set(savedThemes.map(item => item.id));
  const choices = [
    ...builtIns,
    ...savedThemes.flatMap(item =>
      customChoice(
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
      ? customChoice(lightCustom, 'light')
      : []),
    ...(darkCustom && !savedIds.has(darkCustom.id)
      ? customChoice(darkCustom, 'dark')
      : []),
  ];
  const filtered = choices.filter(
    choice =>
      filter === 'all' ||
      (filter === 'yours' ? Boolean(choice.custom) : choice.mode === filter),
  );
  const effectiveLight = appearance === 'paper' ? 'paper' : light;
  const effectiveDark =
    appearance === 'midnight' || appearance === 'graphite' ? appearance : dark;
  const usesLegacyLightTheme =
    darkJson === undefined &&
    lightCustom !== null &&
    ['dark', 'midnight', 'graphite'].includes(appearance);
  const selected = (choice: Choice) => {
    if (choice.mode === 'dark' && !choice.custom && usesLegacyLightTheme) {
      return false;
    }
    const custom = choice.mode === 'light' ? lightCustom : darkCustom;
    return choice.custom
      ? choice.custom.id === custom?.id
      : !custom &&
          choice.base ===
            (choice.mode === 'light' ? effectiveLight : effectiveDark);
  };
  const activeMode =
    appearance === 'auto'
      ? systemDark
        ? 'dark'
        : 'light'
      : appearance === 'light' || appearance === 'paper'
        ? 'light'
        : 'dark';
  const modeValue = appearance === 'auto' ? 'auto' : activeMode;

  function choose(choice: Choice) {
    clearPreview();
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

  function duplicateSaved(saved: SavedCustomTheme) {
    const id = `custom-${Date.now().toString(36)}`;
    setSavedJson(
      serializeSavedCustomThemes([
        ...parseSavedCustomThemes(savedJson),
        { ...saved, id, name: t('{{name}} copy', { name: saved.name }) },
      ]),
    );
  }

  function deleteSaved(saved: SavedCustomTheme) {
    setSavedJson(
      serializeSavedCustomThemes(
        parseSavedCustomThemes(savedJson).filter(item => item.id !== saved.id),
      ),
    );
    const slotCustom = saved.mode === 'light' ? lightCustom : darkCustom;
    if (slotCustom?.id === saved.id) {
      (saved.mode === 'light' ? setLightJson : setDarkJson)(
        serializeInstalledTheme(null),
      );
    }
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (
      !['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(event.key)
    ) {
      return;
    }
    const buttons = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>(
        'button:not(:disabled)',
      ),
    );
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    event.preventDefault();
    const columns = Math.max(
      1,
      Math.round(
        event.currentTarget.clientWidth / (buttons[0].offsetWidth || 160),
      ),
    );
    const delta =
      event.key === 'ArrowRight'
        ? 1
        : event.key === 'ArrowLeft'
          ? -1
          : event.key === 'ArrowDown'
            ? columns
            : -columns;
    buttons[Math.max(0, Math.min(buttons.length - 1, index + delta))]?.focus();
  }

  const buttonStyle: CSSProperties = {
    border: `1px solid ${theme.tableBorder}`,
    borderRadius: layout.radiusSm,
    background: theme.cardBackground,
    color: theme.pageText,
    cursor: 'pointer',
    fontFamily: 'var(--font-family)',
  };

  return (
    <div style={{ padding: 16 }}>
      <div
        role="group"
        aria-label={t('Appearance')}
        style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}
      >
        {(['light', 'dark', 'auto'] as const).map(mode => (
          <button
            key={mode}
            type="button"
            aria-pressed={modeValue === mode}
            style={{
              ...buttonStyle,
              padding: '6px 10px',
              background:
                modeValue === mode
                  ? theme.tableHeaderBackground
                  : theme.cardBackground,
            }}
            onClick={() => {
              clearPreview();
              setAppearance(mode);
            }}
          >
            {mode === 'light'
              ? t('Light')
              : mode === 'dark'
                ? t('Dark')
                : t('System')}
          </button>
        ))}
        {(['light', 'dark'] as const).map(mode => {
          const choice = choices.find(
            item => item.mode === mode && selected(item),
          );
          return (
            <span
              key={mode}
              style={{
                ...buttonStyle,
                cursor: 'default',
                padding: '6px 10px',
                opacity: activeMode === mode ? 1 : 0.5,
              }}
            >
              {mode === 'light' ? t('Light theme') : t('Dark theme')}:{' '}
              {choice && (
                <span
                  aria-hidden="true"
                  style={{
                    ...getThemePreviewVariables(choice),
                    display: 'inline-block',
                    width: 12,
                    height: 12,
                    background: theme.buttonPrimaryBackground,
                    borderRadius: layout.radiusSm,
                    verticalAlign: 'middle',
                  }}
                />
              )}{' '}
              {choice?.name}
            </span>
          );
        })}
      </div>
      <div
        role="group"
        aria-label={t('Filter themes')}
        style={{ display: 'flex', gap: 12, marginTop: 20, marginBottom: 10 }}
      >
        {(['all', 'dark', 'light', 'yours'] as const).map(item => (
          <button
            key={item}
            type="button"
            aria-pressed={filter === item}
            style={{
              ...buttonStyle,
              border: 0,
              borderBottom:
                filter === item
                  ? `2px solid ${theme.buttonPrimaryBackground}`
                  : '2px solid transparent',
              background: 'transparent',
              padding: '5px 0',
            }}
            onClick={() => {
              clearPreview();
              setFilter(item);
            }}
          >
            {item === 'all'
              ? t('All')
              : item === 'dark'
                ? t('Dark')
                : item === 'light'
                  ? t('Light')
                  : t('Yours')}{' '}
            {item === 'all'
              ? choices.length
              : item === 'yours'
                ? choices.filter(choice => choice.custom).length
                : choices.filter(choice => choice.mode === item).length}
          </button>
        ))}
      </div>
      <div
        onKeyDown={navigate}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
          gap: 10,
        }}
      >
        {filtered.map(choice => (
          <button
            key={choice.id}
            type="button"
            aria-label={`${choice.name} (${choice.mode === 'light' ? t('Light') : t('Dark')})`}
            aria-pressed={selected(choice)}
            onMouseEnter={() => previewTheme(choice)}
            onMouseLeave={clearPreview}
            onFocus={() => previewTheme(choice)}
            onBlur={clearPreview}
            onClick={() => choose(choice)}
            style={{
              ...buttonStyle,
              padding: 0,
              overflow: 'hidden',
              textAlign: 'left',
              borderColor: selected(choice)
                ? theme.buttonPrimaryBackground
                : theme.tableBorder,
            }}
          >
            <MiniPreview preview={choice} />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: 8,
              }}
            >
              <span>{choice.name}</span>
              <span style={{ color: theme.pageTextLight, fontSize: 11 }}>
                {selected(choice)
                  ? `${choice.mode === 'light' ? t('Light') : t('Dark')} ✓`
                  : choice.custom
                    ? t('Yours')
                    : t('Built-in')}
              </span>
            </div>
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            clearPreview();
            onNewTheme(activeMode);
          }}
          style={{
            ...buttonStyle,
            minHeight: 120,
            borderStyle: 'dashed',
          }}
        >
          + <Trans>New theme</Trans>
        </button>
      </div>
      {filter === 'yours' && (
        <ul
          aria-label={t('Saved themes')}
          style={{ listStyle: 'none', padding: 0, margin: '12px 0' }}
        >
          {parseSavedCustomThemes(savedJson).map(saved => (
            <li
              key={saved.id}
              style={{
                display: 'flex',
                gap: 8,
                alignItems: 'center',
                padding: '4px 0',
              }}
            >
              <span style={{ flex: 1 }}>{saved.name}</span>
              {confirmDelete === saved.id ? (
                <>
                  <span>
                    <Trans>Delete this theme?</Trans>
                  </span>
                  <button
                    type="button"
                    style={{ ...buttonStyle, padding: '4px 8px' }}
                    onClick={() => {
                      deleteSaved(saved);
                      setConfirmDelete(null);
                    }}
                  >
                    <Trans>Confirm delete</Trans>
                  </button>
                  <button
                    type="button"
                    style={{ ...buttonStyle, padding: '4px 8px' }}
                    onClick={() => setConfirmDelete(null)}
                  >
                    <Trans>Cancel</Trans>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    style={{ ...buttonStyle, padding: '4px 8px' }}
                    onClick={() => onEditTheme?.(saved)}
                  >
                    <Trans>Edit</Trans>
                  </button>
                  <button
                    type="button"
                    style={{ ...buttonStyle, padding: '4px 8px' }}
                    onClick={() => duplicateSaved(saved)}
                  >
                    <Trans>Duplicate</Trans>
                  </button>
                  <button
                    type="button"
                    style={{ ...buttonStyle, padding: '4px 8px' }}
                    onClick={() => setConfirmDelete(saved.id)}
                  >
                    <Trans>Delete</Trans>
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
        <button
          type="button"
          style={{ ...buttonStyle, padding: '6px 10px' }}
          onClick={() => onInstall('light')}
        >
          <Trans>Install light theme</Trans>
        </button>
        <button
          type="button"
          style={{ ...buttonStyle, padding: '6px 10px' }}
          onClick={() => onInstall('dark')}
        >
          <Trans>Install dark theme</Trans>
        </button>
      </div>
    </div>
  );
}

function MiniPreview({ preview }: { preview: ThemePreview }) {
  return (
    <div
      aria-hidden="true"
      style={{
        ...getThemePreviewVariables(preview),
        display: 'flex',
        height: 100,
        background: theme.pageBackground,
        color: theme.pageText,
      }}
    >
      <div
        style={{
          width: '25%',
          background: theme.sidebarBackground,
          padding: 5,
        }}
      >
        <div
          style={{
            height: 3,
            width: '70%',
            background: theme.buttonPrimaryBackground,
          }}
        />
        <div
          style={{
            height: 3,
            width: '55%',
            background: theme.sidebarTextMuted,
            marginTop: 5,
          }}
        />
      </div>
      <div style={{ flex: 1, padding: 6 }}>
        <div
          style={{
            height: 4,
            width: '45%',
            background: theme.pageText,
            marginBottom: 6,
          }}
        />
        <div
          style={{
            background: theme.tableBackground,
            border: `1px solid ${theme.tableBorder}`,
            padding: 4,
          }}
        >
          {['+120', '−45', '+30'].map((amount, index) => (
            <div
              key={amount}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 8,
                borderBottom:
                  index < 2 ? `1px solid ${theme.tableBorder}` : undefined,
                ...styles.tnum,
              }}
            >
              <span style={{ color: theme.tableTextLight }}>••••</span>
              <span
                style={{
                  color:
                    index === 1 ? theme.numberNegative : theme.numberPositive,
                }}
              >
                {amount}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
