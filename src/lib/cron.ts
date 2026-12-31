import { CronExpressionParser } from 'cron-parser';

/** Calendar fields belong to the instance calendar, never to the browser offset. */
export const normalizeRecurrence = (expression: string): string => {
  const fields = expression.trim().replaceAll('$', 'L').split(/\s+/);
  if (5 !== fields.length) {
    throw new Error('Expected a five-field recurrence');
  }
  const normalized = `0 0 ${fields.slice(2).join(' ')}`;
  CronExpressionParser.parse(normalized, { tz: 'UTC' });
  return normalized;
};

export const cronToBackend = (expression: string) =>
  normalizeRecurrence(expression).replaceAll('L', '$');

export const cronFromBackend = (expression: string) => normalizeRecurrence(expression);
