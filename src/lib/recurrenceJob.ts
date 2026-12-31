/**
 * Extracts the template expense ID from a pg_cron job command.
 * The command format is: SELECT duplicate_expense_with_participants('UUID'::UUID);
 */
export const extractTemplateExpenseId = (command: string): string | null => {
  const match = /duplicate_expense_with_participants\('([0-9a-f-]{36})'::UUID\)/i.exec(command);
  return match?.[1] ?? null;
};
