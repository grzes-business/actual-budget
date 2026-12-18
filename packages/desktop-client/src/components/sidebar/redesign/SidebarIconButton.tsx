import type { ComponentProps, ComponentType, SVGProps } from 'react';

import { Button } from '@actual-app/components/button';
import { styles } from '@actual-app/components/styles';
import { layout, theme } from '@actual-app/components/theme';
import { Tooltip } from '@actual-app/components/tooltip';
import { css } from '@emotion/css';

type SidebarIconButtonProps = {
  Icon:
    | ComponentType<SVGProps<SVGElement>>
    | ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  isToggledOn?: boolean;
  isDisabled?: boolean;
  onPress: ComponentProps<typeof Button>['onPress'];
};

export function SidebarIconButton({
  Icon,
  label,
  isToggledOn,
  isDisabled,
  onPress,
}: SidebarIconButtonProps) {
  return (
    <Tooltip
      content={label}
      placement="bottom"
      style={styles.tooltip}
      triggerProps={{ delay: 500 }}
    >
      <Button
        variant="bare"
        aria-label={label}
        aria-pressed={isToggledOn}
        isDisabled={isDisabled}
        onPress={onPress}
        className={css({
          color: isToggledOn
            ? theme.sidebarItemTextSelected
            : theme.sidebarTextSubdued,
          backgroundColor: isToggledOn
            ? theme.sidebarControlBackground
            : 'transparent',
          '&[data-hovered], &[data-focus-visible]': {
            backgroundColor: theme.sidebarControlBackground,
            color: theme.sidebarItemText,
          },
          '&[data-focus-visible]': {
            outline: `1px solid ${theme.sidebarRedesignItemAccentSelected}`,
          },
        })}
        style={{
          width: 24,
          height: 24,
          padding: 0,
          flexShrink: 0,
          borderRadius: layout.radiusSm,
        }}
      >
        <Icon width={16} height={16} aria-hidden style={{ flexShrink: 0 }} />
      </Button>
    </Tooltip>
  );
}
