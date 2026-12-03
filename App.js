import { theme } from './config/theme';

import React, { useState, useEffect } from 'react';
import {
  Alert,
  ActivityIndicator,
  StatusBar,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import AddPartScreen from './AddPartScreen';
import AddCarScreen from './AddCarScreen';
import StockScreen from './StockScreen';
import PartDetailsScreen from './PartDetailsScreen';
import SalesScreen from './SalesScreen';
import DePostat from './DePostat';
import Icon from './components/Icon';
import { shortcuts } from './config/navigation';
import { putPart, sellPart, qrOf, matchesLegacyQr } from './domain/inventory';
import { createInventory } from './storage/snapshot';
import { sqliteSnapshot } from './storage/sqliteSnapshot';
import { persistLegacyPhotos } from './services/legacyPhotos';
import QrScannerScreen from './QrScannerScreen';

const inventory = createInventory(sqliteSnapshot(AsyncStorage));

const STORAGE_KEYS = {
  lots: '@kow_lots',
  donorCars: '@kow_donor_cars',
  expenses: '@kow_expenses',
};

const readArray = async key => {
  const saved = await AsyncStorage.getItem(key);
  const parsed = saved ? JSON.parse(saved) : [];

  if (!Array.isArray(parsed)) {
    throw new Error(`Date invalide pentru ${key}`);
  }

  return parsed;
};

import { normalizeText, getPartSearchMatches, matchesPart, normalizeQr, validQr } from './partSearch';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('home');
  const [stockParts, setStockParts] = useState([]);
  const [sales, setSales] = useState([]);
  const [legacyQr, setLegacyQr] = useState([]);
  const [usedQr, setUsedQr] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [editingDraft, setEditingDraft] = useState(null);
  const [lastPart, setLastPart] = useState(null);
  const [lots, setLots] = useState([]);
  const [donorCars, setDonorCars] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [selectedPart, setSelectedPart] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [detailsReturnScreen, setDetailsReturnScreen] = useState('home');

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    loadStock();
  }, []);

  const loadStock = async () => {
    setIsLoading(true);
    setLoadError(false);

    try {
      const [snapshot, parsedLots, parsedDonorCars, parsedExpenses] = await Promise.all([
        inventory.load(), readArray(STORAGE_KEYS.lots), readArray(STORAGE_KEYS.donorCars), readArray(STORAGE_KEYS.expenses),
      ]);
      const photoMap = new Map();
      const [nextSnapshot, nextLots, nextCars] = await Promise.all([
        persistLegacyPhotos(snapshot, photoMap), persistLegacyPhotos(parsedLots, photoMap), persistLegacyPhotos(parsedDonorCars, photoMap),
      ]);
      if (nextSnapshot !== snapshot) await inventory.update(() => nextSnapshot);
      if (nextLots !== parsedLots) await saveArray(STORAGE_KEYS.lots, nextLots);
      if (nextCars !== parsedDonorCars) await saveArray(STORAGE_KEYS.donorCars, nextCars);
      syncInventory(nextSnapshot);
      setLots(nextLots);
      setDonorCars(nextCars);
      setExpenses(parsedExpenses);
    } catch (e) {
      console.log('Eroare la citirea datelor', e);
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  };

  const saveArray = async (key, value) => {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  };

  const syncInventory = snapshot => {
    setStockParts(snapshot.stock);
    setSales(snapshot.sales);
    setUsedQr(snapshot.usedQr);
    setLegacyQr(snapshot.legacyQr || []);
    setDrafts(snapshot.drafts);
    setLastPart(snapshot.lastPart || snapshot.stock[0] || null);
  };

  const handleSavePartToStock = async (part, options) => {
    const snapshot = await inventory.update(state => putPart(state, part, options));
    syncInventory(snapshot);
    if (options?.editId) setSelectedPart(snapshot.stock.find(item => item.id === options.editId));
  };

  const handleSaveDraft = async (part, id) => {
    const snapshot = await inventory.update(state => {
      if (!state.drafts.some(item => item.id === id)) throw new Error('Ciorna nu mai există.');
      return { ...state, drafts: state.drafts.map(item => item.id === id ? { ...part, id } : item) };
    });
    syncInventory(snapshot);
  };

  const handleDeletePart = async id => {
    try {
      const snapshot = await inventory.update(state => ({ ...state, stock: state.stock.filter(part => part.id !== id) }));
      syncInventory(snapshot);

      if (
        selectedPart &&
        String(selectedPart.id) === String(id)
      ) {
        setSelectedPart(null);
        setCurrentScreen('stock');
      }
    } catch (e) {
      console.log('Eroare la ștergerea piesei', e);
      Alert.alert(
        'Eroare',
        'Piesa nu a putut fi ștearsă. Datele au rămas neschimbate.'
      );
    }
  };

  // LOTURI

  const handleSaveLot = async newLot => {
    const updated = lots.some(l => l.id === newLot.id) ? lots.map(l => l.id === newLot.id ? newLot : l) : [newLot, ...lots];

    await saveArray(STORAGE_KEYS.lots, updated);
    setLots(updated);
  };

  const handleDeleteLot = async id => {
    const hasCars = donorCars.some(
      car => String(car.lotId) === String(id)
    );

    const hasParts = [...stockParts, ...drafts].some(part => {
      if (String(part.lotId) === String(id)) return true;

      const car = donorCars.find(
        item => String(item.id) === String(part.donorCarId)
      );

      return car && String(car.lotId) === String(id);
    });

    const hasSales = sales.some(
      sale => String(sale.lotId) === String(id)
    );

    if (hasCars || hasParts || hasSales) {
      Alert.alert(
        'Lot utilizat',
        'Lotul nu poate fi șters deoarece are mașini, piese sau vânzări asociate.'
      );
      return;
    }

    try {
      const updated = lots.filter(
        lot => String(lot.id) !== String(id)
      );

      await saveArray(STORAGE_KEYS.lots, updated);
      setLots(updated);
    } catch (e) {
      Alert.alert('Eroare', 'Lotul nu a putut fi șters.');
    }
  };

  // MAȘINI DONATOARE

  const handleSaveDonorCar = async newCar => {
    const updated = donorCars.some(c => c.id === newCar.id) ? donorCars.map(c => c.id === newCar.id ? newCar : c) : [newCar, ...donorCars];

    await saveArray(STORAGE_KEYS.donorCars, updated);
    setDonorCars(updated);
  };

  const handleDeleteDonorCar = async id => {
    const hasParts = [...stockParts, ...drafts].some(
      part => String(part.donorCarId) === String(id)
    );

    const hasSales = sales.some(
      sale => String(sale.donorCarId) === String(id)
    );

    if (hasParts || hasSales) {
      Alert.alert(
        'Mașină utilizată',
        'Mașina nu poate fi ștearsă deoarece are piese sau vânzări asociate.'
      );
      return;
    }

    try {
      const updated = donorCars.filter(
        car => String(car.id) !== String(id)
      );

      await saveArray(STORAGE_KEYS.donorCars, updated);
      setDonorCars(updated);
    } catch (e) {
      Alert.alert('Eroare', 'Mașina nu a putut fi ștearsă.');
    }
  };

  // CHELTUIELI

  const handleSaveExpense = async newExpense => {
    const updated = [newExpense, ...expenses];

    await saveArray(STORAGE_KEYS.expenses, updated);
    setExpenses(updated);
  };

  const handleDeleteExpense = async id => {
    try {
      const updated = expenses.filter(
        expense => String(expense.id) !== String(id)
      );

      await saveArray(STORAGE_KEYS.expenses, updated);
      setExpenses(updated);
    } catch (e) {
      Alert.alert('Eroare', 'Cheltuiala nu a putut fi ștearsă.');
    }
  };

  // VÂNZARE PIESE

  const handleSellPart = async request => {
    const snapshot = await inventory.update(state => {
      const next = sellPart({ ...state, donorCars }, request);
      const { donorCars: _, ...persisted } = next;
      return persisted;
    });
    syncInventory(snapshot);
    setSelectedPart(snapshot.stock.find(part => part.id === request.partId));
  };

  const handleMainQrScanned = code => {
    const scanned = normalizeQr(code);
    const foundPart = validQr(scanned) && (stockParts.find(part => qrOf(part) === scanned) ||
      (matchesLegacyQr(legacyQr, scanned) && stockParts.find(part => qrOf(part) === scanned.trim().toUpperCase())));
    if (!foundPart) {
      Alert.alert('Piesa nu a fost găsită', 'Nu există nicio piesă în stoc cu acest cod QR.');
      setCurrentScreen('home');
      return;
    }
    setSelectedPart(foundPart);
    setDetailsReturnScreen('home');
    setCurrentScreen('details');
  };

  // REZULTATE CĂUTARE

  const normalizedSearch = normalizeText(searchQuery);

  const allSearchResults = normalizedSearch
    ? stockParts.filter(part =>
        matchesPart(part, searchQuery)
      )
    : [];

  const searchResults = allSearchResults.slice(0, 8);

  const openSearchResult = part => {
    setSelectedPart(part);
    setDetailsReturnScreen('home');
    setSearchQuery('');
    setCurrentScreen('details');
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#DC2626" />
        <Text style={styles.loadingText}>
          Se încarcă stocul și datele...
        </Text>
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorTitle}>
          Nu s-au putut încărca datele
        </Text>
        <Text style={styles.errorText}>
          Stocul nu a fost deschis pentru a evita modificarea accidentală a datelor.
        </Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={loadStock}
        >
          <Text style={styles.retryButtonText}>
            Încearcă din nou
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ECRAN SCANARE QR

  if (currentScreen === 'scan') {
    return (
      <QrScannerScreen
        onClose={() => setCurrentScreen('home')}
        onCodeScanned={handleMainQrScanned}
      />
    );
  }

  // ADAUGARE PIESE

  if (currentScreen === 'drafts') return <DePostat drafts={drafts} goBack={() => setCurrentScreen('home')} onOpen={draft => {
    setEditingDraft(draft);
    setCurrentScreen('draft-edit');
  }} />;

  if (currentScreen === 'settings') return <View style={styles.container}>
    <TouchableOpacity onPress={() => setCurrentScreen('home')}><Text style={styles.moreResultsText}>‹ Înapoi</Text></TouchableOpacity>
    <Text style={styles.headerTitle}>Setări</Text>
    <Text style={styles.headerSub}>Temă luminoasă · Stoc și vânzări în RON</Text>
  </View>;

  if (['add', 'edit', 'draft-edit'].includes(currentScreen)) {
    return (
      <AddPartScreen
        key={currentScreen}
        mode={currentScreen}
        existingPart={currentScreen === 'edit' ? selectedPart : currentScreen === 'draft-edit' ? editingDraft : null}
        goBack={() => setCurrentScreen(currentScreen === 'edit' ? 'details' : currentScreen === 'draft-edit' ? 'drafts' : 'home')}
        onSaveDraft={handleSaveDraft}
        onSavePartToStock={handleSavePartToStock}
        lots={lots}
        donorCars={donorCars}
        stockParts={stockParts}
        usedQrParts={[...sales, ...usedQr.map(qrCode => ({qrCode}))]}
        legacyQr={legacyQr}
        lastPart={lastPart}
      />
    );
  }

  // DETALII PIESĂ

  if (currentScreen === 'details') {
    return (
      <PartDetailsScreen
        part={selectedPart}
        goBack={() => setCurrentScreen(detailsReturnScreen)}
        onSellPart={handleSellPart}
        onEdit={() => setCurrentScreen('edit')}
        onDelete={() => handleDeletePart(selectedPart.id)}
        lots={lots}
        donorCars={donorCars}
      />
    );
  }

  // STOC

  if (currentScreen === 'stock') {
    return (
      <StockScreen
        stockParts={stockParts}
        goBack={() => setCurrentScreen('home')}
        onOpenPart={part => {
          setSelectedPart(part);
          setDetailsReturnScreen('stock');
          setCurrentScreen('details');
        }}
      />
    );
  }

  // VÂNZĂRI

  if (currentScreen === 'sales') {
    return (
      <SalesScreen
        sales={sales}
        lots={lots}
        donorCars={donorCars}
        expenses={expenses}
        stockParts={stockParts}
        goBack={() => setCurrentScreen('home')}
      />
    );
  }

  // LOTURI ȘI MAȘINI DONATOARE

  if (['cars', 'lots'].includes(currentScreen)) {
    return (
      <AddCarScreen
        initialTab={currentScreen}
        goBack={() => setCurrentScreen('home')}
        lots={lots}
        donorCars={donorCars}
        expenses={expenses}
        onSaveLot={handleSaveLot}
        onSaveDonorCar={handleSaveDonorCar}
        onSaveExpense={handleSaveExpense}
        onDeleteExpense={handleDeleteExpense}
        onDeleteLot={handleDeleteLot}
        onDeleteDonorCar={handleDeleteDonorCar}
      />
    );
  }

  // PAGINA PRINCIPALĂ

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <View style={styles.headerBox}>
        <Text style={styles.headerTitle}>KOW AUTO PARTS</Text>
        <Text style={styles.headerSub}>
          Gestionare Stoc & Piese Auto
        </Text>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Caută denumire, OEM, producător, QR..."
          placeholderTextColor="#6B7280"
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCorrect={false}
          returnKeyType="search"
        />

        {normalizedSearch ? (
          <View style={styles.searchResults}>
            <Text style={styles.searchResultsTitle}>
              {searchResults.length > 0
                ? `Rezultate (${allSearchResults.length}${allSearchResults.length > 8 ? '+' : ''})`
                : 'Nu am găsit nicio piesă'}
            </Text>

            {searchResults.map(part => {
              const matchedCodes = getPartSearchMatches(
                part,
                searchQuery
              );

              return (
                <TouchableOpacity
                  key={String(part.id)}
                  style={styles.searchResultItem}
                  onPress={() => openSearchResult(part)}
                >
                  <View style={styles.searchResultInfo}>
                    <Text style={styles.searchResultName}>
                      {part.partName || 'Piesă fără denumire'}
                    </Text>

                    <Text style={styles.searchResultMeta}>
                      {[
                        part.carMake,
                        part.carModel,
                        part.engineCode,
                      ].filter(Boolean).join(' ')}
                    </Text>

                    {matchedCodes.length > 0 ? (
                      <View style={styles.matchContainer}>
                        {matchedCodes.slice(0, 3).map((match, index) => (
                          <Text
                            key={`${match.path}-${index}`}
                            style={styles.matchText}
                          >
                            Cod găsit: {match.value}{match.component ? ` · Componentă: ${match.component}` : ` · ${match.label}`}
                          </Text>
                        ))}
                        {matchedCodes.length > 3 ? (
                          <Text style={styles.matchText}>
                            + încă {matchedCodes.length - 3} potriviri
                          </Text>
                        ) : null}
                      </View>
                    ) : (
                      <Text style={styles.searchResultMeta}>
                        {part.oemCode
                          ? `OEM: ${part.oemCode}`
                          : part.producerCode
                            ? `Producător: ${part.producerCode}`
                            : `QR: ${part.qrCode || part.id}`}
                      </Text>
                    )}
                    <Text style={styles.searchResultMeta}>QR: {part.qrCode || part.id} · Locație: {part.location || 'Nespecificată'}</Text>
                  </View>

                  <Text style={styles.searchResultArrow}>›</Text>
                </TouchableOpacity>
              );
            })}

            {allSearchResults.length > 8 ? (
              <Text style={styles.moreResultsText}>
                Sunt mai multe rezultate. Deschide Stoc piese pentru lista completă.
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>

      <ScrollView
        style={styles.homeScroll}
        contentContainerStyle={styles.homeScrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {shortcuts.map(([screen, label, icon]) => (
          <TouchableOpacity key={screen} accessibilityRole="button" style={styles.shortcut} onPress={() => {
            setSearchQuery('');
            setCurrentScreen(screen);
          }}>
            <Icon name={icon} />
            <Text style={styles.shortcutText}>{label}{screen === 'drafts' ? ` (${drafts.length})` : ''}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
    padding: 16,
    paddingTop: 50,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: theme.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    color: theme.muted,
    fontSize: 14,
    marginTop: 16,
    textAlign: 'center',
  },
  errorTitle: {
    color: theme.text,
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 12,
  },
  errorText: {
    color: theme.muted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 22,
  },
  retryButton: {
    backgroundColor: theme.danger,
    paddingVertical: 13,
    paddingHorizontal: 24,
    borderRadius: 10,
  },
  retryButtonText: {
    color: theme.inverse,
    fontSize: 14,
    fontWeight: 'bold',
  },
  headerBox: {
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    color: theme.text,
    fontSize: 24,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  headerSub: {
    color: theme.muted,
    fontSize: 12,
    marginTop: 4,
  },
  searchContainer: {
    marginBottom: 16,
    zIndex: 2,
  },
  searchInput: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 12,
    color: theme.text,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 14,
  },
  searchResults: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 12,
    marginTop: 6,
    padding: 10,
    maxHeight: 300,
  },
  searchResultsTitle: {
    color: theme.link,
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    paddingVertical: 10,
  },
  searchResultInfo: {
    flex: 1,
    paddingRight: 10,
  },
  searchResultName: {
    color: theme.text,
    fontSize: 14,
    fontWeight: 'bold',
  },
  searchResultMeta: {
    color: theme.muted,
    fontSize: 11,
    marginTop: 3,
  },
  matchContainer: {
    marginTop: 4,
  },
  matchText: {
    color: theme.link,
    fontSize: 11,
    marginTop: 3,
  },
  searchResultArrow: {
    color: theme.link,
    fontSize: 25,
    fontWeight: 'bold',
  },
  moreResultsText: {
    color: theme.muted,
    fontSize: 11,
    marginTop: 8,
    textAlign: 'center',
  },
  homeScroll: {
    flex: 1,
  },
  shortcut: { width: '48%', minHeight: 75, padding: 10, justifyContent: 'center', gap: 5, borderWidth: 1, borderColor: theme.border, borderRadius: 10 },
  shortcutText: { color: theme.muted, fontWeight: '700' },
  homeScrollContent: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8,
    paddingBottom: 30,
  },
});
