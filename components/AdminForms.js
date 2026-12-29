import React, { useState } from 'react';
import { Alert } from 'react-native';
import SmartInput from './SmartInput';
import { Button, Text } from './Chrome';
import { FormCheckbox } from './SpecialFormFields';
import { FinanceCard } from './FinanceCards';
import { categoryTree, engineCatalogTree } from '../domain/categoryAdmin';
import { fieldTypes } from '../domain/formSchema';
import { identity } from '../domain/inventory';
import DynamicFields from './DynamicFields';

export default function AdminForms({ schema, onSave, overrides = [] }) {
  const [draft, setDraft] = useState(null);
  const [example, setExample] = useState({});
  const [enginePath, setEnginePath] = useState([]);
  const engineNodes = engineCatalogTree(overrides, enginePath[enginePath.length - 1] || 'motor');
  const change = patch => setDraft(current => ({ ...current, ...patch }));
  const save = async () => {
    const label = draft.label?.trim();
    const options = [...new Set((draft.optionsText || '').split('\n').map(s => s.trim()).filter(Boolean))];
    if (!label || !draft.category || ['select', 'multiselect'].includes(draft.type) && !options.length) {
      Alert.alert('Rubrică incompletă', 'Alege categoria, denumirea și opțiunile necesare.');
      return;
    }
    const { optionsText, ...data } = draft;
    const field = { ...data, label, options, version: (draft.version || 0) + 1 };
    try {
      await onSave(schema.some(item => item.id === field.id) ? schema.map(item => item.id === field.id ? field : item) : [...schema, field]);
      setDraft(null);
    } catch (error) { Alert.alert('Eroare', error.message); }
  };
  return <FinanceCard>
    {schema.map((field, index) => <React.Fragment key={field.id}>
      <Button title={field.label + (field.archived ? ' · arhivată' : '')}
        onPress={() => { setEnginePath([]); setDraft({ ...field, optionsText: field.options.join('\n') }); }} />
      {index > 0 && <Button title={`Mută mai sus · ${field.label}`} onPress={() => {
        const updated = [...schema];
        [updated[index - 1], updated[index]] = [updated[index], updated[index - 1]];
        onSave(updated).catch(error => Alert.alert('Eroare', error.message));
      }} />}
    </React.Fragment>)}
    <Button title="Adaugă rubrică sau bifă" onPress={() => { setEnginePath([]); setDraft({ id: identity(), category: 'caroserie', type: 'text' }); }} />
    {draft && <>
      <SmartInput label="Denumire rubrică" value={draft.label || ''} onChangeText={label => change({ label })} />
      <Text>Categorie · {draft.category}</Text>
      {categoryTree(overrides).map(row => <Button key={row.id} title={row.label} onPress={() => { setEnginePath([]); change({ category: row.id, subcategory: '' }); }} />)}
      {draft.category === 'motor' ? <>
        <Text>Subcategorie · {draft.subcategory || 'Toate'}</Text>
        <Button title="Toate subcategoriile" onPress={() => { setEnginePath([]); change({ subcategory: '' }); }} />
        {!!enginePath.length && <Button title="Nivelul anterior" onPress={() => setEnginePath(current => current.slice(0, -1))} />}
        {engineNodes.map(row => <Button key={row.id} title={row.name} onPress={() => row.children
          ? setEnginePath(current => [...current, row.id]) : change({ subcategory: row.id })} />)}
      </> : draft.category === 'caroserie' && <>
        <Text>Subcategorie · {draft.subcategory || 'Toate'}</Text>
        <Button title="Toate subcategoriile" onPress={() => change({ subcategory: '' })} />
        {categoryTree(overrides, 'caroserie').map(row => <Button key={row.id} title={row.name} onPress={() => change({ subcategory: row.id })} />)}
      </>}
      <Text>Tip · {draft.type}</Text>
      {!draft.version && fieldTypes.map(type => <Button key={type} title={type} onPress={() => change({ type })} />)}
      {['select', 'multiselect'].includes(draft.type) && <SmartInput label="Opțiuni, câte una pe rând" multiline
        value={draft.optionsText || ''} onChangeText={optionsText => change({ optionsText })} />}
      <FormCheckbox label="Obligatoriu" checked={!!draft.required} onPress={() => change({ required: !draft.required })} />
      <FormCheckbox label="Memorează valorile text" checked={!!draft.remember} onPress={() => change({ remember: !draft.remember })} />
      <FormCheckbox label="Arhivează rubrica" checked={!!draft.archived} onPress={() => change({ archived: !draft.archived })} />
      <Text>Previzualizare</Text>
      <DynamicFields fields={[{ ...draft, label: draft.label || 'Rubrică', options: (draft.optionsText || '').split('\n').filter(Boolean) }]}
        values={example} onChange={setExample} />
      <Button title="Salvează rubrica" onPress={save} />
      <Button title="Anulează" onPress={() => setDraft(null)} />
    </>}
  </FinanceCard>;
}
