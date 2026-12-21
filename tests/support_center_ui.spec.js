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

test('Support Center: Posting a comment should display it', async ({ page }) => {
  test.setTimeout(120000);

  // Known bug: Posted comment updates "Last Updated" timestamp
  // but does not render under "Kommentare" even after refresh.
  test.fail(true, 'BUG: Posted comment does not appear in Kommentare panel after refresh');

  await setupVisuals(page);

  const commentText = 'Automated QA test comment to verify the comment feature. Please disregard';

  await page.goto('https://testauth.supedio.com/sign-in?next=https://testpedif.supedio.com/');
  await showAction(page, 'Signing in...');
  await page.getByRole('textbox', { name: 'E-Mail' }).fill('qa-tester@supedio.com');
  await page.getByRole('textbox', { name: 'Passwort' }).fill('Demo@123');
  await page.getByRole('button', { name: 'Bei Ihrem Konto anmelden' }).click();

  await showAction(page, 'Navigating to Support Center...');
  await page.getByRole('button', { name: 'Support Center' }).click();

  await showAction(page, 'Opening ticket QAT Test Request 9280...');
  await page.getByRole('link', { name: 'QAT Test Request 9280 -' }).click();
  await expect(page.getByRole('textbox', { name: 'Kommentar hinzufügen' })).toBeVisible({ timeout: 15000 });

  await showAction(page, 'Posting QA test comment...');
  await page.getByRole('textbox', { name: 'Kommentar hinzufügen' }).fill(commentText);
  await page.getByRole('button', { name: 'Kommentar posten' }).click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);

  await showAction(page, 'Refreshing ticket (Aktualisieren)...');
  await page.getByRole('button', { name: 'Aktualisieren' }).click();
  await page.waitForLoadState('networkidle');

  await showAction(page, 'Verifying posted comment is visible...');
  // Real assertion — fails as expected until the frontend/backend bug is fixed
  await expect(page.getByText(commentText)).toBeVisible({ timeout: 5000 });
});