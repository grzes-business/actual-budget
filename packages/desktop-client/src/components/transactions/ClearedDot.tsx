import { theme } from '@actual-app/components/theme';

export function ClearedDot({
  filled,
  color = theme.tableHeaderText,
}: {
  filled: boolean;
  color?: string;
}) {
  return (
    <svg width={7} height={7} viewBox="0 0 7 7" aria-hidden>
      <circle
        cx={3.5}
        cy={3.5}
        r={3}
        fill={filled ? color : 'none'}
        stroke={color}
      />
    </svg>
  );
}
