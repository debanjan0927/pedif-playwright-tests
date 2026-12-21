import { test, expect } from '@playwright/test';
import path from 'path';

const EXCEL_DIR = 'D:/dummy business partner';
const partnerExcel = path.join(EXCEL_DIR, 'Business_Partner_Import_XRechnung-v2.xlsx');

test.use({
  locale: 'en-US',
  viewport: { height: 600, width: 1280 },
});

test('bulk upload, delete, and add single business partner on In Review service', async ({ page }) => {
  // 1. Login
  await page.goto('https://testauth.supedio.com/sign-in?next=https://testpedif.supedio.com/', {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });
  await page.getByTestId('emailOrUsername').fill('qa-tester@supedio.com');
  await page.getByTestId('password').fill('Demo@123');
  await page.getByTestId('signInSubmit').click();

  // 2. Filter by "In Review" and wait for the filtered table to settle
  await page.getByRole('button', { name: /Filter/i }).click();
  await page.getByRole('button', { name: /In Review|In Überprüfung/i }).click();
  await expect(page).toHaveURL(/st_offset=0&st_f_service_status=in_review/);

  // Wait for the filtered row button to be visible, then click once and wait for navigation
  const firstServiceBtn = page.locator('td[title] button').first();
  await expect(firstServiceBtn).toBeVisible({ timeout: 15000 });
  await firstServiceBtn.click();

  // 3. Wait for service page to load, then navigate to Business Partners & Bulk Add
  await expect(page).toHaveURL(/\/services\/\d+/, { timeout: 15000 });
  await page.getByRole('button', { name: /Business Partners|Geschäftspartner/i }).click();
  await page.getByRole('button', { name: /Bulk Add|Massenhinzufügen/i }).click();

  // 4. Upload Excel template from D:/dummy business partner
  await page.getByRole('button', { name: /Choose File|Datei auswählen/i }).setInputFiles(partnerExcel);
  await page.getByRole('button', { name: /Start Upload|Upload starten/i }).click();

  // 5. Verify bulk-imported partner row appears, then select and delete AlpenTech
  const alpenTechRow = page.getByRole('row', { name: /AlpenTech/i });
  await expect(alpenTechRow).toBeVisible({ timeout: 15000 });
  await alpenTechRow.getByLabel('Select/Unselect row').check();

  await page.getByRole('button', { name: /Delete|Löschen/i }).click();
  await page.getByRole('dialog').getByRole('button', { name: /Delete|Löschen/i }).click();
  await expect(alpenTechRow).toBeHidden({ timeout: 15000 });

  // 6. Add a single business partner (filling all required & optional fields with randomized values)
  const randNum = Math.floor(1000 + Math.random() * 9000);
  const singlePartnerName = `QAT Partner ${randNum}`;
  const primaryId = `CUST-${randNum}`;
  const gln13Digits = `401234567${randNum}`; // 13 digits required
  const modal = page.getByRole('dialog');

  await page.getByRole('button', { name: /Add Business Partner|Geschäftspartner hinzufügen/i }).click();

  // Required fields (*)
  await modal.getByPlaceholder(/Bundeszentralamt|BZSt/i).fill(singlePartnerName);
  await modal.getByLabel(/Target Format|Zielformat/i).selectOption('xrechnung');
  await modal.getByPlaceholder(/Kundennummer|Customer/i).fill(primaryId);

  // Optional fields
  await modal.getByPlaceholder('993-00000-94').fill(`993-${randNum}0-94`);
  await modal.getByPlaceholder('4012345678901').fill(gln13Digits);
  await modal.getByLabel(/Delivery|Versandweg/i).selectOption({ label: 'Partner Email' });
  await modal.getByPlaceholder('DE123456789').fill(`DE12345${randNum}`);
  await modal.getByPlaceholder('m-mueller@company.com').fill('debanjan@deeplogicai.tech');

  // Submit the form
  await modal.getByRole('button', { name: /^(Add|Hinzufügen)$/i }).click();

  // 7. Verify the newly created single business partner appears in the table
  await expect(page.getByRole('row', { name: new RegExp(singlePartnerName, 'i') })).toBeVisible({ timeout: 15000 });
});