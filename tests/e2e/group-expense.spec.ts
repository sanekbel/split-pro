import { createDatabaseExpense, expect, expenseInput, test } from './fixtures';

test('creates a group through the UI', async ({ page, uniqueName, scenario, db }) => {
  await page.goto('/en/groups');
  await page.getByRole('button', { name: 'Create a group', exact: true }).click();
  await page.getByPlaceholder(/group name/i).fill(`${uniqueName} created`);
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(page).toHaveURL(/\/groups\/\d+$/);
  await expect(page.getByText(`${uniqueName} created`, { exact: true })).toBeVisible();
  expect(
    await db.group.findFirst({
      where: { userId: scenario.owner.id, name: `${uniqueName} created` },
    }),
  ).toMatchObject({ userId: scenario.owner.id });
});

test('shows the create group icon at its intended size', async ({ page }) => {
  await page.goto('/en/groups');
  const icon = page.getByRole('button', { name: 'Create a group', exact: true }).locator('svg');
  // Without an explicit size the icon collapses to 0x0 in Safari and stretches in Chromium.
  await expect(icon).toHaveCSS('width', '16px');
  await expect(icon).toHaveCSS('height', '16px');
});

test('the tab bar "+" starts an expense in the open group', async ({ page, scenario }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/en/groups/${scenario.group.id}`);
  await page.getByRole('link', { name: 'Add expense', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/add\\?groupId=${scenario.group.id}$`));
  await expect(page.getByText(scenario.group.name, { exact: true })).toBeVisible();
});

test('records a two-member expense with exact persisted shares and debt', async ({
  page,
  scenario,
  uniqueName,
  db,
}) => {
  await page.goto(`/en/add?groupId=${scenario.group.id}`);
  await page.getByPlaceholder(/description/i).fill(`${uniqueName} expense`);
  await page.getByRole('textbox', { name: /enter amount/i }).fill('12.34');
  await page
    .getByRole('button', { name: /^save$/i })
    .last()
    .click();
  await expect(page).toHaveURL(/\/groups\/\d+\/expenses\//);
  await expect(page.getByText(`${uniqueName} expense`, { exact: true })).toBeVisible();
  await expect(page.getByText(/^You owe \$6\.17 and get back \$6\.17$/)).toBeVisible();
  await expect(page.getByText(/^E2E Member owes \$6\.17$/)).toBeVisible();
  const expense = await db.expense.findFirstOrThrow({
    where: { groupId: scenario.group.id },
    include: { expenseParticipants: true },
  });
  expect(expense.amount).toBe(1234n);
  expect(expense.expenseParticipants).toHaveLength(2);
  expect(expense.expenseParticipants).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ userId: scenario.owner.id, amount: 617n }),
      expect.objectContaining({ userId: scenario.member.id, amount: -617n }),
    ]),
  );
  expect(
    await db.balanceView.findFirst({
      where: { groupId: scenario.group.id, userId: scenario.owner.id },
    }),
  ).toMatchObject({ amount: 617n, currency: 'USD' });
});

for (const [device, viewport] of [
  ['phone', { width: 390, height: 844 }],
  ['desktop', { width: 1280, height: 800 }],
] as const) {
  test(`deletes an expense from the actions menu on a ${device}`, async ({
    page,
    scenario,
    db,
  }) => {
    const { id } = await createDatabaseExpense(
      db,
      expenseInput(scenario.owner.id, scenario.member.id, { groupId: scenario.group.id }),
    );
    await page.setViewportSize(viewport);
    await page.goto(`/en/groups/${scenario.group.id}`);
    await page.locator(`a[href*="/expenses/${id}"]`).click();
    await expect(page).toHaveURL(new RegExp(`/expenses/${id}$`));
    await page.getByRole('button', { name: 'Actions', exact: true }).click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`/groups/${scenario.group.id}$`));
    expect((await db.expense.findUniqueOrThrow({ where: { id } })).deletedAt).not.toBeNull();
    // The closed layers must not leave the page unclickable.
    await page.getByRole('button', { name: 'Actions', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Group info', exact: true })).toBeVisible();
  });
}
