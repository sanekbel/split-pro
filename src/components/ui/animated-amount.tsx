import React, { useEffect, useRef, useState } from 'react';

const DURATION_MS = 600;
const STEPS = 1000;

const prefersReducedMotion = () =>
  !('matchMedia' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Counts from the previous amount to the new one when a balance changes. The first render shows
 * the amount as is. Give it a `key` per currency: minor units of two currencies do not compare.
 */
export const AnimatedAmount: React.FC<{
  amount: bigint;
  format: (amount: bigint) => string;
}> = ({ amount, format }) => {
  const [shown, setShown] = useState(amount);
  const shownRef = useRef(amount);

  useEffect(() => {
    const from = shownRef.current;
    if (from === amount) {
      return;
    }

    const duration = prefersReducedMotion() ? 0 : DURATION_MS;
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const progress = 0 === duration ? 1 : Math.min(1, Math.max(0, now - start) / duration);
      const eased = BigInt(Math.round((1 - (1 - progress) ** 3) * STEPS));
      const next = 1 === progress ? amount : from + ((amount - from) * eased) / BigInt(STEPS);
      shownRef.current = next;
      setShown(next);
      if (1 > progress) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [amount]);

  return <>{format(shown)}</>;
};
