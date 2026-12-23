export const expenseNames = ['Folie de ambalare', 'Cartoane', 'Scotch', 'Folie cu bule', 'Etichete QR',
  'Consumabile', 'Scule și echipamente', 'Combustibil', 'Curierat', 'Alte cheltuieli'];
export const generalExpense = row => !row.lotId && !row.donorCarId;
const numeric = value => value == null || String(value).trim() === '' ? null : Number(String(value).replace(',', '.'));
const finite = value => Number.isFinite(value) ? value : null;

export function toRon(amount, currency, rate, saved) {
  if (saved != null && saved !== '') return finite(numeric(saved));
  const price = numeric(amount);
  const conversion = !currency || currency === 'RON' ? 1 : numeric(rate);
  return price != null && conversion > 0 ? finite(price * conversion) : null;
}

export const expenseRon = row => toRon(row.amount, row.currency, row.exchangeRate, row.amountRon);
export const acquisitionRon = row => toRon(row.acquisitionAmount, row.currency, row.exchangeRate, row.acquisitionRon);
export const sumKnown = values => values.reduce((result, value) => ({
  amount: result.amount + (value ?? 0), missing: result.missing + Number(value == null),
}), { amount: 0, missing: 0 });

export function reportFinance({ sales, donorCars, lots, expenses }) {
  const earnings = sumKnown([...new Map(sales.map(row => [row.id, row])).values()].filter(row => !row.returnedAt)
    .map(row => toRon(row.total, row.currency, row.exchangeRate, row.totalRon)));
  const investment = sumKnown([...donorCars.map(acquisitionRon), ...lots.flatMap(lot =>
    [acquisitionRon(lot), ...['transportAmount', 'customsAmount', 'otherExpensesAmount'].filter(key => lot[key] != null && lot[key] !== '')
      .map(key => toRon(lot[key], lot.currency, lot.exchangeRate))]), ...expenses.filter(row => !generalExpense(row)).map(expenseRon)]);
  const overhead = sumKnown(expenses.filter(generalExpense).map(expenseRon));
  return { earnings, investment, overhead, missing: earnings.missing + investment.missing + overhead.missing,
    result: earnings.amount - investment.amount - overhead.amount };
}

export function dateKey(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

export function onPeriod(date, period, now = new Date()) {
  if (period === 'all') return true;
  const actual = dateKey(date);
  const month = now.toISOString().slice(0, 7);
  return actual.startsWith(month) && actual <= dateKey(now);
}
