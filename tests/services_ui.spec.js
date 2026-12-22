import { test } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { ServicesPage } from '../pages/ServicesPage';
import { setupVisuals, showAction } from '../utils/visualHelpers';

test.use({
  viewport: { height: 600, width: 1280 },
  launchOptions: { slowMo: 250 },
});

test('All Services UI: Table & Kanban Complete Flow', async ({ page }) => {
  test.setTimeout(300000);
  await setupVisuals(page);

  const loginPage = new LoginPage(page);
  const servicesPage = new ServicesPage(page);

  await loginPage.goto();
  await showAction(page, 'Signing in...');
  await loginPage.login('qa-tester@supedio.com', 'Demo@123');

  // ==================== TABLE VIEW ====================
  await showAction(page, 'Table: Cycling page sizes (20 -> 50 -> 100 -> 10)');
  await servicesPage.cyclePageSizes();

  await showAction(page, 'Table: Paginating forward & backward');
  await servicesPage.paginate(2, 2);

  await showAction(page, 'Table: Searching "QAT" and empty search');
  await servicesPage.searchAndClear('QAT');
  await servicesPage.searchAndClear('zzzzzz');

  await showAction(page, 'Table: Testing column sorting (Asc & Desc)');
  await servicesPage.sortAllColumns();

  await showAction(page, 'Table: Filtering INVOICE + In Review -> opening service');
  await servicesPage.applyFilters([servicesPage.invoiceFilter, servicesPage.inReviewFilter], /in_review/i);
  await page.getByRole('button', { name: 'QAT INVOIC OUT' }).first().click();
  await servicesPage.waitForServiceDetailLoaded();

  await showAction(page, 'Table: Returning to All Services');
  await servicesPage.gotoTable();

  await showAction(page, 'Table: Filtering INVOICE + Draft -> opening form');
  await servicesPage.applyFilters([servicesPage.invoiceFilter, servicesPage.draftFilter], /draft/i);
  await page.getByRole('button', { name: 'QAT INVOIC OUT' }).first().click();
  await servicesPage.closeDraftForm();
  await servicesPage.gotoTable();

  // ==================== KANBAN VIEW ====================
  await showAction(page, 'Switching to Kanban view');
  await servicesPage.switchToKanban();

  await showAction(page, 'Kanban: Paginating forward & backward');
  await servicesPage.paginate(1, 1);

  await showAction(page, 'Kanban: Cycling page sizes (20 -> 50 -> 100 -> 10)');
  await servicesPage.cyclePageSizes();

  await showAction(page, 'Kanban: Testing empty search and "QAT"');
  await servicesPage.searchAndClear('zzzzz');
  await servicesPage.searchAndClear('QAT');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);

  await showAction(page, 'Kanban: Filtering INVOICE + In Review -> opening card');
  await servicesPage.applyFilters([servicesPage.invoiceFilter, servicesPage.inReviewFilter], /in_review/i);
  await page.getByText(/INVOICE OUT/i).first().click();
  await servicesPage.waitForServiceDetailLoaded();

  await showAction(page, 'Kanban: Returning to All Services');
  await servicesPage.gotoKanban();

  await showAction(page, 'Kanban: Filtering INVOICE + Draft -> opening card');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);
  await servicesPage.applyFilters([servicesPage.invoiceFilter, servicesPage.draftFilter], /draft/i);
  await page.getByText(/INVOICE OUT/i).first().click();
  await servicesPage.closeDraftForm();

  await showAction(page, 'Test completed');
});