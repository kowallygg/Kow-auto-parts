import ActionTile from './ActionTile';
import React from 'react';
import { StyleSheet } from 'react-native';
import { Button, Pressable, Text, View } from './Chrome';
import { CodeList } from './ComponentForm';
import CompatibilityFields from './CompatibilityFields';
import SmartInput from './SmartInput';
import VehicleFields from './VehicleFields';
import YearSelect from './YearSelect';
import { COMPLETE, EMPTY, INCOMPLETE } from '../domain/assembly';
import { codesOf } from '../domain/inventory';
import { theme } from '../config/theme';

export function FormCard({ title, children }) {
  return <View style={styles.section}>
    {title && <Text style={styles.title}>{title}</Text>}
    {children}
  </View>;
}

export function FormCheckbox({ label, caption = label, checked, onPress, style, disabled }) {
  return <Pressable style={[styles.option, style]} accessibilityRole="checkbox" accessibilityLabel={label}
    accessibilityState={{ checked, disabled: !!disabled }} disabled={disabled} onPress={onPress}>
    <View style={[styles.checkbox, checked && styles.checked]} />
    <Text style={{ flex: 1 }}>{caption}</Text>
  </Pressable>;
}

export function AssemblyStatus({ value = COMPLETE, onChange, masculine }) {
  return <View style={{ flexDirection: 'row', gap: 4 }}>
    <ActionTile label={masculine ? 'Complet' : COMPLETE} caption="Completă" selected={value !== EMPTY} color={value !== EMPTY ? theme.success : theme.ink}
      onPress={() => { if (value === EMPTY) onChange(COMPLETE); }} />
    <ActionTile label={masculine ? 'Gol' : EMPTY} caption="Goală" selected={value === EMPTY} color={value === EMPTY ? theme.success : theme.ink} onPress={() => onChange(EMPTY)} />
    <FormCheckbox label="Piesă incompletă" caption="Incomplet" checked={value === INCOMPLETE} disabled={value === EMPTY}
      style={{ flex: 1, minHeight: 44, borderRadius: 9, backgroundColor: value === INCOMPLETE ? theme.successSurface : theme.surface, flexWrap: 'nowrap', gap: 3 }} onPress={() => onChange(value === INCOMPLETE ? COMPLETE : INCOMPLETE)} />
  </View>;
}

export function IdentificationFields({ title, data, onChange, stockParts = [], entries, status, showPaint = true, hideOem = false, hideProducer = false, children }) {
  return <FormCard title={title}>
    {status}
    <VehicleFields make={data.carMake || ''} model={data.carModel || ''} onChange={(carMake, carModel) => onChange({ carMake, carModel })} />
    <YearSelect label="An fabricație" value={data.year} onChange={year => onChange({ year })} />
    <YearSelect label="Ani compatibili" multiple value={data.compatibleYears} onChange={compatibleYears => onChange({ compatibleYears })} />
    {showPaint && [['color', 'Culoare'], ['colorCode', 'Cod vopsea']].map(([key, label]) => <SmartInput key={key} label={label}
      catalog={key} value={String(data[key] || '')} entries={stockParts.map(part => part[key] || part.baraFata?.[key]).filter(Boolean)}
      onChangeText={value => onChange({ [key]: value })} />)}
    <CompatibilityFields values={data.compatibilities} onChange={compatibilities => onChange({ compatibilities })} />
    {children}
    {[['oemCodes', 'Cod OEM'], ['producerCodes', 'Cod producător']].filter(([key]) => !(hideOem && key === 'oemCodes' || hideProducer && key === 'producerCodes')).map(([key, label]) => <CodeList key={key}
      label={label} values={Array.isArray(data[key]) ? data[key] : codesOf(data[key] || data[key.slice(0, -1)])}
      onChange={value => onChange({ [key]: value })} entries={entries} entryLabel={data.partName || title.replace('Identificare ', '')} />)}
  </FormCard>;
}

const styles = StyleSheet.create({
  section: { backgroundColor: theme.surface, padding: 10, marginVertical: 6, borderWidth: 1, borderColor: theme.border, borderRadius: 10 },
  title: { color: theme.text, fontWeight: '700', fontSize: 16, marginBottom: 6 },
  option: { flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 44, flexWrap: 'wrap', borderBottomWidth: 1, borderColor: '#f1f5f9' },
  checkbox: { width: 18, height: 18, borderWidth: 1, borderColor: theme.border, borderRadius: 4 },
  checked: { backgroundColor: '#15803d', borderColor: '#15803d' },
});
