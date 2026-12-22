import { expect } from '@playwright/test';

export class LoginPage {
  constructor(page) {
    this.page = page;
    this.emailInput = page.getByRole('textbox', { name: 'E-Mail' });
    this.passwordInput = page.getByRole('textbox', { name: 'Passwort' });
    this.kanbanButton = page.getByRole('button', { name: 'Kanban' });
  }

  async goto() {
    await this.page.goto('https://testauth.supedio.com/sign-in?next=https://testpedif.supedio.com/');
  }

  async login(email, password) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.passwordInput.press('Enter');
    await expect(this.kanbanButton).toBeVisible({ timeout: 15000 });
  }
}