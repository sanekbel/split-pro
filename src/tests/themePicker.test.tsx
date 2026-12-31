/** @jest-environment jsdom */

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ThemePicker } from '~/components/Account/ThemePicker';
import { renderWithProviders } from './helpers/render';

const mockSystemTheme = (dark: boolean) => {
  window.matchMedia = jest.fn().mockImplementation((query: string) => ({
    matches: dark,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  }));
};

beforeEach(() => {
  localStorage.clear();
  mockSystemTheme(false);
});

describe('ThemePicker', () => {
  it('starts on the dark theme', () => {
    renderWithProviders(<ThemePicker />);
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked();
    expect(document.documentElement).toHaveClass('dark');
  });

  it('applies and remembers the light theme', async () => {
    renderWithProviders(<ThemePicker />);
    await userEvent.click(screen.getByRole('radio', { name: 'Light' }));

    await waitFor(() => expect(document.documentElement).toHaveClass('light'));
    expect(document.documentElement).not.toHaveClass('dark');
    expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
    expect(localStorage.getItem('theme')).toBe('light');
  });

  it('follows the device when set to system', async () => {
    renderWithProviders(<ThemePicker />);
    await userEvent.click(screen.getByRole('radio', { name: 'System' }));

    await waitFor(() => expect(document.documentElement).toHaveClass('light'));
    expect(localStorage.getItem('theme')).toBe('system');
  });
});
