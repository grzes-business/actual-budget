import { layout, theme } from '@actual-app/components/theme';
import { css } from '@emotion/css';

import { usePrivacyMode } from '#hooks/usePrivacyMode';
import { useSheetValue } from '#hooks/useSheetValue';
import { envelopeBudget } from '#spreadsheet/bindings';

import { getSpentProgress } from './calmBudget';

type SpentProgressProps = {
  categoryId: string;
  spent: number;
};

export function SpentProgress({ categoryId, spent }: SpentProgressProps) {
  const budgeted = useSheetValue<'envelope-budget', 'budget'>(
    envelopeBudget.catBudgeted(categoryId),
  );
  const privacyMode = usePrivacyMode();
  const progress = getSpentProgress(spent, budgeted ?? 0);
  if (privacyMode || !progress) {
    return null;
  }
  const color = {
    normal: theme.budgetProgressFill,
    high: theme.budgetProgressFillHigh,
    over: theme.budgetProgressOver,
  }[progress.level];
  return (
    <span
      aria-hidden="true"
      className={css({
        width: 56,
        maxWidth: '100%',
        height: 2,
        borderRadius: layout.radiusSm,
        backgroundColor: theme.budgetProgressTrack,
        overflow: 'hidden',
        display: 'block',
      })}
    >
      <span
        style={{
          display: 'block',
          width: `${progress.fraction * 100}%`,
          height: '100%',
          backgroundColor: color,
        }}
      />
    </span>
  );
}
