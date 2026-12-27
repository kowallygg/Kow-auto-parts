import DoorPositionFields from '../../components/DoorPositionFields';
import { doorPosition } from '../../domain/positionCompatibility';
import React, { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { Button, IconButton, Text, View } from '../../components/Chrome';
import ComponentForm, { EquipmentFrame } from '../../components/ComponentForm';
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
import { COMPLETE, EMPTY } from '../../domain/assembly';
import { presetPosition } from '../../config/accessoryPositions';
import { AssemblyStatus, FormCard, FormCheckbox as Toggle, IdentificationFields } from '../../components/SpecialFormFields';

const finishes = ['Facelift', 'Non-facelift'];
export const materials = ['Metal', 'Aluminiu', 'Plastic', 'Carbon'];
export const mirrorFlags = [
  'Reglaj electric', 'Rabatabilă electric', 'Încălzire', 'Memorie', 'Heliomată (antiorbire automată)',
  'Senzor unghi mort', 'Cameră 360°', 'Semnalizator integrat', 'Iluminare sol', 'Coborâre automată la marșarier',
];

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
  const properties = (schema?.fields || []).filter(field => field.catalog && data.fields?.[field.name] &&
    (!field.vehicle || fold(make) && fold(model))).map(field => remember(optionCatalogKey(schema, field, make, model), data.fields[field.name]));
  const accessoryFields = (schema?.groups || []).flatMap(group => group.items.filter(item => item.fields));
  const accessories = (data.components || []).flatMap(item =>
    (accessoryFields.find(definition => definition.name === groupName(item))?.fields || [])
      .filter(field => field.catalog && fold(item[field.key]))
      .map(field => remember(field.catalog, item[field.key])));
  return Promise.all([...properties, ...accessories]);
}

const descriptor = item => typeof item === 'string' ? { name: item } : item;
const groupName = item => item.group || item.name;
const newComponent = (name, when, formId) => ({ id: identity(), group: name, name, codes: [], photos: [],
  position: presetPosition(name, formId),
  ...(when ? { when } : {}),
});

