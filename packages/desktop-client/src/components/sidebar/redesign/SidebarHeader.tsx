import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { SvgLogo } from '@actual-app/components/icons/logo';
import { SvgChevrons, SvgSearch } from '@actual-app/components/icons/v3';
import { Text } from '@actual-app/components/text';
import { layout, theme } from '@actual-app/components/theme';
import { spacing } from '@actual-app/components/tokens';
import { View } from '@actual-app/components/view';
import * as Platform from '@actual-app/core/shared/platform';
import { css } from '@emotion/css';

import { closeBudget } from '#budgetfiles/budgetfilesSlice';
import { openCommandBar } from '#components/CommandBar';
import { hasMacOSWindowButtons } from '#components/sidebar/SidebarShell';
import { useDispatch } from '#redux';

import { SidebarBudgetName } from './SidebarBudgetName';
import { SidebarIconButton } from './SidebarIconButton';
import { SyncStatusLine } from './SyncStatusLine';

const MAC_WINDOW_BUTTONS_INSET = spacing.xl + spacing.md;

export function SidebarHeader() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [isEditingName, setIsEditingName] = useState(false);

  return (
    <View
      style={{
        gap: spacing.md,
        padding: `${spacing.lg}px ${spacing.md}px ${spacing.xs}px`,
        paddingTop: hasMacOSWindowButtons()
          ? MAC_WINDOW_BUTTONS_INSET
          : spacing.lg,
        userSelect: 'none',
        flexShrink: 0,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
        }}
      >
        <View
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            width: 28,
            height: 28,
            flexShrink: 0,
            borderRadius: layout.radius,
            backgroundColor: theme.buttonPrimaryBackground,
            color: theme.buttonPrimaryText,
          }}
        >
          <SvgLogo width={14} height={14} aria-hidden />
        </View>
        <View style={{ position: 'relative', minWidth: 0, flex: 1 }}>
          <SidebarBudgetName
            isEditing={isEditingName}
            onEditingChange={setIsEditingName}
          />
          <View style={{ visibility: isEditingName ? 'hidden' : undefined }}>
            <SyncStatusLine />
          </View>
        </View>
        {!isEditingName && (
          <SidebarIconButton
            Icon={SvgChevrons}
            label={t('Switch file')}
            onPress={() => void dispatch(closeBudget())}
          />
        )}
      </View>
      <Button
        variant="bare"
        aria-haspopup="dialog"
        aria-keyshortcuts={Platform.OS === 'mac' ? 'Meta+K' : 'Control+K'}
        onPress={openCommandBar}
        className={css({
          display: 'flex',
          justifyContent: 'flex-start',
          gap: spacing.sm,
          padding: `${spacing.xs}px ${spacing.sm}px`,
          border: `1px solid ${theme.sidebarBorder}`,
          borderRadius: layout.radius,
          color: theme.sidebarTextSubdued,
          '&[data-hovered], &[data-focus-visible]': {
            backgroundColor: theme.sidebarItemBackgroundHover,
          },
          '&[data-focus-visible]': {
            outline: `1px solid ${theme.sidebarRedesignItemAccentSelected}`,
          },
        })}
      >
        <SvgSearch width={16} height={16} aria-hidden />
        <Trans>Search</Trans>
        <Text
          as="kbd"
          aria-hidden
          style={{
            marginInlineStart: 'auto',
            paddingInline: spacing.xs,
            font: 'inherit',
            fontSize: 11,
            borderRadius: layout.radiusSm,
            border: `1px solid ${theme.sidebarBorder}`,
          }}
        >
          {Platform.OS === 'mac' ? '⌘K' : 'Ctrl+K'}
        </Text>
      </Button>
    </View>
  );
}
