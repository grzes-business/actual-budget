import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { SvgAdd } from '@actual-app/components/icons/v1';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import type { RuleConditionEntity } from '@actual-app/core/types/models';
import { isEqual } from 'es-toolkit/compat';

import { FilterButton } from '#components/filters/FiltersMenu';
import { useSheetValue } from '#hooks/useSheetValue';
import { accountFilter, transactions } from '#queries';

const uncategorizedFilter = accountFilter('uncategorized') ?? {};
const unclearedFilter = { cleared: false };
const selectedChipStyle = {
  color: theme.tableText,
  backgroundColor: theme.tableRowBackgroundHover,
  borderColor: theme.tableBorderSeparator,
};

type AccountQuickFiltersProps = {
  accountId?: string;
  showUncategorized: boolean;
  showReconciled: boolean;
  conditions: RuleConditionEntity[];
  onApply: (condition: RuleConditionEntity) => void;
  onClear: () => void;
  onDelete: (condition: RuleConditionEntity) => void;
};

export function AccountQuickFilters({
  accountId,
  showUncategorized,
  showReconciled,
  conditions,
  onApply,
  onClear,
  onDelete,
}: AccountQuickFiltersProps) {
  const { t } = useTranslation();
  const accountKey = accountId ?? 'all-accounts';
  const accountQuery = transactions(accountId);
  const visibleQuery = showReconciled
    ? accountQuery
    : accountQuery.filter({ reconciled: false });
  const uncategorizedCount = useSheetValue<
    'balance',
    `balance-query-${string}`
  >({
    name: `balance-query-${accountKey}-uncategorized-count`,
    query: showUncategorized
      ? visibleQuery
          .options({ splits: 'inline' })
          .filter(uncategorizedFilter)
          .calculate({ $count: '$id' })
      : undefined,
  });
  const unclearedCount = useSheetValue<'balance', `balance-query-${string}`>({
    name: `balance-query-${accountKey}-uncleared-count`,
    query: visibleQuery
      .options({ splits: accountId === 'uncategorized' ? 'inline' : 'none' })
      .filter(unclearedFilter)
      .calculate({ $count: '$id' }),
  });

  const uncategorizedLabel = t('Uncategorized');
  const uncategorized = conditions.find(condition =>
    isEqual(condition.queryFilter, uncategorizedFilter),
  );
  const uncleared = conditions.find(
    condition =>
      condition.field === 'cleared' &&
      condition.op === 'is' &&
      condition.value === false &&
      !condition.customName,
  );

  return (
    <View
      role="group"
      aria-label={t('Quick filters')}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}
    >
      <Button
        size="small"
        style={conditions.length === 0 ? selectedChipStyle : undefined}
        aria-pressed={conditions.length === 0}
        onPress={() => {
          if (conditions.length > 0) {
            onClear();
          }
        }}
      >
        <Trans>All</Trans>
      </Button>
      {showUncategorized && (
        <Button
          size="small"
          style={uncategorized ? selectedChipStyle : undefined}
          aria-pressed={!!uncategorized}
          onPress={() =>
            uncategorized
              ? onDelete(uncategorized)
              : onApply({
                  customName: uncategorizedLabel,
                  queryFilter: uncategorizedFilter,
                  field: 'category',
                  op: 'is',
                  value: '',
                })
          }
        >
          {uncategorizedLabel}{' '}
          {uncategorizedCount != null && (
            <Text style={{ marginLeft: 4, color: theme.warningText }}>
              {uncategorizedCount}
            </Text>
          )}
        </Button>
      )}
      <Button
        size="small"
        style={uncleared ? selectedChipStyle : undefined}
        aria-pressed={!!uncleared}
        onPress={() =>
          uncleared
            ? onDelete(uncleared)
            : onApply({
                field: 'cleared',
                op: 'is',
                type: 'boolean',
                value: false,
              })
        }
      >
        <Trans>Uncleared</Trans>{' '}
        {unclearedCount != null && (
          <Text style={{ marginLeft: 4 }}>{unclearedCount}</Text>
        )}
      </Button>
      <FilterButton
        onApply={onApply}
        renderTrigger={onPress => (
          <Button size="small" onPress={onPress}>
            <SvgAdd width={9} height={9} style={{ marginRight: 4 }} />
            <Trans>Filter</Trans>
          </Button>
        )}
      />
    </View>
  );
}
