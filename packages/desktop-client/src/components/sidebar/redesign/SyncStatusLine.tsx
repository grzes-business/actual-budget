import { useTranslation } from 'react-i18next';

import { styles } from '@actual-app/components/styles';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { spacing } from '@actual-app/components/tokens';
import { View } from '@actual-app/components/view';

import { useSyncServerStatus } from '#hooks/useSyncServerStatus';
import { useSyncStatus } from '#hooks/useSyncStatus';
import type { SyncState } from '#hooks/useSyncStatus';

type SyncPresentation = {
  color: string;
  label: string;
};

export function SyncStatusLine() {
  const { t } = useTranslation();
  const serverStatus = useSyncServerStatus();
  const { isSyncing, syncState } = useSyncStatus();

  const presentations: Record<
    'no-server' | 'syncing' | 'synced' | Exclude<SyncState, null>,
    SyncPresentation
  > = {
    'no-server': {
      color: theme.sidebarTextSubdued,
      label: t('Local only'),
    },
    syncing: {
      color: theme.sidebarItemBackgroundPending,
      label: t('Syncing…'),
    },
    error: {
      color: theme.sidebarTextFailed,
      label: t('Sync error'),
    },
    offline: {
      color: theme.sidebarTextSubdued,
      label: t('Offline'),
    },
    local: {
      color: theme.sidebarTextSubdued,
      label: t('Local file'),
    },
    disabled: {
      color: theme.sidebarTextSubdued,
      label: t('Sync disabled'),
    },
    synced: {
      color: theme.sidebarTextPositive,
      label: t('Synced'),
    },
  };

  const statusKey =
    serverStatus === 'no-server'
      ? 'no-server'
      : isSyncing
        ? 'syncing'
        : (syncState ?? 'synced');
  const { color, label } = presentations[statusKey];

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        marginTop: 1,
      }}
    >
      <View
        aria-hidden
        style={{
          width: 6,
          height: 6,
          flexShrink: 0,
          borderRadius: '50%',
          backgroundColor: color,
        }}
      />
      <Text
        style={{
          fontSize: 11,
          color: theme.sidebarTextSubdued,
          ...styles.ellipsisText,
        }}
      >
        {label}
      </Text>
    </View>
  );
}
