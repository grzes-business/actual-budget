import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { styles } from '@actual-app/components/styles';
import { layout, theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import { PrivacyFilter } from '#components/PrivacyFilter';

import type { BudgetCategoryFilter } from './calmBudget';

type BudgetAttentionFiltersProps = {
  matches: Record<BudgetCategoryFilter, Set<string>>;
  filter: BudgetCategoryFilter;
  onChange: (filter: BudgetCategoryFilter) => void;
};

export function BudgetAttentionFilters({
  matches,
  filter,
  onChange,
}: BudgetAttentionFiltersProps) {
  const { t } = useTranslation();
  const chips = [
    { id: 'all', label: t('All'), color: theme.pageTextLight },
    {
      id: 'overspent',
      label: t('Overspent'),
      color: theme.budgetNumberNegative,
    },
    {
      id: 'underfunded',
      label: t('Underfunded'),
      color: theme.templateNumberUnderFunded,
    },
  ] as const;
  return (
    <View
      role="group"
      aria-label={t('Show categories')}
      style={{ flexDirection: 'row', gap: 5, padding: '5px' }}
    >
      {chips.map(({ id, label, color }) => (
        <Button
          key={id}
          variant="bare"
          aria-pressed={filter === id}
          onPress={() => onChange(id)}
          style={{
            fontSize: 12,
            padding: '3px 8px',
            gap: 5,
            borderRadius: layout.radiusSm,
            border: '1px solid ' + theme.pillBorder,
            backgroundColor:
              filter === id ? theme.budgetCurrentMonth : undefined,
            color: filter === id ? theme.pageText : theme.pageTextLight,
          }}
        >
          {label}
          <PrivacyFilter>
            <span style={{ ...styles.tnum, color }}>{matches[id].size}</span>
          </PrivacyFilter>
        </Button>
      ))}
    </View>
  );
}
