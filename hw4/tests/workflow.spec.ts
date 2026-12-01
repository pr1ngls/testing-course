import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures';
import { expectError, readJson } from '../src/assertions';
import { board, order, workflowStep } from '../src/contracts';
import { orderDraft } from '../src/test-data';

test.describe('Delivery board', () => {
  test('The board and the order card reflect the order\'s path to delivery', { tag: '@positive' }, async ({ api }) => {
    const opened = await readJson(await api.startWorkflow(orderDraft()), 200, workflowStep);
    const id = opened.orderId;
    expect(opened).toMatchObject({
      executedCommand: 'CreateOrder', emittedEvent: 'OrderCreated', currentStatus: 'CREATED',
      suggestedNextCommand: 'ReceivePayment',
    });
    const expectedBoard = {
      id, currentStatus: 'CREATED', totalAmount: 28, currency: 'EUR', deliveryZone: 'OUTSKIRTS',
      paymentReceived: false, cookingStarted: false, courierAssigned: false, delivered: false,
      nextSuggestedCommand: 'ReceivePayment',
    };
    expect(opened.board).toEqual(expectedBoard);
    expect(await readJson(await api.board(id), 200, board)).toEqual(expectedBoard);

    const steps = [
      ['payment-received', 'ReceivePayment', 'PaymentReceived', 'PAID', 'paymentReceived', 'StartCooking'],
      ['start-cooking', 'StartCooking', 'CookingStarted', 'COOKING', 'cookingStarted', 'AssignCourier'],
      ['assign-courier', 'AssignCourier', 'CourierAssigned', 'OUT_FOR_DELIVERY', 'courierAssigned', 'DeliverOrder'],
      ['deliver', 'DeliverOrder', 'OrderDelivered', 'DELIVERED', 'delivered', 'None'],
    ] as const;
    for (const [action, command, event, status, flag, next] of steps) {
      await test.step(command + ' → ' + status, async () => {
        const result = await readJson(await api.advance(id, action), 200, workflowStep);
        expectedBoard[flag] = true;
        expectedBoard.currentStatus = status;
        expectedBoard.nextSuggestedCommand = next;
        expect(result).toMatchObject({
          orderId: id, executedCommand: command, emittedEvent: event,
          currentStatus: status, suggestedNextCommand: next,
        });
        expect(result.board).toEqual(expectedBoard);
        expect(await readJson(await api.board(id), 200, board)).toEqual(expectedBoard);
        expect((await readJson(await api.get(id), 200, order)).status).toBe(status);
      });
    }

    await test.step('A delivered order is preserved after a cancellation attempt', async () => {
      await expectError(await api.cancel(id, 'Late cancellation'), 409, '/orders/' + id);
      expect(await readJson(await api.board(id), 200, board)).toEqual(expectedBoard);
    });
  });

  test('The board of an unknown order returns 404', { tag: '@negative' }, async ({ api }) => {
    const id = randomUUID();
    await expectError(await api.board(id), 404, '/seminar/workflow/orders/' + id + '/board');
  });
});