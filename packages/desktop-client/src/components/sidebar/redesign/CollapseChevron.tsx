import { SvgChevronRight } from '@actual-app/components/icons/v3';
import { theme } from '@actual-app/components/theme';

type CollapseChevronProps = {
  isOpen: boolean;
  size?: number;
  color?: string;
};

export function CollapseChevron({
  isOpen,
  size = 12,
  color = theme.sidebarTextSubdued,
}: CollapseChevronProps) {
  return (
    <SvgChevronRight
      width={size}
      height={size}
      aria-hidden
      style={{
        flexShrink: 0,
        color,
        transform: isOpen ? 'rotate(90deg)' : undefined,
      }}
    />
  );
}
