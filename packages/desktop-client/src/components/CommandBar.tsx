import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ComponentType, ReactNode, SVGProps } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import {
  SvgCog,
  SvgLibrary,
  SvgPiggyBank,
  SvgReports,
} from '@actual-app/components/icons/v1';
import { SvgHelp, SvgNotesPaperText } from '@actual-app/components/icons/v2';
import { styles } from '@actual-app/components/styles';
import { Text } from '@actual-app/components/text';
import { layout, theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';
import { Command } from 'cmdk';

import { getSidebarMenuItemPath } from '#components/sidebar/sidebarMenu';
import { useSidebarMenuItemDetails } from '#components/sidebar/useSidebarMenuItemDetails';
import { useAccounts } from '#hooks/useAccounts';
import { useDashboardPages } from '#hooks/useDashboardPages';
import { useMetadataPref } from '#hooks/useMetadataPref';
import { useModalState } from '#hooks/useModalState';
import { useNavigate } from '#hooks/useNavigate';
import { useReports } from '#hooks/useReports';
import { useSidebarMenu } from '#hooks/useSidebarMenu';
import { useThemeChoices } from '#hooks/useThemeChoices';
import type { ThemeChoice } from '#hooks/useThemeChoices';
import type { Binding, SheetFields, SheetNames } from '#spreadsheet';
import {
  accountBalance,
  allAccountBalance,
  offBudgetAccountBalance,
  onBudgetAccountBalance,
} from '#spreadsheet/bindings';
import { useTheme } from '#style';
import { getThemePreviewVariables, useThemePreview } from '#style/themePreview';

import { CellValue, CellValueText } from './spreadsheet/CellValue';
import { useTour } from './tour/TourProvider';

type SearchableItem = {
  id: string;
  /** Overrides the cmdk value (defaults to `name`) */
  value?: string;
  /** The name to display and use for searching */
  name: string;
  /**
   * The item content to display. If not provided, {@link SearchableItem.name `name`} will be used.
   *
   * Meant for complex items that want to display more than just static text.
   */
  content?: ReactNode;
  Icon:
    | ComponentType<SVGProps<SVGElement>>
    | ComponentType<SVGProps<SVGSVGElement>>;
};

type SearchSection = {
  key: string;
  heading: string;
  items: Readonly<SearchableItem[]>;
  onSelect: (item: Pick<SearchableItem, 'id'>) => void;
};

const OPEN_COMMAND_BAR = 'actual:open-command-bar';

export function openCommandBar() {
  document.dispatchEvent(new Event(OPEN_COMMAND_BAR));
}

const THEME_VALUE_PREFIX = 'theme:';

function ThemeRow({
  choice,
  label,
  meta,
}: {
  choice: ThemeChoice;
  label: string;
  meta: string;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        flex: 1,
      }}
    >
      <Text>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <span
          aria-hidden="true"
          style={{
            ...getThemePreviewVariables(choice),
            display: 'flex',
            gap: 2,
          }}
        >
          {[
            theme.pageBackground,
            theme.tableBackground,
            theme.buttonPrimaryBackground,
          ].map((color, index) => (
            <span
              key={index}
              style={{
                width: 12,
                height: 12,
                background: color,
                border: `1px solid ${theme.tableBorder}`,
                borderRadius: layout.radiusSm,
              }}
            />
          ))}
        </span>
        <Text style={{ color: theme.pageTextSubdued, fontSize: 11 }}>
          {meta}
        </Text>
      </View>
    </View>
  );
}

function BalanceRow<
  SheetName extends SheetNames,
  FieldName extends SheetFields<SheetName>,
>({
  label,
  binding,
}: {
  label: string;
  binding: Binding<SheetName, FieldName>;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        flex: 1,
      }}
    >
      <Text>{label}</Text>
      <CellValue binding={binding} type="financial">
        {props => (
          <CellValueText
            {...props}
            style={{ ...styles.tnum, whiteSpace: 'nowrap', opacity: 0.9 }}
          />
        )}
      </CellValue>
    </View>
  );
}

