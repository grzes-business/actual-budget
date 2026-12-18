import type { CategoryGroupEntity } from '@actual-app/core/types/models';
import { describe, expect, it } from 'vitest';

import {
  formatCalmBudgetAmount,
  getBudgetCategoryMatches,
  getMonthProgress,
  getSpentProgress,
} from './calmBudget';
import type { CategoryMonthAmounts } from './calmBudget';

const groups: CategoryGroupEntity[] = [
  {
    id: 'expenses',
    name: 'Expenses',
    categories: [
      { id: 'food', name: 'Food', group: 'expenses' },
      { id: 'gas', name: 'Gas', group: 'expenses' },
      { id: 'rent', name: 'Rent', group: 'expenses' },
      {
        id: 'hidden-category',
        name: 'Hidden',
        group: 'expenses',
        hidden: true,
      },
    ],
  },
  {
    id: 'hidden-group',
    name: 'Hidden group',
    hidden: true,
    categories: [
      {
        id: 'hidden-group-category',
        name: 'Category in hidden group',
        group: 'hidden-group',
      },
    ],
  },
  {
    id: 'income',
    name: 'Income',
    is_income: true,
    categories: [
      {
        id: 'income-category',
        name: 'Salary',
        group: 'income',
        is_income: true,
      },
    ],
  },
];

const amounts: Record<string, CategoryMonthAmounts> = {
  '2026-11:food': { balance: -200, budgeted: 900, goal: 1000 },
  '2026-12:food': { balance: -200, goal: 100, budgeted: 50 },
  '2026-12:gas': { balance: -50, goal: null },
  '2026-12:rent': { balance: 200, longGoal: 1, goal: 1000, budgeted: 1500 },
  '2027-01:rent': { balance: 1000, longGoal: 1, goal: 1000, budgeted: 100 },
  '2027-02:rent': { balance: -500, longGoal: 1, goal: 1000, budgeted: 100 },
  '2026-12:hidden-category': { balance: -100 },
  '2027-01:hidden-group-category': { balance: -50, goal: 300, budgeted: 100 },
  '2026-12:income-category': { balance: -100 },
};
const getAmounts = (month: string, id: string) => amounts[`${month}:${id}`];

describe('budget attention filters', () => {
  it.each([
    [['2026-11'], ['food'], ['food']],
    [
      ['2026-11', '2026-12'],
      ['food', 'gas'],
      ['food', 'rent'],
    ],
    [
      ['2026-11', '2026-12', '2027-01'],
      ['food', 'gas'],
      ['food', 'rent'],
    ],
    [['2027-01'], [], []],
  ])(
    'counts unique matching categories across %j only',
    (months, overspent, underfunded) => {
      const result = getBudgetCategoryMatches(
        groups,
        months,
        false,
        getAmounts,
      );
      expect([...result.all]).toEqual(['food', 'gas', 'rent']);
      expect([...result.overspent]).toEqual(overspent);
      expect([...result.underfunded]).toEqual(underfunded);
    },
  );

  it('includes hidden categories and hidden groups only when shown, but never income', () => {
    const matches = getBudgetCategoryMatches(
      groups,
      ['2026-12', '2027-01'],
      true,
      getAmounts,
    );
    expect(matches.all.size).toBe(5);
    expect([...matches.overspent]).toEqual([
      'food',
      'gas',
      'hidden-category',
      'hidden-group-category',
    ]);
    expect([...matches.underfunded]).toEqual([
      'food',
      'rent',
      'hidden-group-category',
    ]);
  });
});

describe('budget progress', () => {
  it.each([
    [-89, 100, { fraction: 0.89, level: 'normal' }],
    [-90, 100, { fraction: 0.9, level: 'high' }],
    [-100, 100, { fraction: 1, level: 'high' }],
    [-110, 100, { fraction: 1, level: 'over' }],
    [-50, 0, null],
    [0, 100, null],
    [30, 100, null],
    [-50, -10, null],
  ])(
    'clamps a spent amount of %i against a budget of %i',
    (spent, budgeted, expected) => {
      expect(getSpentProgress(spent, budgeted)).toEqual(expected);
    },
  );

  it('uses the larger of available and budgeted for the monthly breakdown', () => {
    expect(getMonthProgress(200, 100, -50)).toEqual([0.25, 0.25, 0.5]);
    expect(getMonthProgress(100, 200, -50)).toEqual([0.25, 0.75, 0]);
    expect(getMonthProgress(100, 200, -250)).toEqual([1, 0, 0]);
    expect(getMonthProgress(0, 0, 0)).toEqual([0, 0, 0]);
  });

  it('uses a dash only as display formatting for zero amounts', () => {
    expect(formatCalmBudgetAmount('0', String)).toBe('–');
    expect(formatCalmBudgetAmount(0, String)).toBe('–');
    expect(formatCalmBudgetAmount(150, String)).toBe('150');
  });
});
