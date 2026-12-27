import React, { createContext, useContext, useState } from 'react';
import { Button, Pressable, Text, View } from './Chrome';
import FieldPair from './FieldPair';
import { compatibleEngineCodes, engineCodeKey } from '../domain/engineIdentification';
import { suggestedEngineCodes } from '../domain/engineCompatibilityMemory';
import { theme } from '../config/theme';

export const EngineCompatibilityContext = createContext([]);

function CompatibilityPrompt({ suggestions, onAccept }) {
  const [excluded, setExcluded] = useState([]);
  const [dismissed, setDismissed] = useState(false);
  if (dismissed || !suggestions.length) return null;
  const selected = suggestions.filter(code => !excluded.includes(code));
  return <View style={{ backgroundColor: theme.mutedSurface, borderRadius: 9, padding: 8, gap: 5 }}>
    <Text style={{ fontWeight: '700' }}>Compatibilități găsite</Text>
    <Text>Dorești să adaugi aceste compatibilități salvate anterior?</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
      {suggestions.map(code => {
        const checked = selected.includes(code);
        return <Pressable key={code} accessibilityRole="checkbox" accessibilityLabel={'Compatibilitate sugerată ' + code}
          accessibilityState={{ checked }} onPress={() => setExcluded(current => checked ? [...current, code] : current.filter(value => value !== code))}
          style={{ backgroundColor: theme.surface, borderRadius: 8, borderWidth: 1, borderColor: checked ? theme.success : theme.border, padding: 8, flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 40 }}>
          <Text style={{ color: checked ? theme.success : theme.ink }}>{checked ? '✓' : '□'}</Text>
          <Text>{code}</Text>
        </Pressable>;
      })}
    </View>
    <FieldPair>
      <Button compact title="Nu acum" onPress={() => setDismissed(true)} />
      <Button compact title="Adaugă selectate" color={theme.success} disabled={!selected.length}
        onPress={() => { onAccept(selected); setDismissed(true); }} />
    </FieldPair>
  </View>;
}

export default function EngineCompatibilitySuggestions({ data, onChange }) {
  const memory = useContext(EngineCompatibilityContext);
  const original = engineCodeKey(data.engineCode);
  const codes = compatibleEngineCodes(data.compatibleEngineCodes, original);
  const suggestions = suggestedEngineCodes(memory, original, codes);
  return <CompatibilityPrompt key={original} suggestions={suggestions}
    onAccept={selected => onChange({ compatibleEngineCodes: compatibleEngineCodes([...codes, ...selected], original) })} />;
}
