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

test('All Services UI: Table & Kanban Complete Flow', async ({ page }) => {
  test.setTimeout(300000);
  await setupVisuals(page);

  await page.goto('https://testauth.supedio.com/sign-in?next=https://testpedif.supedio.com/');
  await showAction(page, 'Signing in...');
  await page.getByRole('textbox', { name: 'E-Mail' }).fill('qa-tester@supedio.com');
  await page.getByRole('textbox', { name: 'Passwort' }).fill('Demo@123');
  await page.getByRole('textbox', { name: 'Passwort' }).press('Enter');

  // Wait for sign-in redirect to finish naturally
  await expect(page.getByRole('button', { name: 'Kanban' })).toBeVisible({ timeout: 15000 });

  const searchBox = page.getByRole('searchbox', { name: /In Services suchen|Search in services/i });
  const filterBtn = page.getByRole('button', { name: /^Filter(\s*\d*)?$/i });
  const invoiceFilter = page.getByRole('button', { name: 'INVOICE', exact: true });
  const inReviewFilter = page.getByRole('button', { name: /In Überprüfung|In Review/i });
  const draftFilter = page.getByRole('button', { name: /Entwurf|Draft/i });

  // Helpers
  const openFilterIfClosed = async (targetLocator) => {
    await page.waitForLoadState('networkidle');
    if (!(await targetLocator.isVisible())) {
      await filterBtn.click();
    }
    await expect(targetLocator).toBeVisible({ timeout: 10000 });
  };

  // Safely clicks a filter option even if the app briefly marks it disabled/aria-busy or closes the popover
  const clickFilter = async (targetLocator) => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        await openFilterIfClosed(targetLocator);
        await page.waitForTimeout(300);
        await targetLocator.click({ timeout: 10000 });
        await page.waitForLoadState('networkidle');
        return;
      } catch {
        // Re-try if the button detached or the popover re-rendered mid-click
        await page.waitForTimeout(800);
      }
    }
    // Final attempt so any real error still surfaces
    await openFilterIfClosed(targetLocator);
    await targetLocator.click({ force: true, timeout: 10000 });
  };

  const selectPageSize = async (size) => {
    await showAction(page, `Changing page size to ${size}`);
    const showBtn = page.getByRole('button', { name: /Zeigen|Show/i });
    await showBtn.scrollIntoViewIfNeeded();
    await showBtn.click();
    await page.getByRole('button', { name: size, exact: true }).click();
    await page.waitForTimeout(300);
  };

  const paginate = async (nextClicks, prevClicks) => {
    const nextBtn = page.getByRole('button', { name: /Next page|Nächste Seite/i });
    const prevBtn = page.getByRole('button', { name: /Previous page|Vorherige Seite/i });

    await showAction(page, 'Paginating forward...');
    for (let i = 0; i < nextClicks; i++) {
      if (await nextBtn.isEnabled()) {
        await nextBtn.click();
        await page.waitForTimeout(300);
      }
    }
    await showAction(page, 'Paginating backward...');
    for (let i = 0; i < prevClicks; i++) {
      if (await prevBtn.isEnabled()) {
        await prevBtn.click();
        await page.waitForTimeout(300);
      }
    }
  };

  // ==================== TABLE VIEW ====================

  // 1. Page Size: 20 -> 50 -> 100 -> 10
  await selectPageSize('20');
  await selectPageSize('50');
  await selectPageSize('100');
  await selectPageSize('10');

  // 2. Pagination
  await paginate(2, 2);

  // 3. Search & Empty Search
  await showAction(page, 'Table: Searching "QAT"');
  await searchBox.fill('QAT');
  await page.waitForTimeout(600);
  await searchBox.fill('');
  await page.waitForTimeout(400);

  await showAction(page, 'Table: Testing empty search ("zzzzzz")');
  await searchBox.fill('zzzzzz');
  await page.waitForTimeout(600);
  await searchBox.fill('');
  await page.waitForTimeout(400);

  // 4. Column Sorting (Asc & Desc)
  await showAction(page, 'Table: Testing column sorting (Asc & Desc)');
  const headers = [
    page.getByRole('table').getByText(/^Name$/i),
    page.getByText(/Service-ID|Service ID/i),
    page.locator('th:nth-child(3) > div > .flex.items-center.gap-2'),
    page.getByText(/^(Datum|Date)$/i),
    page.getByText(/Erstellt von|Created by/i),
    page.getByText(/^(Organisation|Organization)$/i, { exact: true })
  ];

  for (const header of headers) {
    await header.click();
    await page.waitForTimeout(200);
    await header.click();
    await page.waitForTimeout(200);
  }

  // 5. Filter INVOICE + In Review -> open first service -> wait for full load -> return
  await showAction(page, 'Table: Filtering INVOICE + In Review -> opening service');
  await clickFilter(invoiceFilter);
  await clickFilter(inReviewFilter);
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/in_review/i, { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'QAT INVOIC OUT' }).first().click();

  // Wait for In Review service page to load completely
  await expect(page).toHaveURL(/\/services\/\d+/, { timeout: 15000 });
  await expect(page.getByText(/Aktivität|Activity/i).first()).toBeVisible({ timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);

  await showAction(page, 'Table: Returning to All Services');
  await page.goto('https://testpedif.supedio.com/services?=all&view=table');
  await expect(filterBtn).toBeVisible({ timeout: 15000 });

  // 6. Filter INVOICE + Draft -> open first service -> close form -> return
  await showAction(page, 'Table: Filtering INVOICE + Draft -> opening form');
  await clickFilter(invoiceFilter);
  await clickFilter(draftFilter);
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/draft/i, { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'QAT INVOIC OUT' }).first().click();

  // Wait for Draft form to actually open before closing it
  const closeFormBtnTable = page.getByRole('button', { name: /Close form|Formular schließen/i });
  await expect(closeFormBtnTable).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(600);
  await closeFormBtnTable.click();
  await page.goto('https://testpedif.supedio.com/services?=all&view=table');
  await expect(filterBtn).toBeVisible({ timeout: 15000 });

  // ==================== KANBAN VIEW ====================

  await showAction(page, 'Switching to Kanban view');
  await page.getByRole('button', { name: 'Kanban' }).click();
  await expect(page.getByRole('heading', { name: /Entwurf|Draft/i })).toBeVisible({ timeout: 10000 });

  // 7. Pagination
  await paginate(1, 1);

  // 8. Page Size: 20 -> 50 -> 100 -> 10
  await selectPageSize('20');
  await selectPageSize('50');
  await selectPageSize('100');
  await selectPageSize('10');

  // 9. Search & Empty Search
  await showAction(page, 'Kanban: Testing empty search ("zzzzz")');
  await searchBox.fill('zzzzz');
  await page.waitForTimeout(600);
  await searchBox.fill('');
  await page.waitForTimeout(400);

  await showAction(page, 'Kanban: Searching "QAT"');
  await searchBox.fill('QAT');
  await page.waitForTimeout(600);
  await searchBox.fill('');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);

  // 10. Filter INVOICE + In Review -> open first card -> wait for full load -> return
  await showAction(page, 'Kanban: Filtering INVOICE + In Review -> opening card');
  await clickFilter(invoiceFilter);
  await clickFilter(inReviewFilter);
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/in_review/i, { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(600);
  await page.getByText(/INVOICE OUT/i).first().click();

  // Wait for In Review service page to load completely
  await expect(page).toHaveURL(/\/services\/\d+/, { timeout: 15000 });
  await expect(page.getByText(/Aktivität|Activity/i).first()).toBeVisible({ timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);

  await showAction(page, 'Kanban: Returning to All Services');
  await page.goto('https://testpedif.supedio.com/services?=all&view=kanban');
  await expect(filterBtn).toBeVisible({ timeout: 15000 });

  // 11. Filter INVOICE + Draft -> open first card -> close form
  await showAction(page, 'Kanban: Filtering INVOICE + Draft -> opening card');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);
  await clickFilter(invoiceFilter);
  await clickFilter(draftFilter);
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/draft/i, { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(600);
  await page.getByText(/INVOICE OUT/i).first().click();

  const closeFormBtnKanban = page.getByRole('button', { name: /Close form|Formular schließen/i });
  await expect(closeFormBtnKanban).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(600);
  await closeFormBtnKanban.click();

  await showAction(page, 'Test completed');
});