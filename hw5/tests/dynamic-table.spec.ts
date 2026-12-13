import { test, expect } from '@playwright/test';
import { DynamicTablePage } from '../src/DynamicTablePage';

test('Dynamic Table - загрузка CPU для Chrome до и после обновления', async ({ page }) => {
  const table = new DynamicTablePage(page);

  async function checkCpu() {
    const cpu = await table.chromeCpu();
    expect(cpu).toMatch(/^\d+(\.\d+)?%$/);
    await expect(table.label).toHaveText('Chrome CPU: ' + cpu);
  }

  await table.open();
  await test.step('Первое открытие', checkCpu);
  await table.reload();
  await test.step('После обновления', checkCpu);
});
