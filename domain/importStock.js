import { canonicalQr } from './qr.js';
import { inventoryQrTaken, putPart } from './inventory.js';
import { readPrice } from './priceTotals.js';
import { categoryTree } from './categoryAdmin.js';

export function previewStockImport(state, rows, mapping, category, categories = []) {
  const catalog = categoryTree(categories).find(row => row.id === category);
  if (!catalog || ['partName', 'qrCode', 'price', 'location'].some(key => !Number.isInteger(mapping[key]))) {
    throw new Error('Mapează denumirea, QR-ul, prețul și locația și alege categoria.');
  }
  const errors = [];
  const parts = [];
  const seen = new Set();
  for (const [index, row] of rows.entries()) {
    const raw = key => String(row[mapping[key]] ?? '').trim();
    const qrCode = canonicalQr(raw('qrCode'));
    const quantity = mapping.quantity == null ? 1 : Number(raw('quantity'));
    const price = readPrice(raw('price'));
    if (!qrCode || !raw('partName') || !raw('location') || !price || !Number.isSafeInteger(quantity) || quantity <= 0) {
      errors.push(`Linia ${index + 2} · câmp obligatoriu invalid`); continue;
    }
    if (seen.has(qrCode) || inventoryQrTaken(state, qrCode)) {
      errors.push(`Linia ${index + 2} · QR deja folosit (${qrCode})`); continue;
    }
    seen.add(qrCode);
    parts.push({ id: qrCode, qrCode, partName: raw('partName'), price: `${price.amount} ${price.currency}`, currency: price.currency,
      location: raw('location'), category, categoryName: catalog.name, quantity,
      carMake: raw('carMake'), carModel: raw('carModel'), oemCode: raw('oemCode') });
  }
  return { errors, parts };
}

export function importStock(state, preview) {
  if (!preview.parts.length || preview.errors.length) throw new Error('Corectează erorile înainte de import.');
  return preview.parts.reduce((current, part) => putPart(current, part), state);
}