export default function BodyworkFields({ schema, value, onChange, photos = [], stockParts = [], make = '', model = '', identification, renderExtra, renderAccessory, confirmFlagChange, identificationFooter }) {
  const data = value || {};
  const components = data.components || [];
  const extrasKey = `equipment/${schema.catalogScope || schema.id}`;
  const [extras, setExtras] = useState([]);
  const [extraName, setExtraName] = useState('');
  const addingExtra = useRef(false);
  const [sectionOpen, setSectionOpen] = useState(false);
  const reserved = [...(schema.groups || []).flatMap(group => group.items.map(item => descriptor(item).name)), ...(schema.attributes || []).map(item => descriptor(item).name),
    ...(schema.sections?.names || []), ...(schema.retired || [])];
  const custom = [...new Map([...extras.map(item => item.value), ...(schema.catalogScope ? [] : components.filter(item => !item.when && !item.slot).map(groupName))]
    .filter(name => !reserved.some(label => fold(label) === fold(name))).map(name => [fold(name), name])).values()];
  const codes = codeEntries(stockParts);
  const pdc = components.filter(isPdc);
  const pdcTotal = data.pdcTotal ?? pdc.length;
  const flagConditions = Object.fromEntries((schema.attributes || []).filter(item => typeof item !== 'string' && item.when).map(item => [item.name, item.when]));
  const commit = patch => onChange({ ...data, id: schema.id, schemaVersion: 1, flagConditions, ...patch });
  const putComponents = next => commit({ components: next });
  const setField = (name, fieldValue) => commit({ fields: { ...data.fields, [name]: fieldValue } });
  const flipFlag = name => {
    const apply = () => commit({ flags: { ...data.flags, [name]: !data.flags?.[name] } });
    if (!confirmFlagChange?.(name, apply)) apply();
  };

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
      putComponents([...components, newComponent(name, undefined, schema.id)]);
      setExtraName('');
    } catch { Alert.alert('Eroare', 'Dotarea nu a putut fi memorată.'); }
    finally { addingExtra.current = false; }
  };

  const attribute = name => {
    const checked = data.flags?.[name] ?? components.some(item => groupName(item) === name);
    return <Toggle key={name} label={name} checked={checked}
      onPress={() => {
        const apply = () => commit({ flags: { ...data.flags, [name]: !checked } });
        if (!confirmFlagChange?.(name, apply)) apply();
      }} />;
  };
  const accessory = (definition, when, section = false) => {
    const { name, flags, hidePosition, fields, alternativeTo, positionCompatibility } = descriptor(definition);
    const matches = components.filter(item => fold(groupName(item)) === fold(name));
    const add = () => {
      const physical = positionCompatibility ? doorPosition(identification?.data?.position) : undefined;
      const insert = () => putComponents([...components, { ...newComponent(name, when, schema.id),
        ...(physical ? { position: physical, positionCompatibility: [physical] } : {}) }]);
      if (!alternativeTo || !components.some(item => groupName(item) === alternativeTo)) {
        insert();
        return;
      }
      Alert.alert('Exemplare fizice distincte?', `„${name}” și „${alternativeTo}” se înregistrează separat numai dacă sunt două piese fizice diferite.`, [
        { text: 'Renunță', style: 'cancel' }, { text: 'Sunt distincte', onPress: insert },
      ]);
    };
    return <EquipmentFrame key={name} active={matches.length > 0}>
      {!section && <Toggle label={name} checked={!!matches.length} onPress={() => {
        if (!matches.length) add();
        else Alert.alert('Elimină dotarea?', name, [
          { text: 'Renunță', style: 'cancel' },
          { text: 'Elimină', style: 'destructive', onPress: () => putComponents(components.filter(item => !matches.includes(item))) },
        ]);
      }} />}
      {name === pdcName && matches.length > 0 && <QuantityStep label="Total senzori PDC" value={pdcTotal} onChange={value => commit({ pdcTotal: value })} />}
      {matches.map((item, index) => {
        const position = (positionCompatibility && doorPosition(identification?.data?.position)) || presetPosition(name, schema.id);
        const update = next => putComponents(components.map(old => old.id === item.id ? { ...next, ...(position ? { position } : {}) } : old));
        return <ComponentForm afterCodes={positionCompatibility ? <DoorPositionFields physical={position || item.position}
          values={item.positionCompatibility} onChange={values => update({ ...item, positionCompatibility: values })} /> : null} onAdd={!section && index === matches.length - 1 ? add : undefined} formId={schema.id} fields={fields} key={item.id} item={item} index={index} codeEntries={codes} parentPhotos={photos}
          hidePosition={section || hidePosition} pdcTotal={pdcTotal} occupied={pdc.filter(group => group.id !== item.id).flatMap(group => group.positions || [])}
          onChange={update} onRemove={() => putComponents(components.filter(old => old.id !== item.id))}>
          {flags?.map(flag => <Toggle key={flag} label={flag} checked={!!item.attributes?.[flag]}
            onPress={() => update({ ...item, attributes: { ...item.attributes, [flag]: !item.attributes?.[flag] } })} />)}
        </ComponentForm>;
      })}
    </EquipmentFrame>;
  };

  const sectionRule = schema.sections?.when;
  const showSections = sectionRule && isEquipmentActive({ when: sectionRule }, data);
  const status = !schema.noStatus && (schema.groups || schema.sections) && <AssemblyStatus masculine={schema.masculine} value={data.state || COMPLETE} onChange={state => commit({ state })} />;
  const properties = <>
    {(schema.setComplete || schema.oemFlag) && <View style={{ flexDirection: 'row', gap: 5 }}>
      {schema.setComplete && <View style={{ flex: 1 }}>{attribute('Set complet')}</View>}
      {schema.oemFlag && <View style={{ flex: 1 }}>{attribute('OEM')}</View>}
    </View>}
    {(schema.fields || []).filter(field => !field.visible || field.visible(data)).map(field => <Options key={field.name} label={field.name} value={data.fields?.[field.name]}
      options={typeof field.options === 'function' ? field.options(make, model) : field.options} onChange={value => setField(field.name, value)}
      vehicleRequired={field.vehicle && (!fold(make) || !fold(model))}
      catalog={field.catalog ? optionCatalogKey(schema, field, make, model) : undefined} />)}
    {schema.yesNo && <Options label={schema.yesNo} options={['Da', 'Nu']} value={data.fields?.[schema.yesNo]} onChange={value => setField(schema.yesNo, value)} />}
    {!identification && schema.compatibility && <>
      <YearSelect label="Ani compatibili" multiple value={data.years} onChange={years => commit({ years })} />
      <CompatibilityFields values={data.compatibilities} onChange={compatibilities => commit({ compatibilities })} />
    </>}
  </>;
  return <View>
    {identification ? <IdentificationFields {...identification} stockParts={stockParts} entries={codes} status={status}>
      {properties}
      {identificationFooter}
    </IdentificationFields> : <>{status}{properties}</>}
    {(schema.facelift || schema.attributes && (!schema.attributesPerPosition || !components.some(item => item.slot))) && <FormCard title="Caracteristici">
    {schema.facelift && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
      {finishes.map(label => <Button key={label} title={label} color={data.flags?.[label] ? theme.success : undefined} onPress={() => flipFlag(label)} />)}
    </View>}
    {schema.attributes?.map(descriptor).filter(item => isEquipmentActive(item, data)).map(item => attribute(item.name))}
    </FormCard>}
    {renderExtra?.({ data, onChange: commit, photos, codes })}
    {schema.defects && <FormCard title="Defecte">
      {schema.defects.map(attribute)}
      <SmartInput label="Alte defecte" value={data.fields?.['Alte defecte'] || ''} onChangeText={value => setField('Alte defecte', value)} />
    </FormCard>}
    {data.state !== EMPTY && (schema.groups || []).filter(group => isEquipmentActive(group, data)).map(group =>
      <FormCard key={group.title} title={group.title}>
        {group.items.map(descriptor).filter(item => isEquipmentActive(item, data)).map(item => item.attribute ? attribute(item.name) : renderAccessory?.(item, () => accessory(item, item.when || group.when)) ?? accessory(item, item.when || group.when))}
        {!!group.hint && <Text>{group.hint}</Text>}
      </FormCard>)}
    {schema.historicalEquipment?.filter(name => components.some(item => groupName(item) === name)).map(name =>
      <FormCard key={name} title={'Dotare istorică · ' + name}>{accessory(name, undefined, true)}</FormCard>)}
    {showSections && data.state !== EMPTY && <FormCard title="Secțiuni">
      <IconButton icon="add" label="Adaugă secțiune" onPress={() => setSectionOpen(!sectionOpen)} />
      {sectionOpen && schema.sections.names.filter(name => !components.some(item => groupName(item) === name)).map(name =>
        <Button key={name} title={name} onPress={() => { putComponents([...components, newComponent(name, sectionRule, schema.id)]); setSectionOpen(false); }} />)}
      {schema.sections.names.map(name => accessory(name, sectionRule, true))}
    </FormCard>}
    {schema.extras && data.state !== EMPTY && <FormCard title="Dotări suplimentare">
      {custom.map(name => accessory(name))}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}><SmartInput label="Dotare nouă" value={extraName} onChangeText={setExtraName} onConfirmValue={addExtra} /></View>
        <IconButton icon="add" label="Adaugă dotare nouă" onPress={addExtra} />
      </View>
    </FormCard>}
  </View>;
}
