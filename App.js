import { EngineCompatibilityContext } from './components/EngineCompatibilitySuggestions';
import EngineCatalog from './components/EngineCatalog';
import { engineScopeMatches } from './config/engineCatalog';
import { dueAutomaticBackup } from './services/automaticBackup';
import { canonicalCategoryId, legacyEngineCategoryIds, mainCategoryRows, mergeLegacyEngineSubcategories, migrateEngineCategories, migrateEngineFieldScopes } from './domain/categoryAdmin';
import { useDeviceLock, LockScreen } from './components/AppLock';
import AdminSettings from './components/AdminSettings';
import { collectPortableSettings } from './services/backupFiles';
import { recoverInterruptedRestore, restoreSnapshot } from './storage/restoreBackup';
import ExpensesScreen from './ExpensesScreen';
import { trimSubcategory } from './config/categories';
import { sameQr } from './domain/qr';
import { applyAssemblyPlan, dismantleAssembly, isAssemblyStockAvailable, returnEnsemble, sellEnsemble } from './domain/ensemble';
import { Highlight, PartSearchMatches } from './components/PartSearchHighlight';
import PageScroll, { PageHeading, ScrollPositions } from './components/PageScroll';
import CategoryTile from './components/CategoryTile';
import { VehicleCatalogProvider } from './components/VehicleFields';
import { asNewStock, codesOf, projectedAccessories, stockSummary } from './domain/inventory';
import AppHeader, { RouteBack } from './components/AppHeader';
import ReturnedDefectsScreen from './ReturnedDefectsScreen';
import CaroserieExterior from './forms/caroserie/CaroserieExterior';
import { categoryRegistry } from './config/categories';
import { BackHandler, Keyboard, PanResponder, SafeAreaView } from 'react-native';
import { Button, Text, TouchableOpacity, View } from './components/Chrome';
import { theme } from './config/theme';

import React, { useState, useEffect, useRef } from 'react';
import { Alert, ActivityIndicator, AppState, StatusBar, StyleSheet } from 'react-native';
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
import { activeStock, allSales, archiveDue, editSale, returnSale, deleteReturnedDefect, salePart, actOnTrash, trashPart, revenueRon, filteredSales } from './domain/history';
import { putHandleParts, putPart, sellPart, qrOf, matchesLegacyQr } from './domain/inventory';
import { createInventory } from './storage/snapshot';
import { sqliteSnapshot } from './storage/sqliteSnapshot';
import { persistLegacyPhotos } from './services/legacyPhotos';
import QrScannerScreen from './QrScannerScreen';

const inventory = createInventory(sqliteSnapshot(AsyncStorage));

const adminKeys = { forms: '@kow_form_schema', contacts: '@kow_contacts', sessions: '@kow_qr_sessions', categories: '@kow_categories_admin', backup: '@kow_settings_public' };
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

import { normalizeText, matchesPart, normalizeQr, validQr } from './partSearch';

