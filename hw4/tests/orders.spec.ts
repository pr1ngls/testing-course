import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures';
import { expectError, readJson } from '../src/assertions';
import { order, orderList, summary } from '../src/contracts';
import { orderDraft, postcodes } from '../src/test-data';

test.describe('Orders and price calculation', () => {
  test('Two small pizzas and one large pizza cost 28 EUR', { tag: '@positive' }, async ({ api }) => {
    const draft = orderDraft();
    const response = await api.create(draft);
    const created = await readJson(response, 201, order);
    expect(response.headers().location).toBe('/orders/' + created.id);
    expect(created).toMatchObject({
      address: draft.address, status: 'CREATED', totalAmount: 28, currency: 'EUR',
      deliveryZone: 'OUTSKIRTS', cancellationReason: null,
    });
    expect(created.items).toHaveLength(draft.items.length);
    expect(created.items).toEqual(expect.arrayContaining(draft.items));

    await test.step('Compare the saved order with its entry in the general list', async () => {
      const saved = await readJson(await api.get(created.id), 200, order);
      expect(saved).toEqual(created);
      const orders = await readJson(await api.list(), 200, orderList);
      expect(orders.filter(entry => entry.id === created.id)).toEqual([summary.parse(created)]);
    });
  });

  test('Three medium pizzas cost 30 EUR', { tag: '@positive' }, async ({ api }) => {
    const draft = orderDraft();
    draft.items = [{ name: 'Basilico', size: 'MEDIUM', qty: 3 }];
    const created = await readJson(await api.create(draft), 201, order);
    expect(created.totalAmount).toBe(30);
    expect(created.items).toEqual(draft.items);
  });

  for (const { postcode, zone } of postcodes) {
    test('Postcode ' + postcode + ' belongs to zone ' + zone, { tag: '@positive' }, async ({ api }) => {
      const draft = orderDraft();
      draft.address.postcode = postcode;
      const created = await readJson(await api.create(draft), 201, order);
      expect(created.address.postcode).toBe(postcode);
      expect(created.deliveryZone).toBe(zone);
    });
  }

  for (const [label, invalidBody] of [
    ['empty items', () => ({ ...orderDraft(), items: [] })],
    ['missing address', () => ({ items: orderDraft().items })],
    ['zero quantity', () => ({ ...orderDraft(), items: [{ name: 'Rucola', size: 'SMALL', qty: 0 }] })],
    ['unknown size', () => ({ ...orderDraft(), items: [{ name: 'Rucola', size: 'TINY', qty: 1 }] })],
  ] as const) {
    test('Creation rejected — ' + label, { tag: '@negative' }, async ({ api }) => {
      await expectError(await api.create(invalidBody()), 400, '/orders');
    });
  }

  test('Reading with an invalid UUID returns 400', { tag: '@negative' }, async ({ api }) => {
    await expectError(await api.get('wrong-id'), 400, '/orders/wrong-id');
  });

  test('Reading an unknown order returns 404', { tag: '@negative' }, async ({ api }) => {
    const id = randomUUID();
    await expectError(await api.get(id), 404, '/orders/' + id);
  });
});