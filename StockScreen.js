import { MetalSurface } from './components/RubyControls';
import { theme } from './config/theme';

import React, { useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { normalizeText, getPartSearchMatches, matchesPart } from './partSearch';

export default function StockScreen({
  stockParts = [],
  goBack,
  onOpenPart,
}) {
  const [searchQuery, setSearchQuery] = useState('');

  const getOemCode = item => {
    if (item.baraFata?.oemCodes?.length) {
      return item.baraFata.oemCodes.filter(Boolean).join(', ');
    }
    return item.oemCode || '';
  };

  const getCarName = item => {
    const make = item.baraFata?.carMake || item.carMake || '';
    const model = item.baraFata?.carModel || item.carModel || '';
    const year = item.baraFata?.year || item.year || '';
    const car = item.car || '';

    const details = [make, model, year].filter(Boolean).join(' ');
    return details || car || 'Nespecificată';
  };

  const getColorCode = item =>
    item.baraFata?.colorCode || item.colorCode || '';

  const normalizedSearch = normalizeText(searchQuery);

  const filteredParts = normalizedSearch
    ? stockParts.filter(item =>
        matchesPart(item, searchQuery)
      )
    : stockParts;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={goBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>‹ Înapoi</Text>
        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          Stoc piese ({stockParts.length})
        </Text>

        <View style={{ width: 60 }} />
      </View>

      <TextInput
        style={styles.searchInput}
        placeholder="Caută piesă, OEM, senzor, grilă..."
        placeholderTextColor="#6B7280"
        value={searchQuery}
        onChangeText={setSearchQuery}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
      />

      {normalizedSearch ? (
        <Text style={styles.resultCount}>
          {filteredParts.length > 0
            ? `${filteredParts.length} rezultate găsite`
            : 'Nu am găsit nicio piesă'}
        </Text>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
      >
        {stockParts.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyIcon}></Text>
            <Text style={styles.emptyText}>
              Nu ai nicio piesă salvată în stoc momentan.
            </Text>
            <Text style={styles.emptySub}>
              Adaugă prima piesă folosind formularul!
            </Text>
          </View>
        ) : filteredParts.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyIcon}></Text>
            <Text style={styles.emptyText}>
              Nu există piese care să corespundă căutării.
            </Text>
          </View>
        ) : (
          filteredParts.map(item => {
            const oemCode = getOemCode(item);
            const colorCode = getColorCode(item);
            const matchedCodes = normalizedSearch ? getPartSearchMatches(item, searchQuery) : [];
            return (
              <TouchableOpacity key={String(item.id)} accessibilityRole="button" accessibilityLabel={item.partName || 'Piesă fără denumire'} style={styles.partCard} onPress={() => onOpenPart?.(item)}>
                <View style={styles.photoRow}>
                  {!!item.photos?.[0] && <Image source={{ uri: item.photos[0] }} style={styles.stockThumb} />}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.partTitle}>{item.partName || 'Piesă fără denumire'}</Text>
                    <Text style={styles.partMeta}>{getCarName(item)}</Text>
                    {!!oemCode && <Text style={styles.partMeta}>OEM: {oemCode}</Text>}
                    {!!item.producerCode && <Text style={styles.partMeta}>Producător: {item.producerCode}</Text>}
                    {!!colorCode && <Text style={styles.partMeta}>Cod vopsea: {colorCode}</Text>}
                    <Text style={styles.partPrice}>{item.price}</Text>
                  </View>
                </View>
                {matchedCodes.map((match, index) => <Text key={index} style={styles.matchText}>
                  Cod găsit: {match.value}{match.component ? ` · Componentă: ${match.component}` : ` · ${match.label}`}
                </Text>)}
                <View style={styles.stockBand}>
                  <MetalSurface tone="dark" />
                  <Text style={styles.bandText}>QR: {item.qrCode || item.id}</Text>
                  <Text style={styles.bandText}>{item.location || 'Locație nespecificată'} · {item.quantity ?? 1} buc.</Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
    padding: 14,
    paddingTop: 36,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    paddingBottom: 12,
  },
  backButton: {
    backgroundColor: theme.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.border,
  },
  backButtonText: {
    color: theme.muted,
    fontSize: 13,
    fontWeight: 'bold',
  },
  headerTitle: {
    color: theme.text,
    fontSize: 16,
    fontWeight: 'bold',
  },
  searchInput: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    color: theme.text,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 13,
    marginBottom: 8,
  },
  resultCount: {
    color: theme.link,
    fontSize: 12,
    marginBottom: 8,
  },
  listContent: {
    paddingBottom: 40,
  },
  emptyBox: {
    marginTop: 80,
    alignItems: 'center',
    padding: 20,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 10,
  },
  emptyText: {
    color: theme.text,
    fontSize: 15,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  emptySub: {
    color: theme.muted,
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
  },
  partCard: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  partTitle: {
    color: theme.text,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  photoRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 6,
    marginBottom: 10,
  },
  stockThumb: {
    width: '23%',
    height: 68,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surface,
  },
  partMeta: {
    color: theme.muted,
    fontSize: 12,
    marginTop: 4,
  },
  matchText: {
    color: theme.link,
    fontSize: 11,
    marginTop: 5,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  quantity: {
    color: theme.success,
    fontSize: 14,
    fontWeight: 'bold',
  },
  stockBand: { overflow: 'hidden', borderRadius: 8, padding: 8, marginTop: 6, gap: 2, backgroundColor: theme.anthracite },
  bandText: { color: theme.inverse, fontWeight: '600' },
  partPrice: {
    color: theme.ruby,
    fontSize: 14,
    fontWeight: 'bold',
  },
  openHint: {
    color: theme.link,
    fontSize: 11,
    marginTop: 10,
  },
});
