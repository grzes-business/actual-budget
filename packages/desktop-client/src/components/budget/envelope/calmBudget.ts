import {
  currencyToAmount,
  integerToCurrency,
} from '@actual-app/core/shared/util';
import type { CategoryGroupEntity } from '@actual-app/core/types/models';
import type { LocalPrefs } from '@actual-app/core/types/prefs';

export type BudgetCategoryFilter = NonNullable<
  LocalPrefs['budget.categoryFilter']
>;

export type CategoryMonthAmounts = {
  balance?: number | null;
  budgeted?: number | null;
  goal?: number | null;
  longGoal?: number | null;
};

export function isBudgetGoalUnderfunded(
  goal: number | null | undefined,
  funded: number | null | undefined,
) {
  if (goal == null) {
    return false;
  }
  const normalize = (value: number) =>
    currencyToAmount(integerToCurrency(value)) ?? 0;
  return normalize(funded ?? 0) < normalize(goal);
}

export function getBudgetCategoryMatches(
  groups: CategoryGroupEntity[],
  months: string[],
  showHidden: boolean,
  getAmounts: (month: string, id: string) => CategoryMonthAmounts | undefined,
) {
  const matches: Record<BudgetCategoryFilter, Set<string>> = {
    all: new Set(),
    overspent: new Set(),
    underfunded: new Set(),
  };
  for (const group of groups) {
    if (group.is_income || (!showHidden && group.hidden)) {
      continue;
    }
    for (const cat of group.categories ?? []) {
      if (!showHidden && cat.hidden) {
        continue;
      }
      matches.all.add(cat.id);
      for (const month of months) {
        const amounts = getAmounts(month, cat.id);
        if (!amounts) {
          continue;
        }
        if ((amounts.balance ?? 0) < 0) {
          matches.overspent.add(cat.id);
        }
        if (
          isBudgetGoalUnderfunded(
            amounts.goal,
            amounts.longGoal === 1 ? amounts.balance : amounts.budgeted,
          )
        ) {
          matches.underfunded.add(cat.id);
        }
      }
    }
  }
  return matches;
}

export function getSpentProgress(spent: number, budgeted: number) {
  if (spent >= 0 || budgeted <= 0) {
    return null;
  }
  const ratio = -spent / budgeted;
  return {
    fraction: Math.min(1, ratio),
    level: ratio > 1 ? 'over' : ratio >= 0.9 ? 'high' : 'normal',
  } as const;
}

export function getMonthProgress(
  available: number,
  budgeted: number,
  spent: number,
) {
  const total = Math.max(available, budgeted, 0);
  const assigned = Math.max(budgeted, 0);
  const used = Math.min(Math.max(-spent, 0), total);
  const unspent = Math.max(assigned - used, 0);
  return total === 0
    ? [0, 0, 0]
    : [used / total, unspent / total, (total - used - unspent) / total];
}

export function formatCalmBudgetAmount(
  value: number | string | null,
  format: (value: number | string | null) => string,
) {
  return value == null || value === 0 || value === '' || value === '0'
    ? '–'
    : format(value);
}
