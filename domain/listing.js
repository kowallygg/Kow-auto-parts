import { assemblyStatusLabels } from './assembly.js';
import { bodyworkDetails, enabledLabels } from './bodywork.js';
import { allPartPhotos, availableComponents, componentLabel, positionedDescription } from './inventory.js';

export function makeListing(part, donor, chosen = []) {
  const contents = chosen.length ? chosen : availableComponents(part);
  const components = contents.map(item => [
    componentLabel(item), item.speakerModel, item.codes?.length ? `Cod: ${item.codes.join(', ')}` : '', item.details, ...enabledLabels(item.attributes),
  ].filter(Boolean).join(' · '));
  const vehicle = [donor?.brand || part.carMake, donor?.model || part.carModel, donor?.year || part.year,
    donor?.engine || part.engine, donor?.engineCode || part.engineCode].filter(Boolean).join(' ');
  const rearBumperStatus = part.bodywork?.id === 'bara_spate' && assemblyStatusLabels(part).join(' / ');
  const info = chosen.length ? [] : [
    part.oemCode && `OEM: ${part.oemCode}`, part.producerCode && `Producător: ${part.producerCode}`, part.price,
    positionedDescription(part), part.condition, part.defectDetails, part.observations, part.speakerModel,
    rearBumperStatus && `Stare bară: ${rearBumperStatus}`,
    ...bodyworkDetails(part.bodywork).map(([label, value]) => `${label}: ${value}`), ...enabledLabels(part.accessoryAttributes),
  ];
  const prices = new Map();
  let missing = 0;
  if (part.ensemble && chosen.length) for (const item of chosen) {
    if (!item.offerPrice) { missing++; continue; }
    const value = Number(String(item.offerPrice).replace(/\s*(RON|EUR|GBP)$/i, '').replace(',', '.'));
    if (!Number.isFinite(value)) { missing++; continue; }
    const currency = item.offerCurrency || 'RON';
    prices.set(currency, (prices.get(currency) || 0) + value);
  }
  const offer = Array.from(prices, ([currency, amount]) => `Total prețuri cunoscute: ${amount.toFixed(2)} ${currency}`);
  if (missing) offer.push(`Piese fără preț: ${missing}`);
  return {
    message: [part.partName, vehicle, ...info, part.colorCode && `Cod vopsea: ${part.colorCode}`].filter(Boolean).join('\n') + (components.length ? '\n\n' + components.join('\n\n') : '') + (offer.length ? '\n\n' + offer.join('\n') : ''),
    photos: [...new Set(chosen.length ? chosen.flatMap(item => item.photos || []) : allPartPhotos(part))],
  };
}
