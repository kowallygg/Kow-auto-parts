import EngineCompatibilitySuggestions, { EngineCompatibilityContext } from './EngineCompatibilitySuggestions';
import React, { useContext, useMemo, useState } from 'react';
import { Button, IconButton, Text, View } from './Chrome';
import ActionTile from './ActionTile';
import SmartInput from './SmartInput';
import FieldPair from './FieldPair';
import { compatibleEngineCodes, engineCodeKey, engineIdentification } from '../domain/engineIdentification';
import { remember } from '../storage/catalog';
import { theme } from '../config/theme';

export function EngineCodeFields({ data, onChange, original = true, inheritedCodes = [] }) {
  const [pending, setPending] = useState('');
  const memory = useContext(EngineCompatibilityContext);
  const knownCodes = useMemo(() => [...new Set(memory.flat())].sort(), [memory]);
  const codes = compatibleEngineCodes(data.compatibleEngineCodes, data.engineCode);
  const add = () => {
    const code = engineCodeKey(pending);
    const next = compatibleEngineCodes([...codes, code], data.engineCode);
    if (next.length !== codes.length) {
      onChange({ compatibleEngineCodes: next });
      remember('engineCode', code).catch(() => {});
    }
    setPending('');
  };
  return <>
    <FieldPair>
      {original && <SmartInput label="Cod motor original" catalog="engineCode" entries={knownCodes} value={data.engineCode || ''}
        onChangeText={engineCode => onChange({ engineCode })} />}
      <View style={{ flexDirection: 'row', gap: 2 }}>
        <View style={{ flex: 1, minWidth: 0 }}><SmartInput label="Cod motor compatibil" placeholder="Cod compatibil" catalog="engineCode" entries={knownCodes} value={pending}
          onChangeText={setPending} /></View>
        <IconButton label="Adaugă cod motor compatibil" icon="add" onPress={add} />
      </View>
    </FieldPair>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
      {original && !!data.engineCode && <Text style={{ color: theme.success }}>Original · {data.engineCode}</Text>}
      {codes.map(code => <View key={engineCodeKey(code)} style={{ flexDirection: 'row', alignItems: 'center', maxWidth: '100%', backgroundColor: theme.mutedSurface, borderRadius: 8 }}>
        <Text style={{ flexShrink: 1 }}>{code}</Text>
        {!inheritedCodes.some(value => engineCodeKey(value) === engineCodeKey(code)) && <IconButton label={'Elimină codul ' + code} icon="close" onPress={() => onChange({ compatibleEngineCodes: codes.filter(item => item !== code) })} />}
      </View>)}
    </View>
    <EngineCompatibilitySuggestions data={data} onChange={onChange} />
  </>;
}

export default function EngineIdentificationFields({ data, onChange }) {
  const values = engineIdentification(data);
  const [preferredUnit, setPreferredUnit] = useState('kW');
  const powerMatch = String(values.power).match(/^(.*?)\s*(kW|CP)$/i);
  const powerValue = powerMatch?.[1] ?? String(values.power);
  const unit = powerMatch ? powerMatch[2].toUpperCase() === 'CP' ? 'CP' : 'kW' : preferredUnit;
  const setPower = (value, units) => onChange({ power: value.trim() ? value + ' ' + units : '' });
  return <>
    <FieldPair>
      <SmartInput label="Cilindree (cm³)" catalog="displacementCc" keyboardType="number-pad" value={String(values.displacementCc)}
        onChangeText={displacementCc => onChange({ displacementCc })} />
      <View style={{ flexDirection: 'row', gap: 2 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <SmartInput label="Putere" accessibilityLabel="Putere (kW / CP)" keyboardType="decimal-pad" catalog="power"
            value={powerValue} onChangeText={value => /(?:kW|CP)$/i.test(value) ? onChange({ power: value }) : setPower(value, unit)} />
        </View>
        <Button compact title={unit} onPress={() => {
          const next = unit === 'kW' ? 'CP' : 'kW';
          setPreferredUnit(next);
          setPower(powerValue, next);
        }} />
      </View>
    </FieldPair>
    <FieldPair>{['Diesel', 'Benzină'].map(fuelType => <ActionTile key={fuelType} label={fuelType}
      color={values.fuelType === fuelType ? theme.success : theme.ink} selected={values.fuelType === fuelType}
      onPress={() => onChange({ fuelType: values.fuelType === fuelType ? '' : fuelType })} />)}</FieldPair>
    <EngineCodeFields data={data} onChange={onChange} />
  </>;
}
