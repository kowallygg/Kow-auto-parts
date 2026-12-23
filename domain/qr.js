export const qrPrefix = 'KOW-';

export function canonicalQr(value) {
  const match = String(value ?? '').match(/^KOW-([0-9]{1,8})$/i);
  return match && Number(match[1]) > 0 ? qrPrefix + Number(match[1]) : null;
}

export const qrKey = value => canonicalQr(value) ?? String(value ?? '');
export const sameQr = (a, b) => qrKey(a) === qrKey(b);
export const hasQr = (values, code) => values.some(value => sameQr(value, code));
