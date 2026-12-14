import React, { useContext, useRef, useState } from 'react';
import { Dimensions, ScrollView } from 'react-native';
import PageScroll, { PageHeading } from './components/PageScroll';
import { Pressable, Text, View } from './components/Chrome';
import HistoryList from './components/HistoryList';
import EntityReport from './components/EntityReport';
import GeneralReport from './components/GeneralReport';
import { theme } from './config/theme';

const sections = [
  { id: 'history', label: 'VÂNZĂRI' }, { id: 'cars', label: 'MAȘINI' },
  { id: 'lots', label: 'LOTURI' }, { id: 'overview', label: 'GENERAL' },
];

export default function SalesScreen({ sales = [], lots = [], donorCars = [], expenses = [],
  stockParts = [], activeSales = sales, onOpenSale }) {
  const [tab, setTab] = useState('history');
  const [width, setWidth] = useState(() => Dimensions?.get?.('window')?.width || 360);
  const pager = useRef(null);
  const heading = useContext(PageHeading);
  const showTab = id => {
    setTab(id);
    pager.current?.scrollTo?.({ x: width * sections.findIndex(section => section.id === id), animated: true });
  };
  const renderTabs = () => <View style={{ flexDirection: 'row', gap: 4, padding: 5 }}>
    {sections.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={item.label}
      accessibilityState={{ selected: tab === item.id }} onPress={() => showTab(item.id)}
      style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 9,
        backgroundColor: tab === item.id ? theme.ruby : theme.surface }}>
      <Text style={{ color: tab === item.id ? theme.inverse : theme.ink, fontWeight: '800', fontSize: 11 }}>{item.label}</Text>
    </Pressable>)}
  </View>;
  const contents = {
    history: <HistoryList report historicalSales={sales} sales={activeSales} stock={stockParts} onOpen={onOpenSale} lots={lots} cars={donorCars} />,
    cars: <EntityReport kind="cars" sales={sales} cars={donorCars} lots={lots} expenses={expenses} stock={stockParts} onOpenSale={onOpenSale} />,
    lots: <EntityReport kind="lots" sales={sales} cars={donorCars} lots={lots} expenses={expenses} stock={stockParts} onOpenSale={onOpenSale} />,
    overview: <GeneralReport sales={sales} donorCars={donorCars} lots={lots} expenses={expenses} stock={stockParts} />,
  };
  return <View style={styles.container} onLayout={event => {
    const next = event.nativeEvent.layout.width;
    if (next && next !== width) {
      setWidth(next);
      requestAnimationFrame(() => pager.current?.scrollTo?.({ x: next * sections.findIndex(section => section.id === tab), animated: false }));
    }
  }}>
    {heading}
    {renderTabs()}
    <ScrollView ref={pager} horizontal pagingEnabled showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      directionalLockEnabled nestedScrollEnabled style={{ flex: 1 }}
      onMomentumScrollEnd={event => {
        const index = Math.max(0, Math.min(sections.length - 1, Math.round(event.nativeEvent.contentOffset.x / width)));
        setTab(sections[index].id);
      }}>
      {sections.map(section => <View key={section.id} style={{ width }} accessibilityElementsHidden={tab !== section.id}
        importantForAccessibility={tab === section.id ? 'auto' : 'no-hide-descendants'}>
        <PageScroll header={false} scrollId={`sales/${section.id}`} nestedScrollEnabled contentContainerStyle={styles.content}>
          {contents[section.id]}
        </PageScroll>
      </View>)}
    </ScrollView>
  </View>;

}

const styles = { container: { flex: 1, backgroundColor: theme.background }, content: { padding: 10, gap: 8 } };
