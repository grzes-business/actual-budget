import type { ReactNode } from 'react';

import { layout } from '@actual-app/components/theme';

type ChartTooltipLabelProps = {
  color?: string;
  children: ReactNode;
};

export function ChartTooltipLabel({ color, children }: ChartTooltipLabelProps) {
  return (
    <>
      {color && (
        <span
          aria-hidden="true"
          style={{
            display: 'inline-block',
            width: 8,
            height: 8,
            marginInlineEnd: 6,
            borderRadius: layout.radiusSm,
            backgroundColor: color,
          }}
        />
      )}
      {children}
    </>
  );
}
