import { fold } from './inventory.js';

export function vehiclesFrom(records) {
  const pairs = [];
  const add = item => {
    const make = item?.carMake || item?.brand || item?.make;
    const model = item?.carModel || item?.model;
    if (typeof make === 'string' && typeof model === 'string' && fold(make) && fold(model)) pairs.push({ label: make.trim(), value: model.trim() });
  };
  for (const record of records) {
    add(record);
    add(record?.baraFata);
    for (const source of [record, record?.baraFata, record?.bodywork]) {
      for (const pair of Array.isArray(source?.compatibility) ? source.compatibility : [source?.compatibility]) add(pair);
      for (const pair of Array.isArray(source?.compatibilities) ? source.compatibilities : []) add(pair);
    }
  }
  return pairs;
}

export const modelsFor = (records, make) => fold(make) ? [...new Map(records.filter(item => fold(item.label) === fold(make))
  .map(item => [fold(item.value), item.value])).values()] : [];
