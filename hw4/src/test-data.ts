import { randomUUID } from 'node:crypto';

export function orderDraft() {
  return {
    address: {
      city: 'Rotterdam', street: 'Kade', house: '15',
      apartment: 'QA-' + randomUUID().slice(0, 8), postcode: '1205',
    },
    items: [
      { name: 'Rucola', size: 'SMALL', qty: 2 },
      { name: 'Funghi', size: 'LARGE', qty: 1 },
    ],
  };
}

export const postcodes = [
  { postcode: '0999', zone: 'OUTSKIRTS' },
  { postcode: '1000', zone: 'CENTER' },
  { postcode: '1199', zone: 'CENTER' },
  { postcode: '1200', zone: 'OUTSKIRTS' },
] as const;
