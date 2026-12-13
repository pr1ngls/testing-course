import type { APIResponse } from '@playwright/test';
import { test, expect } from './fixtures';
import { expectError, readJson } from '../src/assertions';
import { order } from '../src/contracts';
import { orderDraft } from '../src/test-data';

const json = { 'Content-Type': 'application/json' };

async function expectBadRequest(response: APIResponse, path: string, data: unknown) {
  await test.info().attach('Тело запроса', {
    body: typeof data === 'string' ? data || '<пустое тело>' : JSON.stringify(data, null, 2),
    contentType: 'text/plain',
  });
  await expectError(response, 400, path);
}

test.describe('Чтение JSON', { tag: '@negative' }, () => {
  const draft = orderDraft();
  const withQty = (qty: unknown) => ({ ...draft, items: [{ ...draft.items[0], qty }] });
  for (const [label, data] of [
    ['Незавершённый JSON', '{"address":'],
    ['Пустое тело', ''],
    ['Вместо заказа передан null', 'null'],
    ['Вместо заказа передан массив', []],
    ['Строка вместо адреса', { ...draft, address: 'Rotterdam' }],
    ['Объект вместо массива items', { ...draft, items: {} }],
    ['Текст вместо количества', withQty('abc')],
    ['Количество больше максимума int', withQty(2147483648)],
  ] as const) {
    test('POST /orders - ' + label, async ({ request }) => {
      const response = await request.post('/orders', { headers: json, data });
      await expectBadRequest(response, '/orders', data);
    });
  }

  test('POST /seminar/workflow/orders - текст вместо количества', async ({ api }) => {
    const data = withQty('abc');
    await expectBadRequest(await api.startWorkflow(data), '/seminar/workflow/orders', data);
  });

  test('PATCH - объект вместо статуса', async ({ api, request, newOrder }) => {
    const path = '/orders/' + newOrder.id + '/status';
    const data = { status: { value: 'PAID' } };
    const response = await request.patch(path, { data });
    expect(await readJson(await api.get(newOrder.id), 200, order)).toEqual(newOrder);
    await expectBadRequest(response, path, data);
  });
});

for (const [field, limit] of [
  ['city', 100], ['street', 200], ['house', 50], ['apartment', 50],
  ['postcode', 20], ['name', 120],
] as const) {
  function draftWithLength(length: number) {
    const draft = orderDraft();
    const value = '7'.repeat(length);
    if (field === 'name') draft.items[0].name = value;
    else draft.address[field] = value;
    return draft;
  }

  test(field + ' - допустимая длина ' + limit, { tag: '@positive' }, async ({ api }) => {
    const draft = draftWithLength(limit);
    const created = await readJson(await api.create(draft), 201, order);
    const saved = await readJson(await api.get(created.id), 200, order);
    expect(saved.address).toEqual(draft.address);
    expect(saved.items).toEqual(expect.arrayContaining(draft.items));
  });

  test(field + ' - превышение на один символ', { tag: '@negative' }, async ({ api }) => {
    const draft = draftWithLength(limit + 1);
    await expectBadRequest(await api.create(draft), '/orders', draft);
  });
}
