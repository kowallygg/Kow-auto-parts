import { bodyworkDetails } from './bodywork.js';
import { allPartPhotos, codesOf } from './inventory.js';
import { priceTotals, readPrice } from './priceTotals.js';
import { compatibleEngineCodes } from './engineIdentification.js';
import { vehicleCompatibilityLabel, vehicleCompatibilityPairs } from './vehicleCompatibility.js';
import { yearLabel } from './years.js';

const unique = rows => [...new Set(rows.filter(Boolean))];
const codes = (plural, singular) => codesOf(plural?.length ? plural : singular).join(', ');
const field = (label, value) => value !== '' && value != null ? label + ': ' + value : '';
const ownPhotos = part => allPartPhotos(part);

function describe(part, donor) {
  const full = part.subcategory === 'motor_complet' || part.subcategory === 'motor_gol';
  const price = readPrice(part.price, part.currency);
  const priceLabel = price && (/(?:RON|EUR|GBP)\s*$/i.test(part.price) ? part.price : part.price + ' ' + price.currency);
  const original = part.engineCode || donor?.engineCode;
  const details = [
    part.carMake || donor?.brand, part.carModel || donor?.model, part.year || donor?.year,
    part.fuelType, part.displacementCc && part.displacementCc + ' cm³', part.power, part.engine || donor?.engine,
  ].filter(Boolean).join(' · ');
  return unique([
    part.partName, details, field('Cod motor', original),
    field('Coduri motor compatibile', compatibleEngineCodes(part.compatibleEngineCodes, original).join(', ')),
    field('Ani compatibili', yearLabel(part.compatibleYears || [])),
    ...vehicleCompatibilityPairs(part).map(pair => field('Compatibilitate', vehicleCompatibilityLabel(pair))),
    part.km && part.km + ' km', part.condition, part.defectDetails, part.observations,
    priceLabel, !full && Number(part.quantity) > 1 && part.quantity + ' buc.',
    !full && field('OEM', codes(part.oemCodes, part.oemCode)),
    !full && field('Producător', codes(part.producerCodes, part.producerCode)),
    ...bodyworkDetails({ ...part.bodywork, compatibilities: [], years: [] })
      .filter(([label]) => !/^(?:Cilindree|Putere \(CP\/kW\))$/i.test(label))
      .map(([label, value]) => field(label, value)),
  ]).join('\n');
}

export function makeEngineListing(part, donor, chosen, includeGeneralPhotos) {
  if (chosen.length && chosen.every(row => row.listingPart)) {
    const records = chosen.map(row => row.listingPart);
    const totals = priceTotals(records);
    const total = records.length > 1 ? Object.entries(totals.totals)
      .map(([currency, amount]) => 'Total prețuri cunoscute: ' + amount.toFixed(2) + ' ' + currency) : [];
    return { message: [...records.map(row => describe(row)), ...total].filter(Boolean).join('\n\n'),
      photos: unique(records.flatMap(ownPhotos)) };
  }
  if (chosen.length) return undefined;
  const available = (part.listingParts || []).filter(row => Number(row.quantity ?? 1) > 0);
  const direct = available.filter(row => row.assemblyParentId === part.id && row.assemblySlot?.startsWith('anexa-'));
  const accessories = part.subcategory === 'motor_complet' ? direct.map(row => {
    const oem = codes(row.oemCodes, row.oemCode);
    return '• ' + row.partName + (oem ? ' — OEM: ' + oem : '');
  }) : [];
  return {
    message: [describe(part, donor), accessories.length && ['Anexe:', ...accessories].join('\n')].filter(Boolean).join('\n\n'),
    photos: unique([
      ...(!part.listingParts || includeGeneralPhotos ? ownPhotos(part) : []),
      ...available.flatMap(ownPhotos),
    ]),
  };
}
