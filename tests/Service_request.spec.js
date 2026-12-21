import { test, expect } from '@playwright/test';

test.use({
  viewport: {
    height: 900,
    width: 1280
  }
});

test('test', async ({ page }) => {
  const randNum = Math.floor(1000 + Math.random() * 9000);
  const subject = `QAT Test Request ${randNum} - Inbound Channel Configuration Assistance`;
  const message = 'Hello Support Team, this is an automated QA test enquiry to verify service request ticket creation and tracking in the Support Center. Please disregard or close this ticket. Thank you.';

  await page.goto('https://testauth.supedio.com/sign-in?next=https://testpedif.supedio.com/');
  await page.getByRole('textbox', { name: 'E-Mail' }).fill('qa-tester@supedio.com');
  await page.getByRole('textbox', { name: 'Passwort' }).fill('Demo@123');
  await page.getByRole('button', { name: 'Bei Ihrem Konto anmelden' }).click();

  await page.getByRole('button', { name: /Serviceanfrage erstellen|Create a service request/i }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();

  const subjectInput = dialog.getByRole('textbox', { name: /Betreff|Subject/i });
  const messageInput = dialog.getByRole('textbox', { name: /Nachricht|Message/i });
  const submitBtn = dialog.getByRole('button', { name: /Absenden|Submit/i });

  await subjectInput.fill(subject);
  await messageInput.fill(message);
  await expect(submitBtn).toBeEnabled();

  const responsePromise = page.waitForResponse(
    (res) => res.request().method() === 'POST' && res.status() < 400,
    { timeout: 15000 }
  );

  await submitBtn.click();
  await responsePromise;

  await expect(dialog).toBeHidden({ timeout: 15000 });

  await page.getByRole('button', { name: 'Support Center' }).click();

  const ticketLink = page.getByRole('link', { name: subject });
  await expect(ticketLink).toBeVisible({ timeout: 15000 });
  await ticketLink.click();
  await expect(page.getByText(subject)).toBeVisible();
});