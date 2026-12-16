import React from 'react';
import SmartInput from '../components/SmartInput';
import { Button, View } from '../components/Chrome';
import { FormCard } from '../components/SpecialFormFields';
import AssemblyCommercialFields from '../components/AssemblyCommercialFields';
import BodyworkFields from './caroserie/BodyworkFields';
import { engineSchema, engineSlots, engineRoots, coreSlots } from '../config/engineForms';
import { engineGroups } from '../config/engineCatalog';
import { theme } from '../config/theme';

export default function EngineForm({ id, value, onChange, assembly, donorCars, engineLeaf, engineRole, ...props }) {
  const [expanded, setExpanded] = React.useState('');
  const [additionalSlots, setAdditionalSlots] = React.useState({});
  const schema = engineRole ? { id, noStatus: true } : engineLeaf && id === 'turbosuflanta' ? { id, noStatus: true } : engineSchema(id);
  const slots = engineSlots({ subcategory: id, bodywork: value, engineLeaf, engineRole });
  const button = slot => {
    const item = assembly.items.find(row => row.assemblySlot === slot.id && Number(row.quantity ?? 1) > 0);
    return <Button key={slot.id} title={slot.name} color={item ? theme.success : undefined} onPress={() => assembly.openSlot(slot, item)} />;
  };
  const repeatable = slot => {
    const assigned = assembly.items.filter(row => row.assemblySlot === slot.id || row.assemblySlot?.startsWith(slot.id + '/'));
    const number = Math.max(1, additionalSlots[slot.id] || 1,
      ...assigned.map(row => Number(row.assemblySlot.split('/').at(-1)) || 1));
    return <React.Fragment key={slot.id}>
      {Array.from({ length: number }, (_, i) => button(i === 0 ? slot :
        { ...slot, id: slot.id + '/' + (i + 1), name: slot.name + ' · ' + (i + 1) }))}
      {assigned.some(row => row.assemblySlot === (number === 1 ? slot.id : slot.id + '/' + number) && Number(row.quantity ?? 1) > 0) &&
        <Button title={'Adaugă exemplar · ' + slot.name} color={theme.success}
          onPress={() => setAdditionalSlots(current => ({ ...current, [slot.id]: number + 1 }))} />}
    </React.Fragment>;
  };
  return <View>
    <BodyworkFields {...props} schema={schema} value={value} onChange={onChange} />
    {engineLeaf && id === 'turbosuflanta' && <FormCard>
      {['Poziție turbină', 'Tip turbină'].map(label => <SmartInput key={label} label={label}
        value={value?.fields?.[label] || ''} onChangeText={text => onChange({ ...value, id, fields: { ...value?.fields, [label]: text } })} />)}
      <SmartInput label="Observații turbină" multiline value={value?.fields?.Observații || ''}
        onChangeText={text => onChange({ ...value, id, fields: { ...value?.fields, Observații: text } })} />
    </FormCard>}
    {!engineRoots.has(id) && slots.length > 0 && <FormCard title="Componente">{slots.map(slot => slot.engineRole === 'piston-set' ? repeatable(slot) : button(slot))}</FormCard>}
    {id === 'motor_complet' && <FormCard title="Anexe motor">
      {engineGroups.map(group => <React.Fragment key={group.id}>
        <Button title={group.name} onPress={() => setExpanded(current => current === group.id ? '' : group.id)} />
        {expanded === group.id && slots.filter(slot => !slot.engineCore && group.children.some(item => item.id === slot.subcategory)).map(repeatable)}
      </React.Fragment>)}
    </FormCard>}
    {slots.length > 0 && assembly.items.some(item => !coreSlots.some(slot => slot.id === item.assemblySlot)) &&
      <AssemblyCommercialFields editor={{ ...assembly, items: assembly.items.filter(item => !item.engineImplicit) }}
        cars={donorCars} sharedLocation={id === 'turbosuflanta'} />}
  </View>;
}
