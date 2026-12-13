import { type Page } from '@playwright/test';

export class TextInputPage {
  constructor(private readonly page: Page) {}

  private readonly input = this.page.locator('#newButtonName');
  readonly button = this.page.locator('#updatingButton');

  async open() {
    await this.page.goto('/textinput', { waitUntil: 'domcontentloaded' });
  }

  async renameButton(name: string) {
    await this.input.fill(name);
    await this.button.click();
  }
}
