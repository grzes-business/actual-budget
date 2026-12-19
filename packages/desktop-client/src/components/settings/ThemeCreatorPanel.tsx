import { useState } from 'react';
import type { CSSProperties } from 'react';
import { Dialog, Modal, ModalOverlay } from 'react-aria-components';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { styles } from '@actual-app/components/styles';
import { layout, theme } from '@actual-app/components/theme';
import { spacing } from '@actual-app/components/tokens';
import { View } from '@actual-app/components/view';

import { MODAL_Z_INDEX } from '#components/common/Modal';
import { useGlobalPref } from '#hooks/useGlobalPref';
import {
  accentTextFor,
  contrastRatio,
  DEFAULT_LAYOUT,
  DEFAULT_SEEDS,
  generateThemeCss,
  parseInstalledTheme,
  parseSavedCustomThemes,
  SEED_KEYS,
  serializeInstalledTheme,
  serializeSavedCustomThemes,
} from '#style/customThemes';
import type {
  SavedCustomTheme,
  ThemeLayout,
  ThemeSeeds,
} from '#style/customThemes';
import { getThemePreviewVariables } from '#style/themePreview';

export type ThemeCreatorPanelProps = {
  mode: 'light' | 'dark';
  onClose: () => void;
  editing?: SavedCustomTheme;
  onEditTokens?: (css: string) => void;
  isCompact?: boolean;
};

const PANEL_WIDTH = 380;

