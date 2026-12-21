import { test, expect } from '@playwright/test';

test.use({
  viewport: {
    height: 600,
    width: 1280
  },
  launchOptions: {
    slowMo: 250
  }
});

const setupVisuals = async (page) => {
  await page.addInitScript(() => {
    window.addEventListener('DOMContentLoaded', () => {
      // Floating action label
      const banner = document.createElement('div');
      banner.id = 'pw-action-banner';
      Object.assign(banner.style, {
        position: 'fixed',
        bottom: '16px',
        left: '16px',
        zIndex: '999999',
        background: 'rgba(0, 0, 0, 0.85)',
        color: '#fff',
        padding: '8px 14px',
        borderRadius: '8px',
        fontSize: '14px',
        fontFamily: 'sans-serif',
        pointerEvents: 'none',
        boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
        transition: 'opacity 0.2s',
      });
      banner.textContent = 'Starting test...';
      document.body.appendChild(banner);

      // Click ripple indicator
      document.addEventListener('click', (e) => {
        const dot = document.createElement('div');
        Object.assign(dot.style, {
          position: 'fixed',
          left: `${e.clientX - 15}px`,
          top: `${e.clientY - 15}px`,
          width: '30px',
          height: '30px',
          borderRadius: '50%',
          border: '3px solid #ff3b30',
          background: 'rgba(255, 59, 48, 0.2)',
          zIndex: '999998',
          pointerEvents: 'none',
          transform: 'scale(0.8)',
          transition: 'all 0.35s ease-out',
        });
        document.body.appendChild(dot);
        requestAnimationFrame(() => {
          dot.style.transform = 'scale(1.6)';
          dot.style.opacity = '0';
        });
        setTimeout(() => dot.remove(), 400);
      }, true);
    });
  });
};

const showAction = async (page, text) => {
  await page.evaluate((msg) => {
    const el = document.getElementById('pw-action-banner');
    if (el) el.textContent = msg;
  }, text);
};

