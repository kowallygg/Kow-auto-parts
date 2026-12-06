import { compatibleYearsOf } from '../../domain/years';
import { Button, IconButton, Text, View } from '../../components/Chrome';
import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { bumperGroups, bumperTypes } from '../../config/bumper';
import { componentsOf, fold, identity } from '../../domain/inventory';
import { readCatalog, remember } from '../../storage/catalog';
import { codeEntries } from '../../partSearch';
import QuantityStep from '../../components/QuantityStep';
import { groupQuantity, isPdc, pdcName } from '../../domain/pdc';
import SmartInput from '../../components/SmartInput';
import ComponentForm from '../../components/ComponentForm';
import { AssemblyStatus, FormCard, FormCheckbox, IdentificationFields } from '../../components/SpecialFormFields';
import { EMPTY, legacyAssemblyType, manualAssemblyStatus } from '../../domain/assembly';
import { presetPosition } from '../../config/accessoryPositions';

const defaults = { type: 'completa', bumperType: 'Standard' };
const standard = new Set(bumperGroups.flatMap(([, items]) => items.map(fold)));

function freshComponent(group) {
  return { id: identity(), group, name: group, position: presetPosition(group, 'bara_fata'), codes: [], photos: [], details: '' };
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
  const updateType = status => {
    const type = legacyAssemblyType(status);
    if (status !== EMPTY || !components.length) { update('type', type); return; }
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
  const equipment = (title, names, controls) => <FormCard key={title} title={title}>
    {names.map(name => {
      const current = components.filter(item => fold(item.group || item.name) === fold(name));
      const checked = current.length > 0;
      const remove = () => updateComponents(components.filter(item => !current.includes(item)));
      return <View key={name}>
        <FormCheckbox label={name} checked={checked} onPress={() => {
          if (!checked) updateComponents([...components, freshComponent(name)]);
          else Alert.alert('Elimină dotarea?', 'Codurile și asocierile completate pentru această dotare vor fi scoase din formular.', [
            { text: 'Anulează', style: 'cancel' }, { text: 'Elimină', style: 'destructive', onPress: remove },
          ]);
        }} />
        {checked && name === pdcName && <QuantityStep label="Total senzori PDC" value={pdcTotal}
          onChange={value => update('pdcTotal', value)} />}
        {current.map((item, index) => <ComponentForm formId="bara_fata" key={item.id} item={item} index={index} pdcTotal={pdcTotal} occupied={pdcGroups.filter(group => group.id !== item.id).flatMap(group => group.positions || [])} codeEntries={suggestions} parentPhotos={photos}
          onChange={next => updateComponents(components.map(old => old.id === item.id ? next : old))}
          onRemove={() => updateComponents(components.filter(old => old.id !== item.id))} />)}
        {checked && <IconButton icon="add" label={name === pdcName ? "+ Adaugă grup" : "+ Adaugă exemplar"} onPress={() => updateComponents([...components, freshComponent(name)])} />}
      </View>;
    })}
    {controls}
  </FormCard>;

  return <View>
    {!equipmentOnly && <IdentificationFields title="Identificare bară față" data={{ ...data, compatibleYears: compatibleYearsOf(data) }}
      stockParts={stockParts} entries={suggestions} status={<AssemblyStatus value={manualAssemblyStatus({ baraFata: data })} onChange={updateType} />}
      onChange={patch => onChange({
        ...data, schemaVersion: 1, components,
        ...('carMake' in patch ? { bumperType: 'Standard' } : {}),
        ...patch,
      })}>
      <Button title={`Tip bară · ${data.bumperType || 'Selectează'}`} onPress={() => setTypeOpen(!typeOpen)} />
      {typeOpen && <>
        <Text>Tipuri orientative pe marcă. Confirmă echiparea pentru modelul ales.</Text>
        {[...new Set(['Standard', ...(bumperTypes[make === 'vw' ? 'volkswagen' : make] || []), ...types.map(item => item.value), data.bumperType].filter(Boolean))]
          .map(type => <Button key={type} title={type} onPress={() => { update('bumperType', type); setTypeOpen(false); }} />)}
        <SmartInput label="Tip nou" value={newType} onChangeText={setNewType} />
        <Button title="+ Adaugă tip nou" onPress={addType} />
      </>}
    </IdentificationFields>}
    {!identificationOnly && (data.type !== 'goala' || components.length > 0) && <>
    {bumperGroups.map(([title, names]) => equipment(title, names))}
    {equipment('Dotări suplimentare', [...customNames.values()], <>
      <SmartInput label="Dotare nouă" value={extraName} onChangeText={setExtraName} />
      <Button title="+ Adaugă dotare nouă" onPress={addExtra} />
    </>)}
    </>}
    {!equipmentOnly && <FormCard><SmartInput label="Observații bară" value={data.observations || ''} onChangeText={text => update('observations', text)} multiline /></FormCard>}
  </View>;
}
