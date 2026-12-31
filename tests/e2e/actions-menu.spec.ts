import { createDatabaseExpense, expect, expenseInput, test } from './fixtures';

test.use({ viewport: { width: 390, height: 844 } });

// The page goes away together with an open sheet and dialog, and the next one must still take taps.
test('the app stays tappable after deleting a group from the actions menu', async ({
  page,
  scenario,
  db,
}) => {
  await page.goto(`/en/groups/${scenario.group.id}`);
  await page.getByRole('button', { name: 'Actions', exact: true }).click();
  await page.getByRole('button', { name: 'Group info', exact: true }).click();
  await page.getByRole('button', { name: 'Delete group', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page).toHaveURL(/\/groups$/);
  expect(await db.group.findUnique({ where: { id: scenario.group.id } })).toBeNull();
  await page.locator('.mobile-nav').getByRole('link', { name: 'Account' }).click();
  await expect(page).toHaveURL(/\/account$/);
});

test('the app stays tappable after deleting a friend from the actions menu', async ({
  page,
  scenario,
  db,
}) => {
  // Two expenses that cancel out: a friend with an open balance cannot be deleted.
  await createDatabaseExpense(db, expenseInput(scenario.owner.id, scenario.member.id));
  await createDatabaseExpense(db, expenseInput(scenario.member.id, scenario.owner.id));
  await page.goto(`/en/balances/${scenario.member.id}`);
  await page.getByRole('button', { name: 'Actions', exact: true }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page).toHaveURL(/\/balances$/);
  await page.locator('.mobile-nav').getByRole('link', { name: 'Account' }).click();
  await expect(page).toHaveURL(/\/account$/);
});
