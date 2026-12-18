import { useTranslation } from 'react-i18next';

import {
  SvgAppearance,
  SvgCollapse,
  SvgPin,
  SvgSettings,
} from '@actual-app/components/icons/v3';
import { theme } from '@actual-app/components/theme';
import { spacing } from '@actual-app/components/tokens';
import { View } from '@actual-app/components/view';

import { useSidebar } from '#components/sidebar/SidebarProvider';
import { useGlobalPref } from '#hooks/useGlobalPref';
import {
  usePreferredDarkTheme,
  usePreferredLightTheme,
  useTheme,
} from '#style/theme';

import { NavRow } from './NavRow';
import { SidebarIconButton } from './SidebarIconButton';

export function SidebarFooter() {
  const { t } = useTranslation();
  const sidebar = useSidebar();
  const [isFloating = false, setFloatingSidebarPref] =
    useGlobalPref('floatingSidebar');
  const [appearance, setAppearance] = useTheme();
  const [lightTheme] = usePreferredLightTheme();
  const [darkTheme] = usePreferredDarkTheme();
  const isLight = appearance === 'light' || appearance === 'paper';
  const shouldPin = isFloating && !sidebar.alwaysFloats;
  const currentAppearance =
    appearance === 'auto' ? t('System') : isLight ? t('Light') : t('Dark');
  const nextAppearance =
    appearance === 'auto' ? t('Light') : isLight ? t('Dark') : t('System');

  return (
    <View
      style={{
        flexShrink: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        borderTop: `1px solid ${theme.sidebarBorder}`,
        padding: `${spacing.xs}px ${spacing.sm}px`,
      }}
    >
      <View style={{ flex: 1, minWidth: 0 }}>
        <NavRow title={t('Settings')} Icon={SvgSettings} to="/settings" />
      </View>
      <SidebarIconButton
        Icon={SvgAppearance}
        label={t('Appearance: {{current}}. Switch to {{next}}', {
          current: currentAppearance,
          next: nextAppearance,
        })}
        onPress={() =>
          setAppearance(
            appearance === 'auto' ? lightTheme : isLight ? darkTheme : 'auto',
          )
        }
      />
      <SidebarIconButton
        Icon={shouldPin ? SvgPin : SvgCollapse}
        label={shouldPin ? t('Pin sidebar') : t('Collapse sidebar')}
        onPress={() => {
          sidebar.setHidden(!shouldPin);
          if (!sidebar.alwaysFloats) {
            setFloatingSidebarPref(!isFloating);
          }
        }}
      />
    </View>
  );
}
