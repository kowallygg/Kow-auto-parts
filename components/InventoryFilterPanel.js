import QrInput from './QrInput';
import { shelfFields, shelfLocation } from '../domain/partLocation';
import React from 'react';
import { Alert, Modal } from 'react-native';
import AppHeader from './AppHeader';
import PageScroll from './PageScroll';
import { Button, Text, View } from './Chrome';
import SmartInput from './SmartInput';
import VehicleFields from './VehicleFields';
import { readPrice } from '../domain/priceTotals';
import { filterOptions } from '../domain/inventoryFilters';
import { theme } from '../config/theme';

export const sharedFilters = [
  ['category', 'Categorie'], ['subcategory', 'Subcategorie'], ['donorCarId', 'Mașină donatoare'], ['lotId', 'Lot'],
];
export const amountFilters = [['priceCurrency', 'Monedă interval'], ['min', 'Valoare minimă'], ['max', 'Valoare maximă']];

function FilterPicker({ label, value, options, onChange }) {
  const [open, setOpen] = React.useState(false);
  return <View style={{ gap: 4 }}>
    <Button title={value ? `${label}: ${options.find(([key]) => key === value)?.[1] || value}` : label} onPress={() => setOpen(!open)} />
    {open && [['', 'Toate'], ...options].map(([key, name]) =>
      <Button key={key} title={name} onPress={() => { onChange(key); setOpen(false); }} color={key === value ? theme.success : undefined} />)}
  </View>;
}

export function sharedOptions(records, cars, lots, values) {
  const options = (data, key, label) => filterOptions(data, key, label);
  const scope = values.category ? records.filter(item => item.category === values.category) : records;
  return {
    category: options(records, 'category', 'categoryName'),
    subcategory: options(scope, 'subcategory', 'subcategoryName'),
    donorCarId: options([...records, ...cars.map(car => ({ donorCarId: car.id, donorCarName: [car.brand, car.model, car.vin].filter(Boolean).join(' · ') }))], 'donorCarId', 'donorCarName'),
    lotId: options([...records, ...lots.map(lot => ({ lotId: lot.id, lotName: lot.name }))], 'lotId', 'lotName'),
    priceCurrency: filterOptions(records.map(item => readPrice(item.price, item.currency)).filter(Boolean), 'currency'),
  };
}

export function ActiveFilters({ value, fields, options, onChange }) {
  const active = [['make', 'Marcă'], ['model', 'Model'], ...fields].filter(([key]) => value[key]);
  if (!active.length) return null;
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
    {active.map(([key, label]) => <Button key={key} title={`× ${label}: ${options[key]?.find(([id]) => id === value[key])?.[1] || value[key]}`}
      onPress={() => onChange({ ...value, [key]: '', ...(key === 'category' ? { subcategory: '' } : key === 'make' ? { model: '' } : {}) })} />)}
  </View>;
}

export default function InventoryFilterPanel({ value, fields, optionsFor, onApply, onClose, validate, vehicleRecords = [] }) {
  const [draft, setDraft] = React.useState(value);
  const options = optionsFor(draft);
  const set = (key, value) => setDraft(current => ({ ...current, [key]: value,
    ...(key === 'category' ? { subcategory: '' } : {}),
    ...(key === 'locationType' && value && !shelfLocation(value) ? { shelf: '', column: '', level: '' } : {}),
  }));
  const apply = () => {
    const low = draft.min ? readPrice(draft.min) : null;
    const high = draft.max ? readPrice(draft.max) : null;
    if (draft.min && !low || draft.max && !high || low && high && low.amount > high.amount || (validate && !validate(draft))) {
      Alert.alert('Filtre invalide', 'Verifică intervalul și valorile introduse.');
      return;
    }
    onApply(draft);
  };
  return <Modal onRequestClose={onClose} animationType="slide">
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <AppHeader title="Filtre" onBack={onClose} />
      <PageScroll header={false} contentContainerStyle={{ padding: 10, gap: 6 }}>
        <VehicleFields make={draft.make || ''} model={draft.model || ''} remember={false} records={vehicleRecords}
          onChange={(make, model) => setDraft(current => ({ ...current, make, model }))} />
        {fields.filter(([, , visible]) => !visible || visible(draft)).map(([key, label, , keyboardType]) =>
          key === 'qr' ? <QrInput key={key} label={label} search value={draft[key] || ''} onChangeText={value => set(key, value)} />
            : shelfFields.some(([field]) => key === field) ? <SmartInput key={key} label={label} suggest
            entries={(options[key] || []).map(([option]) => option)} value={draft[key] || ''} onChangeText={value => set(key, value)} />
            : options[key] ? <FilterPicker key={key} label={label} value={draft[key]} options={options[key]} onChange={value => set(key, value)} />
            : <SmartInput key={key} label={label} keyboardType={keyboardType || (['min', 'max'].includes(key) ? 'decimal-pad' : undefined)} value={draft[key] || ''} onChangeText={value => set(key, value)} />)}
        <Button title="Aplică" color={theme.ruby} onPress={apply} />
        <Button title="Resetează" onPress={() => onApply({})} />
      </PageScroll>
    </View>
  </Modal>;
}
