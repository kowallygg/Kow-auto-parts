import React from 'react';
import { Alert } from 'react-native';
import { Button, IconButton, View } from './Chrome';
import SmartInput from './SmartInput';
import { fold } from '../domain/inventory';
import { readCatalog, remember } from '../storage/catalog';
import { theme } from '../config/theme';

const presets = ['Bare longitudinale plafon (nări)', 'Bare transversale plafon', 'Capac rezervor combustibil',
  'Capac port încărcare electrică', 'Cârlig remorcare', 'Plafon cabrio complet', 'Hardtop cabrio'];
const catalog = 'bodywork/trim/types';

export default function BodyworkTypeField({ value, onChange }) {
  const [custom, setCustom] = React.useState([]);
  const [draft, setDraft] = React.useState(null);
  const saving = React.useRef(false);
  React.useEffect(() => {
    let live = true;
    readCatalog(catalog).then(items => { if (live) setCustom(items); }).catch(() => {});
    return () => { live = false; };
  }, []);
  const options = [...new Set([...presets, ...custom.map(item => item.value), ...(value ? [value] : [])])];
  const add = async () => {
    const name = draft?.trim();
    if (!name || saving.current) return;
    if (options.some(item => fold(item) === fold(name))) {
      Alert.alert('Tip existent', 'Selectează tipul din listă.');
      return;
    }
    saving.current = true;
    try {
      setCustom(await remember(catalog, name));
      onChange(name);
      setDraft(null);
    } catch (error) {
      Alert.alert('Tipul nu a fost memorat', error.message);
    } finally { saving.current = false; }
  };
  return <>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
      {options.map(item => <Button key={item} title={item} color={item === value ? theme.success : undefined} onPress={() => onChange(item)} />)}
      <IconButton label="Adaugă tip caroserie" icon="add" onPress={() => setDraft(draft === null ? '' : null)} />
    </View>
    {draft !== null && <><SmartInput label="Tip nou" value={draft} onChangeText={setDraft} />
      <Button title="Salvează tipul" onPress={add} /></>}
  </>;
}
