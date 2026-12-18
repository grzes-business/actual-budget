import { Trans, useTranslation } from 'react-i18next';

import { layout, theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import { getMonthProgress } from '#components/budget/envelope/calmBudget';
import { useEnvelopeSheetValue } from '#components/budget/envelope/EnvelopeBudgetComponents';
import { FinancialText } from '#components/FinancialText';
import { PrivacyFilter } from '#components/PrivacyFilter';
import { useFormat } from '#hooks/useFormat';
import { usePrivacyMode } from '#hooks/usePrivacyMode';
import { envelopeBudget } from '#spreadsheet/bindings';

export function MonthProgress() {
  const { t } = useTranslation();
  const privacyMode = usePrivacyMode();
  const format = useFormat();
  const budgeted = -(useEnvelopeSheetValue(envelopeBudget.totalBudgeted) ?? 0);
  const spent = useEnvelopeSheetValue(envelopeBudget.totalSpent) ?? 0;
  const toBudget = useEnvelopeSheetValue(envelopeBudget.toBudget) ?? 0;
  const available = budgeted + toBudget;
  const [used, unspent, unassigned] = getMonthProgress(
    available,
    budgeted,
    spent,
  );
  return (
    <>
      <View
        role="img"
        aria-label={t(
          'Budget breakdown: spent, budgeted but not spent, and unassigned',
        )}
        style={{
          flexDirection: 'row',
          height: 4,
          overflow: 'hidden',
          borderRadius: layout.radiusSm,
          backgroundColor: theme.budgetProgressTrack,
          margin: '7px 0',
        }}
      >
        {!privacyMode && (
          <>
            <View
              style={{
                width: `${used * 100}%`,
                backgroundColor: theme.budgetProgressFillHigh,
              }}
            />
            <View
              style={{
                width: `${unspent * 100}%`,
                backgroundColor: theme.budgetProgressFill,
              }}
            />
            <View
              style={{
                width: `${unassigned * 100}%`,
                backgroundColor: theme.toBudgetPositive,
              }}
            />
          </>
        )}
      </View>
      <View
        style={{ color: theme.pageTextLight, fontSize: 11, display: 'block' }}
      >
        <Trans
          values={{
            budgeted: format(budgeted || 0, 'financial'),
            spent: format(spent === 0 ? 0 : -spent, 'financial'),
          }}
          components={{
            amount: <PrivacyFilter style={{ flexGrow: 0 }} />,
            money: <FinancialText />,
          }}
        >
          {
            '<amount><money>{{budgeted}}</money></amount> budgeted · <amount><money>{{spent}}</money></amount> spent'
          }
        </Trans>
      </View>
    </>
  );
}
