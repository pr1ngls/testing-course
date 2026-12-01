import type { APIRequestContext } from '@playwright/test';

type RequestOptions = NonNullable<Parameters<APIRequestContext['fetch']>[1]>;
export type KitchenAction = 'payment-received' | 'start-cooking' | 'assign-courier' | 'deliver';

export class PizzaApi {
  constructor(private readonly http: APIRequestContext) {}

  private send(method: string, path: string, options: RequestOptions = {}) {
    return this.http.fetch(path, { ...options, method, maxRedirects: 0, timeout: 10_000 });
  }

  create(draft: object) {
    return this.send('POST', '/orders', { data: draft });
  }

  get(id: string) {
    return this.send('GET', '/orders/' + id);
  }

  list() {
    return this.send('GET', '/orders');
  }

  changeStatus(id: string, status: string) {
    return this.send('PATCH', '/orders/' + id + '/status', { data: { status } });
  }

  cancel(id: string, reason?: string) {
    return this.send('DELETE', '/orders/' + id, { params: reason === undefined ? {} : { reason } });
  }

  remove(id: string, reason: string) {
    return this.send('DELETE', '/orders/' + id + '/remove', { params: { reason } });
  }

  startWorkflow(draft: object) {
    return this.send('POST', '/seminar/workflow/orders', { data: draft });
  }

  advance(id: string, action: KitchenAction) {
    return this.send('POST', '/seminar/workflow/orders/' + id + '/' + action);
  }

  board(id: string) {
    return this.send('GET', '/seminar/workflow/orders/' + id + '/board');
  }
}
