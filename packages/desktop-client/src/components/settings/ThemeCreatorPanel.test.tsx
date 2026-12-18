import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('#hooks/useGlobalPref', () => ({
  useGlobalPref: () => [undefined, vi.fn()],
}));

import { ThemeCreatorPanel } from './ThemeCreatorPanel';

describe('ThemeCreatorPanel', () => {
  it('renders with the requested mode', () => {
    render(<ThemeCreatorPanel mode="dark" onClose={vi.fn()} />);
    expect(
      screen.getByRole('region', { name: 'Theme creator' }),
    ).toHaveAttribute('data-mode', 'dark');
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
