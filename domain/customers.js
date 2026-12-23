import { fold } from './inventory.js';

const digits = value => String(value || '').replace(/\D/g, '');
export function customerSuggestions(sales, query, field) {
  const needle = field === 'phone' ? digits(query) : fold(query);
  if (!needle) return [];
  const unique = new Map();
  for (const { customerName, customerPhone } of sales) {
    const name = customerName?.trim();
    const phone = customerPhone?.trim();
    if (!name || !phone) continue;
    const key = JSON.stringify([fold(name), digits(phone)]);
    const match = field === 'phone' ? digits(phone).includes(needle) : fold(name).includes(needle);
    if (match && !unique.has(key)) unique.set(key, { name, phone });
  }
  return [...unique.values()].slice(0, 6);
}
