import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ThemePicker } from './ThemePicker';

const setAppearance = vi.fn();
const setLight = vi.fn();
const setDark = vi.fn();
const setLightJson = vi.fn();
const setDarkJson = vi.fn();
let lightJson: string | undefined;
let darkJson: string | undefined;

vi.mock('#hooks/useGlobalPref', () => ({
  useGlobalPref: (key: string) =>
    key === 'installedCustomLightTheme'
      ? [lightJson, setLightJson]
      : [darkJson, setDarkJson],
}));
vi.mock('#style', () => ({
  useTheme: () => ['auto', setAppearance],
  usePreferredLightTheme: () => ['light', setLight],
  usePreferredDarkTheme: () => ['dark', setDark],
}));

const custom = JSON.stringify({
  id: 'test',
  name: 'Test theme',
  repo: 'owner/repo',
  cssContent: ':root { --color-pageBackground: #123456; }',
  baseTheme: 'dark',
});

describe('ThemePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    lightJson = undefined;
    darkJson = undefined;
  });

  it('switches appearance without changing slots', async () => {
    const user = userEvent.setup();
    render(<ThemePicker onInstall={vi.fn()} onNewTheme={vi.fn()} />);
    await user.click(
      screen.getByRole('button', { name: 'Dark', pressed: false }),
    );
    expect(setAppearance).toHaveBeenCalledWith('dark');
    expect(setLightJson).not.toHaveBeenCalled();
    expect(setDarkJson).not.toHaveBeenCalled();
  });

  it('sets a built-in slot and clears only that custom theme', async () => {
    darkJson = custom;
    const user = userEvent.setup();
    render(<ThemePicker onInstall={vi.fn()} onNewTheme={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Graphite (Dark)' }));
    expect(setDark).toHaveBeenCalledWith('graphite');
    expect(setDarkJson).toHaveBeenCalledWith('null');
    expect(setLightJson).not.toHaveBeenCalled();
  });

  it('filters built-in and installed themes and selects a custom slot', async () => {
    darkJson = custom;
    const user = userEvent.setup();
    render(<ThemePicker onInstall={vi.fn()} onNewTheme={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Yours 1' }));
    expect(
      screen.queryByRole('button', { name: 'Graphite (Dark)' }),
    ).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Test theme (Dark)' }));
    expect(setDarkJson).toHaveBeenCalledWith(custom);
    expect(setDark).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Light 2' }));
    expect(screen.getByRole('button', { name: 'Paper (Light)' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Dark (Dark)' })).toBeNull();
  });

  it('navigates cards with arrow keys', async () => {
    const user = userEvent.setup();
    render(<ThemePicker onInstall={vi.fn()} onNewTheme={vi.fn()} />);
    const light = screen.getByRole('button', { name: 'Light (Light)' });
    light.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: 'Dark (Dark)' })).toHaveFocus();
  });

  it('debounces previews and removes them on leave and unmount', () => {
    vi.useFakeTimers();
    const { unmount } = render(
      <ThemePicker onInstall={vi.fn()} onNewTheme={vi.fn()} />,
    );
    const card = screen.getByRole('button', { name: 'Graphite (Dark)' });
    fireEvent.mouseEnter(card);
    expect(document.querySelector('[data-theme-preview]')).toBeNull();
    act(() => {
      vi.advanceTimersByTime(120);
    });
    expect(document.querySelector('[data-theme-preview]')).not.toBeNull();
    fireEvent.mouseLeave(card);
    expect(document.querySelector('[data-theme-preview]')).toBeNull();
    fireEvent.mouseEnter(card);
    unmount();
    act(() => {
      vi.runAllTimers();
    });
    expect(document.querySelector('[data-theme-preview]')).toBeNull();
    vi.useRealTimers();
  });

  it('opens the creator entry point with the active mode', async () => {
    const user = userEvent.setup();
    const onNewTheme = vi.fn();
    render(<ThemePicker onInstall={vi.fn()} onNewTheme={onNewTheme} />);
    await user.click(screen.getByRole('button', { name: '+ New theme' }));
    expect(onNewTheme).toHaveBeenCalledWith('light');
  });
});
