import { test, expect } from '@playwright/test';
import { SampleAppPage } from '../src/SampleAppPage';

test.describe('Sample App', () => {
  let app: SampleAppPage;

  test.beforeEach(async ({ page }) => {
    app = new SampleAppPage(page);
    await app.open();
  });

  test('Вход с правильным паролем', async () => {
    await app.login('Max', 'pwd');
    await expect(app.status).toHaveText('Welcome, Max!');
    await expect(app.logoutButton).toBeVisible();
  });

  for (const [scenario, name, password] of [
    ['Неверный пароль', 'Max', 'wrong'],
    ['Пустой логин', '', 'pwd'],
    ['Пустой пароль', 'Max', ''],
    ['Оба поля пустые', '', ''],
  ]) {
    test(scenario, async () => {
      await app.login(name, password);
      await expect(app.status).toHaveText('Invalid username/password');
      await expect(app.loginButton).toBeVisible();
    });
  }

  test('Выход из аккаунта', async () => {
    await app.login('Max', 'pwd');
    await app.logout();
    await expect(app.status).toHaveText('User logged out.');
    await expect(app.loginButton).toBeVisible();
    await expect(app.username).toHaveValue('');
    await expect(app.password).toHaveValue('');
  });

  test('После выхода можно войти под другим именем', async () => {
    await app.login('Max', 'pwd');
    await app.logout();
    await app.login('Anna', 'pwd');
    await expect(app.status).toHaveText('Welcome, Anna!');
    await expect(app.logoutButton).toBeVisible();
  });
});
