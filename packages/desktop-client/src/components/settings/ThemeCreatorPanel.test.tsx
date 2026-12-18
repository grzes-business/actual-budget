import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ThemeCreatorPanel } from './ThemeCreatorPanel';

describe('ThemeCreatorPanel', () => {
  it('renders with the requested mode', () => {
    render(<ThemeCreatorPanel mode="dark" onClose={vi.fn()} />);
    expect(
      screen.getByRole('region', { name: 'Theme creator' }),
    ).toHaveAttribute('data-mode', 'dark');
  });
});
