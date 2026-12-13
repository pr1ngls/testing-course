import { test, expect } from '@playwright/test';
import { TextInputPage } from '../src/TextInputPage';

test.describe('Text Input', () => {
  for (const name of ['Save', 'Сохранить', '12345', 'QA #5!']) {
    test('Новое название кнопки - ' + name, async ({ page }) => {
      const form = new TextInputPage(page);
      await form.open();
      await form.renameButton(name);
      await expect(form.button).toHaveText(name);
    });
  }

  test('Повторная смена названия', async ({ page }) => {
    const form = new TextInputPage(page);
    await form.open();
    await form.renameButton('Создать');
    await expect(form.button).toHaveText('Создать');
    await form.renameButton('Изменить');
    await expect(form.button).toHaveText('Изменить');
  });
});
