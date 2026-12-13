import { type Page } from '@playwright/test';

export class SampleAppPage {
  constructor(private readonly page: Page) {}

  readonly username = this.page.locator('[name="UserName"]');
  readonly password = this.page.locator('[name="Password"]');
  readonly status = this.page.locator('#loginstatus');
  readonly loginButton = this.page.getByRole('button', { name: 'Log In', exact: true });
  readonly logoutButton = this.page.getByRole('button', { name: 'Log Out', exact: true });

  async open() {
    await this.page.goto('/sampleapp', { waitUntil: 'domcontentloaded' });
  }

  async login(name: string, password: string) {
    await this.username.fill(name);
    await this.password.fill(password);
    await this.loginButton.click();
  }

  async logout() {
    await this.logoutButton.click();
  }
}
