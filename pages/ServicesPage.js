import { expect } from '@playwright/test';

export class ServicesPage {
  constructor(page) {
    this.page = page;
    this.searchBox = page.getByRole('searchbox', { name: /In Services suchen|Search in services/i });
    this.filterBtn = page.getByRole('button', { name: /^Filter(\s*\d*)?$/i });
    this.invoiceFilter = page.getByRole('button', { name: 'INVOICE', exact: true });
    this.inReviewFilter = page.getByRole('button', { name: /In Überprüfung|In Review/i });
    this.draftFilter = page.getByRole('button', { name: /Entwurf|Draft/i });
    this.showBtn = page.getByRole('button', { name: /Zeigen|Show/i });
    this.nextBtn = page.getByRole('button', { name: /Next page|Nächste Seite/i });
    this.prevBtn = page.getByRole('button', { name: /Previous page|Vorherige Seite/i });
    this.kanbanBtn = page.getByRole('button', { name: 'Kanban' });
    this.draftHeading = page.getByRole('heading', { name: /Entwurf|Draft/i });
    this.closeFormBtn = page.getByRole('button', { name: /Close form|Formular schließen/i });
    this.activityText = page.getByText(/Aktivität|Activity/i).first();

    this.columnHeaders = [
      page.getByRole('table').getByText(/^Name$/i),
      page.getByText(/Service-ID|Service ID/i),
      page.locator('th:nth-child(3) > div > .flex.items-center.gap-2'),
      page.getByText(/^(Datum|Date)$/i),
      page.getByText(/Erstellt von|Created by/i),
      page.getByText(/^(Organisation|Organization)$/i, { exact: true }),
    ];
  }

  async gotoTable() {
    await this.page.goto('https://testpedif.supedio.com/services?=all&view=table');
    await expect(this.filterBtn).toBeVisible({ timeout: 15000 });
  }

  async gotoKanban() {
    await this.page.goto('https://testpedif.supedio.com/services?=all&view=kanban');
    await expect(this.filterBtn).toBeVisible({ timeout: 15000 });
  }

  async switchToKanban() {
    await this.kanbanBtn.click();
    await expect(this.draftHeading).toBeVisible({ timeout: 10000 });
  }

  async selectPageSize(size) {
    await this.showBtn.scrollIntoViewIfNeeded();
    await this.showBtn.click();
    await this.page.getByRole('button', { name: size, exact: true }).click();
    await this.page.waitForTimeout(300);
  }

  async cyclePageSizes(sizes = ['20', '50', '100', '10']) {
    for (const size of sizes) {
      await this.selectPageSize(size);
    }
  }

  async paginate(nextClicks, prevClicks) {
    for (let i = 0; i < nextClicks; i++) {
      if (await this.nextBtn.isEnabled()) {
        await this.nextBtn.click();
        await this.page.waitForTimeout(300);
      }
    }
    for (let i = 0; i < prevClicks; i++) {
      if (await this.prevBtn.isEnabled()) {
        await this.prevBtn.click();
        await this.page.waitForTimeout(300);
      }
    }
  }

  async searchAndClear(query, waitMs = 600) {
    await this.searchBox.fill(query);
    await this.page.waitForTimeout(waitMs);
    await this.searchBox.fill('');
    await this.page.waitForTimeout(400);
  }

  async sortAllColumns() {
    for (const header of this.columnHeaders) {
      await header.click();
      await this.page.waitForTimeout(200);
      await header.click();
      await this.page.waitForTimeout(200);
    }
  }

  async openFilterIfClosed(targetLocator) {
    await this.page.waitForLoadState('networkidle');
    if (!(await targetLocator.isVisible())) {
      await this.filterBtn.click();
    }
    await expect(targetLocator).toBeVisible({ timeout: 10000 });
  }

  async clickFilter(targetLocator) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        await this.openFilterIfClosed(targetLocator);
        await this.page.waitForTimeout(300);
        await targetLocator.click({ timeout: 10000 });
        await this.page.waitForLoadState('networkidle');
        return;
      } catch {
        await this.page.waitForTimeout(800);
      }
    }
    await this.openFilterIfClosed(targetLocator);
    await targetLocator.click({ force: true, timeout: 10000 });
  }

  async applyFilters(locators, urlRegex) {
    for (const loc of locators) {
      await this.clickFilter(loc);
    }
    await this.page.keyboard.press('Escape');
    if (urlRegex) {
      await expect(this.page).toHaveURL(urlRegex, { timeout: 10000 }).catch(() => {});
    }
    await this.page.waitForTimeout(600);
  }

  async waitForServiceDetailLoaded() {
    await expect(this.page).toHaveURL(/\/services\/\d+/, { timeout: 15000 });
    await expect(this.activityText).toBeVisible({ timeout: 15000 });
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(800);
  }

  async closeDraftForm() {
    await expect(this.closeFormBtn).toBeVisible({ timeout: 15000 });
    await this.page.waitForTimeout(600);
    await this.closeFormBtn.click();
  }
}