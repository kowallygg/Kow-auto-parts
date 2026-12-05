import { compatibleYearsOf } from '../../domain/years';
import CompatibilityFields from '../../components/CompatibilityFields';
import VehicleFields from '../../components/VehicleFields';
import { Button, IconButton, Pressable, Text, View } from '../../components/Chrome';
import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import { bumperGroups, bumperTypes } from '../../config/bumper';
import { codesOf, componentsOf, fold, identity } from '../../domain/inventory';
import { readCatalog, remember } from '../../storage/catalog';
import { codeEntries } from '../../partSearch';
import YearSelect from '../../components/YearSelect';
import QuantityStep from '../../components/QuantityStep';
import { groupQuantity, isPdc, pdcName } from '../../domain/pdc';
import { theme } from '../../config/theme';
import SmartInput from '../../components/SmartInput';
import ComponentForm, { CodeList } from '../../components/ComponentForm';

const identification = [
  ['color', 'Culoare'], ['colorCode', 'Cod vopsea'],
];
const defaults = { type: 'completa', bumperType: 'Standard' };
const standard = new Set(bumperGroups.flatMap(([, items]) => items.map(fold)));

function freshComponent(group) {
  const side = group.match(/ (stânga|dreapta)$/)?.[1];
  return { id: identity(), group, name: group, position: side || '', codes: [], photos: [], details: '' };
}

