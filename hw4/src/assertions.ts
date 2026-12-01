import { expect, test, type APIResponse } from '@playwright/test';
import type { ZodType } from 'zod';
import { apiError } from './contracts';

export async function readJson<T>(response: APIResponse, status: number, schema: ZodType<T>): Promise<T> {
  const body = await response.text();
  if (response.status() !== status) {
    await test.info().attach('Ответ с неожиданным HTTP-кодом', {
      body, contentType: response.headers()['content-type'] ?? 'text/plain',
    });
  }
  expect(response.status(), response.url() + '\n' + body).toBe(status);
  expect(response.headers()['content-type']).toMatch(/^application\/json\b/i);
  return schema.parse(JSON.parse(body));
}

const errorNames = { 400: 'Bad Request', 404: 'Not Found', 409: 'Conflict' } as const;

export async function expectError(response: APIResponse, code: keyof typeof errorNames, path: string) {
  const body = await readJson(response, code, apiError);
  expect(body).toMatchObject({ status: code, error: errorNames[code], path });
}

export async function expectNoContent(response: APIResponse) {
  expect(response.status(), response.url()).toBe(204);
  expect((await response.body()).length).toBe(0);
}
