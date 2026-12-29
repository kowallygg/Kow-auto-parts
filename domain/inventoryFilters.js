import { vehicleCompatibilityPairs } from './vehicleCompatibility.js';
import { engineCodeKey } from './engineIdentification.js';
import { canonicalQr, sameQr } from './qr.js';
import { vehiclesFrom } from './vehicles.js';
import { assemblyStatusLabels } from './assembly.js';
import { availableComponents, codesOf, fold } from './inventory.js';
import { matchesPosition } from './positionCompatibility.js';
import { matchRanges } from '../partSearch.js';
import { readPrice } from './priceTotals.js';
import { compatibleYearsOf } from './years.js';

export const vehicleMake = part => part.baraFata?.carMake || part.carMake;
export const vehicleModel = part => part.baraFata?.carModel || part.carModel;
export const selectedValues = value => Array.isArray(value) ? value : value == null || value === '' ? [] : [value];
export const matchesChoice = (actual, expected) => {
  const values = selectedValues(expected);
  return !values.length || values.some(value => fold(actual) === fold(value));
};
const same = matchesChoice;
const contains = (actual, expected) => !expected || fold(actual).includes(fold(expected));
const numbers = value => String(value || '').replace(/\D/g, '');

export function inPriceRange(price, currency, filters) {
  if (!filters.min && !filters.max && !filters.priceCurrency) return true;
  const parsed = readPrice(price, currency);
  if (!parsed || parsed.currency !== (filters.priceCurrency || 'RON')) return false;
  return (!filters.min || parsed.amount >= readPrice(filters.min)?.amount) &&
    (!filters.max || parsed.amount <= readPrice(filters.max)?.amount);
}

export function matchesPartFilters(part, filters) {
  const vehicles = [{ label: vehicleMake(part), value: vehicleModel(part) }, ...vehiclesFrom([part])];
  return vehicles.some(vehicle => same(vehicle.label, filters.make) && same(vehicle.value, filters.model)) &&
    same(part.category, filters.category) && same(part.subcategory, filters.subcategory) &&
    same(part.donorCarId, filters.donorCarId) && same(part.lotId, filters.lotId);
}

export function matchesStockFilters(part, filters) {
  const positions = [part, ...availableComponents(part)];
  const positionMatches = !filters.position || positions.some(item => selectedValues(filters.position).some(value => matchesPosition(item, value)) ||
    [].concat(item.position || []).some(position => same(position, filters.position)));
  const yearMatches = !filters.year ||
    same(vehicleMake(part), filters.make) && same(vehicleModel(part), filters.model) &&
      [part.year, part.baraFata?.year, ...(part.compatibleYears || []), ...(part.bodywork?.years || []),
        ...compatibleYearsOf(part.baraFata || {})].some(year => same(year, filters.year)) ||
    vehicleCompatibilityPairs(part).some(pair => same(pair.make, filters.make) && same(pair.model, filters.model) &&
      (pair.years || []).some(year => same(year, filters.year)));
  const finish = part.bodywork?.flags || {};
  return matchesPartFilters(part, filters) && yearMatches && positionMatches &&
    same(part.engine, filters.engine) && (!selectedValues(filters.engineCode).length || [part.engineCode, ...(part.compatibleEngineCodes || [])].some(code =>
      selectedValues(filters.engineCode).some(expected => engineCodeKey(expected) === engineCodeKey(code)))) && same(part.baraFata?.colorCode || part.colorCode, filters.colorCode) &&
    same(part.locationType || part.location, filters.locationType) && same(part.shelf, filters.shelf) &&
    same(part.column, filters.column) && same(part.level, filters.level) &&
    (!filters.facelift || Object.entries(finish).some(([key, enabled]) => enabled && same(key, filters.facelift))) &&
    (!filters.status || (part.stockStatus ? same(part.stockStatus, filters.status) : assemblyStatusLabels(part).some(status => same(status, filters.status)))) && inPriceRange(part.price, part.currency, filters);
}

export function matchesSaleFilters(sale, parts, filters) {
  const matchCode = (values, query) => !query || values.some(value =>
    matchRanges(value, query).length || matchRanges(value, query, true).length);
  const source = sale.donorCarId ? 'Mașină' : sale.lotId ? 'Lot' : 'Individuală';
  return same(source, filters.provenance) && contains(sale.customerName, filters.customer) &&
    (!filters.phone || numbers(filters.phone) && numbers(sale.customerPhone).includes(numbers(filters.phone))) &&
    inPriceRange(sale.total, sale.currency, filters) &&
    parts.some(part => matchesPartFilters(part, filters) &&
      (!filters.qr || sameQr(part.qrCode, filters.qr) || matchCode([part.qrCode], filters.qr) ||
        matchCode([canonicalQr(part.qrCode), part.qrCode], /^KOW-\d+$/i.test(filters.qr) ? filters.qr.slice(4) : filters.qr)) &&
      matchCode([part.oemCode, ...codesOf(part.oemCodes), ...codesOf(part.baraFata?.oemCodes),
        ...availableComponents(part).flatMap(item => item.codes || [])], filters.oem));
}

export function filterOptions(records, key, label = key) {
  return [...new Map(records.filter(item => item[key] !== '' && item[key] != null)
    .map(item => [String(item[key]), String(item[label] || item[key])])).entries()];
}
