import React from 'react';
import ComponentForm from '../components/ComponentForm';
import { Text, View } from '../components/Chrome';
import { editableBodywork } from '../domain/bodywork';
import { codeEntries } from '../partSearch';

export function bankEquipment(bank, name) {
  return bank ? (editableBodywork(bank)?.components || []).filter(item => (item.group || item.name) === name) : [];
}

export default function EngineLegacyBankFields({ bank, name, editor, side }) {
  const update = item => {
    const replace = rows => (rows || []).map(row => row.id === item.id ? item : row);
    const bodywork = { ...bank.bodywork, components: replace(bank.bodywork?.components || editableBodywork(bank)?.components) };
    const units = bank.units?.map(unit => ({ ...unit, components: replace(unit.components) }));
    editor.patchCommercial(bank, { bodywork, ...(units ? { units } : {}) });
  };
  return bankEquipment(bank, name).map((item, index) => <View key={item.id}>
    <Text>{side} · Exemplar existent</Text>
    <ComponentForm item={item} index={index} formId={bank.subcategory} hidePosition
      parentPhotos={[...new Set([...(editor.parent.photos || []), ...(bank.photos || [])])]}
      codeEntries={codeEntries(editor.stock)} onChange={update} />
  </View>);
}
