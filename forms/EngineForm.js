import EngineLegacyBankFields, { bankEquipment } from './EngineLegacyBankFields';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import TurboLeafFields from './TurboLeafFields';
import { Button, View, Text } from '../components/Chrome';
import FieldPair from '../components/FieldPair';
import { FormCard, FormCheckbox } from '../components/SpecialFormFields';
import AssemblyCommercialFields from '../components/AssemblyCommercialFields';
import BodyworkFields from './caroserie/BodyworkFields';
import { engineSchema, engineSlots, engineRoots, coreSlots } from '../config/engineForms';
import { theme } from '../config/theme';
import EngineAnnexGroups from './EngineAnnexGroups';
import EngineSlotRows, { nextEngineSlot, slotItems } from './EngineSlotRows';

const rootFlags = [['Conține capac culbutori', 'Capac culbutori'], ['Conține baie ulei', 'Baie ulei']];

export default function EngineForm({ id, value, onChange, assembly, donorCars, engineLeaf, engineRole, ...props }) {
  const [active, setActive] = useState(null);
  const [showSides, setShowSides] = useState({});
  const slots = engineSlots({ subcategory: id, bodywork: value, engineLeaf, engineRole });
  const base = engineRole || engineLeaf && id === 'turbosuflanta' ? { id, noStatus: true } : engineSchema(id);
  const root = engineRoots.has(id);
  const vMode = !engineLeaf && ['chiulasa', 'capac_culbutori'].includes(id) && !!value?.flags?.['Motor V'];
  const compactGroup = !engineLeaf && !engineRole && (id === 'bloc_motor' || id === 'baie_ulei' || vMode);
  const flags = value?.flags || {};
  const oilSlots = id === 'baie_ulei' ? slots.map(slot => ({
    ...slot, name: slot.id === 'baie-jos' ? 'Semibaie inferioară' : slot.name,
  })) : [];
  const injected = compactGroup && id === 'bloc_motor' ? slots :
    compactGroup && id === 'baie_ulei' ? oilSlots : [];
  const vItems = id === 'capac_culbutori' && vMode ? ['Capac culbutori', ...(flags['Conține bușon ulei'] ? ['Bușon ulei'] : [])] : [];
  const schema = {
    ...base,
    ...(root ? { attributes: undefined } : {}),
    ...(injected.length ? { groups: base.groups.map((group, i) => i ? group :
      { ...group, items: [...group.items, ...injected.map(slot => ({ name: slot.name, inlineSlot: slot }))] }) } : {}),
    ...(vItems.length ? { groups: [{ title: 'Dotări', items: vItems }] } : {}),
  };
  const editorProps = { editor: assembly, cars: donorCars, active, setActive };
  const renderSide = (item, fallback) => {
    const parentPart = item.name === (id === 'chiulasa' ? 'Chiulasă' : 'Capac culbutori');
    const sides = slots.map(slot => parentPart ? { ...slot, name: item.name } :
      { ...slot, id: slot.id + '/' + encodeURIComponent(item.name), name: item.name, engineLeaf: true });
    const banks = slots.map(slot => slotItems(assembly, slot)[0]);
    const historical = banks.map(bank => bankEquipment(bank, item.name));
    const checked = showSides[item.name] || sides.some(slot => slotItems(assembly, slot).length) || historical.some(rows => rows.length);
    const unassigned = value?.components?.some(row => (row.group || row.name) === item.name);
    const check = () => {
      if (sides.some(slot => slotItems(assembly, slot).length) || historical.some(rows => rows.length)) {
        Alert.alert('Detalii pe părți', 'Retrage explicit fiecare exemplar dacă nu mai face parte din ansamblu.');
      } else setShowSides(current => ({ ...current, [item.name]: !checked }));
    };
    return <View key={item.name}>
      <FormCheckbox label={item.name} checked={!!checked} onPress={check} />
      {unassigned && <><Text>Exemplare istorice fără parte atribuită</Text>{fallback()}</>}
      {checked && <>
        <FieldPair>{sides.map((slot, index) => {
          const existing = slotItems(assembly, slot)[0];
          return <FormCheckbox key={slot.id} label={slot.position} checked={!!existing || !!historical[index]?.length}
            onPress={() => historical[index]?.length && !existing ? Alert.alert('Exemplar istoric', 'Datele rămân pe banca originală.') : existing ? assembly.removeInline(existing) : setActive(assembly.stage([nextEngineSlot(assembly, slot)]))} />;
        })}</FieldPair>
        {sides.map((slot, index) => <React.Fragment key={slot.id}>
          <EngineLegacyBankFields bank={banks[index]} name={item.name} editor={assembly} side={slot.position} />
          <EngineSlotRows {...editorProps} slot={slot} selection={false} repeat={!parentPart}
            opposite={slotItems(assembly, sides[1 - index])[0]} />
        </React.Fragment>)}
      </>}
    </View>;
  };
  const confirmFlagChange = (name, apply) => {
    if (!flags[name] || !['Motor V', 'Din două bucăți', 'Conține bușon ulei'].includes(name) ||
        (!value?.components?.length && !assembly.items.some(item => Number(item.quantity ?? 1) > 0))) return false;
    Alert.alert('Păstrezi piesele configurate?', 'Datele rămân legate de ansamblu. Retrage explicit o piesă dacă dorești să o detașezi.', [
      { text: 'Renunță', style: 'cancel' }, { text: 'Păstrează piesele', onPress: apply },
    ]);
    return true;
  };
  return <View>
    <BodyworkFields {...props} schema={schema} value={value} onChange={onChange} confirmFlagChange={confirmFlagChange}
      identificationFooter={root && <FieldPair>{rootFlags.map(([key, label]) => <FormCheckbox key={key} label={label} checked={!!flags[key]}
      onPress={() => onChange({ ...value, id, flags: { ...flags, [key]: !flags[key] } })} />)}</FieldPair>}
      renderAccessory={(item, fallback) => item.inlineSlot ?
        <EngineSlotRows key={item.name} {...editorProps} slot={item.inlineSlot} repeat={item.inlineSlot.engineRole === 'piston-set'} /> :
        vMode ? renderSide(item, fallback) : undefined} />
    {engineLeaf && id === 'turbosuflanta' && <TurboLeafFields value={value} onChange={onChange} />}
    {!root && !compactGroup && !!slots.length && <FormCard title="Componente">{slots.map(slot => {
      const item = slotItems(assembly, slot)[0];
      return <Button key={slot.id} title={slot.name} color={item ? theme.success : undefined} onPress={() => assembly.openSlot(slot, item)} />;
    })}</FormCard>}
    {id === 'motor_complet' && <EngineAnnexGroups slots={slots} editor={assembly} cars={donorCars} active={active} setActive={setActive} />}
    {!root && !compactGroup && slots.length > 0 && assembly.items.some(item => !coreSlots.some(slot => slot.id === item.assemblySlot)) &&
      <AssemblyCommercialFields editor={{ ...assembly, items: assembly.items.filter(item => !item.engineImplicit) }}
        cars={donorCars} sharedLocation={id === 'turbosuflanta'} />}
  </View>;
}