export default function App() {
  const deviceLock = useDeviceLock();
  const [routes, setRoutes] = useState(['home']);
  const [stockScope, setStockScope] = useState(null);
  const currentScreen = routes[routes.length - 1];
  const localBack = useRef({});
  const scrollPositions = useRef({});
  const registerByScreen = useRef({});
  const setCurrentScreen = screen => setRoutes(stack => stack.includes(screen)
    ? stack.slice(0, stack.indexOf(screen) + 1) : [...stack, screen]);
  const pop = () => setRoutes(stack => stack.length > 1 ? stack.slice(0, -1) : stack);
  const handleBack = () => {
    if (localBack.current[currentScreen]?.()) return true;
    if (currentScreen === 'stock-filtered' && stockScope?.previous) { setStockScope(stockScope.previous); return true; }
    if (currentScreen !== 'home') pop();
    else Alert.alert('Închizi aplicația?', '', [
      { text: 'Rămâi', style: 'cancel' }, { text: 'Ieși', onPress: () => BackHandler.exitApp() },
    ]);
    return true;
  };
  useEffect(() => {
    const listener = BackHandler?.addEventListener?.('hardwareBackPress', handleBack);
    return () => listener?.remove();
  }, [currentScreen, stockScope]);
  const edgeGesture = PanResponder?.create?.({
    onMoveShouldSetPanResponder: (_event, gesture) => currentScreen !== 'sales' && gesture.x0 < 25 && gesture.dx > 32 && Math.abs(gesture.dy) < 18,
    onPanResponderRelease: (_event, gesture) => { if (gesture.dx > 55) handleBack(); },
  });
  const [stockParts, setStockParts] = useState([]);
  const [ledger, setLedger] = useState({ stock: [], sales: [], archivedSales: [], archivedParts: [], trash: [] });
  const sales = allSales(ledger);
  const active = stockParts.filter(part => isAssemblyStockAvailable(stockParts, part));
  const browseable = active.filter(part => !part.engineImplicit);
  const catalogStock = [...browseable, ...browseable.flatMap(projectedAccessories)];
  const rootStock = active.filter(part => !part.assemblyParentId);
  const relatedHistory = useRef([]);
  const [saleId, setSaleId] = useState(null);
  const [catalogCategory, setCatalogCategory] = useState(null);
  const [stockCategory, setStockCategory] = useState(null);

  const [restock, setRestock] = useState(null);

  const [legacyQr, setLegacyQr] = useState([]);
  const [usedQr, setUsedQr] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [editingDraft, setEditingDraft] = useState(null);
  const [lastPart, setLastPart] = useState(null);
  const [lots, setLots] = useState([]);
  const [donorCars, setDonorCars] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [admin, setAdmin] = useState({ forms: [], contacts: [], sessions: [], categories: [], backup: [] });
  const saveAdmin = async (key, value) => {
    await saveArray(adminKeys[key], value);
    setAdmin(current => ({ ...current, [key]: value }));
  };
  const readBackupSnapshot = () => inventory.inspect(async state => ({
    inventory: state, settings: await collectPortableSettings(AsyncStorage),
  }));
  useEffect(() => {
    const policy = admin.backup[0];
    if (!policy?.enabled) return undefined;
    let running = false;
    const run = async () => {
      if (running || AppState?.currentState && AppState.currentState !== 'active') return;
      running = true;
      try { await dueAutomaticBackup(policy, readBackupSnapshot, next => saveAdmin('backup', [next])); }
      catch (error) { console.log('Backup automat amânat', error.message); }
      finally { running = false; }
    };
    run();
    const listener = AppState?.addEventListener?.('change', state => { if (state === 'active') run(); });
    const timer = setInterval(run, 60000);
    return () => { listener?.remove(); clearInterval(timer); };
  }, [admin.backup]);
  const [selectedPart, setSelectedPart] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [homeResultsLimit, setHomeResultsLimit] = useState(24);
  useEffect(() => {
    if (currentScreen !== 'home') {
      setSearchQuery('');
      Keyboard.dismiss();
    }
  }, [currentScreen]);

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
      let snapshot = await inventory.load();
      if (await AsyncStorage.getItem('@kow_restore_journal')) {
        await recoverInterruptedRestore(AsyncStorage, inventory);
        snapshot = await inventory.update(state => state);
      }
      const [parsedLots, parsedDonorCars, parsedExpenses, forms, contacts, sessions, categories, backup] = await Promise.all([ readArray(STORAGE_KEYS.lots), readArray(STORAGE_KEYS.donorCars), readArray(STORAGE_KEYS.expenses),
        ...Object.values(adminKeys).map(readArray),
      ]);
      const rememberedCategories = await readArray('@kow_catalog_categories').catch(() => []);
      const legacyPrefix = '@kow_caroserie_subcategorii_';
      const confirmedKeys = (await AsyncStorage.getAllKeys()).filter(key =>
        key.startsWith(legacyPrefix) && canonicalCategoryId(key.slice(legacyPrefix.length), undefined, categories) === 'motor');
      const legacyKeys = new Set([...legacyEngineCategoryIds(categories, [...snapshot.stock, ...snapshot.drafts, snapshot.lastPart],
        rememberedCategories).map(id => legacyPrefix + id), ...confirmedKeys]);
      const legacySubcategories = await Promise.all([...legacyKeys].map(key =>
        readArray(key).catch(error => {
          console.log('Subcategorii motor istorice: ', error.message);
          return [];
        })));
      const nextCategories = mergeLegacyEngineSubcategories(categories, legacySubcategories);
      const normalized = migrateEngineCategories(snapshot, nextCategories);
      const nextForms = migrateEngineFieldScopes(forms, nextCategories);
      if (nextCategories !== categories) await saveArray(adminKeys.categories, nextCategories);
      if (nextForms !== forms) await saveArray(adminKeys.forms, nextForms);
      setAdmin({ forms: nextForms, contacts, sessions, categories: nextCategories, backup });
      const photoMap = new Map();
      const [nextSnapshot, nextLots, nextCars] = await Promise.all([
        persistLegacyPhotos(normalized, photoMap), persistLegacyPhotos(parsedLots, photoMap), persistLegacyPhotos(parsedDonorCars, photoMap),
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
    const snapshot = await inventory.update(state => {
      if (options?.handleParts?.length) return putHandleParts(state, options.handleParts, options);
      const next = putPart(state, part, options);
      const saved = options?.editId ? next.stock.find(item => item.id === options.editId) : next.stock.find(item => item.qrCode === part.qrCode);
      return applyAssemblyPlan(next, saved.id, options?.assemblyPlan || []);
    });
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
        pop();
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
    const updated = expenses.some(row => row.id === newExpense.id)
      ? expenses.map(row => row.id === newExpense.id ? newExpense : row) : [newExpense, ...expenses];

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
      const next = sellEnsemble({ ...state, donorCars }, request, sellPart);
      const { donorCars: _, ...persisted } = next;
      return persisted;
    });
    syncInventory(snapshot);
    const remaining = snapshot.stock.find(part => part.id === request.partId);
    setSelectedPart(remaining);
    if (!activeStock(remaining)) leavePartDetails(snapshot.stock);
  };

  const handleMainQrScanned = code => {
    const scanned = normalizeQr(code);
    const foundPart = validQr(scanned) && (active.find(part => (!part.assemblyParentId || part.qrCode) && qrOf(part) === scanned) || active.find(part => (!part.assemblyParentId || part.qrCode) && sameQr(qrOf(part), scanned)) ||
      (matchesLegacyQr(legacyQr, scanned) && active.find(part => (!part.assemblyParentId || part.qrCode) && qrOf(part) === scanned.trim().toUpperCase())));
    if (!foundPart) {
      Alert.alert('Piesa nu a fost găsită', 'Nu există nicio piesă în stoc cu acest cod QR.');
      pop();
      return;
    }
    relatedHistory.current = [];
    setSelectedPart(foundPart);
    setRoutes(stack => [...stack.slice(0, -1), 'details']);
  };

  // REZULTATE CĂUTARE

  const normalizedSearch = normalizeText(searchQuery);

  const searchResults = normalizedSearch
    ? catalogStock.filter(part =>
        matchesPart(part, searchQuery)
      )
    : [];


  const openSearchResult = part => {
    relatedHistory.current = [];
    setSelectedPart(part);
    setCurrentScreen('details');
  };

  const openRelated = part => {
    if (selectedPart && part.id !== selectedPart.id) {
      relatedHistory.current.push(selectedPart.id);
      setSelectedPart(part);
    }
  };
  const leavePartDetails = (currentStock = stockParts) => {
    const parentId = relatedHistory.current.pop();
    const parent = currentStock.find(item => item.id === parentId);
    if (parent) setSelectedPart(parent);
    else pop();
  };
  const dismantle = async part => {
    try { await mutate(state => dismantleAssembly(state, part.id)); leavePartDetails(); }
    catch (error) { Alert.alert('Dezmembrarea nu a fost salvată', error.message); }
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
    setCurrentScreen(screen);
  };
  const nav = (content, screen) => <><View style={{ flex: 1 }}>{content}</View>
    <RubyTabBar current={['stock-filtered', 'stock-category'].includes(screen) ? 'stock' : screen} navigateTo={navigate} /></>;
  const openSale = sale => {
    setSaleId(sale.id);
    setCurrentScreen('sale-details');
  };
  const beginRestock = (part, clean = false) => {
    setRestock(asNewStock(part, clean));
    setCurrentScreen('restock');
  };
  const mutate = async transform => { syncInventory(await inventory.update(state => archiveDue(transform(state)))); };

  const renderScreen = screen => {
  if (screen === 'defects') return nav(<ReturnedDefectsScreen items={ledger.returnedDefects || []} onRestock={part => beginRestock(part, true)}
    onDelete={id => mutate(state => deleteReturnedDefect(state, id))} />, screen);
  const openFilteredStock = subcategory => {
    setStockScope({ category: catalogCategory, subcategory });
    setCurrentScreen('stock-filtered');
  };
  const categoryGrid = onOpen => {
    const categories = mainCategoryRows(admin.categories, [], stockParts);
    return <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
      {categories.map(item => <CategoryTile key={item.id} label={item.label} art={item.id}
        count={stockSummary(active.filter(part => part.category === item.id)).quantity}
        onPress={() => onOpen(item)} />)}
    </View>;
  };
  if (screen === 'categories') return <PageScroll contentContainerStyle={{ padding: 10, gap: 7 }}>
    {categoryGrid(item => {
      if (item.id === 'motor') { setStockCategory(item); setCurrentScreen('stock-category'); }
      else { setCatalogCategory(item); setCurrentScreen('bodywork'); }
    })}
  </PageScroll>;
  if (screen === 'bodywork' && catalogCategory) return <CaroserieExterior overrides={admin.categories} key={catalogCategory.id}
    category={catalogCategory.id} categoryName={catalogCategory.label}
    browseParts={catalogStock.filter(part => part.category === catalogCategory.id)}
    onSelectSubcategory={openFilteredStock} onBrowseAll={() => openFilteredStock(null)} />;
  if (screen === 'expenses') return nav(<ExpensesScreen expenses={expenses} onSave={handleSaveExpense} onDelete={handleDeleteExpense} />, screen);
  if (screen === 'archive') return nav(<ArchiveScreen state={ledger} goBack={pop}
    onOpenSale={openSale} onRestock={beginRestock} onTrash={(id, action, qr) => mutate(state => actOnTrash(state, id, action, qr))} />, screen);
  if (screen === 'sale-details') {
    const sale = sales.find(item => item.id === saleId);
    if (!sale) return null;
    return <SaleDetailsScreen key={saleId} sale={sale} part={salePart(sale, stockParts)}
      archived={ledger.archivedSales.some(item => item.id === saleId)}
      goBack={pop} onRestock={() => beginRestock(salePart(sale, stockParts))}
      onEdit={changes => mutate(state => editSale(state, saleId, changes))}
      onReturn={async changes => { await mutate(state => returnEnsemble(state, saleId, changes, returnSale)); pop(); }} />;
  }

  // ECRAN SCANARE QR

  if (screen === 'scan') {
    return (
      <QrScannerScreen
        onClose={pop}
        onCodeScanned={handleMainQrScanned}
      />
    );
  }

  // ADAUGARE PIESE

  if (screen === 'drafts') return <DePostat drafts={drafts} goBack={pop} onOpen={draft => {
    setEditingDraft(draft);
    setCurrentScreen('draft-edit');
  }} />;

  if (screen === 'settings') return nav(<AdminSettings stock={stockParts} historical={[...stockParts, ...drafts, ...sales.map(row => salePart(row, stockParts)), ...(ledger.archivedParts || []).map(row => row.part), ...(ledger.trash || []).map(row => row.part)].filter(Boolean)} cars={donorCars} lots={lots} sales={sales}
    expenses={expenses} deviceLock={deviceLock} mutate={mutate} openPart={openSearchResult} storage={AsyncStorage} config={admin} setConfig={saveAdmin}
    readSnapshot={readBackupSnapshot}
    restore={async data => { await restoreSnapshot(AsyncStorage, inventory, data); await loadStock(); }} />, screen);

  if (['add', 'edit', 'draft-edit', 'restock'].includes(screen)) {
    return (
      <AddPartScreen
        key={screen}
        mode={screen}
        existingPart={screen === 'edit' ? selectedPart : screen === 'draft-edit' ? editingDraft : screen === 'restock' ? restock : null}
        goBack={pop}
        onAssemblySaved={screen === 'edit' ? pop : () => setRoutes(['home'])}
        onSaveDraft={handleSaveDraft}
        onSavePartToStock={handleSavePartToStock}
        lots={lots}
        donorCars={donorCars}
        stockParts={stockParts}
        formSchema={admin.forms} categoryOverrides={admin.categories}
        usedQrParts={[...sales, ...usedQr.map(qrCode => ({qrCode}))]}
        legacyQr={legacyQr}
        lastPart={lastPart}
      />
    );
  }

  // DETALII PIESĂ

  if (screen === 'details') {
    return (
      <PartDetailsScreen
        key={selectedPart?.id}
        part={selectedPart}
        goBack={leavePartDetails}
        assemblyStock={stockParts}
        formSchema={admin.forms}
        parentAssembly={stockParts.find(item => item.id === selectedPart?.assemblyParentId)}
        onOpenRelated={openRelated}
        onDismantle={() => dismantle(selectedPart)}
        onSellPart={selectedPart?.componentSource ? request => {
          const source = selectedPart.componentSource;
          return handleSellPart({ ...request, partId: source.partId, quantity: 1,
            units: [{ id: source.unitId, mode: 'accessory', components: [source.componentId] }] });
        } : handleSellPart}
        customerSales={[...sales, ...(ledger.returnAudit || [])]}
        onEdit={() => {
          if (selectedPart.componentSource) {
            const owner = stockParts.find(item => item.id === selectedPart.componentSource.partId);
            if (owner) setSelectedPart(owner);
          }
          setCurrentScreen('edit');
        }}
        onDelete={() => handleDeletePart(selectedPart.id)}
        lots={lots}
        donorCars={donorCars}
      />
    );
  }

  // STOC

  if (['stock', 'stock-category', 'stock-filtered'].includes(screen)) {
    const category = screen === 'stock-category' ? stockCategory : screen === 'stock-filtered' ? stockScope?.category : null;
    const subcategory = screen === 'stock-filtered' ? stockScope?.subcategory : null;
    const scopedParts = catalogStock.filter(part => (!category || part.category === category.id) &&
      (!subcategory || (category?.id === 'motor' && engineScopeMatches(part, subcategory)) || part.subcategory === subcategory.id || subcategory.id === 'trim' && trimSubcategory({ id: part.subcategory, name: part.subcategoryName })));
    const grid = screen === 'stock' ? categoryGrid(item => { setStockCategory(item); setCurrentScreen('stock-category'); })
      : category?.id === 'motor' && (!subcategory || subcategory.children) ? <EngineCatalog overrides={admin.categories} embedded node={subcategory}
        onSelect={item => {
          setStockScope({ category, subcategory: item, previous: stockScope?.category?.id === category.id && screen === 'stock-filtered' ? stockScope : null });
          setCurrentScreen('stock-filtered');
        }} />
      : category && !subcategory ? <CaroserieExterior overrides={admin.categories} key={category.id} category={category.id} embedded browseParts={scopedParts}
        onSelectSubcategory={item => { setStockScope({ category, subcategory: item }); setCurrentScreen('stock-filtered'); }} /> : null;
    return nav(<StockScreen key={`${screen}/${category?.id || ''}/${subcategory?.id || ''}`}
      assemblyStock={stockParts} showAccessoryRows={screen !== 'stock'} stockParts={scopedParts} catalog={grid}
      scopeLabel={subcategory?.name || category?.label} scopeCategory={category?.id} scopeSubcategory={subcategory?.children ? undefined : subcategory?.id}
      lots={lots} cars={donorCars} onOpenPart={openSearchResult} />, screen);
  }

  // VÂNZĂRI

  if (screen === 'sales' || screen === 'reports') {
    return nav(
      <SalesScreen
        sales={sales}
        activeSales={ledger.sales}
        onOpenSale={openSale}
        lots={lots}
        donorCars={donorCars}
        expenses={expenses}
        stockParts={stockParts}
        goBack={pop}
      />, screen
    );
  }

  // LOTURI ȘI MAȘINI DONATOARE

  if (['cars', 'lots'].includes(screen)) {
    return (
      <AddCarScreen
        initialTab={screen}
        goBack={pop}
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

  const { values: valuations, quantity } = stockSummary(rootStock);
  const todayRevenue = filteredSales(sales, { period: 'today' }, stockParts).reduce((sum, sale) => sum + revenueRon(sale), 0);
  return <HomeScreen active={currentScreen === 'home'} navigateTo={navigate} valuations={valuations} todayRevenue={todayRevenue}
    count={quantity} draftCount={drafts.length}
    query={searchQuery} onQueryChange={query => { setHomeResultsLimit(24); setSearchQuery(query); }}
    results={normalizedSearch ? (
          <View style={styles.searchResults}>
            <Text style={styles.searchResultsTitle}>
              {searchResults.length > 0
                ? `Rezultate (${searchResults.length})`
                : 'Nu am găsit nicio piesă'}
            </Text>

            {searchResults.slice(0, homeResultsLimit).map(part => {
              const car = [part.carMake, part.carModel].filter(value => typeof value === 'string').join(' ');
              const qr = part.qrCode || (part.assemblyParentId ? '' : part.id);
              const oem = codesOf(part.oemCodes || part.oemCode);
              const resultCodes = oem.length ? oem : codesOf(part.producerCodes || part.producerCode);
              const resultCodeLabel = oem.length ? 'Cod OEM' : 'Cod producător';
              const visible = [
                { label: 'Denumire piesă', value: part.partName }, { label: 'Vehicul', value: car },
                { label: 'Cod motor', value: part.engineCode }, { label: 'Cod QR', value: qr },
                { label: 'Locație', value: part.location }, { label: resultCodeLabel, value: resultCodes },
              ];
              return (
                <TouchableOpacity
                  key={String(part.id)}
                  style={styles.searchResultItem}
                  onPress={() => openSearchResult(part)}
                >
                  <View style={styles.searchResultInfo}>
                    <Text style={styles.searchResultName}>
                      <Highlight value={part.partName || 'Piesă fără denumire'} query={part.partName ? searchQuery : ''} />
                    </Text>
                    <Text style={styles.searchResultMeta}>
                      <Highlight value={car} query={searchQuery} />{part.engineCode ? ' ' : ''}
                      <Highlight value={part.engineCode} query={searchQuery} compact />
                    </Text>
                    {!!resultCodes.length && <Text style={styles.searchResultMeta}>{resultCodeLabel}: {resultCodes.map((code, index) =>
                      <React.Fragment key={index}>{index > 0 ? ', ' : null}<Highlight value={code} query={searchQuery} compact /></React.Fragment>)}
                    </Text>}
                    <PartSearchMatches part={part} query={searchQuery} shown={visible} style={styles.matchText} />
                    <Text style={styles.searchResultMeta}>QR: <Highlight value={qr || '—'} query={qr ? searchQuery : ''} compact /> · Locație: <Highlight value={part.location || 'Nespecificată'} query={part.location ? searchQuery : ''} /></Text>
                  </View>

                  <Text style={styles.searchResultArrow}>›</Text>
                </TouchableOpacity>
              );
            })}
            {searchResults.length > homeResultsLimit && <Button title="Mai multe rezultate" onPress={() => setHomeResultsLimit(limit => limit + 24)} />}
          </View>
        ) : null} />;
  };
  const names = { stock: 'Stoc piese', sales: 'Vânzări', archive: 'Arhivă și coș', defects: 'Piese defecte returnate',
    expenses: 'Cheltuieli', settings: 'Setări', drafts: 'De postat', categories: 'Categorii', bodywork: catalogCategory?.label, scan: 'Scanează QR', reports: 'Rapoarte', 'stock-filtered': 'Stoc piese', 'stock-category': stockCategory?.label,
    add: 'Adaugă piesă', edit: 'Editează piesa', 'draft-edit': 'Editează ciorna', restock: 'Adaugă din nou în stoc',
    details: 'Detalii piesă', 'sale-details': 'Detalii vânzare', cars: 'Mașini', lots: 'Loturi' };
  const vehicleRecords = [...stockParts, ...donorCars, ...drafts, ledger.lastPart,
    ...sales.map(sale => sale.originalPart), ...(ledger.returnAudit || []).map(sale => sale.originalPart),
    ...(ledger.returnedDefects || []).map(item => item.part), ...(ledger.archivedParts || []).map(item => item.part),
    ...(ledger.trash || []).map(item => item.part)];
  if (deviceLock.locked) return <LockScreen control={deviceLock} />;
  return <EngineCompatibilityContext.Provider value={ledger.engineCompatibilityMemory || []}><VehicleCatalogProvider records={vehicleRecords}><SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
    <StatusBar barStyle="light-content" backgroundColor={theme.background} />
    <View style={{ flex: 1 }} onTouchStart={deviceLock.touch} {...edgeGesture?.panHandlers}>
      {routes.map(screen => {
        registerByScreen.current[screen] ||= handler => {
          localBack.current[screen] = handler;
          return () => { if (localBack.current[screen] === handler) delete localBack.current[screen]; };
        };
        const heading = screen === 'home' ? null : <AppHeader title={names[screen]} onBack={handleBack}
          action={screen === 'stock' ? { title: 'Adaugă piesă', onPress: () => navigate('add') } : undefined} />;
        return <RouteBack.Provider key={screen} value={registerByScreen.current[screen]}>
          <ScrollPositions.Provider value={scrollPositions.current[screen] ||= {}}>
          <PageHeading.Provider value={heading}>
          <View style={{ flex: 1, display: screen === currentScreen ? 'flex' : 'none' }} accessibilityElementsHidden={screen !== currentScreen}
            importantForAccessibility={screen === currentScreen ? 'auto' : 'no-hide-descendants'}>
            {screen === 'scan' && currentScreen === 'scan' && heading}
            {(screen !== 'scan' || currentScreen === 'scan') && renderScreen(screen)}
          </View>
          </PageHeading.Provider>
          </ScrollPositions.Provider>
        </RouteBack.Provider>;
      })}
    </View>
  </SafeAreaView></VehicleCatalogProvider></EngineCompatibilityContext.Provider>;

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
    flexShrink: 0,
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

});
