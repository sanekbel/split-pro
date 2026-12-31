import { expect, test } from './fixtures';

test.use({ viewport: { width: 393, height: 852 } });

test('the bottom add button opens a new expense in the group on screen', async ({
  page,
  scenario,
}) => {
  await page.goto(`/en/groups/${scenario.group.id}`);
  await expect(page.getByText(scenario.group.name).first()).toBeVisible();
  await page.locator('.mobile-nav').getByRole('link', { name: 'Add', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/add\\?groupId=${scenario.group.id}$`));
  await expect(page.getByText(scenario.group.name).first()).toBeVisible();
  await expect(page.getByPlaceholder(/description/i)).toBeVisible();
});
