import http from 'k6/http';
import { check, fail } from 'k6';
import exec from 'k6/execution';

const base = 'http://localhost:3333';
// Each iteration sends two requests. In 8 s, R RPS means 4R iterations.
const levels = [2, 6, 12, 22, 36];
const hold = 24;
const ramp = 2;

function scenario(fn, weight) {
  const stages = [];
  for (const [i, level] of levels.entries()) {
    const target = level * weight;
    if (i > 0) stages.push({ duration: ramp + 's', target });
    stages.push({ duration: hold + 's', target });
  }
  return {
    executor: 'ramping-arrival-rate', exec: fn, startRate: levels[0] * weight,
    timeUnit: '8s', stages, preAllocatedVUs: 4, maxVUs: 16, gracefulStop: '10s',
  };
}

export const options = {
  scenarios: { readers: scenario('read', 3), writers: scenario('write', 1) },
  thresholds: {
    http_req_duration: ['p(95)<150', 'p(99)<300'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
  },
  summaryTrendStats: ['med', 'p(95)', 'p(99)', 'max'],
};

function request(method, path, status, validate, data, token) {
  const name = method + ' ' + path;
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Token ' + token;
  const res = http.request(method, base + path, data ? JSON.stringify(data) : null, {
    headers, tags: { name }, timeout: '5s', redirects: 0,
    responseCallback: http.expectedStatuses(status),
  });
  let body;
  try { body = res.json(); } catch (_) { body = null; }
  const ok = check(res, {
    [name + ' HTTP ' + status]: r => r.status === status,
    [name + ' JSON']: () => Boolean(body && validate(body)),
  }, { name });
  return ok ? body : null;
}

export function setup() {
  const user = { username: 'student_' + Date.now(), password: 'Local-' + Math.random() };
  const created = request('POST', '/api/users', 201, b => b.username === user.username, user);
  if (!created) fail('Registration failed');
  const login = request('POST', '/api/users/token/login', 200,
    b => typeof b.token === 'string' && b.token.length > 0, user);
  if (!login) fail('Login failed');
  return { token: login.token };
}

export function read({ token }) {
  if (exec.scenario.iterationInTest === 0) console.log('START_MS=' + exec.scenario.startTime);
  request('GET', '/api/quotes', 200, b => Array.isArray(b.quotes) && b.quotes.length > 0);
  request('GET', '/api/ratings', 200, b => Array.isArray(b.ratings)
    && b.ratings.every(r => r && r.pizza_id > 0 && r.stars >= 1 && r.stars <= 5), null, token);
}

function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function write({ token }) {
  const pizza = request('POST', '/api/pizza', 200,
    b => b.pizza && Number.isInteger(b.pizza.id) && b.pizza.id > 0, {
      maxCaloriesPerSlice: randomInt(400, 1200),
      mustBeVegetarian: Math.random() < 0.5,
      minNumberOfToppings: 2,
      maxNumberOfToppings: randomInt(2, 6),
    }, token);
  if (pizza) {
    const rating = { pizza_id: pizza.pizza.id, stars: randomInt(1, 5) };
    request('POST', '/api/ratings', 201,
      b => b.pizza_id === rating.pizza_id && b.stars === rating.stars, rating, token);
  }
}
