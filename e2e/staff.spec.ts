import { expect, test } from '@playwright/test';
import { OWNER, OWNER_ONLY_STORE, banner, signIn } from './helpers';

// KAN-169 (IAM-F6.2, F6.3): vendor staff list and the shared add / edit form, as the owner,
// against the mock /vendor/v1 backend (AUTH_MODE=mock).

/** A fresh 10-digit mobile per run (the mock keeps numbers unique across all vendor logins). */
const freshMobile = () => `7${String(Date.now()).slice(-9)}`;

test('owner sees the staff list, owner row locked, filters in the URL', async ({ page }) => {
  await signIn(page, OWNER, undefined, '/login?next=%2Fstaff');
  await expect(page).toHaveURL(/\/staff$/);
  const table = page.getByRole('table', { name: 'Staff' });
  await expect(table.getByRole('row').nth(1)).toContainText('Ramesh Sharma');
  await expect(table.getByRole('button', { name: 'Actions for Ramesh Sharma' })).toHaveCount(0);

  await page.getByPlaceholder('Search name or mobile').fill('pooja');
  await expect(page).toHaveURL(/q=pooja/);
  await expect(table.getByRole('row')).toHaveCount(2);
  await expect(table).toContainText('Pooja Naik');

  await page.goto('/staff?q=nobody-here');
  await expect(page.getByText('No staff match these filters')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page).toHaveURL(/\/staff$/);
});

test('owner adds a packer: validation, duplicate mobile, invite sent', async ({ page }) => {
  await signIn(page, OWNER);
  await page.goto('/staff');
  await page.getByRole('link', { name: 'Add staff' }).click();
  await expect(page).toHaveURL(/\/staff\/new$/);

  await page.getByRole('button', { name: 'Add and send invite' }).click();
  await expect(page.getByText('Enter the full name')).toBeVisible();
  await expect(page.getByText('Enter a 10-digit mobile number starting 6-9')).toBeVisible();
  await expect(page.getByText('Pick a role')).toBeVisible();

  await page.getByLabel('Full name').fill('Kiran Patil');
  await page.getByLabel('Mobile').fill('9731045520'); // Vikas already has this login
  await page.getByRole('radio', { name: /^Packer/ }).check();
  await page.getByRole('button', { name: 'Add and send invite' }).click();
  await expect(banner(page).first()).toContainText(
    'This mobile number is already used by another staff login'
  );
  await expect(
    page.getByText('Already used by another staff login', { exact: true })
  ).toBeVisible();

  const mobile = freshMobile();
  await page.getByLabel('Mobile').fill(mobile);
  await page.getByRole('button', { name: 'Add and send invite' }).click();
  await expect(page).toHaveURL(/\/staff$/);
  await expect(
    page.getByText(`Invite sent to +91 ${mobile.slice(0, 5)} ${mobile.slice(5)}`)
  ).toBeVisible();
  const row = page.getByRole('row', { name: /Kiran Patil/ }).first();
  await expect(row).toContainText('Invited');
});

test('owner edits a staff member and deactivates / reactivates with a reason', async ({ page }) => {
  await signIn(page, OWNER);
  // Add someone to change, so other tests' rows stay as seeded.
  const mobile = freshMobile();
  await page.goto('/staff/new');
  await page.getByLabel('Full name').fill('Meena Joshi');
  await page.getByLabel('Mobile').fill(mobile);
  await page.getByRole('radio', { name: /^Packer/ }).check();
  await page.getByRole('button', { name: 'Add and send invite' }).click();
  await expect(page).toHaveURL(/\/staff$/);

  await page.goto(`/staff?q=${mobile}`);
  await page.getByRole('button', { name: 'Actions for Meena Joshi' }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await expect(page).toHaveURL(/\/staff\/[^/]+\/edit$/);
  const save = page.getByRole('button', { name: 'Save changes' });
  await expect(save).toBeDisabled();
  await page.getByRole('radio', { name: /^Manager/ }).check();
  await expect(save).toBeEnabled();
  await save.click();
  await expect(page).toHaveURL(/\/staff$/);
  await expect(page.getByText('Changes saved')).toBeVisible();

  await page.goto(`/staff?q=${mobile}`);
  await expect(page.getByRole('row', { name: /Meena Joshi/ })).toContainText('Manager');
  await page.getByRole('button', { name: 'Actions for Meena Joshi' }).click();
  await page.getByRole('menuitem', { name: 'Deactivate' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Deactivate' }).click();
  await expect(dialog.getByText('Write a short reason')).toBeVisible();
  await dialog.getByLabel('Reason').fill('Moved to another store');
  await dialog.getByRole('button', { name: 'Deactivate' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('row', { name: /Meena Joshi/ })).toContainText('Inactive');

  await page.getByRole('button', { name: 'Actions for Meena Joshi' }).click();
  await page.getByRole('menuitem', { name: 'Reactivate' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Reactivate' }).click();
  await expect(page.getByRole('row', { name: /Meena Joshi/ })).toContainText('Invited');
});

test('cancel with unsaved changes asks before leaving', async ({ page }) => {
  await signIn(page, OWNER);
  await page.goto('/staff/new');
  await page.getByLabel('Full name').fill('Half typed');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('dialog', { name: 'Discard changes?' })).toBeVisible();
  await page.getByRole('button', { name: 'Discard' }).click();
  await expect(page).toHaveURL(/\/staff$/);
});

test('a store with only its owner shows the empty state', async ({ page }) => {
  await signIn(page, OWNER_ONLY_STORE);
  await page.goto('/staff');
  await expect(page.getByText('Only you so far')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Add your first staff member' })).toHaveAttribute(
    'href',
    '/staff/new'
  );
});

test('load error shows the request id and Retry; another store id is not found', async ({
  page
}) => {
  await signIn(page, OWNER);
  let fail = true;
  await page.route('**/api/backend/vendor/v1/access/staff?*', (route) =>
    fail
      ? route.fulfill({
          status: 503,
          contentType: 'application/problem+json',
          json: { status: 503, code: 'HTTP_503', detail: 'Down', request_id: 'req_7c3e11a9' }
        })
      : route.continue()
  );
  await page.goto('/staff');
  await expect(page.getByText("Couldn't load staff. Request id req_7c3e11a9.")).toBeVisible({
    timeout: 15_000
  });
  fail = false;
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByRole('table', { name: 'Staff' })).toContainText('Ramesh Sharma');

  // vu_7 is Fresh Mart's owner: another vendor, so the backend answers 404.
  await page.goto('/staff/vu_7/edit');
  await expect(page.getByText('Staff member not found.')).toBeVisible();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 760 } });

  test('staff list shows name, role and mobile in one column; menu has Staff', async ({ page }) => {
    await signIn(page, OWNER);
    await page.goto('/staff');
    const table = page.getByRole('table', { name: 'Staff' });
    await expect(table.getByRole('columnheader', { name: 'Mobile' })).toBeHidden();
    await expect(table).toContainText('Packer · 97310 45520');
    await page.getByRole('button', { name: 'Open menu' }).click();
    await expect(page.getByRole('dialog').getByRole('link', { name: 'Staff' })).toBeVisible();
  });
});
