import TurboLeafFields from './TurboLeafFields';
import React from 'react';
import { Alert } from 'react-native';
import { Button, IconButton, Text, View } from '../components/Chrome';
import { FormCheckbox } from '../components/SpecialFormFields';
import { useAssemblyEditor } from '../components/AssemblyEditor';
import { engineSchema, engineSlots } from '../config/engineForms';
import EngineInlinePart from './EngineInlinePart';
import BodyworkFields from './caroserie/BodyworkFields';

export const slotItems = (editor, slot) => editor.items.filter(row => Number(row.quantity ?? 1) > 0 &&
  (row.assemblySlot === slot.id || row.assemblySlot?.startsWith(slot.id + '/') && /^\d+$/.test(row.assemblySlot.slice(slot.id.length + 1))));

export function nextEngineSlot(editor, slot) {
  const occupied = new Set([...editor.items.map(row => row.assemblySlot), ...editor.plan.map(row => row.slot)]);
  if (!occupied.has(slot.id)) return slot;
  let index = 2;
  while (occupied.has(slot.id + '/' + index)) index++;
  return { ...slot, id: slot.id + '/' + index };
}

const technical = ['engineCode', 'compatibleEngineCodes', 'compatibleYears', 'compatibilities', 'fuelType', 'displacementCc', 'power',
  'oemCodes', 'oemCode', 'producerCodes', 'producerCode', 'observations', 'condition', 'verification'];

function copyTechnical(editor, from, to) {
  const patch = Object.fromEntries(technical.filter(key => from[key] !== undefined).map(key => [key, from[key]]));
  if (Object.keys(patch).some(key => to[key] && JSON.stringify(to[key]) !== JSON.stringify(patch[key]))) {
    Alert.alert('Înlocuiești detaliile tehnice?', 'QR-ul, fotografiile și prețul rămân proprii piesei.', [
      { text: 'Renunță', style: 'cancel' }, { text: 'Copiază', onPress: () => editor.patchCommercial(to, patch) },
    ]);
  } else editor.patchCommercial(to, patch);
}

function InlineDetails({ item, editor, cars, close, opposite }) {
  const schema = engineSchema(item.subcategory);
  const nested = useAssemblyEditor(item, editor.stock, editor.childrenFor(item) || [], update => editor.replaceChildren(item, update));
  const childSlots = engineSlots(item);
  const [active, setActive] = React.useState(null);
  return <EngineInlinePart item={item} editor={editor} cars={cars} onConfirm={close}
    sharedLocation={item.subcategory === 'turbosuflanta' && item.engineLeaf}>
    {!!opposite && <Button title={'Copiază detaliile tehnice din ' + opposite.position}
      onPress={() => copyTechnical(editor, opposite, item)} />}
    {!item.engineLeaf && !item.engineRole && schema && <BodyworkFields schema={schema} value={item.bodywork}
      photos={item.photos} stockParts={editor.stock} make={item.carMake} model={item.carModel}
      onChange={bodywork => editor.patchCommercial(item, { bodywork })} />}
    {item.engineLeaf && item.subcategory === 'turbosuflanta' && <TurboLeafFields value={item.bodywork}
      onChange={bodywork => editor.patchCommercial(item, { bodywork })} />}
    {childSlots.map(slot => <EngineSlotRows key={slot.id} slot={slot} editor={{ ...nested, setDialog: editor.setDialog }} cars={cars}
      active={active} setActive={setActive} />)}
  </EngineInlinePart>;
}

export default function EngineSlotRows({ slot, editor, cars, active, setActive, selection = true, repeat = false, opposite }) {
  const rows = slotItems(editor, slot);
  const add = () => setActive(editor.stage([nextEngineSlot(editor, slot)]));
  return <View style={{ gap: 3 }}>
    {selection && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <FormCheckbox label={slot.name} style={{ flex: 1 }} checked={!!rows.length}
        onPress={() => rows.length ? editor.removeInline(rows[0]) : add()} />
      {!rows.length && <IconButton label={'Asociază din stoc · ' + slot.name} icon="box" onPress={() => editor.chooseStock(nextEngineSlot(editor, slot))} />}
    </View>}
    {rows.map(item => <View key={item.id}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
        <View style={{ flex: 1 }}>
          <Button title={item.partName + (item.position ? ' · ' + item.position : '') + ' · Inclus' + (item.price ? ' · ' + item.price : '')}
            onPress={() => setActive(active === item.id ? null : item.id)} />
        </View>
        <IconButton label={'Retrage ' + item.partName} icon="close" onPress={() => editor.removeInline(item)} />
      </View>
      {active === item.id && <InlineDetails item={item} editor={editor} cars={cars} opposite={opposite} close={() => setActive(null)} />}
    </View>)}
    {repeat && !!rows.length && <IconButton label={'Adaugă exemplar · ' + slot.name} icon="add" onPress={add} />}
  </View>;
}
