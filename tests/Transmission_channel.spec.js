import { test, expect } from '@playwright/test';

test.use({
  viewport: {
    height: 900,
    width: 1280
  }
});

test('test', async ({ page }) => {
  const randNum = Math.floor(1000 + Math.random() * 9000);
  const inboundName = `QAT_IN_${randNum}`;
  const outboundName = `QAT_OUT_${randNum}`;

  await page.goto('https://testauth.supedio.com/sign-in?next=https://testpedif.supedio.com/');
  await page.getByRole('textbox', { name: 'E-Mail' }).fill('qa-tester@supedio.com');
  await page.getByRole('textbox', { name: 'Passwort' }).fill('Demo@123');
  await page.getByRole('button', { name: 'Bei Ihrem Konto anmelden' }).click();

  await page.getByRole('button', { name: /Übertragungskanäle|Transmission Channels/i }).click();

  const createNewChannelBtn = page.locator('#createNewChannel');
  const dialog = page.getByRole('dialog');
  const channelNameInput = dialog.locator('#channel-name');
  const submitBtn = dialog.getByRole('button', { name: /Create Channel|Kanal erstellen/i });
  const searchInput = page.getByPlaceholder('Search');

  await expect(createNewChannelBtn).toBeVisible();

  // Inbound channel — retry dispatch until modal component finishes hydrating
  await expect(async () => {
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('open-create-channel', { detail: { channelType: 'inbound' } }));
    });
    await expect(dialog.getByText('Inbound', { exact: true })).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10000 });

  await channelNameInput.fill(inboundName);
  await dialog.getByRole('combobox').selectOption('email');
  await dialog.getByPlaceholder('invoices@company.com').fill(`inbound_${randNum}@deeplogicai.tech`);

  const inboundSavePromise = page.waitForResponse(
    resp => resp.url().includes('channel') && resp.request().method() === 'POST'
  );
  await submitBtn.click();
  await inboundSavePromise;
  await expect(dialog).toBeHidden();

  await page.reload();
  await expect(createNewChannelBtn).toBeVisible();
  await searchInput.pressSequentially(inboundName, { delay: 50 });
  await searchInput.press('Enter');
  await expect(page.getByText(inboundName)).toBeVisible({ timeout: 10000 });

  // Outbound channel — retry dispatch until modal component finishes hydrating
  await expect(async () => {
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('open-create-channel', { detail: { channelType: 'outbound' } }));
    });
    await expect(dialog.getByText('Outbound', { exact: true })).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10000 });

  await channelNameInput.fill(outboundName);
  await dialog.getByRole('combobox').selectOption('directly_to_recipient');
  await dialog.getByPlaceholder('invoices@company.com').fill(`outbound_${randNum}@deeplogicai.tech`);

  const outboundSavePromise = page.waitForResponse(
    resp => resp.url().includes('channel') && resp.request().method() === 'POST'
  );
  await submitBtn.click();
  await outboundSavePromise;
  await expect(dialog).toBeHidden();

  await page.reload();
  await expect(createNewChannelBtn).toBeVisible();
  await searchInput.pressSequentially(outboundName, { delay: 50 });
  await searchInput.press('Enter');
  await expect(page.getByText(outboundName)).toBeVisible({ timeout: 10000 });
});