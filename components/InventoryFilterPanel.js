import QrInput from './QrInput';
import { shelfFields, shelfLocation } from '../domain/partLocation';
import React from 'react';
import { Alert, Modal } from 'react-native';
import AppHeader from './AppHeader';
import PageScroll from './PageScroll';
import { Button, View } from './Chrome';
import SmartInput from './SmartInput';
import { readPrice } from '../domain/priceTotals';
import { filterOptions, matchesChoice, selectedValues, vehicleMake, vehicleModel } from '../domain/inventoryFilters';
import ActionTile from './ActionTile';
import { FormCheckbox } from './SpecialFormFields';
import { theme } from '../config/theme';

export const sharedFilters = [
  ['category', 'Categorie'], ['subcategory', 'Subcategorie'], ['donorCarId', 'Mașină donatoare'], ['lotId', 'Lot'],
];
export const amountFilters = [['priceCurrency', 'Monedă interval'], ['min', 'Valoare minimă'], ['max', 'Valoare maximă']];

export function sharedOptions(records, cars, lots, values) {
  const options = (data, key, label) => filterOptions(data, key, label);
  const scope = records.filter(item => matchesChoice(item.category, values.category));
  const vehicles = records.map(part => ({ make: vehicleMake(part), model: vehicleModel(part) }));
  return {
    make: options(vehicles, 'make'),
    model: options(vehicles.filter(row => matchesChoice(row.make, values.make)), 'model'),
    category: options(records, 'category', 'categoryName'),
    subcategory: options(scope, 'subcategory', 'subcategoryName'),
    donorCarId: options([...records, ...cars.map(car => ({ donorCarId: car.id, donorCarName: [car.brand, car.model, car.vin].filter(Boolean).join(' · ') }))], 'donorCarId', 'donorCarName'),
    lotId: options([...records, ...lots.map(lot => ({ lotId: lot.id, lotName: lot.name }))], 'lotId', 'lotName'),
    priceCurrency: filterOptions(records.map(item => readPrice(item.price, item.currency)).filter(Boolean), 'currency'),
  };
}

export function ActiveFilters({ value, fields, options, onChange }) {
  const active = [['make', 'Marcă'], ['model', 'Model'], ...fields].flatMap(([key, label]) =>
    selectedValues(value[key]).map(item => ({ key, label, item })));
  if (!active.length) return null;
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
    {active.map(({ key, label, item }) => <Button key={JSON.stringify([key, item])}
      title={`× ${label}: ${options[key]?.find(([id]) => id === item)?.[1] || item}`}
      onPress={() => onChange({ ...value, [key]: Array.isArray(value[key]) ? value[key].filter(entry => entry !== item) : '',
        ...(key === 'category' ? { subcategory: '' } : key === 'make' ? { model: '' } : {}) })} />)}
    <Button title="Șterge toate" onPress={() => onChange({})} />
  </View>;
}

const single = new Set(['period', 'sort', 'priceCurrency']);

export default function InventoryFilterPanel({ value, fields, optionsFor, onApply, onClose, validate, vehicleRecords, count }) {
  const [draft, setDraft] = React.useState(value);
  const [open, setOpen] = React.useState('');
  const options = optionsFor(draft);
  const set = (key, value) => setDraft(current => {
    const next = { ...current, [key]: value };
    const dependent = key === 'category' ? 'subcategory' : key === 'make' ? 'model' : null;
    if (dependent) {
      const allowed = new Set((optionsFor(next)[dependent] || []).map(([id]) => id));
      next[dependent] = selectedValues(current[dependent]).filter(item => allowed.has(item));
    }
    if (key === 'locationType' && selectedValues(value).length && !selectedValues(value).some(shelfLocation)) {
      Object.assign(next, { shelf: '', column: '', level: '' });
    }
    return next;
  });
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
        {(vehicleRecords ? [['make', 'Marcă'], ['model', 'Model'], ...fields] : fields)
          .filter(([, , visible]) => !visible || visible(draft)).map(([key, label, , keyboardType]) => {
          const values = selectedValues(draft[key]);
          const expanded = open === key;
          return <View key={key} style={{ gap: 3 }}>
            <ActionTile label={label} caption={label + ' · ' + (values.length ? values.join(', ') : 'Toate')}
              icon={expanded ? 'up' : 'chevron'} onPress={() => setOpen(expanded ? '' : key)} />
            {expanded && (options[key] && !shelfFields.some(([field]) => key === field) ?
              options[key].map(([id, title]) => <FormCheckbox key={id} label={title} checked={values.includes(id)} onPress={() =>
                set(key, single.has(key) ? id : values.includes(id) ? values.filter(value => value !== id) : [...values, id])} />)
              : key === 'qr' ? <QrInput label={label} search value={draft[key] || ''} onChangeText={value => set(key, value)} />
              : <SmartInput label={label} keyboardType={keyboardType || (['min', 'max'].includes(key) ? 'decimal-pad' : undefined)}
                entries={(options[key] || []).map(([id]) => id)} suggest={!!options[key]}
                value={draft[key] || ''} onChangeText={value => set(key, value)} />)}
          </View>;
        })}
        <ActionTile label="Aplică" caption={count ? `Arată ${count(draft)} rezultate` : 'Aplică'} onPress={apply} />
        <Button title="Resetează" onPress={() => setDraft({})} />
      </PageScroll>
    </View>
  </Modal>;
}
