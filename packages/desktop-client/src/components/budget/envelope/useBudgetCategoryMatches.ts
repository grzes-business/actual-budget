import { useLayoutEffect, useMemo, useState } from 'react';

import { sheetForMonth } from '@actual-app/core/shared/months';
import type { CategoryGroupEntity } from '@actual-app/core/types/models';

import { useFeatureFlag } from '#hooks/useFeatureFlag';
import { useSpreadsheet } from '#hooks/useSpreadsheet';
import { envelopeBudget } from '#spreadsheet/bindings';

import { getBudgetCategoryMatches } from './calmBudget';
import type { CategoryMonthAmounts } from './calmBudget';

export function useBudgetCategoryMatches(
  enabled: boolean,
  groups: CategoryGroupEntity[],
  months: string[],
  showHidden: boolean,
) {
  const spreadsheet = useSpreadsheet();
  const goalsEnabled = useFeatureFlag('goalTemplatesEnabled');
  const all = useMemo(
    () => getBudgetCategoryMatches(groups, [], showHidden, () => undefined).all,
    [groups, showHidden],
  );
  const [amounts, setAmounts] = useState(
    new Map<string, CategoryMonthAmounts>(),
  );

  useLayoutEffect(() => {
    if (!enabled) {
      return;
    }
    const cleanups: Array<() => void> = [];
    const values = new Map<string, CategoryMonthAmounts>();
    let active = true;
    let updateScheduled = false;
    function publish() {
      if (updateScheduled) return;
      updateScheduled = true;
      queueMicrotask(() => {
        updateScheduled = false;
        if (active) setAmounts(new Map(values));
      });
    }
    for (const month of months) {
      const sheet = sheetForMonth(month);
      for (const id of all) {
        const valuesForCategory: CategoryMonthAmounts = {};
        values.set(`${month}:${id}`, valuesForCategory);
        const subscribe = (
          field: keyof CategoryMonthAmounts,
          binding: string,
        ) => {
          cleanups.push(
            spreadsheet.bind(sheet, binding, ({ value }) => {
              const amount = typeof value === 'number' ? value : null;
              if (valuesForCategory[field] !== amount) {
                valuesForCategory[field] = amount;
                publish();
              }
            }),
          );
        };
        subscribe('balance', envelopeBudget.catBalance(id));
        if (goalsEnabled) {
          subscribe('budgeted', envelopeBudget.catBudgeted(id));
          subscribe('goal', envelopeBudget.catGoal(id));
          subscribe('longGoal', envelopeBudget.catLongGoal(id));
        }
      }
    }
    publish();
    return () => {
      active = false;
      cleanups.forEach(unsubscribe => unsubscribe());
    };
  }, [all, enabled, goalsEnabled, months, spreadsheet]);

  return useMemo(
    () =>
      enabled
        ? getBudgetCategoryMatches(groups, months, showHidden, (month, id) => {
            const value = amounts.get(`${month}:${id}`);
            return goalsEnabled ? value : { balance: value?.balance };
          })
        : null,
    [amounts, enabled, goalsEnabled, groups, months, showHidden],
  );
}