test('Transmission Channels UI: Complete Flow', async ({ page }) => {
  test.setTimeout(300000);
  await setupVisuals(page);

  await page.goto('https://testauth.supedio.com/sign-in?next=https://testpedif.supedio.com/');
  await showAction(page, 'Signing in...');
  await page.getByRole('textbox', { name: 'E-Mail' }).fill('qa-tester@supedio.com');
  await page.getByRole('textbox', { name: 'Passwort' }).fill('Demo@123');
  await page.getByRole('button', { name: 'Bei Ihrem Konto anmelden' }).click();

  await showAction(page, 'Navigating to Transmission Channels...');
  await page.getByRole('button', { name: /Übertragungskanäle|Transmission Channels/i }).click();
  await expect(page.getByRole('button', { name: 'Inbound', exact: true })).toBeVisible({ timeout: 15000 });

  const filterBtn = page.getByRole('button', { name: /^Filter(\s*\d*)?$/i });
  const clearAllBtn = page.getByRole('button', { name: /Alle Filter löschen|Clear all filters/i });
  const searchBox = page.getByRole('searchbox', { name: /Search|Suchen/i });

  // Helper: safely opens popover if closed
  const openFilterIfClosed = async (targetLocator) => {
    await page.waitForLoadState('networkidle');
    if (!(await targetLocator.isVisible())) {
      await filterBtn.click();
    }
    await expect(targetLocator).toBeVisible({ timeout: 10000 });
  };

  // Helper: handles inert / aria-busy / detached filter buttons
  const clickFilter = async (targetLocator) => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        await openFilterIfClosed(targetLocator);
        await page.waitForTimeout(300);
        await targetLocator.click({ timeout: 10000 });
        await page.waitForLoadState('networkidle');
        return;
      } catch {
        await page.waitForTimeout(800);
      }
    }
    await openFilterIfClosed(targetLocator);
    await targetLocator.click({ force: true, timeout: 10000 });
  };

  // Helper: page size selector with retry for dropdown re-renders
  const selectPageSize = async (size) => {
    await showAction(page, `Changing page size to ${size}`);
    const showBtn = page.getByRole('button', { name: /Show|Anzeigen/i });
    const option = page.getByRole('option', { name: size, exact: true });

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        await page.waitForLoadState('networkidle');
        await showBtn.scrollIntoViewIfNeeded();
        await showBtn.click();
        await expect(option).toBeVisible({ timeout: 5000 });
        await page.waitForTimeout(200);
        await option.click({ timeout: 5000 });
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(300);
        return;
      } catch {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(400);
      }
    }
    await showBtn.scrollIntoViewIfNeeded();
    await showBtn.click();
    await expect(option).toBeVisible({ timeout: 5000 });
    await option.click({ force: true, timeout: 5000 });
  };

  const closeDialog = async () => {
    await page.waitForTimeout(500);
    await page.getByRole('dialog').getByRole('button').filter({ hasText: /^$/ }).first().click();
    await page.waitForTimeout(300);
  };

  // 1. Page Size: 20 -> 30 -> 10
  await selectPageSize('20');
  await selectPageSize('30');
  await selectPageSize('10');

  // 2. Pagination
  const nextBtn = page.getByRole('button', { name: /Next page|Nächste Seite/i });
  const prevBtn = page.getByRole('button', { name: /Previous page|Vorherige Seite/i });

  await showAction(page, 'Paginating forward & backward...');
  if (await nextBtn.isEnabled()) {
    await nextBtn.click();
    await page.waitForTimeout(400);
  }
  if (await prevBtn.isEnabled()) {
    await prevBtn.click();
    await page.waitForTimeout(400);
  }

  // 3. Filters: email -> clear -> directly_to_recipient + Outbound -> clear
  await showAction(page, 'Filtering by email -> Clearing filters');
  await clickFilter(page.getByRole('button', { name: 'email', exact: true }));
  await clearAllBtn.click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);

  await showAction(page, 'Filtering by directly_to_recipient -> Switching tabs');
  await clickFilter(page.getByRole('button', { name: 'directly_to_recipient' }));
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Outbound', exact: true }).click();
  await page.waitForTimeout(400);
  await clearAllBtn.click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(400);

  await page.getByRole('button', { name: 'Inbound', exact: true }).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Alle', exact: true }).click();
  await page.waitForTimeout(300);

  // 4. Search & Empty Search
  await showAction(page, 'Searching "QAT_CHANNEL"');
  await searchBox.fill('QAT_CHANNEL');
  await page.waitForTimeout(600);

  await showAction(page, 'Testing empty search ("zzzzzzz")');
  await searchBox.fill('zzzzzzz');
  await page.waitForTimeout(600);

  await showAction(page, 'Clearing search');
  await searchBox.fill('');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);

  // 5. Open QAT_CHANNEL modal & close
  await showAction(page, 'Opening QAT_CHANNEL details');
  await page.getByRole('button', { name: 'QAT_CHANNEL', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 10000 });
  await closeDialog();

  // 6. Column Sorting (Asc & Desc)
  await showAction(page, 'Testing column sorting (Asc & Desc)');
  const headers = [
    page.getByText('Channel Name', { exact: true }),
    page.getByText('Channel ID'),
    page.getByText('Transport', { exact: true })
  ];

  for (const header of headers) {
    await header.click();
    await page.waitForTimeout(250);
    await header.click();
    await page.waitForTimeout(250);
  }

  // 7. Create Channel modals (Inbound & Outbound)
  await showAction(page, 'Testing Create Channel modal: Inbound');
  await page.getByRole('button', { name: 'Create a new channel' }).click();
  await page.getByRole('button', { name: /Eingehender Kanal/i }).click();
  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 10000 });
  await closeDialog();

  await showAction(page, 'Testing Create Channel modal: Outbound');
  await page.getByRole('button', { name: 'Create a new channel' }).click();
  await page.getByRole('button', { name: /Ausgehender Kanal/i }).click();
  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 10000 });
  await closeDialog();

  await showAction(page, 'Test completed');
});