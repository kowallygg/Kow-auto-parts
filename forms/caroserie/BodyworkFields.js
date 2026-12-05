import React, { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { Button, IconButton, Pressable, Text, View } from '../../components/Chrome';
import ComponentForm from '../../components/ComponentForm';
import CompatibilityFields from '../../components/CompatibilityFields';
import QuantityStep from '../../components/QuantityStep';
import SmartInput from '../../components/SmartInput';
import YearSelect from '../../components/YearSelect';
import { fold, identity } from '../../domain/inventory';
import { isEquipmentActive } from '../../domain/bodywork';
import { isPdc, pdcName } from '../../domain/pdc';
import { codeEntries } from '../../partSearch';
import { readCatalog, remember } from '../../storage/catalog';
import { theme } from '../../config/theme';

const finishes = ['Facelift', 'Non-facelift'];
export const materials = ['Metal', 'Aluminiu', 'Plastic', 'Carbon'];
export const mirrorFlags = [
  'Reglaj electric', 'Rabatabilă electric', 'Încălzire', 'Memorie', 'Heliomată (antiorbire automată)',
  'Senzor unghi mort', 'Cameră 360°', 'Semnalizator integrat', 'Iluminare sol', 'Coborâre automată la marșarier',
];

export function Toggle({ label, checked, onPress }) {
  return <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked }} onPress={onPress}
    style={{ flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 40 }}>
    <View style={{ width: 18, height: 18, borderWidth: 1, borderColor: theme.border, borderRadius: 4, backgroundColor: checked ? theme.success : theme.surface }}>
      {checked && <Text style={{ color: theme.inverse, textAlign: 'center', fontSize: 12 }}>✓</Text>}
    </View>
    <Text style={{ flex: 1 }}>{label}</Text>
  </Pressable>;
}

function Options({ label, value, options, onChange, catalog, vehicleRequired }) {
  const [open, setOpen] = useState(false);
  if (vehicleRequired) return <Text>Completează marca și modelul pentru a alege tipul barei.</Text>;
  return <View style={{ gap: 4 }}>
    {catalog ? <SmartInput label={label} value={value || ''} catalog={catalog} entries={options} onChangeText={value => {
        const standard = options.find(option => fold(option) === fold(value));
        onChange(standard || value);
      }} /> :
      <Button title={value || label} onPress={() => setOpen(!open)} />}
    {!catalog && open && options.map(option => <Button key={option} title={option}
      onPress={() => { onChange(value === option ? '' : option); setOpen(false); }} />)}
  </View>;
}

export function optionCatalogKey(schema, field, make, model) {
  return `${schema.id}/${field.name}${field.vehicle ? '/' + JSON.stringify([fold(make), fold(model)]) : ''}`;
}

export function rememberBodyworkFields(schema, data, make, model) {
  return Promise.all((schema?.fields || []).filter(field => field.catalog && data.fields?.[field.name] &&
    (!field.vehicle || fold(make) && fold(model))).map(field => remember(optionCatalogKey(schema, field, make, model), data.fields[field.name])));
}

const descriptor = item => typeof item === 'string' ? { name: item } : item;
const groupName = item => item.group || item.name;
const newComponent = (name, when) => ({ id: identity(), group: name, name, codes: [], photos: [],
  position: name.endsWith('stânga') ? 'Stânga' : name.endsWith('dreapta') ? 'Dreapta' : '',
  ...(when ? { when } : {}),
});

