import { useTranslation } from 'react-i18next';

import { spacing } from '@actual-app/components/tokens';
import { View } from '@actual-app/components/view';

import { SidebarShell } from '#components/sidebar/SidebarShell';

import { AccountsSection } from './AccountsSection';
import { PrimaryNav } from './PrimaryNav';
import { SidebarFooter } from './SidebarFooter';
import { SidebarHeader } from './SidebarHeader';

const DEFAULT_SIDEBAR_WIDTH = 248;

export function SidebarRedesign() {
  const { t } = useTranslation();

  return (
    <SidebarShell
      defaultWidth={DEFAULT_SIDEBAR_WIDTH}
      className="sidebar-redesign"
      showDivider
    >
      <View
        role="navigation"
        aria-label={t('Sidebar')}
        style={{ flex: 1, minHeight: 0 }}
      >
        <SidebarHeader />
        <View
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            paddingBottom: spacing.md,
          }}
        >
          <PrimaryNav />
          <AccountsSection />
        </View>
        <SidebarFooter />
      </View>
    </SidebarShell>
  );
}
