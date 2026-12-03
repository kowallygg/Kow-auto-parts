import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Brand, MetalSurface, RubyButton } from './components/RubyControls';
import SmartInput from './components/SmartInput';
import { currencyText } from './components/HistoryList';
import { theme } from './config/theme';

import { administration, rubyTabs } from './config/navigation';

export function RubyTabBar({ navigateTo, current }) {
  return <View style={styles.nav}>
    {rubyTabs.map(([screen, label, icon]) => <RubyButton key={screen} style={{ flex: 1 }} label={label} icon={icon} small
      tone={screen === 'scan' ? 'ruby' : screen === current ? 'metal' : 'dark'} haptic onPress={() => navigateTo(screen)} />)}
  </View>;
}

export default function HomeScreen({ navigateTo, valuations, todayRevenue, count, draftCount, query, onQueryChange, results }) {
  return <View style={styles.container}>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Brand />
        <RubyButton label="Setări" art="menu-settings" small onPress={() => navigateTo('settings')} />
      </View>
      <View style={styles.cockpit}>
        <MetalSurface tone="dark" />
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={styles.metricLabel}>Valoare stoc</Text>
          <Text style={styles.metric}>{Object.entries(valuations).map(([currency, value]) => currencyText(value, currency)).join(' · ') || currencyText(0)}</Text>
          <Text style={styles.metricLabel}>Vânzări azi</Text>
          <Text style={styles.metric}>{currencyText(todayRevenue)}</Text>
        </View>
        <View accessible accessibilityLabel={`${count} piese în stoc`} style={styles.dial}>
          <Svg width={102} height={102} style={StyleSheet.absoluteFill}>
            <Circle cx={51} cy={51} r={46} stroke="#777E88" strokeWidth={4} fill="#111317" />
            <Circle cx={51} cy={51} r={46} stroke="#C64552" strokeWidth={5} strokeDasharray="230 59" strokeLinecap="round" fill="none" transform="rotate(120 51 51)" />
          </Svg>
          <Text style={styles.count} numberOfLines={1} adjustsFontSizeToFit>{count}</Text>
          <Text style={styles.metricLabel}>PIESE</Text>
        </View>
      </View>
      <SmartInput label="Caută în stoc" placeholder="Denumire, OEM, producător, QR…" value={query} onChangeText={onQueryChange} returnKeyType="search" autoCorrect={false} />
      {results}
      <RubyButton label="Adaugă piesă" art="menu-add" tone="ruby" haptic onPress={() => navigateTo('add')} />
      <View style={styles.row}>
        {[['scan', 'Scanează QR'], ['stock', 'Stoc piese']].map(([screen, label]) => <RubyButton key={screen} style={styles.half}
          label={label} art={`menu-${screen}`} small haptic onPress={() => navigateTo(screen)} />)}
      </View>
      <RubyButton label={`De postat (${draftCount})`} art="menu-drafts" onPress={() => navigateTo('drafts')} />
      <Text style={styles.section}>Administrare</Text>
      <View style={styles.row}>
        {administration.map(([screen, label]) => <RubyButton key={screen} style={styles.half} label={label} art={`menu-${screen}`} small onPress={() => navigateTo(screen)} />)}
      </View>
    </ScrollView>
    <RubyTabBar current="home" navigateTo={navigateTo} />
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: 13, paddingTop: 40, paddingBottom: 18, gap: 10 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  cockpit: { borderRadius: 15, overflow: 'hidden', flexDirection: 'row', gap: 5, alignItems: 'center', padding: 12, borderWidth: 1, borderColor: '#747982' },
  metricLabel: { color: '#E1E4E9', fontSize: 12, fontWeight: '700' },
  metric: { color: theme.inverse, fontWeight: '900', fontSize: 17 },
  dial: { width: 102, height: 102, alignItems: 'center', justifyContent: 'center' },
  count: { color: theme.inverse, fontSize: 28, fontWeight: '900', maxWidth: 82 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' },
  half: { width: '48.5%' },
  section: { fontSize: 18, fontWeight: '900', color: theme.text, marginTop: 2 },
  nav: { padding: 7, paddingBottom: 10, backgroundColor: theme.anthracite, gap: 4, flexDirection: 'row' },
});
