import { priceTotals, totalsText } from '../domain/priceTotals';
import { FormCheckbox } from './SpecialFormFields';
import AppHeader from './AppHeader';
import { Button, Pressable, Text, View } from './Chrome';
import React, { useState } from 'react';
import { Alert, Modal, ScrollView } from 'react-native';
import { flattenComponents } from '../domain/componentTree';
import { componentLabel, unitsOf } from '../domain/inventory';
import { makeListing } from '../domain/listing';
import { shareListing } from '../services/share';
import { theme } from '../config/theme';

export async function sendOnWhatsApp(part, donor, chosen, options) {
  try {
    await shareListing(makeListing(part, donor, chosen, options));
    return true;
  } catch (error) {
    Alert.alert('Partajarea nu a pornit', error.message);
    return false;
  }
}

export default function ShareManager({ part, donor, onClose, ensemble, incomplete }) {
  const [whole, setWhole] = useState(false);
  const [includeGeneralPhotos, setIncludeGeneralPhotos] = useState(!incomplete);
  const [selected, setSelected] = useState([]);
  const options = unitsOf(part).flatMap(unit => flattenComponents(unit.components).map(item => ({ key: `${unit.id}/${item.id}`, item, unit: unit.label })));
  const chosen = options.filter(option => selected.includes(option.key)).map(option => option.item);
  const summary = priceTotals(chosen.map(item => ({ price: item.offerPrice, currency: item.offerCurrency, quantity: item.listingPart ? item.quantity : undefined })));
  const send = async () => {
    if (!whole && !chosen.length) return;
    if (await sendOnWhatsApp(part, donor, whole ? [] : chosen, { includeGeneralPhotos: whole && includeGeneralPhotos })) onClose();
  };
  return <Modal animationType="slide" onRequestClose={onClose}>
    <AppHeader title={ensemble ? 'Trimite selecție de piese' : 'Trimite doar accesoriu'} onBack={onClose} />
    <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 8, gap: 10, flexGrow: 1, backgroundColor: theme.background }}>
      {ensemble && <>
        <Button title="Selecție componente" onPress={() => setWhole(false)} color={!whole ? theme.success : undefined} />
        <Button title="Întregul ansamblu" onPress={() => setWhole(true)} color={whole ? theme.success : undefined} />
        {whole ? <>
          <Text>Preț pachet: {part.price || 'Necompletat'}</Text>
          <FormCheckbox label="Include fotografiile generale" checked={includeGeneralPhotos}
            onPress={() => setIncludeGeneralPhotos(value => !value)} />
        </> : <>
          <Button title="Selectează toate" onPress={() => setSelected(options.map(option => option.key))} />
          <Text>Selectate: {chosen.length} · Total: {totalsText(summary.totals)}</Text>
          {summary.missing > 0 && <Text>Prețuri necompletate: {summary.missing}</Text>}
        </>}
      </>}
      {!whole && options.map(({ key, item, unit }) => {
        const checked = selected.includes(key);
        return <Pressable key={key} accessibilityRole="checkbox" accessibilityState={{ checked }}
          style={{ minHeight: 44, padding: 10, backgroundColor: checked ? theme.successSurface : theme.surface, borderRadius: 8 }}
          onPress={() => setSelected(current => checked ? current.filter(id => id !== key) : [...current, key])}>
          <Text>{componentLabel(item)} · {unit}</Text>
        </Pressable>;
      })}
      <Button title="Trimite pe WhatsApp" color={theme.success} disabled={!whole && !chosen.length} onPress={send} />
    </ScrollView>
  </Modal>;
}
