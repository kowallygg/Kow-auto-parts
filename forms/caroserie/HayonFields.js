import React from 'react';
import { Alert } from 'react-native';
import BodyworkFields from './BodyworkFields';
import { Button, View } from '../../components/Chrome';
import AssemblyCommercialFields from '../../components/AssemblyCommercialFields';
import { hayonSchema, hayonTypes } from '../../config/hayon';
import { theme } from '../../config/theme';

export default function HayonFields({ type, hayonSlot, assembly, donorCars, parentLocation, ...props }) {
  const definition = hayonTypes[type];
  const slots = hayonSlot ? [] : definition.slots || [];
  const available = slot => assembly?.items.find(item => item.assemblySlot === slot.id && Number(item.quantity ?? 1) > 0);
  const createPair = () => {
    const free = slots.filter(slot => !available(slot));
    if (free.length === 1) assembly.openSlot(free[0]);
    if (free.length === 2) Alert.alert('Set complet', 'Confirmi că ambele uși există fizic?', [
      { text: 'Anulează', style: 'cancel' },
      { text: 'Confirmă', onPress: () => assembly.edit(free[0], undefined, true) },
    ]);
  };
  return <>
    <BodyworkFields {...props} schema={hayonSchema(type, hayonSlot)} />
    {slots.length > 0 && <>
      {type === 'laterale' && <Button title="Set complet" onPress={createPair} disabled={slots.every(available)} />}
      <View style={{ flexDirection: type === 'divizat' ? 'column' : 'row', gap: 6 }}>
        {slots.map(slot => <View key={slot.id} style={{ flexGrow: 1, flexBasis: 0 }}>
          <Button title={slot.name} icon={({ luneta: 'layers', superior: 'upper-panel', inferior: 'lower-panel' })[slot.id] || 'box'}
            color={available(slot) ? theme.success : undefined} onPress={() => assembly.openSlot(slot, available(slot))} />
        </View>)}
      </View>
      {parentLocation}
      <AssemblyCommercialFields editor={assembly} cars={donorCars} />
    </>}
  </>;
}
