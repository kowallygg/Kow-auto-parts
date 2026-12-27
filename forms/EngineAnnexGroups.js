import { annexEquipment } from '../config/engineForms';
import { theme } from '../config/theme';
import { priceTotals, totalsText } from '../domain/priceTotals';
import React, { useState } from 'react';
import { Button, IconButton, Text, View } from '../components/Chrome';
import CategoryTile from '../components/CategoryTile';
import { FormCard, FormCheckbox } from '../components/SpecialFormFields';
import { engineGroups } from '../config/engineCatalog';
import EngineSlotRows, { nextEngineSlot, slotItems } from './EngineSlotRows';

export default function EngineAnnexGroups({ slots, editor, cars, active, setActive }) {
  const [expanded, setExpanded] = useState('');
  const [picked, setPicked] = useState([]);
  const slotsFor = group => slots.filter(slot => !slot.engineCore && group.children.some(item => item.id === slot.subcategory));
  const group = engineGroups.find(row => row.id === expanded);
  const allVisible = group ? slotsFor(group) : [];
  const equipment = Object.values(annexEquipment).flat();
  const visible = allVisible.filter(slot => !equipment.includes(slot.subcategory));
  const historical = allVisible.filter(slot => equipment.includes(slot.subcategory) && slotItems(editor, slot).length);
  const totals = priceTotals(slots.filter(slot => !slot.engineCore).flatMap(slot => slotItems(editor, slot)));
  return <FormCard title="Anexe motor">
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 4 }}>
      {engineGroups.map(row => {
        const count = slotsFor(row).reduce((sum, slot) => sum + slotItems(editor, slot)
          .reduce((total, item) => total + Number(item.quantity ?? 1), 0), 0);
        return <CategoryTile key={row.id} label={row.name} art={row.id}
        count={count} countColor={count ? theme.success : undefined} selected={expanded === row.id}
        onPress={() => { setExpanded(current => current === row.id ? '' : row.id); setPicked([]); setActive(null); }} />;
      })}
    </View>
    {visible.map(slot => <View key={slot.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
      <FormCheckbox label={slot.name} style={{ flex: 1 }} checked={picked.includes(slot.id)}
        onPress={() => setPicked(current => current.includes(slot.id) ? current.filter(id => id !== slot.id) : [...current, slot.id])} />
      <IconButton label={'Asociază din stoc · ' + slot.name} icon="box" onPress={() => editor.chooseStock(nextEngineSlot(editor, slot))} />
      <IconButton label={'Asociază prin QR · ' + slot.name} icon="scan" onPress={() => editor.scan(nextEngineSlot(editor, slot))} />
    </View>)}
    {!!totals.count && <Text>Total anexe: {totalsText(totals.totals)}</Text>}
    {!!visible.length && <Button title={picked.length > 1 ? 'Adaugă piesele' : 'Adaugă piesa'} disabled={!picked.length} onPress={() => {
      setActive(editor.stage(visible.filter(slot => picked.includes(slot.id)).map(slot => nextEngineSlot(editor, slot))));
      setPicked([]);
    }} />}
    {!!historical.length && <Text>Anexe asociate anterior</Text>}
    {[...visible, ...historical].map(slot => <EngineSlotRows key={slot.id} slot={slot} editor={{ ...editor, engineOwner: editor.parent }} cars={cars}
      active={active} setActive={setActive} selection={false} annex />)}
  </FormCard>;
}
