/** @jest-environment jsdom */

import { act, render, screen } from '@testing-library/react';
import React from 'react';

import { AnimatedAmount } from '~/components/ui/animated-amount';

const format = (amount: bigint) => `${amount}`;

const setReducedMotion = (matches: boolean) => {
  jest.spyOn(window, 'matchMedia').mockImplementation(() => ({ matches }) as MediaQueryList);
};

describe('AnimatedAmount', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('shows the first amount at once and counts to the next one', () => {
    setReducedMotion(false);
    const { rerender } = render(<AnimatedAmount amount={1000n} format={format} />);
    expect(screen.getByText('1000')).toBeInTheDocument();

    rerender(<AnimatedAmount amount={-500n} format={format} />);
    act(() => {
      jest.advanceTimersByTime(100);
    });
    const midway = Number(document.body.textContent);
    expect(midway).toBeLessThan(1000);
    expect(midway).toBeGreaterThan(-500);

    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(screen.getByText('-500')).toBeInTheDocument();
  });

  it('jumps to the new amount when motion is reduced', () => {
    setReducedMotion(true);
    const { rerender } = render(<AnimatedAmount amount={1000n} format={format} />);
    rerender(<AnimatedAmount amount={2000n} format={format} />);
    act(() => {
      jest.advanceTimersByTime(20);
    });
    expect(screen.getByText('2000')).toBeInTheDocument();
  });
});
