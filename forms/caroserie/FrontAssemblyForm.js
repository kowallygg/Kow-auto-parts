import AssemblyCommercialFields from '../../components/AssemblyCommercialFields';
import React from 'react';
import { Button, View } from '../../components/Chrome';
import { FormCard, FormCheckbox, IdentificationFields } from '../../components/SpecialFormFields';
import FrontAssemblyView from '../../components/FrontAssemblyView';
import SmartInput from '../../components/SmartInput';
import { frontSlots } from '../../config/frontAssembly';
import { theme } from '../../config/theme';
import { identity } from '../../domain/inventory';

export const schema = { id: 'fata_completa', noStatus: true, noOem: true, noProducer: true };

export default function FrontAssemblyForm({ identification, stockParts, value, onChange, assembly, donorCars, observations, onObservationsChange, assemblyRequiredFields, onSaveAssembly, saving }) {
  const data = value || {};
  const flags = data.flags || {};
  const [custom, setCustom] = React.useState(false);
  const [name, setName] = React.useState('');
  return <>
    <IdentificationFields {...identification} stockParts={stockParts} hideOem hideProducer>
      {['Facelift', 'Non-Facelift'].map(label => <FormCheckbox key={label} label={label} checked={!!flags[label]}
        onPress={() => onChange({ ...data, id: schema.id, flags: { ...flags, [label]: !flags[label] } })} />)}
    </IdentificationFields>
    <FrontAssemblyView items={assembly.items} onSlot={assembly.openSlot} />
    {assembly.items.filter(item => !frontSlots.some(slot => slot.id === item.assemblySlot)).map(item =>
      <Button key={item.id} title={item.partName} onPress={() => assembly.openSlot({ id: item.assemblySlot, name: item.partName }, item)} />)}
    <View style={{ flexDirection: 'row', gap: 5 }}>
      <View style={{ flex: 1 }}><Button title="Adaugă piesă" onPress={() => setCustom(!custom)} /></View>
      <View style={{ flex: 1 }}><Button title="Din stoc" onPress={() => assembly.chooseStock()} /></View>
      <View style={{ flex: 1 }}><Button title="Scanează QR" onPress={() => assembly.scan()} /></View>
    </View>
    {custom && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <View style={{ flex: 1 }}><SmartInput label="Denumire componentă" value={name} onChangeText={setName} /></View>
      <Button title="Continuă" onPress={() => {
        if (!name.trim()) return;
        assembly.edit({ id: identity(), name: name.trim() });
        setName(''); setCustom(false);
      }} />
    </View>}
    {assemblyRequiredFields}
    <AssemblyCommercialFields editor={assembly} cars={donorCars} />
    <FormCard title="Observații">
      <SmartInput label="Observații" multiline value={observations} onChangeText={onObservationsChange} />
    </FormCard>
    <Button title="Salvează ansamblul" color={theme.success} onPress={onSaveAssembly} disabled={saving} />
  </>;
}
