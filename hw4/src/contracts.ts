import { z } from 'zod';

const status = z.enum(['CREATED', 'PAID', 'COOKING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED']);
const zone = z.enum(['CENTER', 'OUTSKIRTS']);
const address = z.object({
  city: z.string(), street: z.string(), house: z.string(),
  apartment: z.string().nullable(), postcode: z.string(),
});
const lineItem = z.object({
  name: z.string().min(1), size: z.enum(['SMALL', 'MEDIUM', 'LARGE']), qty: z.number().int().positive(),
});

export const summary = z.object({
  id: z.uuid(), status, totalAmount: z.number().nonnegative(),
  currency: z.literal('EUR'), deliveryZone: zone,
});
export const order = summary.extend({
  address, items: z.array(lineItem).min(1), cancellationReason: z.string().nullable(),
});
export const orderList = z.array(summary);

export const board = z.object({
  id: z.uuid(), currentStatus: status, totalAmount: z.number().nonnegative(),
  currency: z.literal('EUR'), deliveryZone: zone,
  paymentReceived: z.boolean(), cookingStarted: z.boolean(),
  courierAssigned: z.boolean(), delivered: z.boolean(), nextSuggestedCommand: z.string().min(1),
});
export const workflowStep = z.object({
  orderId: z.uuid(), executedCommand: z.string().min(1), emittedEvent: z.string().min(1),
  currentStatus: status, policyName: z.string().min(1), suggestedNextCommand: z.string().min(1),
  explanation: z.string().min(1), board,
});
export const apiError = z.object({
  timestamp: z.iso.datetime({ offset: true }), status: z.number().int(),
  error: z.string().min(1), message: z.string().min(1), path: z.string().startsWith('/'),
});
