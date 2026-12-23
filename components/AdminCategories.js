import React, { useState } from 'react';
import { Alert } from 'react-native';
import { Button, Text } from './Chrome';
import { FinanceCard } from './FinanceCards';
import SmartInput from './SmartInput';
import { categoryTree, isEngineBuiltIn, moveGenericCategory } from '../domain/categoryAdmin';
import { fold, identity } from '../domain/inventory';

export default function AdminCategories({ stock, historical, overrides, save, mutate }) {
  const [query, setQuery] = useState('');
  const [path, setPath] = useState([]);
  const parent = path[path.length - 1] || null;
  const [draft, setDraft] = useState(null);
  const [move, setMove] = useState(null);
  const categories = categoryTree(overrides);
  const rows = categoryTree(overrides, parent);
  const saveDraft = async (archive = false) => {
    const name = draft.name?.trim();
    if (!name || rows.some(row => row.id !== draft.id && fold(row.name) === fold(name))) {
      Alert.alert('Denumire invalidă', 'Introdu o denumire unică în această categorie.'); return;
    }
    if (archive && (isEngineBuiltIn(draft.id) || historical.some(part => draft.parent ? part.subcategory === draft.id : part.category === draft.id) ||
        categoryTree(overrides, draft.id).length > 0)) {
      Alert.alert('Categorie utilizată', 'Mută piesele compatibile și verifică subcategoriile înainte de arhivare.');
      return;
    }
    try { await save([...overrides.filter(row => row.id !== draft.id || row.parent !== draft.parent), { ...draft, name, archived: archive }]); setDraft(null); }
    catch (error) { Alert.alert('Eroare', error.message); }
  };
  const movable = move && stock.filter(part => part.category === move.source && !part.subcategory && Number(part.quantity ?? 1) > 0);
  return <FinanceCard>
    <SmartInput label="Caută în arbore" value={query} onChangeText={setQuery} />
    {parent && <Button title={path.length === 1 ? "Categorii principale" : "Nivelul anterior"} onPress={() => { setPath(current => current.slice(0, -1)); setDraft(null); setQuery(''); }} />}
    {rows.filter(row => fold(row.name).includes(fold(query))).map(row => {
      const hasChildren = !parent || !!row.children || categoryTree(overrides, row.id).length > 0;
      const edit = () => {
        const { children, ...fields } = row;
        setDraft({ ...fields, parent });
      };
      return <React.Fragment key={row.id}>
        <Button title={row.name} onPress={() => {
          if (!hasChildren) { edit(); return; }
          setPath(current => [...current, row.id]); setDraft(null); setQuery('');
        }} />
        {hasChildren && <Button title={`Editează ${row.name}`} onPress={edit} />}
      </React.Fragment>;
    })}
    <Button title={parent ? 'Adaugă subcategorie' : 'Adaugă categorie'} onPress={() =>
      setDraft({ id: parent ? 'custom_' + identity() : 'custom:' + identity(), parent, name: '', order: 0 })} />
    {draft && <>
      {draft.id === 'motor' ? <Text>{draft.name}</Text> : <SmartInput label="Denumire" value={draft.name} onChangeText={name => setDraft({ ...draft, name })} />}
      <SmartInput label="Ordine" keyboardType="number-pad" value={String(draft.order || 0)}
        onChangeText={order => setDraft({ ...draft, order: Number(order) || 0 })} />
      <Button title="Salvează categoria" onPress={() => saveDraft()} />
      {!isEngineBuiltIn(draft.id) && <Button title="Arhivează categoria" onPress={() => Alert.alert('Arhivezi categoria?', draft.name, [
        { text: 'Renunță', style: 'cancel' }, { text: 'Arhivează', onPress: () => saveDraft(true) },
      ])} />}
    </>}
    {!parent && <Button title="Mută piese generale" onPress={() => setMove({})} />}
    {move && <>
      <Text>Categorie sursă</Text>
      {categories.map(row => <Button key={row.id} title={row.name} onPress={() => setMove({ source: row.id })} />)}
      {move.source && <>
        <Text>{movable.length} piese · Alege destinația</Text>
        {movable.map(row => <Text key={row.id}>{row.partName}</Text>)}
        {categories.filter(row => row.id !== move.source).map(row => <Button key={row.id} title={'Mută în ' + row.name}
          disabled={!movable.length} onPress={() => Alert.alert('Confirmă mutarea', `${movable.length} piese generale`, [
            { text: 'Renunță', style: 'cancel' }, { text: 'Mută', onPress: () => mutate(state =>
              moveGenericCategory(state, movable.map(part => part.id), row.id, overrides)).catch(error => Alert.alert('Mutare eșuată', error.message)) },
          ])} />)}
      </>}
    </>}
  </FinanceCard>;
}
