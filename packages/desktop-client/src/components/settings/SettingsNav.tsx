import { Trans, useTranslation } from 'react-i18next';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { SvgCog, SvgPylon } from '@actual-app/components/icons/v1';
import { SvgSettingsSliderAlternate } from '@actual-app/components/icons/v2';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { spacing } from '@actual-app/components/tokens';
import { View } from '@actual-app/components/view';

import {
  getDefaultSidebarMenuItems,
  getSidebarMenuItemPath,
  isInMobileSettingsNav,
  isSettingsSection,
} from '#components/sidebar/sidebarMenu';
import { useSidebarMenuItemDetails } from '#components/sidebar/useSidebarMenuItemDetails';
import { useSidebarMenu } from '#hooks/useSidebarMenu';

import { SettingsNavLink } from './SettingsNavLink';

export function SettingsNav() {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const { settingsItems, isItemAvailable } = useSidebarMenu();
  const itemDetails = useSidebarMenuItemDetails();

  if (!isNarrowWidth) {
    return (
      <View
        role="navigation"
        aria-label={t('Settings')}
        style={{
          width: 180,
          flexShrink: 0,
          overflowY: 'auto',
          padding: `${spacing.lg}px ${spacing.sm}px`,
          borderInlineEnd: `1px solid ${theme.settingsCardBorder}`,
        }}
      >
        <span
          style={{
            ...styles.mediumText,
            fontWeight: 600,
            paddingInline: spacing.md,
            marginBottom: spacing.md,
          }}
        >
          <Trans>Settings</Trans>
        </span>
        <SettingsNavLink title={t('General')} to="/settings" end />
        <SettingsNavLink title={t('Appearance')} to="/settings/appearance" />
        <SettingsNavLink title={t('Budget')} to="/settings/budget" />
        <SettingsNavLink title={t('Sync and security')} to="/settings/sync" />
        <SettingsNavLink title={t('Data and backups')} to="/settings/data" />
        <SettingsNavLink title={t('Advanced')} to="/settings/advanced" />
        <SettingsNavLink
          title={t('Experimental')}
          to="/settings/experimental"
        />
        {settingsItems.length > 0 && (
          <View
            style={{
              flexShrink: 0,
              borderTop: `1px solid ${theme.settingsCardBorder}`,
              marginTop: spacing.sm,
              paddingTop: spacing.sm,
            }}
          >
            {settingsItems.map(item => (
              <SettingsNavLink
                key={item.id}
                title={itemDetails[item.id].title}
                to={getSidebarMenuItemPath(item.id, false)}
              />
            ))}
          </View>
        )}
      </View>
    );
  }

  const menuItems = getDefaultSidebarMenuItems().filter(
    item =>
      isSettingsSection(item.id) &&
      isInMobileSettingsNav(item.id) &&
      isItemAvailable(item.id),
  );

  return (
    <View
      role="navigation"
      aria-label={t('Settings')}
      style={{
        flexShrink: 0,
        backgroundColor: theme.settingsCardBackground,
        border: `1px solid ${theme.settingsCardBorder}`,
        borderRadius: 6,
      }}
    >
      <SettingsNavLink
        title={t('General')}
        Icon={SvgCog}
        to="/settings/general"
      />
      {menuItems.map(item => (
        <SettingsNavLink
          key={item.id}
          title={itemDetails[item.id].title}
          Icon={itemDetails[item.id].Icon}
          to={getSidebarMenuItemPath(item.id, false)}
        />
      ))}
      <SettingsNavLink
        title={t('Advanced')}
        Icon={SvgSettingsSliderAlternate}
        to="/settings/advanced"
      />
      <SettingsNavLink
        title={t('Experimental')}
        Icon={SvgPylon}
        to="/settings/experimental"
      />
    </View>
  );
}
