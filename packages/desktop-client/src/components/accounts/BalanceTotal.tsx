import type { ReactNode } from 'react';

import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';

import { FinancialText } from '#components/FinancialText';
import { PrivacyFilter } from '#components/PrivacyFilter';
import { useFormat } from '#hooks/useFormat';

export function BalanceTotal({
  balance,
  label,
}: {
  balance: number | null;
  label: ReactNode;
}) {
  const format = useFormat();
  return (
    <Text style={{ fontSize: 12, color: theme.pageTextLight }}>
      {label}{' '}
      <PrivacyFilter>
        <FinancialText style={{ color: theme.pageText }}>
          {format(balance ?? 0, 'financial')}
        </FinancialText>
      </PrivacyFilter>
    </Text>
  );
}
