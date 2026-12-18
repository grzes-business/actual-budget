import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CommandBar, openCommandBar } from './CommandBar';

const setAppearance = vi.fn();
let appearance = 'auto';
const setLight = vi.fn();
const setDark = vi.fn();
const setLightJson = vi.fn();
const setDarkJson = vi.fn();
const saved = JSON.stringify([
  {
    id: 'mine',
    name: 'Mine',
    mode: 'dark',
    seeds: {},
    layout: {},
    cssContent: ':root { --color-pageBackground: #123456; }',
  },
]);

vi.mock('#hooks/useGlobalPref', () => ({
  useGlobalPref: (key: string) => {
    if (key === 'savedCustomThemes') return [saved, vi.fn()];
    if (key === 'installedCustomLightTheme') return [undefined, setLightJson];
    if (key === 'installedCustomDarkTheme') return [undefined, setDarkJson];
    return [undefined, vi.fn()];
  },
}));
vi.mock('#style', () => ({
  useTheme: () => [appearance, setAppearance],
  usePreferredLightTheme: () => ['light', setLight],
  usePreferredDarkTheme: () => ['dark', setDark],
}));
vi.mock('#hooks/useAccounts', () => ({ useAccounts: () => ({ data: [] }) }));
vi.mock('#hooks/useDashboardPages', () => ({
  useDashboardPages: () => ({ data: [] }),
}));
vi.mock('#hooks/useReports', () => ({ useReports: () => ({ data: [] }) }));
vi.mock('#hooks/useMetadataPref', () => ({
  useMetadataPref: () => ['Budget', vi.fn()],
}));
vi.mock('#hooks/useModalState', () => ({
  useModalState: () => ({ modalStack: [] }),
}));
vi.mock('#hooks/useNavigate', () => ({ useNavigate: () => vi.fn() }));
vi.mock('#hooks/useSidebarMenu', () => ({
  useSidebarMenu: () => ({ availableItems: [] }),
}));
vi.mock('#components/sidebar/useSidebarMenuItemDetails', () => ({
  useSidebarMenuItemDetails: () => ({}),
}));
vi.mock('./tour/TourProvider', () => ({
  useTour: () => ({ startTour: vi.fn() }),
}));
vi.mock('./spreadsheet/CellValue', () => ({
  CellValue: () => null,
  CellValueText: () => null,
}));

function previews() {
  return document.querySelectorAll('style[data-theme-preview]').length;
}

describe('CommandBar themes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    appearance = 'auto';
    vi.useRealTimers();
    Element.prototype.scrollIntoView = vi.fn();
  });

  async function open() {
    render(<CommandBar />);
    act(() => openCommandBar());
    await screen.findByRole('dialog');
  }

  it('lists built-in and saved themes with metadata', async () => {
    await open();
    for (const name of [
      'Light',
      'Dark',
      'Midnight',
      'Graphite',
      'Paper',
      'Mine',
    ]) {
      expect(screen.getAllByText(name).length).toBeGreaterThan(0);
    }
    expect(screen.getByText('light · in use')).toBeVisible();
    expect(screen.getByText('dark · in use')).toBeVisible();
    expect(screen.getByText('yours · dark')).toBeVisible();
    expect(screen.getByText('Switch to System')).toBeVisible();
  });

  it('previews highlighted theme, selects on Enter', async () => {
    const user = userEvent.setup();
    await open();
    await user.type(screen.getByRole('combobox'), 'Graphite');
    await vi.waitFor(() => expect(previews()).toBe(1));
    await user.keyboard('{Enter}');
    expect(setDark).toHaveBeenCalledWith('graphite');
    expect(setDarkJson).toHaveBeenCalledWith('null');
    expect(previews()).toBe(0);
  });

  it('normalizes legacy appearance when selecting into the active slot', async () => {
    appearance = 'midnight';
    const user = userEvent.setup();
    await open();
    await user.type(screen.getByRole('combobox'), 'Graphite');
    await user.keyboard('{Enter}');
    expect(setDark).toHaveBeenCalledWith('graphite');
    expect(setAppearance).toHaveBeenCalledWith('dark');
  });

  it('switches preview with arrows and clears on Escape', async () => {
    const user = userEvent.setup();
    await open();
    await user.type(screen.getByRole('combobox'), 'Midnight');
    await vi.waitFor(() => expect(previews()).toBe(1));
    const first = document.querySelector(
      'style[data-theme-preview]',
    )?.textContent;
    await user.clear(screen.getByRole('combobox'));
    await user.type(screen.getByRole('combobox'), 'Paper');
    await vi.waitFor(() =>
      expect(
        document.querySelector('style[data-theme-preview]')?.textContent,
      ).not.toBe(first),
    );
    await user.keyboard('{Escape}');
    expect(previews()).toBe(0);
    expect(setDark).not.toHaveBeenCalled();
    expect(setLight).not.toHaveBeenCalled();
  });

  it('appearance command sets the mode', async () => {
    const user = userEvent.setup();
    await open();
    await user.click(screen.getByText('Switch to Light'));
    expect(setAppearance).toHaveBeenCalledWith('light');
  });
});
