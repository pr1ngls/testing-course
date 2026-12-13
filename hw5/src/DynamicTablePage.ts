import { type Page } from '@playwright/test';

export class DynamicTablePage {
  constructor(private readonly page: Page) {}

  private readonly table = this.page.getByRole('table');
  readonly label = this.page.getByText(/^Chrome CPU:/);

  async open() {
    await this.page.goto('/dynamictable', { waitUntil: 'domcontentloaded' });
  }

  async reload() {
    await this.page.reload({ waitUntil: 'domcontentloaded' });
  }

  async chromeCpu() {
    const headers = await this.table.getByRole('columnheader').allInnerTexts();
    const index = headers.findIndex(text => text.trim() === 'CPU');
    if (index === -1) throw new Error('В таблице отсутствует столбец CPU');

    const row = this.table.getByRole('row').filter({
      has: this.page.getByRole('cell', { name: 'Chrome', exact: true }),
    });
    return (await row.getByRole('cell').nth(index).innerText()).trim();
  }
}