export function CommandBar() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const [budgetName] = useMetadataPref('budgetName');
  const { modalStack } = useModalState();
  const { startTour } = useTour();
  const [highlighted, setHighlighted] = useState('');
  const [, setAppearance] = useTheme();
  const { choices: themeChoices, isSelected, selectChoice } = useThemeChoices();
  const { previewTheme, clearPreview } = useThemePreview();

  function handleOpenChange(next: boolean) {
    if (!next) clearPreview();
    setOpen(next);
  }

  function handleHighlight(value: string) {
    setHighlighted(value);
    const choice = value.startsWith(THEME_VALUE_PREFIX)
      ? themeChoices.find(c => `${THEME_VALUE_PREFIX}${c.id}` === value)
      : undefined;
    if (choice) previewTheme(choice);
    else clearPreview();
  }

  const { availableItems: menuItems } = useSidebarMenu();
  const menuItemDetails = useSidebarMenuItemDetails();

  const navigationItems = useMemo(
    () => [
      ...menuItems.map(item => ({
        id: item.id === 'reports' ? 'reports-nav' : item.id,
        name: menuItemDetails[item.id].title,
        path: getSidebarMenuItemPath(item.id, !item.hidden),
        Icon: menuItemDetails[item.id].Icon,
      })),
      { id: 'settings', name: t('Settings'), path: '/settings', Icon: SvgCog },
      {
        id: 'accounts',
        name: t('All Accounts'),
        path: '/accounts',
        content: (
          <BalanceRow<'account', 'accounts-balance'>
            label={t('All Accounts')}
            binding={allAccountBalance()}
          />
        ),
        Icon: SvgLibrary,
      },
    ],
    [t, menuItems, menuItemDetails],
  );

  useEffect(() => {
    // Reset search when closing
    if (!open) {
      setSearch('');
      setHighlighted('');
    }
  }, [open]);

  const { data: allAccounts = [] } = useAccounts();
  const { data: customReports = [] } = useReports();
  const { data: dashboardPages = [] } = useDashboardPages();

  const accounts = allAccounts.filter(acc => !acc.closed);

  useEffect(() => {
    function openIfNoModal() {
      if (modalStack.length === 0) {
        setOpen(true);
      }
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        openIfNoModal();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener(OPEN_COMMAND_BAR, openIfNoModal);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener(OPEN_COMMAND_BAR, openIfNoModal);
    };
  }, [modalStack.length]);

  const handleNavigate = useCallback(
    (path: string) => {
      setOpen(false);
      void navigate(path);
    },
    [navigate],
  );

  const sections: SearchSection[] = [
    {
      key: 'navigation',
      heading: t('Navigation'),
      items: navigationItems,
      onSelect: ({ id }) => {
        const item = navigationItems.find(item => item.id === id);
        if (item) handleNavigate(item.path);
      },
    },
    {
      key: 'accounts',
      heading: t('Accounts'),
      items: [
        {
          id: 'onbudget',
          name: t('On Budget'),
          content: (
            <BalanceRow<'account', 'onbudget-accounts-balance'>
              label={t('On Budget')}
              binding={onBudgetAccountBalance()}
            />
          ),
          Icon: SvgLibrary,
        },
        {
          id: 'offbudget',
          name: t('Off Budget'),
          content: (
            <BalanceRow<'account', 'offbudget-accounts-balance'>
              label={t('Off Budget')}
              binding={offBudgetAccountBalance()}
            />
          ),
          Icon: SvgLibrary,
        },
        ...accounts.map(account => ({
          ...account,
          content: (
            <BalanceRow<'account', 'balance'>
              label={account.name}
              binding={accountBalance(account.id)}
            />
          ),
          Icon: SvgPiggyBank,
        })),
      ],
      onSelect: ({ id }) => handleNavigate(`/accounts/${id}`),
    },
    {
      key: 'reports',
      heading: t('Reports'),
      items: dashboardPages.map(dashboardPage => ({
        ...dashboardPage,
        Icon: SvgReports,
      })),
      onSelect: ({ id }) => handleNavigate(`/reports/${id}`),
    },
    {
      key: 'reports-custom',
      heading: t('Custom Reports'),
      items: customReports.map(report => ({
        ...report,
        Icon: SvgNotesPaperText,
      })),
      onSelect: ({ id }) => handleNavigate(`/reports/custom/${id}`),
    },
    {
      key: 'appearance',
      heading: t('Appearance'),
      items: [
        { id: 'light', name: t('Switch to Light'), Icon: SvgCog },
        { id: 'dark', name: t('Switch to Dark'), Icon: SvgCog },
        { id: 'auto', name: t('Switch to System'), Icon: SvgCog },
      ],
      onSelect: ({ id }) => {
        clearPreview();
        setOpen(false);
        if (id === 'light' || id === 'dark' || id === 'auto') {
          setAppearance(id);
        }
      },
    },
    {
      key: 'themes',
      heading: t('Theme'),
      items: themeChoices.map(choice => {
        const mode = choice.mode === 'light' ? t('light') : t('dark');
        const meta = isSelected(choice)
          ? t('{{mode}} · in use', { mode })
          : choice.custom
            ? t('yours · {{mode}}', { mode })
            : mode;
        return {
          id: choice.id,
          value: `${THEME_VALUE_PREFIX}${choice.id}`,
          name: choice.name,
          content: <ThemeRow choice={choice} label={choice.name} meta={meta} />,
          Icon: SvgCog,
        };
      }),
      onSelect: ({ id }) => {
        const choice = themeChoices.find(c => c.id === id);
        clearPreview();
        setOpen(false);
        if (choice) selectChoice(choice);
      },
    },
    {
      key: 'help',
      heading: t('Help'),
      items: [
        {
          id: 'start-tour',
          name: t('Take a tour of {{appName}}', { appName: 'Actual' }),
          Icon: SvgHelp,
        },
      ],
      onSelect: () => {
        setOpen(false);
        startTour();
      },
    },
  ];

  const searchLower = search.toLowerCase();
  const filteredSections = sections.map(section => ({
    ...section,
    items: section.items.filter(item =>
      item.name.toLowerCase().includes(searchLower),
    ),
  }));
  const hasResults = filteredSections.some(section => !!section.items.length);

  return (
    <Command.Dialog
      vimBindings
      open={open}
      onOpenChange={handleOpenChange}
      value={highlighted}
      onValueChange={handleHighlight}
      label={t('Command Bar')}
      aria-label={t('Command Bar')}
      shouldFilter={false}
      className={css({
        position: 'fixed',
        top: '30%',
        left: '50%',
        transform: 'translate(-50%, -30%)',
        width: '90%',
        maxWidth: '600px',
        backgroundColor: 'var(--color-modalBackground)',
        border: '1px solid var(--color-modalBorder)',
        color: 'var(--color-pageText)',
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
        overflow: 'hidden',
        zIndex: 3001,
      })}
    >
      <Command.Input
        autoFocus
        placeholder={t('Search {{budgetName}}...', { budgetName })}
        value={search}
        onValueChange={setSearch}
        className={css({
          width: '100%',
          padding: '12px 16px',
          fontSize: '1rem',
          border: 'none',
          borderBottom: '1px solid var(--color-tableBorderSeparator)',
          backgroundColor: 'transparent',
          color: 'var(--color-pageText)',
          outline: 'none',
          '&::placeholder': {
            color: 'var(--color-pageTextSubdued)',
          },
        })}
      />
      <Command.List
        className={css({
          maxHeight: '300px',
          overflowY: 'auto',
          padding: '8px 0',
          // Hide the scrollbar
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': {
            display: 'none',
          },
          // Ensure content is still scrollable
          msOverflowStyle: 'none',
        })}
      >
        {filteredSections.map(
          section =>
            !!section.items.length && (
              <Command.Group
                key={section.key}
                heading={section.heading}
                className={css({
                  padding: '0 8px',
                  '& [cmdk-group-heading]': {
                    padding: '8px 8px 4px',
                    fontSize: '0.8rem',
                    fontWeight: 500,
                    color: 'var(--color-pageTextSubdued)',
                    textTransform: 'uppercase',
                  },
                })}
              >
                {section.items.map(({ id, name, value, Icon, content }) => (
                  <Command.Item
                    key={id}
                    onSelect={() => section.onSelect({ id })}
                    value={value ?? name}
                    className={css({
                      padding: '8px 16px',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      borderRadius: '4px',
                      margin: '0',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      // Avoid showing mouse hover styles when using keyboard navigation
                      '[data-cmdk-list]:not([data-cmdk-list-nav-active]) &:hover':
                        {
                          backgroundColor:
                            'var(--color-menuItemBackgroundHover)',
                          color: 'var(--color-menuItemTextHover)',
                        },

                      "&[data-selected='true']": {
                        backgroundColor: 'var(--color-menuItemBackgroundHover)',
                        color: 'var(--color-menuItemTextHover)',
                      },
                    })}
                  >
                    <Icon width={16} height={16} />
                    {content || name}
                  </Command.Item>
                ))}
              </Command.Group>
            ),
        )}

        {!hasResults && (
          <Command.Empty
            className={css({
              padding: '16px',
              textAlign: 'center',
              fontSize: '0.9rem',
              color: 'var(--color-pageTextSubdued)',
            })}
          >
            <Trans>No results found</Trans>
          </Command.Empty>
        )}
      </Command.List>
    </Command.Dialog>
  );
}
