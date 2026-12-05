import { Pressable, Text, TextInput, View } from './Chrome';
import { theme } from '../config/theme';
import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import { findSuggestions } from '../domain/catalog';
import { fold } from '../domain/inventory';
import { readCatalog, remember } from '../storage/catalog';

export default function SmartInput({ catalog, label, entries = [], entryLabel = '', suggest = false, onConfirmValue, ...props }) {
  const [stored, setStored] = useState([]);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    let live = true;
    if (catalog) readCatalog(catalog).then(items => { if (live) setStored(items); }).catch(() => {});
    return () => { live = false; };
  }, [catalog]);
  const query = fold(props.value);
  const matches = focused && (catalog || suggest) ? findSuggestions([...entries, ...stored], query) : [];
  const commit = value => {
    onConfirmValue?.(value);
    if (catalog && fold(value)) remember(catalog, value, entryLabel).then(setStored)
      .catch(() => Alert.alert('Eroare', 'Valoarea nu a putut fi memorată.'));
  };
  return <View style={styles.group}>
    <TextInput placeholderTextColor="#64748b" accessibilityLabel={label || props.placeholder} {...props} placeholder={label || props.placeholder} style={[styles.input, props.style]}
      onFocus={event => { setFocused(true); props.onFocus?.(event); }}
      onBlur={event => { setFocused(false); props.onBlur?.(event); }}
      onSubmitEditing={event => { commit(event.nativeEvent?.text ?? props.value); props.onSubmitEditing?.(event); }}
      onEndEditing={event => { commit(event.nativeEvent?.text ?? props.value); props.onEndEditing?.(event); }} />
    {focused && (catalog || suggest) && <>
      {matches.map(item => <Pressable key={JSON.stringify([item.value, item.label])} style={styles.option} onPress={() => { props.onChangeText(item.value); commit(item.value); setFocused(false); }}>
        <Text>{[item.value, item.label].filter(Boolean).join(' · ')}</Text>
      </Pressable>)}

    </>}
  </View>;
}

const styles = StyleSheet.create({
  group: { marginVertical: 3 },
  input: { borderWidth: 1, borderColor: theme.border, borderRadius: 8, padding: 5, color: theme.text, backgroundColor: theme.surface, minHeight: 40 },
  option: { padding: 8, borderRadius: 12, backgroundColor: theme.mutedSurface, marginTop: 2 },
});
