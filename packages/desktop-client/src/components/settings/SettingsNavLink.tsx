import type { ComponentType, SVGProps } from 'react';
import { NavLink } from 'react-router';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { SvgCheveronRight } from '@actual-app/components/icons/v1';
import { styles } from '@actual-app/components/styles';
import { layout, theme } from '@actual-app/components/theme';
import { spacing } from '@actual-app/components/tokens';
import { css } from '@emotion/css';

type SettingsNavLinkProps = {
  title: string;
  Icon?:
    | ComponentType<SVGProps<SVGElement>>
    | ComponentType<SVGProps<SVGSVGElement>>;
  to: string;
  end?: boolean;
};

export function SettingsNavLink({
  title,
  Icon,
  to,
  end,
}: SettingsNavLinkProps) {
  const { isNarrowWidth } = useResponsive();

  if (isNarrowWidth) {
    return (
      <NavLink
        to={to}
        className={css({
          ...styles.mediumText,
          display: 'flex',
          alignItems: 'center',
          gap: spacing.md,
          minHeight: styles.mobileMinHeight,
          paddingInline: spacing.lg,
          textDecoration: 'none',
          color: theme.settingsNavItemText,
          '& + &': { borderTop: `1px solid ${theme.settingsCardBorder}` },
        })}
      >
        {Icon && <Icon width={16} height={16} style={{ flexShrink: 0 }} />}
        <span style={{ flex: 1 }}>{title}</span>
        <SvgCheveronRight
          width={20}
          height={20}
          style={{ flexShrink: 0, opacity: 0.5 }}
        />
      </NavLink>
    );
  }

  return (
    <NavLink
      to={to}
      end={end}
      className={css({
        ...styles.smallText,
        display: 'block',
        flexShrink: 0,
        padding: `${spacing.xs}px ${spacing.md}px`,
        lineHeight: '20px',
        borderRadius: layout.radiusSm,
        textDecoration: 'none',
        color: theme.settingsNavItemText,
        ':hover': {
          backgroundColor: theme.settingsNavItemBackgroundHover,
        },
        ':focus-visible': {
          outline: `2px solid ${theme.formInputBorderSelected}`,
          outlineOffset: -2,
        },
        '&[aria-current="page"]': {
          fontWeight: 600,
          backgroundColor: `var(--color-sidebarRedesignItemBackgroundSelected, ${theme.settingsNavItemBackgroundSelected})`,
          boxShadow: `inset 2px 0 0 var(--color-sidebarRedesignItemAccentSelected, ${theme.settingsNavItemAccentSelected})`,
          '[dir="rtl"] &': {
            boxShadow: `inset -2px 0 0 var(--color-sidebarRedesignItemAccentSelected, ${theme.settingsNavItemAccentSelected})`,
          },
        },
      })}
    >
      {title}
    </NavLink>
  );
}
