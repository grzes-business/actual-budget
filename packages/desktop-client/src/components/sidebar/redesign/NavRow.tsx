import type { ComponentType, ReactNode, SVGProps } from 'react';

import { styles } from '@actual-app/components/styles';
import { Text } from '@actual-app/components/text';
import { layout, theme } from '@actual-app/components/theme';
import { spacing } from '@actual-app/components/tokens';

import { Link } from '#components/common/Link';

import { selectedRowStyle } from './styles';

type NavRowProps = {
  title: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  to: string;
  trailing?: ReactNode;
};

export function NavRow({ title, Icon, to, trailing }: NavRowProps) {
  return (
    <Link
      variant="internal"
      to={to}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: spacing.sm,
        minWidth: 0,
        padding: `${spacing.xs + spacing.xxs}px ${spacing.sm}px`,
        borderRadius: layout.radiusSm,
        fontSize: 13,
        lineHeight: '18px',
        textDecoration: 'none',
        color: theme.sidebarItemText,
        ':hover': { backgroundColor: theme.sidebarItemBackgroundHover },
        ':focus-visible': {
          outline: `1px solid ${theme.sidebarRedesignItemAccentSelected}`,
          outlineOffset: -1,
        },
      }}
      activeStyle={{
        ...selectedRowStyle,
        ':hover': { backgroundColor: selectedRowStyle.backgroundColor },
      }}
    >
      <Icon width={16} height={16} aria-hidden style={{ flexShrink: 0 }} />
      <Text style={{ flex: 1, ...styles.ellipsisText }}>{title}</Text>
      {trailing}
    </Link>
  );
}
