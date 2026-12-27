import FieldPair from './FieldPair';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { fold } from '../domain/inventory';
import { modelsFor, vehiclesFrom } from '../domain/vehicles';
import { readCatalog, rememberMany } from '../storage/catalog';
import SmartInput from './SmartInput';

const VehicleCatalog = createContext([]);
const key = 'vehicle-pairs';

export function rememberVehicles(records) {
  const pairs = vehiclesFrom(records);
  return pairs.length ? rememberMany(key, pairs) : Promise.resolve();
}

export function VehicleCatalogProvider({ records, children }) {
  const [stored, setStored] = useState([]);
  const pairs = vehiclesFrom(records);
  useEffect(() => {
    let live = true;
    const write = pairs.length ? rememberMany(key, pairs) : readCatalog(key);
    write.then(items => { if (live) setStored(items); }).catch(() => {});
    return () => { live = false; };
  }, [JSON.stringify(pairs)]);
  return <VehicleCatalog.Provider value={[...stored, ...pairs]}>{children}</VehicleCatalog.Provider>;
}

// Pass an explicit pair for identification, optional filters, or a compatibility row.
export default function VehicleFields({ make, model, onChange, remember = true, compact = false, records: scopedRecords }) {
  const shared = useContext(VehicleCatalog);
  const [stored, setStored] = useState([]);
  useEffect(() => {
    let live = true;
    readCatalog(key).then(items => { if (live) setStored(items); }).catch(() => {});
    return () => { live = false; };
  }, [make]);
  const records = scopedRecords ? vehiclesFrom(scopedRecords) : [...shared, ...stored];
  const makes = [...new Set([...records.map(item => item.label),
    ...(scopedRecords || []).map(item => item?.baraFata?.carMake || item?.carMake || item?.brand)].filter(Boolean))];
  const commitModel = value => {
    if (remember && fold(make) && fold(value)) rememberVehicles([{ make, model: value }]).then(items => {
      if (items) setStored(items);
    }).catch(() => {});
  };
  const Layout = compact ? FieldPair : React.Fragment;
  return <Layout>
    <SmartInput label="Marcă" value={make} catalog={remember ? 'carMake' : undefined} suggest entries={makes}
      onChangeText={value => onChange(value, fold(value) === fold(make) ? model : '')} />
    <SmartInput key={fold(make)} label="Model" value={model} suggest={!!fold(make)} entries={modelsFor(records, make)}
      onChangeText={value => onChange(make, value)} onConfirmValue={commitModel} />
  </Layout>;
}
