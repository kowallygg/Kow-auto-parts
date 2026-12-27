import { makeEngineListing } from './engineListing.js';
import { vehicleCompatibilityLabel, vehicleCompatibilityPairs } from './vehicleCompatibility.js';
import { priceTotals } from './priceTotals.js';
import { assemblyStatusLabels } from './assembly.js';
import { bodyworkDetails, enabledLabels } from './bodywork.js';
import { allPartPhotos, availableComponents, componentLabel, positionedDescription } from './inventory.js';

export function makeListing(part, donor, chosen = [], { includeGeneralPhotos = true } = {}) {
  if (part.category === 'motor') {
    const engine = makeEngineListing(part, donor, chosen, includeGeneralPhotos);
    if (engine) return engine;
  }
  const contents = chosen.length ? chosen : availableComponents(part);
  const components = contents.map(item => [
    componentLabel(item), item.speakerModel, item.codes?.length ? `Cod: ${item.codes.join(', ')}` : '', item.details, part.ensemble && (item.offerPrice ? `Preț: ${item.offerPrice}${/\b(RON|EUR|GBP)\b/i.test(item.offerPrice) ? '' : ' ' + (item.offerCurrency || 'RON')}` : 'Preț necompletat'), ...enabledLabels(item.attributes),
  ].filter(Boolean).join(' · '));
  const vehicle = [donor?.brand || part.carMake, donor?.model || part.carModel, donor?.year || part.year,
    donor?.engine || part.engine, donor?.engineCode || part.engineCode].filter(Boolean).join(' ');
  const rearBumperStatus = part.bodywork?.id === 'bara_spate' && assemblyStatusLabels(part).join(' / ');
  const info = chosen.length ? [] : [
    part.oemCode && `OEM: ${part.oemCode}`, part.producerCode && `Producător: ${part.producerCode}`, part.price,
    positionedDescription(part), part.condition, part.defectDetails, part.observations, part.speakerModel,
    rearBumperStatus && `Stare bară: ${rearBumperStatus}`,
    ...new Set(vehicleCompatibilityPairs(part).map(vehicleCompatibilityLabel).filter(Boolean).map(value => 'Compatibilitate: ' + value)),
    ...bodyworkDetails(part.bodywork && { ...part.bodywork, compatibilities: [] }).map(([label, value]) => `${label}: ${value}`), ...enabledLabels(part.accessoryAttributes),
  ];
  const summary = part.ensemble && chosen.length
    ? priceTotals(chosen.map(item => ({ price: item.offerPrice, currency: item.offerCurrency }))) : { totals: {}, missing: 0 };
  const offer = Object.entries(summary.totals).map(([currency, amount]) => `Total prețuri cunoscute: ${amount.toFixed(2)} ${currency}`);
  if (summary.missing) offer.push(`Piese fără preț: ${summary.missing}`);
  return {
    message: [chosen.length && part.ensemble ? '' : part.partName, chosen.length && part.ensemble ? '' : vehicle, ...info, (!part.ensemble || !chosen.length) && part.colorCode && `Cod vopsea: ${part.colorCode}`].filter(Boolean).join('\n') + (components.length ? '\n\n' + components.join('\n\n') : '') + (offer.length ? '\n\n' + offer.join('\n') : ''),
    photos: [...new Set(chosen.length ? chosen.flatMap(item => item.photos || []) : includeGeneralPhotos ? allPartPhotos(part) : contents.flatMap(item => item.photos || []))],
  };
}