export default function BaraFataForm({ value, onChange, stockParts = [], photos = [], equipmentOnly = false, identificationOnly = false }) {
  const data = { ...defaults, ...value };
  if (data.bumperType === 'Alt tip' && data.customBumperType) data.bumperType = data.customBumperType;
  const components = componentsOf({ baraFata: data });
  const pdcGroups = components.filter(isPdc);
  const pdcTotal = data.pdcTotal ?? data.sensorCount ?? pdcGroups.reduce((sum, group) => sum + groupQuantity(group), 0);
  const [extras, setExtras] = useState([]);
  const [extraName, setExtraName] = useState('');
  const [newType, setNewType] = useState('');
  const [types, setTypes] = useState([]);
  const [typeOpen, setTypeOpen] = useState(false);
  const make = fold(data.carMake);
  const typeKey = `bumper-type-${JSON.stringify([make, fold(data.carModel), ''])}`;
  const customNames = new Map([...extras.map(item => item.value), ...components.map(item => item.group || item.name)]
    .filter(name => !standard.has(fold(name))).map(name => [fold(name), name]));
  const suggestions = codeEntries(stockParts);
  useEffect(() => {
    readCatalog('bara-fata-equipment').then(setExtras).catch(() => {});
  }, []);
  useEffect(() => {
    let live = true;
    setTypes([]);
    const legacyKey = `bumper-type-${JSON.stringify([make, fold(data.carModel), fold(data.generation)])}`;
    Promise.all([readCatalog(typeKey), ...(legacyKey === typeKey ? [] : [readCatalog(legacyKey)])])
      .then(items => { if (live) setTypes(items.flat()); }).catch(() => {});
    return () => { live = false; };
  }, [typeKey, make, data.carModel, data.generation]);

  const update = (key, next) => onChange({ ...data, schemaVersion: 1, components, [key]: next });
  const updateComponents = next => update('components', next);
  const updateType = type => {
    if (type !== 'goala' || !components.length) { update('type', type); return; }
    Alert.alert('Bară goală', 'Elimină accesoriile selectate pentru a folosi tipul Goală?', [
      { text: 'Renunță', style: 'cancel' },
      { text: 'Confirmă', onPress: () => onChange({ ...data, schemaVersion: 1, type, components: [] }) },
    ]);
  };
  const addExtra = async () => {
    const name = extraName.trim();
    if (!name) return;
    if (standard.has(fold(name)) || customNames.has(fold(name))) {
      Alert.alert('Dotare existentă', 'Selectează denumirea din listă.');
      return;
    }
    try {
      setExtras(await remember('bara-fata-equipment', name));
      updateComponents([...components, freshComponent(name)]);
      setExtraName('');
    } catch { Alert.alert('Eroare', 'Dotarea nu a putut fi memorată.'); }
  };
  const addType = async () => {
    if (!make || !fold(data.carModel) || !newType.trim()) {
      Alert.alert('Date incomplete', 'Completează marca, modelul și denumirea tipului.');
      return;
    }
    try {
      setTypes(await remember(typeKey, newType));
      update('bumperType', newType.trim());
      setTypeOpen(false);
      setNewType('');
    } catch { Alert.alert('Eroare', 'Tipul nu a putut fi memorat.'); }
  };
  const equipment = (title, names) => <View key={title} style={styles.section}>
    <Text style={styles.title}>{title}</Text>
    {names.map(name => {
      const current = components.filter(item => fold(item.group || item.name) === fold(name));
      const checked = current.length > 0;
      const remove = () => updateComponents(components.filter(item => !current.includes(item)));
      return <View key={name}>
        <Pressable style={styles.option} accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => {
          if (!checked) updateComponents([...components, freshComponent(name)]);
          else Alert.alert('Elimină dotarea?', 'Codurile și asocierile completate pentru această dotare vor fi scoase din formular.', [
            { text: 'Anulează', style: 'cancel' }, { text: 'Elimină', style: 'destructive', onPress: remove },
          ]);
        }}>
          <View style={[styles.checkbox, checked && styles.checked]} />
          <Text style={{ flex: 1 }}>{name}</Text>
        </Pressable>
        {checked && name === pdcName && <QuantityStep label="Total senzori PDC" value={pdcTotal}
          onChange={value => update('pdcTotal', value)} />}
        {current.map((item, index) => <ComponentForm key={item.id} item={item} index={index} pdcTotal={pdcTotal} occupied={pdcGroups.filter(group => group.id !== item.id).flatMap(group => group.positions || [])} codeEntries={suggestions} parentPhotos={photos}
          onChange={next => updateComponents(components.map(old => old.id === item.id ? next : old))}
          onRemove={() => updateComponents(components.filter(old => old.id !== item.id))} />)}
        {checked && <IconButton icon="add" label={name === pdcName ? "+ Adaugă grup" : "+ Adaugă exemplar"} onPress={() => updateComponents([...components, freshComponent(name)])} />}
      </View>;
    })}
  </View>;

  return <View>
    {!equipmentOnly && <View style={styles.section}>
      <Text style={styles.title}>Identificare bară față</Text>
      <View style={styles.option}>
        {[['completa', 'Completă'], ['incompleta', 'Incompletă'], ['goala', 'Goală']].map(([type, label]) => <Button key={type}
          color={data.type === type ? theme.success : theme.anthracite} title={label} onPress={() => updateType(type)} />)}
      </View>
      <VehicleFields make={data.carMake || ''} model={data.carModel || ''} onChange={(carMake, carModel) =>
        onChange({ ...data, schemaVersion: 1, components, carMake, carModel, bumperType: 'Standard' })} />
      <YearSelect label="An fabricație" value={data.year} onChange={value => update('year', value)} />
      <YearSelect label="Ani compatibili" multiple value={compatibleYearsOf(data)} onChange={value => update('compatibleYears', value)} />
      {identification.map(([key, label]) => <SmartInput key={key} label={label} catalog={key} value={String(data[key] || '')}
        entries={stockParts.map(part => part.baraFata?.[key] || part[key]).filter(Boolean)} onChangeText={text => update(key, text)} />)}
      <CompatibilityFields values={data.compatibilities} onChange={value => update('compatibilities', value)} />
      <Button title={`Tip bară · ${data.bumperType || 'Selectează'}`} onPress={() => setTypeOpen(!typeOpen)} />
      {typeOpen && <>
        <Text>Tipuri orientative pe marcă. Confirmă echiparea pentru modelul ales.</Text>
        {[...new Set(['Standard', ...(bumperTypes[make === 'vw' ? 'volkswagen' : make] || []), ...types.map(item => item.value), data.bumperType].filter(Boolean))]
          .map(type => <Button key={type} title={type} onPress={() => { update('bumperType', type); setTypeOpen(false); }} />)}
        <SmartInput label="Tip nou" value={newType} onChangeText={setNewType} />
        <Button title="+ Adaugă tip nou" onPress={addType} />
      </>}
      {[['oemCodes', 'Cod OEM'], ['producerCodes', 'Cod producător']].map(([key, label]) => <CodeList key={key} label={label}
        values={Array.isArray(data[key]) ? data[key] : codesOf(data[key])} onChange={next => update(key, next)} entries={suggestions} entryLabel="Bară față" />)}
    </View>}
    {!identificationOnly && (data.type !== 'goala' || components.length > 0) && <>
    {bumperGroups.map(([title, names]) => equipment(title, names))}
    {equipment('Dotări suplimentare', [...customNames.values()])}
    <SmartInput label="Dotare nouă" value={extraName} onChangeText={setExtraName} />
    <Button title="+ Adaugă dotare nouă" onPress={addExtra} />
    </>}
    {!equipmentOnly && <SmartInput label="Observații bară" value={data.observations || ''} onChangeText={text => update('observations', text)} multiline />}
  </View>;
}

const styles = StyleSheet.create({
  section: { backgroundColor: theme.surface, padding: 10, marginVertical: 6, borderWidth: 1, borderColor: theme.border, borderRadius: 10 },
  title: { color: theme.text, fontWeight: '700', fontSize: 16, marginBottom: 6 },
  option: { flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 44, flexWrap: 'wrap', borderBottomWidth: 1, borderColor: '#f1f5f9' },
  checkbox: { width: 18, height: 18, borderWidth: 1, bordercolor: theme.text, borderRadius: 4 },
  checked: { backgroundColor: '#15803d', borderColor: '#15803d' },
});
