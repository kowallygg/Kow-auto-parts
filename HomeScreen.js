import PageScroll from './components/PageScroll';
import Icon from './components/Icon';
import { IconButton, Text, View } from './components/Chrome';
import React from 'react';
import { Keyboard, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Brand, MetalSurface, RubyButton } from './components/RubyControls';
import SmartInput from './components/SmartInput';
import { currencyText } from './components/HistoryList';
import { theme } from './config/theme';

import { administration, rubyTabs } from './config/navigation';

export function RubyTabBar({ navigateTo, current }) {
  return <View style={styles.nav}>
    {rubyTabs.map(([screen, label, icon]) => <RubyButton key={screen} style={{ flex: 1 }} label={label} icon={icon} small
      tone={screen === current ? 'ruby' : 'silver'} haptic onPress={() => navigateTo(screen)} />)}
  </View>;
}

export default function HomeScreen({ navigateTo, valuations, todayRevenue, count, draftCount, query, onQueryChange, results, active = true }) {
  const scroll = React.useRef(null);
  React.useEffect(() => {
    if (active) scroll.current?.scrollTo?.({ y: 0, animated: false });
  }, [active]);
  return <View style={styles.container}>
    <PageScroll scrollRef={scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Brand />
      </View>
      <View style={styles.cockpit}>
        <MetalSurface />
        <View style={{ flex: 1, paddingRight: 8, gap: 5, borderRightWidth: 1, borderColor: theme.border }}>
          <View style={styles.metricRow}>
            <Icon name="box" color={theme.ink} size={29} />
            <View style={{ flex: 1 }}>
              <Text style={styles.metricLabel}>Valoare stoc</Text>
              <Text style={styles.metric}>{Object.entries(valuations).map(([currency, value]) => currencyText(value, currency)).join(' · ') || currencyText(0)}</Text>
            </View>
          </View>
          <View style={styles.metricRow}>
            <Icon name="report" color={theme.positiveText} size={29} />
            <View style={{ flex: 1 }}>
              <Text style={styles.metricLabel}>Vânzări azi</Text>
              <Text style={styles.metric}>{currencyText(todayRevenue)}</Text>
            </View>
          </View>
        </View>
        <View accessible accessibilityLabel={`${count} piese în stoc`} style={styles.dial}>
          <Svg width={102} height={102} style={StyleSheet.absoluteFill}>
            <Circle cx={51} cy={51} r={46} stroke="#777E88" strokeWidth={4} fill="#F8F9FB" />
            <Circle cx={51} cy={51} r={46} stroke="#C64552" strokeWidth={5} strokeDasharray="230 59" strokeLinecap="round" fill="none" transform="rotate(120 51 51)" />
          </Svg>
          <Text style={styles.count} numberOfLines={1} adjustsFontSizeToFit>{count}</Text>
          <Text style={styles.metricLabel}>PIESE</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}><SmartInput placeholder="Caută în stoc…" search value={query}
          onChangeText={onQueryChange} returnKeyType="search" autoCorrect={false} /></View>
        {!!query && <IconButton label="Golește căutarea" icon="close" onPress={() => { onQueryChange(''); Keyboard.dismiss(); }} />}
      </View>
      {results}
      <RubyButton label="Adaugă piesă" icon="add" tone="ruby" haptic onPress={() => navigateTo('add')} />
      <View style={styles.row}>
        <RubyButton style={styles.half} label={`De postat (${draftCount})`} icon="truck" tone="green" small horizontal onPress={() => navigateTo('drafts')} />
        <RubyButton style={styles.half} label="Stoc piese" icon="box" small horizontal onPress={() => navigateTo('stock')} />
      </View>
      <RubyButton label="Cheltuieli" icon="sale" small horizontal onPress={() => navigateTo('expenses')} />
      <Text style={styles.section}>Administrare</Text>
      <View style={styles.row}>
        {administration.map(([screen, label, icon], index) => <RubyButton key={screen} style={index < 4 ? styles.quarter : styles.half} label={label} icon={icon} small onPress={() => navigateTo(screen)} />)}
      </View>
    </PageScroll>
    <RubyTabBar current="home" navigateTo={navigateTo} />
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: 13, paddingTop: 5, paddingBottom: 18, gap: 10 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  cockpit: { borderRadius: 15, overflow: 'hidden', flexDirection: 'row', gap: 5, alignItems: 'center', padding: 12, borderWidth: 1, borderColor: '#747982' },
  metricRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  metricLabel: { color: theme.ink, fontSize: 12, fontWeight: '700' },
  metric: { color: theme.ink, fontWeight: '900', fontSize: 17 },
  dial: { width: 102, height: 102, alignItems: 'center', justifyContent: 'center' },
  count: { color: theme.ink, fontSize: 28, fontWeight: '900', maxWidth: 82 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' },
  quarter: { width: '23%', minHeight: 73, justifyContent: 'center' },
  half: { width: '48.5%' },
  section: { fontSize: 18, fontWeight: '900', color: theme.text, marginTop: 2 },
  nav: { padding: 7, paddingBottom: 10, backgroundColor: theme.surface, borderRadius: 16, margin: 6, gap: 4, flexDirection: 'row' },
});
