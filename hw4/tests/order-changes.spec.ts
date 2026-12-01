import { test, expect } from './fixtures';
import { expectError, expectNoContent, readJson } from '../src/assertions';
import { order, orderList } from '../src/contracts';

test.describe('Payment, cancellation and deletion', () => {
  test('A paid order can be cancelled and the cancellation repeated', { tag: '@positive' }, async ({ api, newOrder }) => {
    const id = newOrder.id;
    const reason = 'The customer changed the delivery time';
    const paid = await readJson(await api.changeStatus(id, 'PAID'), 200, order);
    expect(paid).toEqual({ ...newOrder, status: 'PAID' });

    await expectNoContent(await api.cancel(id, '  ' + reason + '  '));
    await expectNoContent(await api.cancel(id, reason));
    const saved = await readJson(await api.get(id), 200, order);
    expect(saved).toEqual({ ...newOrder, status: 'CANCELLED', cancellationReason: reason });
  });

  for (const [requested, code] of [['UNLISTED', 400], ['DELIVERED', 409]] as const) {
    test('Requesting status ' + requested + ' leaves the original order unchanged', { tag: '@negative' }, async ({ api, newOrder }) => {
      await expectError(await api.changeStatus(newOrder.id, requested), code, '/orders/' + newOrder.id + '/status');
      expect(await readJson(await api.get(newOrder.id), 200, order)).toEqual(newOrder);
    });
  }

  for (const [label, reason] of [
    ['no parameter', undefined], ['empty string', ''], ['whitespace only', '   '], ['1001 characters', 'a'.repeat(1001)],
  ] as const) {
    test('Cancellation rejected — ' + label, { tag: '@negative' }, async ({ api, newOrder }) => {
      await expectError(await api.cancel(newOrder.id, reason), 400, '/orders/' + newOrder.id);
      expect(await readJson(await api.get(newOrder.id), 200, order)).toEqual(newOrder);
    });
  }

  for (const length of [1, 1000]) {
    test('Cancellation reason of length ' + length + ' is saved in full', { tag: '@positive' }, async ({ api, newOrder }) => {
      // Cyrillic 'а' (U+0430) is used on purpose: it checks that the length is counted in characters, not bytes.
      const reason = 'а'.repeat(length);
      await expectNoContent(await api.cancel(newOrder.id, reason));
      const saved = await readJson(await api.get(newOrder.id), 200, order);
      expect(saved).toEqual({ ...newOrder, status: 'CANCELLED', cancellationReason: reason });
    });
  }

  test('Full deletion removes the order from the card and the list', { tag: '@positive' }, async ({ api, newOrder }) => {
    const id = newOrder.id;
    const reason = 'Duplicate order';
    await expectNoContent(await api.remove(id, reason));
    await expectError(await api.get(id), 404, '/orders/' + id);
    const entries = await readJson(await api.list(), 200, orderList);
    expect(entries.some(entry => entry.id === id)).toBe(false);
    await expectError(await api.remove(id, reason), 404, '/orders/' + id + '/remove');
  });

  test('Deleting a cancelled order requires the original reason', { tag: '@negative' }, async ({ api, newOrder }) => {
    const id = newOrder.id;
    const reason = 'Wrong address';
    await expectNoContent(await api.cancel(id, reason));
    await expectError(await api.remove(id, 'Another reason'), 409, '/orders/' + id + '/remove');
    const saved = await readJson(await api.get(id), 200, order);
    expect(saved).toEqual({ ...newOrder, status: 'CANCELLED', cancellationReason: reason });
    await expectNoContent(await api.remove(id, reason));
    await expectError(await api.get(id), 404, '/orders/' + id);
  });
});