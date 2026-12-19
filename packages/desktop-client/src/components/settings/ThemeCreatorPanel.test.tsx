import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ThemeCreatorPanel } from './ThemeCreatorPanel';

vi.mock('#hooks/useGlobalPref', () => ({
  useGlobalPref: () => [undefined, vi.fn()],
}));

describe('ThemeCreatorPanel', () => {
  it('renders with the requested mode', () => {
    render(<ThemeCreatorPanel mode="dark" onClose={vi.fn()} />);
    expect(
      screen.getByRole('region', { name: 'Theme creator' }),
    ).toHaveAttribute('data-mode', 'dark');
  });

  it('keeps the draft when entering the compact dialog and can cancel there', () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <ThemeCreatorPanel mode="dark" onClose={onClose} />,
    );
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Night desk' },
    });

    rerender(<ThemeCreatorPanel mode="dark" isCompact onClose={onClose} />);

    const dialog = screen.getByRole('dialog', { name: 'Theme creator' });
    expect(within(dialog).getByLabelText('Name')).toHaveValue('Night desk');
    expect(
      within(dialog).getByRole('button', { name: 'Save theme' }),
    ).toBeEnabled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe('ThemeCreatorPanel seeds', () => {
  it('resets seeds when switching base', () => {
    render(<ThemeCreatorPanel mode="dark" onClose={vi.fn()} />);
    expect(screen.getByLabelText('Background')).toHaveValue('#14161b');
    fireEvent.click(screen.getByRole('button', { name: 'Light' }));
    expect(screen.getByLabelText('Background')).toHaveValue('#f4f2ee');
  });
});
