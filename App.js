import { theme } from './config/theme';

import React, { useState, useEffect } from 'react';
import {
  Alert,
  ActivityIndicator,
  AppState,
  Button,
  StatusBar,
  StyleSheet,
  Text,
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
import HomeScreen, { RubyTabBar } from './HomeScreen';
import SaleDetailsScreen from './SaleDetailsScreen';
import ArchiveScreen from './ArchiveScreen';
import { Brand } from './components/RubyControls';
import { activeStock, allSales, archiveDue, editSale, returnSale, salePart, actOnTrash, trashPart, revenueRon, filteredSales } from './domain/history';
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
  const [ledger, setLedger] = useState({ stock: [], sales: [], archivedSales: [], archivedParts: [], trash: [] });
  const sales = allSales(ledger);
  const active = stockParts.filter(activeStock);
  const [saleId, setSaleId] = useState(null);
  const [saleReturnScreen, setSaleReturnScreen] = useState('sales');
  const [restock, setRestock] = useState(null);
  const [restockReturn, setRestockReturn] = useState('archive');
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

  useEffect(() => {
    if (isLoading || loadError) return undefined;
    const sweep = () => inventory.update(archiveDue).then(syncInventory).catch(error => console.log('Arhivare amânată', error));
    const subscription = AppState?.addEventListener?.('change', state => { if (state === 'active') sweep(); });
    const timer = setInterval(sweep, 60 * 1000);
    return () => { subscription?.remove(); clearInterval(timer); };
  }, [isLoading, loadError]);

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
      const swept = archiveDue(nextSnapshot);
      if (swept !== snapshot) await inventory.update(() => swept);
      if (nextLots !== parsedLots) await saveArray(STORAGE_KEYS.lots, nextLots);
      if (nextCars !== parsedDonorCars) await saveArray(STORAGE_KEYS.donorCars, nextCars);
      syncInventory(swept);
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
    setLedger(snapshot);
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
      const snapshot = await inventory.update(state => trashPart(state, id));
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

    const hasParts = [...stockParts, ...drafts, ...ledger.archivedParts.map(item => item.part), ...ledger.trash.map(item => item.part)].some(part => {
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
    const hasParts = [...stockParts, ...drafts, ...ledger.archivedParts.map(item => item.part), ...ledger.trash.map(item => item.part)].some(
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
    const remaining = snapshot.stock.find(part => part.id === request.partId);
    setSelectedPart(remaining);
    if (!activeStock(remaining)) setCurrentScreen(detailsReturnScreen);
  };

  const handleMainQrScanned = code => {
    const scanned = normalizeQr(code);
    const foundPart = validQr(scanned) && (active.find(part => qrOf(part) === scanned) ||
      (matchesLegacyQr(legacyQr, scanned) && active.find(part => qrOf(part) === scanned.trim().toUpperCase())));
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
    ? active.filter(part =>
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

  const navigate = screen => {
    setSearchQuery('');
    setCurrentScreen(screen);
  };
  const nav = content => <View style={{ flex: 1, backgroundColor: theme.background }}>
    <StatusBar barStyle="dark-content" backgroundColor={theme.background} />
    <View style={{ flex: 1 }}>{content}</View>
    <RubyTabBar current={currentScreen} navigateTo={navigate} />
  </View>;
  const openSale = sale => {
    setSaleId(sale.id);
    setSaleReturnScreen(currentScreen === 'archive' ? 'archive' : 'sales');
    setCurrentScreen('sale-details');
  };
  const beginRestock = part => {
    setRestock(part);
    setRestockReturn(currentScreen);
    setCurrentScreen('restock');
  };
  const mutate = async transform => { syncInventory(await inventory.update(state => archiveDue(transform(state)))); };

  if (currentScreen === 'archive') return nav(<ArchiveScreen state={ledger} goBack={() => navigate('home')}
    onOpenSale={openSale} onRestock={beginRestock} onTrash={(id, action, qr) => mutate(state => actOnTrash(state, id, action, qr))} />);
  if (currentScreen === 'sale-details') {
    const sale = sales.find(item => item.id === saleId);
    if (!sale) return <Button title="Înapoi" onPress={() => navigate(saleReturnScreen)} />;
    return <SaleDetailsScreen key={saleId} sale={sale} part={salePart(sale, stockParts)}
      archived={ledger.archivedSales.some(item => item.id === saleId)}
      goBack={() => navigate(saleReturnScreen)} onRestock={() => beginRestock(salePart(sale, stockParts))}
      onEdit={changes => mutate(state => editSale(state, saleId, changes))}
      onReturn={changes => mutate(state => returnSale(state, saleId, changes))} />;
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

  if (currentScreen === 'settings') return nav(<View style={styles.container}>
    <TouchableOpacity onPress={() => setCurrentScreen('home')}><Text style={styles.moreResultsText}>‹ Înapoi</Text></TouchableOpacity>
    <Brand compact />
    <Text style={styles.headerTitle}>Setări</Text>
    <Text style={styles.headerSub}>Temă fixă Ruby GT</Text>
  </View>);

  if (['add', 'edit', 'draft-edit', 'restock'].includes(currentScreen)) {
    return (
      <AddPartScreen
        key={currentScreen}
        mode={currentScreen}
        existingPart={currentScreen === 'edit' ? selectedPart : currentScreen === 'draft-edit' ? editingDraft : currentScreen === 'restock' ? restock : null}
        goBack={() => setCurrentScreen(currentScreen === 'edit' ? 'details' : currentScreen === 'draft-edit' ? 'drafts' : currentScreen === 'restock' ? restockReturn : 'home')}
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
    return nav(
      <StockScreen
        stockParts={active}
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
    return nav(
      <SalesScreen
        sales={sales}
        activeSales={ledger.sales}
        onOpenSale={openSale}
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

  const valuations = {};
  for (const part of active) {
    const currency = part.currency || String(part.price || '').match(/\b(RON|EUR|GBP)\b/)?.[0] || 'RON';
    const value = Number(String(part.price || '0').match(/\d+(?:[.,]\d+)?/)?.[0]?.replace(',', '.')) || 0;
    valuations[currency] = (valuations[currency] || 0) + value * Number(part.quantity ?? 1);
  }
  const todayRevenue = filteredSales(sales, { period: 'today' }, stockParts).reduce((sum, sale) => sum + revenueRon(sale), 0);
  return <HomeScreen navigateTo={navigate} valuations={valuations} todayRevenue={todayRevenue}
    count={active.reduce((count, part) => count + Number(part.quantity ?? 1), 0)} draftCount={drafts.length}
    query={searchQuery} onQueryChange={setSearchQuery}
    results={normalizedSearch ? (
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
        ) : null} />;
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
});