export default function BodyworkFields({ schema, value, onChange, photos = [], stockParts = [], make = '', model = '' }) {
  const data = value || {};
  const components = data.components || [];
  const extrasKey = `equipment/${schema.id}`;
  const [extras, setExtras] = useState([]);
  const [extraName, setExtraName] = useState('');
  const addingExtra = useRef(false);
  const [sectionOpen, setSectionOpen] = useState(false);
  const known = (schema.groups || []).flatMap(group => group.items.map(descriptor).filter(item => !item.attribute).map(item => item.name));
  const reserved = [...(schema.groups || []).flatMap(group => group.items.map(item => descriptor(item).name)), ...(schema.attributes || []).map(item => descriptor(item).name),
    ...(schema.sections?.names || [])];
  const custom = [...new Map([...extras.map(item => item.value), ...components.filter(item => !item.when).map(groupName)]
    .filter(name => !known.some(label => fold(label) === fold(name))).map(name => [fold(name), name])).values()];
  const codes = codeEntries(stockParts);
  const pdc = components.filter(isPdc);
  const pdcTotal = data.pdcTotal ?? pdc.length;
  const flagConditions = Object.fromEntries((schema.attributes || []).filter(item => typeof item !== 'string' && item.when).map(item => [item.name, item.when]));
  const commit = patch => onChange({ ...data, id: schema.id, schemaVersion: 1, flagConditions, ...patch });
  const putComponents = next => commit({ components: next });
  const setField = (name, fieldValue) => commit({ fields: { ...data.fields, [name]: fieldValue } });
  const flipFlag = name => commit({ flags: { ...data.flags, [name]: !data.flags?.[name] } });

  useEffect(() => {
    if (!schema.extras) return;
    let active = true;
    readCatalog(extrasKey).then(items => { if (active) setExtras(items); }).catch(() => {});
    return () => { active = false; };
  }, [schema.extras, extrasKey]);

  const addExtra = async () => {
    const name = extraName.trim();
    if (!name || addingExtra.current || [...reserved, ...custom].some(label => fold(label) === fold(name))) return;
    addingExtra.current = true;
    try {
      setExtras(await remember(extrasKey, name));
      putComponents([...components, newComponent(name)]);
      setExtraName('');
    } catch { Alert.alert('Eroare', 'Dotarea nu a putut fi memorată.'); }
    finally { addingExtra.current = false; }
  };

  const attribute = name => <Toggle key={name} label={name} checked={!!data.flags?.[name]} onPress={() => flipFlag(name)} />;
  const accessory = (definition, when, section = false) => {
    const { name, flags, hidePosition } = descriptor(definition);
    const matches = components.filter(item => groupName(item) === name);
    const add = () => putComponents([...components, newComponent(name, when)]);
    return <View key={name}>
      {!section && <Toggle label={name} checked={!!matches.length} onPress={() => {
        if (!matches.length) add();
        else Alert.alert('Elimină dotarea?', name, [
          { text: 'Renunță', style: 'cancel' },
          { text: 'Elimină', style: 'destructive', onPress: () => putComponents(components.filter(item => !matches.includes(item))) },
        ]);
      }} />}
      {name === pdcName && matches.length > 0 && <QuantityStep label="Total senzori PDC" value={pdcTotal} onChange={value => commit({ pdcTotal: value })} />}
      {matches.map((item, index) => {
        const update = next => putComponents(components.map(old => old.id === item.id ? next : old));
        return <ComponentForm key={item.id} item={item} index={index} codeEntries={codes} parentPhotos={photos}
          hidePosition={section || hidePosition} pdcTotal={pdcTotal} occupied={pdc.filter(group => group.id !== item.id).flatMap(group => group.positions || [])}
          onChange={update} onRemove={() => putComponents(components.filter(old => old.id !== item.id))}>
          {flags?.map(flag => <Toggle key={flag} label={flag} checked={!!item.attributes?.[flag]}
            onPress={() => update({ ...item, attributes: { ...item.attributes, [flag]: !item.attributes?.[flag] } })} />)}
        </ComponentForm>;
      })}
      {!section && !!matches.length && <IconButton icon="add" label={name === pdcName ? '+ Adaugă grup' : '+ Adaugă exemplar'} onPress={add} />}
    </View>;
  };

  const sectionRule = schema.sections?.when;
  const showSections = sectionRule && isEquipmentActive({ when: sectionRule }, data);
  return <View style={{ gap: 5 }}>
    {schema.states && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
      {schema.states.map(state => <Button key={state} title={state} color={(data.state || schema.states[0]) === state ? theme.success : undefined}
        onPress={() => commit({ state })} />)}
    </View>}
    {(schema.fields || []).map(field => <Options key={field.name} label={field.name} value={data.fields?.[field.name]}
      options={typeof field.options === 'function' ? field.options(make, model) : field.options} onChange={value => setField(field.name, value)}
      vehicleRequired={field.vehicle && (!fold(make) || !fold(model))}
      catalog={field.catalog ? optionCatalogKey(schema, field, make, model) : undefined} />)}
    {schema.facelift && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
      {finishes.map(label => <Button key={label} title={label} color={data.flags?.[label] ? theme.success : undefined} onPress={() => flipFlag(label)} />)}
    </View>}
    {schema.yesNo && <Options label={schema.yesNo} options={['Da', 'Nu']} value={data.fields?.[schema.yesNo]} onChange={value => setField(schema.yesNo, value)} />}
    {schema.compatibility && <>
      <YearSelect label="Ani compatibili" multiple value={data.years} onChange={years => commit({ years })} />
      <CompatibilityFields values={data.compatibilities} onChange={compatibilities => commit({ compatibilities })} />
    </>}
    {schema.attributes?.map(descriptor).filter(item => isEquipmentActive(item, data)).map(item => attribute(item.name))}
    {data.state !== 'Goală' && (schema.groups || []).filter(group => isEquipmentActive(group, data)).map(group =>
      <View key={group.title} style={{ gap: 4 }}>
        <Text style={{ fontWeight: '800' }}>{group.title}</Text>
        {group.items.map(descriptor).map(item => item.attribute ? attribute(item.name) : accessory(item, group.when))}
        {!!group.hint && <Text>{group.hint}</Text>}
      </View>)}
    {showSections && <View>
      <IconButton icon="add" label="Adaugă secțiune" onPress={() => setSectionOpen(!sectionOpen)} />
      {sectionOpen && schema.sections.names.filter(name => !components.some(item => groupName(item) === name)).map(name =>
        <Button key={name} title={name} onPress={() => { putComponents([...components, newComponent(name, sectionRule)]); setSectionOpen(false); }} />)}
      {schema.sections.names.map(name => accessory(name, sectionRule, true))}
    </View>}
    {schema.extras && data.state !== 'Goală' && <>
      <Text style={{ fontWeight: '800' }}>Dotări suplimentare</Text>
      {custom.map(name => accessory(name))}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}><SmartInput label="Dotare nouă" value={extraName} onChangeText={setExtraName} onConfirmValue={addExtra} /></View>
        <IconButton icon="add" label="Adaugă dotare nouă" onPress={addExtra} />
      </View>
    </>}
  </View>;
}
