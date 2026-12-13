import http from 'k6/http';
import { check } from 'k6';

export default function () {
  const res = http.get('http://localhost:3333/api/quotes', { redirects: 0 });
  check(res, {
    'GET quotes: HTTP 200': r => r.status === 200,
    'quotes is a non-empty array': r => {
      try {
        const quotes = r.json('quotes');
        return Array.isArray(quotes) && quotes.length > 0;
      } catch (_) {
        return false;
      }
    },
  });
}
