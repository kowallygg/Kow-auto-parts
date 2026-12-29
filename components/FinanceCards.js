import React from 'react';
import { Text, View } from './Chrome';
import { theme } from '../config/theme';

export const ron = value => value == null ? 'Necunoscut' : value.toFixed(2) + ' Lei';
export function FinanceCard({ children }) {
  return <View style={{ backgroundColor: theme.surface, borderRadius: 12, padding: 11, gap: 5 }}>{children}</View>;
}
export function Amount({ value, cost = false }) {
  return <Text style={{ color: cost || value < 0 ? theme.danger : theme.success, fontSize: 24, fontWeight: '900' }}>{ron(value)}</Text>;
}
export function Recovery({ cost, earnings }) {
  if (!(cost > 0) || earnings == null) return <Text>Recuperare indisponibilă</Text>;
  const percent = earnings / cost * 100;
  return <><Text>Recuperare {percent.toFixed(1)}%</Text>
    <View style={{ height: 7, borderRadius: 4, backgroundColor: theme.mutedSurface }}>
      <View style={{ width: Math.min(100, Math.max(0, percent)) + '%', height: 7, borderRadius: 4, backgroundColor: theme.success }} />
    </View></>;
}
export function FinanceChart({ rows }) {
  const max = Math.max(1, ...rows.flatMap(row => [row.income || 0, row.cost || 0]));
  return <FinanceCard>
    <Text style={{ fontWeight: '800' }}>Evoluție financiară · Lei</Text>
    {rows.length ? rows.map(row => <View key={row.day} style={{ gap: 3 }}>
      <Text>{row.day} · {ron(row.income || 0)} / {ron(row.cost || 0)}</Text>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {[row.income, row.cost].map((value, i) => <View key={i} style={{ flex: 1 }}>
          <View style={{ height: 6, width: ((value || 0) / max * 100) + '%', backgroundColor: i ? theme.danger : theme.success }} />
        </View>)}
      </View>
    </View>) : <Text>Nu există tranzacții în perioada aleasă.</Text>}
  </FinanceCard>;
}
