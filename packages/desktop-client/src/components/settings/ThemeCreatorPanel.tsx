import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { theme } from '@actual-app/components/theme';
import { spacing } from '@actual-app/components/tokens';
import { View } from '@actual-app/components/view';

export type ThemeCreatorPanelProps = {
  mode: 'light' | 'dark';
  onClose: () => void;
};

export function ThemeCreatorPanel({ mode, onClose }: ThemeCreatorPanelProps) {
  const { t } = useTranslation();
  return (
    <View
      role="region"
      aria-label={t('Theme creator')}
      data-mode={mode}
      style={{
        padding: spacing.lg,
        gap: spacing.md,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        color: theme.pageTextLight,
      }}
    >
      <Trans>The theme creator is coming soon.</Trans>
      <Button onPress={onClose}>
        <Trans>Close</Trans>
      </Button>
    </View>
  );
}
