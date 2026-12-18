import { useMemo } from 'react';

import { styles } from '@actual-app/components/styles';
import { layout, theme } from '@actual-app/components/theme';

import { useReducedMotion } from '#hooks/useReducedMotion';

const gridLine = { stroke: theme.tableBorder };
const tick = { fill: theme.pageTextLight, style: styles.tnum };

export const chartStyle = {
  axes: { stroke: theme.tableBorder, tick, tickLine: gridLine },
  grid: gridLine,
  cursor: { stroke: theme.pageTextLight, strokeOpacity: 0.45 },
  activeDot: { stroke: theme.cardBackground },
  tooltip: {
    padding: 10,
    border: `1px solid ${theme.menuBorder}`,
    borderRadius: layout.radiusSm,
    backgroundColor: theme.menuBackground,
    color: theme.menuItemText,
    ...styles.tnum,
  },
  legendText: theme.pageText,
};

export function getColorScale(name: string): string[] {
  const scales: Record<string, string[]> = {
    qualitative: [
      theme.chartQual1,
      theme.chartQual2,
      theme.chartQual3,
      theme.chartQual4,
      theme.chartQual5,
      theme.chartQual6,
      theme.chartQual7,
      theme.chartQual8,
      theme.chartQual9,
    ],
  };
  return name ? scales[name] : scales.qualitative;
}

export function useRechartsAnimation(defaults?: {
  animationDuration?: number;
  isAnimationActive?: boolean;
}) {
  const reducedMotion = useReducedMotion();

  const isAnimationActive = reducedMotion
    ? false
    : (defaults?.isAnimationActive ?? true);
  const animationDuration = reducedMotion ? 0 : defaults?.animationDuration;

  // The returned object must be referentially stable: recharts re-runs chart
  // animations (hiding labels while animating) whenever element identity
  // changes, and this file is outside the React Compiler's *.tsx include, so
  // it isn't auto-memoized.
  return useMemo(
    () => ({ isAnimationActive, animationDuration }),
    [isAnimationActive, animationDuration],
  );
}
