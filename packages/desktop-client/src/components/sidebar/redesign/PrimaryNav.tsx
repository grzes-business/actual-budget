import { Trans, useTranslation } from 'react-i18next';

import {
  SvgBudget,
  SvgCalendar,
  SvgPerson,
  SvgReports,
  SvgRules,
  SvgSync,
  SvgTag,
} from '@actual-app/components/icons/v3';
import { styles } from '@actual-app/components/styles';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { spacing } from '@actual-app/components/tokens';
import { View } from '@actual-app/components/view';
import { q } from '@actual-app/core/shared/query';

import {
  getSidebarMenuItemPath,
  MANAGE_SIDEBAR_ITEM_IDS,
} from '#components/sidebar/sidebarMenu';
import type {
  SidebarMenuItem,
  SidebarMenuItemId,
} from '#components/sidebar/sidebarMenu';
import { useSidebarMenuItemDetails } from '#components/sidebar/useSidebarMenuItemDetails';
import { useSchedules } from '#hooks/useSchedules';
import { useSidebarMenu } from '#hooks/useSidebarMenu';

import { NavRow } from './NavRow';
import { sidebarHeadingStyle } from './styles';

const sidebarIcons = {
  budget: SvgBudget,
  reports: SvgReports,
  schedules: SvgCalendar,
  payees: SvgPerson,
  rules: SvgRules,
  tags: SvgTag,
  'bank-sync': SvgSync,
} satisfies Record<SidebarMenuItemId, typeof SvgBudget>;

const schedulesQuery = q('schedules').select('*');

export function PrimaryNav() {
  const { t } = useTranslation();
  const { sidebarItems } = useSidebarMenu();
  const itemDetails = useSidebarMenuItemDetails();
  const isManageItem = (id: SidebarMenuItemId) =>
    MANAGE_SIDEBAR_ITEM_IDS.some(manageId => manageId === id);
  const primaryItems = sidebarItems.filter(item => !isManageItem(item.id));
  const manageItems = sidebarItems.filter(item => isManageItem(item.id));

  function renderItem(item: SidebarMenuItem) {
    return (
      <NavRow
        key={item.id}
        title={itemDetails[item.id].title}
        Icon={sidebarIcons[item.id]}
        to={getSidebarMenuItemPath(item.id, true)}
        trailing={item.id === 'schedules' ? <UpcomingScheduleCount /> : null}
      />
    );
  }

  return (
    <View
      data-testid="sidebar-primary-buttons"
      style={{
        flexShrink: 0,
        padding: `${spacing.xs}px ${spacing.sm}px 0`,
      }}
    >
      {primaryItems.map(renderItem)}
      {manageItems.length > 0 && (
        <View
          role="group"
          aria-label={t('Manage')}
          style={{ marginTop: spacing.md }}
        >
          <Text
            aria-hidden
            style={{
              ...sidebarHeadingStyle,
              marginInline: spacing.sm,
              marginBottom: spacing.xs,
            }}
          >
            <Trans>Manage</Trans>
          </Text>
          {manageItems.map(renderItem)}
        </View>
      )}
    </View>
  );
}

function UpcomingScheduleCount() {
  const { t } = useTranslation();
  const { statuses, isLoading, error } = useSchedules({
    query: schedulesQuery,
  });
  if (isLoading || error) {
    return null;
  }

  const count = [...statuses.values()].filter(
    status => status === 'upcoming',
  ).length;
  if (count === 0) {
    return null;
  }

  return (
    <>
      <Text style={styles.visuallyHidden}>
        {', '}
        {t('{{count}} upcoming', { count })}
      </Text>
      <Text
        aria-hidden
        style={{ fontSize: 11, color: theme.sidebarTextSubdued }}
      >
        {count}
      </Text>
    </>
  );
}
