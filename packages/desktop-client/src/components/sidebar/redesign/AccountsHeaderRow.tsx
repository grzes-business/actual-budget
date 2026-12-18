import { Trans, useTranslation } from 'react-i18next';

import {
  SvgAdd,
  SvgChevrons,
  SvgChevronsIn,
  SvgSearch,
} from '@actual-app/components/icons/v3';
import { styles } from '@actual-app/components/styles';
import { layout, theme } from '@actual-app/components/theme';
import { spacing } from '@actual-app/components/tokens';
import { View } from '@actual-app/components/view';

import { Link } from '#components/common/Link';
import { replaceModal } from '#modals/modalsSlice';
import { useDispatch } from '#redux';
import * as bindings from '#spreadsheet/bindings';

import { SidebarBalance } from './SidebarBalance';
import { SidebarIconButton } from './SidebarIconButton';
import { selectedRowStyle, sidebarHeadingStyle } from './styles';

type AccountsHeaderRowProps = {
  allOpen: boolean;
  onToggleAll: () => void;
  isToggleAllDisabled: boolean;
  isSearchOpen: boolean;
  onToggleSearch: () => void;
};

export function AccountsHeaderRow({
  allOpen,
  onToggleAll,
  isToggleAllDisabled,
  isSearchOpen,
  onToggleSearch,
}: AccountsHeaderRowProps) {
  const { t } = useTranslation();
  const dispatch = useDispatch();

  const onAddAccount = () => {
    dispatch(replaceModal({ modal: { name: 'add-account', options: {} } }));
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        paddingBlock: spacing.xs,
        paddingInline: spacing.sm,
      }}
    >
      <Link
        variant="internal"
        to="/accounts"
        isExactPathMatch
        style={{
          ...sidebarHeadingStyle,
          ...styles.ellipsisText,
          minWidth: 0,
          borderRadius: layout.radiusSm,
          textDecoration: 'none',
        }}
        activeStyle={{ fontWeight: 600, color: theme.sidebarItemText }}
      >
        <Trans>Accounts</Trans>
      </Link>
      <Link
        variant="internal"
        to="/accounts"
        isExactPathMatch
        style={{
          textDecoration: 'none',
          color: theme.sidebarTextSubdued,
          marginInlineStart: 'auto',
          minWidth: 0,
          ...styles.ellipsisText,
        }}
        activeStyle={{ color: selectedRowStyle.color }}
      >
        <SidebarBalance
          binding={bindings.allAccountBalance()}
          testId="sidebar-all-accounts-balance"
          style={{ fontSize: 11, fontWeight: 600 }}
        />
      </Link>
      <SidebarIconButton
        Icon={allOpen ? SvgChevronsIn : SvgChevrons}
        label={allOpen ? t('Collapse all groups') : t('Expand all groups')}
        isDisabled={isToggleAllDisabled}
        onPress={onToggleAll}
      />
      <SidebarIconButton
        Icon={SvgSearch}
        label={t('Find account')}
        isToggledOn={isSearchOpen}
        onPress={onToggleSearch}
      />
      <SidebarIconButton
        Icon={SvgAdd}
        label={t('Add account')}
        onPress={onAddAccount}
      />
    </View>
  );
}
