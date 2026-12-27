export function readPrice(price, currency) {
  const raw = String(price ?? '').trim();
  const match = raw.match(/^([\d.,\s]+)\s*(RON|EUR|GBP)?$/i);
  if (!match) return null;
  let amount = match[1].replace(/\s/g, '');
  if (amount.includes(',')) amount = amount.replace(/\./g, '').replace(',', '.');
  const number = Number(amount);
  return Number.isFinite(number) ? { amount: number, currency: (currency || match[2] || 'RON').toUpperCase() } : null;
}

export function priceTotals(items) {
  const totals = {};
  let missing = 0;
  let count = 0;
  for (const { price, currency, quantity = 1 } of items) {
    const value = readPrice(price, currency);
    if (!value) { missing++; continue; }
    count++;
    totals[value.currency] = Math.round(((totals[value.currency] || 0) + value.amount * Number(quantity)) * 100) / 100;
  }
  return { totals, missing, count };
}

export function comparableDifference(packagePrice, summary) {
  const value = readPrice(packagePrice.price, packagePrice.currency);
  return value && !summary.missing && Object.keys(summary.totals).length === 1 && summary.totals[value.currency] !== undefined
    ? Math.round((value.amount - summary.totals[value.currency]) * 100) / 100 : null;
}

export const totalsText = totals => Object.entries(totals).map(([currency, value]) => `${value.toFixed(2)} ${currency}`).join(' · ') || '—';
