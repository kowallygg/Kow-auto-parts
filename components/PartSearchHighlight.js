import React from 'react';
import { Text as NativeText } from 'react-native';
import { Text } from './Chrome';
import { getPartSearchMatches, matchRanges } from '../partSearch';
import { theme } from '../config/theme';

export function Highlight({ value, query, compact = false, ranges }) {
  if (!ranges) {
    ranges = matchRanges(value, query);
    if (!ranges.length && compact) ranges = matchRanges(value, query, true);
  }
  const text = String(value ?? '');
  let offset = 0;
  if (!ranges.length) return text;
  return <>{ranges.map(([start, end]) => {
    const prefix = text.slice(offset, start);
    offset = end;
    return <React.Fragment key={start}>{prefix}<NativeText style={{ backgroundColor: theme.ruby, color: '#FFFFFF' }}>
      {text.slice(start, end)}
    </NativeText></React.Fragment>;
  })}{text.slice(offset)}</>;
}

// Rows that already appear on the card are highlighted in place.
export function PartSearchMatches({ part, query, shown = [], style }) {
  return getPartSearchMatches(part, query).filter(match => match.component || !shown.some(({ label, value }) =>
    label === match.label && (String(value ?? '') === match.value || Array.isArray(value) && value.includes(match.value)) ||
    (label === 'Vehicul' && ['Marcă', 'Model'].includes(match.label) || label === 'Motorizare' && match.label === 'Cod motor') &&
      String(value ?? '').includes(match.value)))
    .map(match => <Text key={JSON.stringify([match.label, match.value, match.component])} style={style}>
      <Highlight value={match.label} ranges={match.labelRanges} />{': '}
      <Highlight value={match.value} ranges={match.ranges} />
      {match.component ? ` · ${match.component}` : ''}
    </Text>);
}
