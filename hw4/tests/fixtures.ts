import { test as base, expect } from '@playwright/test';
import type { z } from 'zod';
import { PizzaApi } from '../src/pizza-api';
import { readJson } from '../src/assertions';
import { order } from '../src/contracts';
import { orderDraft } from '../src/test-data';

export const test = base.extend<{ api: PizzaApi; newOrder: z.infer<typeof order> }>({
  api: async ({ request }, use) => {
    await use(new PizzaApi(request));
  },
  newOrder: async ({ api }, use) => {
    const created = await readJson(await api.create(orderDraft()), 201, order);
    await use(created);
  },
});

export { expect };