export function ThemeCreatorPanel({
  mode,
  onClose,
  editing,
  onEditTokens,
  isCompact = false,
}: ThemeCreatorPanelProps) {
  const { t } = useTranslation();
  const [savedJson, setSavedJson] = useGlobalPref('savedCustomThemes');
  const [lightJson, setLightJson] = useGlobalPref('installedCustomLightTheme');
  const [darkJson, setDarkJson] = useGlobalPref('installedCustomDarkTheme');
  const [name, setName] = useState(editing?.name ?? '');
  const [base, setBase] = useState<'light' | 'dark'>(editing?.mode ?? mode);
  const [seeds, setSeeds] = useState<ThemeSeeds>(
    editing?.seeds ?? DEFAULT_SEEDS[mode],
  );
  const [shape, setShape] = useState<ThemeLayout>(
    editing?.layout ?? DEFAULT_LAYOUT,
  );

  const css = generateThemeCss({ base, seeds, layout: shape });
  const previewVars = getThemePreviewVariables({
    base,
    custom: {
      id: 'preview',
      name: 'preview',
      repo: 'local/preview',
      cssContent: css,
    },
  });

  const accentText = accentTextFor(seeds.accent);
  const checks = [
    {
      label: t('Text / background'),
      ratio: contrastRatio(seeds.text, seeds.bg),
      min: 4.5,
    },
    {
      label: t('Muted / surface'),
      ratio: contrastRatio(seeds.muted, seeds.surface),
      min: 3,
    },
    {
      label: t('Accent text / accent'),
      ratio: contrastRatio(accentText, seeds.accent),
      min: 3,
    },
  ];

  const seedLabels: Record<(typeof SEED_KEYS)[number], string> = {
    bg: t('Background'),
    surface: t('Surface'),
    text: t('Text'),
    muted: t('Muted'),
    accent: t('Accent'),
    positive: t('Positive'),
    negative: t('Negative'),
    warning: t('Warning'),
  };

  function switchBase(next: 'light' | 'dark') {
    setBase(next);
    setSeeds(DEFAULT_SEEDS[next]);
  }

  function save() {
    const id = editing?.id ?? `custom-${Date.now().toString(36)}`;
    const finalName = name.trim() || t('Untitled theme');
    const saved: SavedCustomTheme = {
      id,
      name: finalName,
      mode: base,
      cssContent: css,
      seeds,
      layout: shape,
    };
    const existing = parseSavedCustomThemes(savedJson);
    const next = editing
      ? existing.map(item => (item.id === id ? saved : item))
      : [...existing, saved];
    setSavedJson(serializeSavedCustomThemes(next));
    const installed = serializeInstalledTheme({
      id,
      name: finalName,
      repo: `local/${id}`,
      cssContent: css,
      baseTheme: base,
    });
    if (base === 'dark') {
      setDarkJson(installed);
      if (parseInstalledTheme(lightJson)?.id === id) {
        setLightJson(serializeInstalledTheme(null));
      }
    } else {
      setLightJson(installed);
      if (parseInstalledTheme(darkJson)?.id === id) {
        setDarkJson(serializeInstalledTheme(null));
      }
    }
    onClose();
  }

  function exportCss() {
    const blob = new Blob([css], { type: 'text/css' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'actual.css';
    link.click();
    URL.revokeObjectURL(url);
  }

  const fieldStyle: CSSProperties = {
    border: `1px solid ${theme.tableBorder}`,
    borderRadius: layout.radiusSm,
    background: theme.cardBackground,
    color: theme.pageText,
    padding: '4px 8px',
    fontFamily: 'var(--font-family)',
  };

  function segmented<T extends string>(
    label: string,
    value: T,
    options: Array<readonly [T, string]>,
    onChange: (value: T) => void,
  ) {
    return (
      <View style={{ gap: spacing.xs }}>
        <span style={{ color: theme.pageTextLight }}>{label}</span>
        <div
          role="group"
          aria-label={label}
          style={{ display: 'flex', gap: 4 }}
        >
          {options.map(([optionValue, optionLabel]) => (
            <button
              key={optionValue}
              type="button"
              aria-pressed={value === optionValue}
              onClick={() => onChange(optionValue)}
              style={{
                ...fieldStyle,
                cursor: 'pointer',
                borderColor:
                  value === optionValue
                    ? theme.buttonPrimaryBackground
                    : theme.tableBorder,
              }}
            >
              {optionLabel}
            </button>
          ))}
        </div>
      </View>
    );
  }

  const panel = (
    <View
      role="region"
      aria-label={t('Theme creator')}
      data-mode={base}
      style={{
        width: PANEL_WIDTH,
        maxWidth: '100%',
        padding: spacing.lg,
        gap: spacing.md,
        color: theme.pageText,
        borderLeft: isCompact ? undefined : `1px solid ${theme.tableBorder}`,
        flexShrink: 0,
      }}
    >
      <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ color: theme.pageTextLight }}>
          <Trans>Name</Trans>
        </span>
        <input
          value={name}
          onChange={event => setName(event.target.value)}
          style={fieldStyle}
        />
      </label>
      {segmented(
        t('Base'),
        base,
        [
          ['dark', t('Dark')],
          ['light', t('Light')],
        ],
        switchBase,
      )}

      <div
        data-testid="theme-creator-preview"
        style={{
          ...previewVars,
          background: theme.pageBackground,
          color: theme.pageText,
          padding: spacing.md,
          borderRadius: layout.radius,
          border: layout.borderCard,
          boxShadow: layout.shadowCard,
          fontFamily: 'var(--font-family)',
        }}
      >
        <div
          style={{
            background: theme.tableBackground,
            border: `1px solid ${theme.tableBorder}`,
            borderRadius: layout.radiusSm,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '4px 8px',
              background: theme.tableHeaderBackground,
              color: theme.tableHeaderText,
              textTransform:
                shape.headers === 'uppercase' ? 'uppercase' : 'none',
              fontSize: layout.tableHeaderSize,
              letterSpacing: layout.tableHeaderTracking,
            }}
          >
            <span>
              <Trans>Payee</Trans>
            </span>
            <span>
              <Trans>Amount</Trans>
            </span>
          </div>
          {[
            [t('Groceries'), '−45.20', theme.numberNegative],
            [t('Salary'), '+2,400.00', theme.numberPositive],
          ].map(([payee, amount, color]) => (
            <div
              key={payee}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '4px 8px',
                borderTop: `1px solid ${theme.tableBorder}`,
                color: theme.tableText,
              }}
            >
              <span>{payee}</span>
              <span style={{ ...styles.tnum, color }}>{amount}</span>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: spacing.sm }}>
          <Button variant="primary">
            <Trans>Primary</Trans>
          </Button>
          <Button>
            <Trans>Normal</Trans>
          </Button>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: spacing.sm,
        }}
      >
        {SEED_KEYS.map(key => (
          <label
            key={key}
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: spacing.xs,
            }}
          >
            <input
              type="color"
              aria-label={seedLabels[key]}
              value={seeds[key]}
              onChange={event =>
                setSeeds({ ...seeds, [key]: event.target.value })
              }
            />
            <span>{seedLabels[key]}</span>
            <span style={{ ...styles.tnum, color: theme.pageTextLight }}>
              {seeds[key]}
            </span>
          </label>
        ))}
      </div>

      <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ color: theme.pageTextLight }}>
          <Trans>Radius</Trans>{' '}
          <span style={styles.tnum}>{shape.radius}px</span>
        </span>
        <input
          type="range"
          min={0}
          max={12}
          step={1}
          value={shape.radius}
          onChange={event =>
            setShape({ ...shape, radius: Number(event.target.value) })
          }
        />
      </label>
      {segmented(
        t('Cards'),
        shape.cards,
        [
          ['hairline', t('Hairline')],
          ['shadow', t('Shadow')],
          ['flat', t('Flat')],
        ],
        cards => setShape({ ...shape, cards }),
      )}
      {segmented(
        t('Table headers'),
        shape.headers,
        [
          ['uppercase', t('UPPERCASE')],
          ['normal', t('Normal')],
        ],
        headers => setShape({ ...shape, headers }),
      )}
      {segmented(
        t('Font'),
        shape.font,
        [
          ['inter', t('Inter')],
          ['system', t('System')],
        ],
        font => setShape({ ...shape, font }),
      )}

      <View style={{ gap: spacing.xs }} aria-label={t('Contrast')}>
        {checks.map(check => (
          <div
            key={check.label}
            style={{ display: 'flex', justifyContent: 'space-between' }}
          >
            <span>{check.label}</span>
            <span
              style={{
                ...styles.tnum,
                color:
                  check.ratio >= check.min
                    ? theme.numberPositive
                    : theme.warningText,
              }}
            >
              {check.ratio.toFixed(1)}:1{' '}
              {check.ratio >= check.min ? t('OK') : t('Low contrast')}
            </span>
          </div>
        ))}
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
        <Button variant="primary" onPress={save}>
          <Trans>Save theme</Trans>
        </Button>
        <Button onPress={onClose}>
          <Trans>Cancel</Trans>
        </Button>
        <Button onPress={exportCss}>
          <Trans>Export CSS</Trans>
        </Button>
        {onEditTokens && (
          <Button onPress={() => onEditTokens(css)}>
            <Trans>Edit all tokens…</Trans>
          </Button>
        )}
      </View>
    </View>
  );

  if (!isCompact) return panel;

  return (
    <ModalOverlay
      isOpen
      onOpenChange={open => {
        if (!open) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: MODAL_Z_INDEX,
        display: 'grid',
        gridTemplateRows: 'minmax(0, 1fr)',
        placeItems: 'center',
        padding: spacing.md,
        backdropFilter: 'blur(1px) brightness(0.9)',
      }}
    >
      <Modal
        style={{
          maxWidth: '100%',
          maxHeight: '100%',
          minHeight: 0,
          overflowY: 'auto',
          backgroundColor: theme.modalBackground,
          borderRadius: layout.radius,
          boxShadow: styles.shadowLarge.boxShadow,
        }}
      >
        <Dialog aria-label={t('Theme creator')}>{panel}</Dialog>
      </Modal>
    </ModalOverlay>
  );
}
