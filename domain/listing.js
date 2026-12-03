import { allPartPhotos, availableComponents, componentLabel } from './inventory.js';

export function makeListing(part, donor, chosen = []) {
  const contents = chosen.length ? chosen : availableComponents(part);
  const components = [...new Set(contents.map(item => [
    componentLabel(item), item.codes?.length ? `Coduri: ${item.codes.join(', ')}` : '', item.details,
  ].filter(Boolean).join(' · ')))];
  const vehicle = [donor?.brand || part.carMake, donor?.model || part.carModel, donor?.year || part.year,
    donor?.engine || part.engine, donor?.engineCode || part.engineCode].filter(Boolean).join(' ');
  const info = chosen.length ? components : [
    part.oemCode && `OEM: ${part.oemCode}`, part.producerCode && `Producător: ${part.producerCode}`, part.price,
    part.condition, part.defectDetails, part.observations, ...components,
  ];
  return {
    message: [part.partName, vehicle, ...info, part.colorCode && `Cod vopsea: ${part.colorCode}`].filter(Boolean).join('\n'),
    photos: [...new Set(chosen.length ? chosen.flatMap(item => item.photos || []) : allPartPhotos(part))],
  };
}
