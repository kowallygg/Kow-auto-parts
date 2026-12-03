import { theme } from './config/theme';

import PhotoManager, { PhotoGallery } from './components/PhotoManager';
import SmartInput from './components/SmartInput';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const CURRENCIES = ['RON', 'EUR', 'GBP'];

const emptyLot = {
  name: '',
  date: new Date().toISOString().slice(0, 10),
  amount: '',
  currency: 'EUR',
  rate: '',
  notes: '',
};

const emptyCar = {
  lotId: '',
  brand: '',
  model: '',
  year: '',
  engine: '',
  engineCode: '',
  vin: '',
  colorCode: '',
  date: new Date().toISOString().slice(0, 10),
  amount: '',
  currency: 'EUR',
  rate: '',
  notes: '',
};

const emptyExpense = {
  date: new Date().toISOString().slice(0, 10),
  category: 'Transport',
  description: '',
  amount: '',
  currency: 'EUR',
  rate: '',
};

const toNumber = value => {
  const number = Number(String(value ?? '0').replace(',', '.'));
  return Number.isFinite(number) ? number : 0;
};

const money = value => `${toNumber(value).toFixed(2)} RON`;

const formatOriginalMoney = (amount, currency) =>
  `${toNumber(amount).toFixed(2)} ${currency || 'RON'}`;

function Field({ value, ...props }) {
  return <SmartInput {...props} value={String(value ?? '')} />;
}

function ChoiceRow({ values, selected, onSelect }) {
  return (
    <View style={styles.choiceRow}>
      {values.map(value => (
        <TouchableOpacity
          key={value}
          onPress={() => onSelect(value)}
          style={[
            styles.choice,
            selected === value && styles.choiceSelected,
          ]}
        >
          <Text
            style={[
              styles.choiceText,
              selected === value && styles.choiceTextSelected,
            ]}
          >
            {value}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function AddCarScreen({
  goBack,
  initialTab = 'lots',
  lots = [],
  donorCars = [],
  expenses = [],
  onSaveLot,
  onSaveDonorCar,
  onSaveExpense,
  onDeleteExpense,
  onDeleteLot,
  onDeleteDonorCar,
}) {
  const [tab, setTab] = useState(initialTab);
  const [showLotForm, setShowLotForm] = useState(false);
  const [showCarForm, setShowCarForm] = useState(false);
  const [lotForm, setLotForm] = useState(emptyLot);
  const [carForm, setCarForm] = useState(emptyCar);
  const [expenseForm, setExpenseForm] = useState(emptyExpense);
  const [expenseTarget, setExpenseTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState(null);
  const [editingLot, setEditingLot] = useState(null);
  const [editingCar, setEditingCar] = useState(null);
  const editLot = lot => { setEditingLot(lot); setLotForm({photos: lot.photos || [], name:lot.name || '', date:lot.acquisitionDate || emptyLot.date, amount:String(lot.acquisitionAmount ?? ''), currency:lot.currency || 'RON', rate:String(lot.exchangeRate || 1), notes:lot.notes || ''}); setShowLotForm(true); };
  const editCar = car => { setEditingCar(car); setCarForm({...emptyCar, ...car, lotId:car.lotId || '', date:car.acquisitionDate || emptyCar.date, amount:String(car.acquisitionAmount ?? ''), rate:String(car.exchangeRate || 1)}); setShowCarForm(true); };

  const updateLot = (key, value) => {
    setLotForm(current => ({ ...current, [key]: value }));
  };

  const updateCar = (key, value) => {
    setCarForm(current => ({ ...current, [key]: value }));
  };

  const updateExpense = (key, value) => {
    setExpenseForm(current => ({ ...current, [key]: value }));
  };

  const selectedExpenseOwner = useMemo(() => {
    if (!expenseTarget) return null;

    if (expenseTarget.type === 'lot') {
      return lots.find(
        item => String(item.id) === String(expenseTarget.id)
      ) || null;
    }

    return donorCars.find(
      item => String(item.id) === String(expenseTarget.id)
    ) || null;
  }, [expenseTarget, lots, donorCars]);

  const getOwnerCurrency = owner => owner?.currency || 'RON';

  const getOwnerRate = owner => {
    if (!owner || getOwnerCurrency(owner) === 'RON') return '1';
    return String(owner.exchangeRate || '1');
  };

  const openExpenseForm = (type, owner) => {
    const currency = getOwnerCurrency(owner);
    const rate = getOwnerRate(owner);

    setExpenseTarget({
      type,
      id: owner.id,
    });

    setExpenseForm({
      ...emptyExpense,
      currency,
      rate,
    });
  };

  const changeExpenseCurrency = currency => {
    const owner = selectedExpenseOwner;
    const ownerCurrency = getOwnerCurrency(owner);

    setExpenseForm(current => ({
      ...current,
      currency,
      rate:
        currency === 'RON'
          ? '1'
          : currency === ownerCurrency
            ? getOwnerRate(owner)
            : '',
    }));
  };

  const closeExpenseForm = () => {
    setExpenseTarget(null);
    setExpenseForm(emptyExpense);
  };

  const getExpenseRon = expense => {
    const rate =
      expense.currency === 'RON'
        ? 1
        : toNumber(expense.exchangeRate);

    return toNumber(expense.amount) * rate;
  };

  const getOwnerExpenses = (type, id) => {
    return expenses.filter(expense => {
      if (type === 'lot') {
        return (
          String(expense.lotId) === String(id) &&
          !expense.donorCarId
        );
      }

      return String(expense.donorCarId) === String(id);
    });
  };

  const getOwnerExpenseTotal = (type, id) => {
    return getOwnerExpenses(type, id).reduce(
      (sum, expense) => sum + getExpenseRon(expense),
      0
    );
  };

  const getLotLegacyCosts = lot => {
    const rate = toNumber(lot.exchangeRate || 1);

    return (
      toNumber(lot.transportAmount) * rate +
      toNumber(lot.customsAmount) * rate +
      toNumber(lot.otherExpensesAmount) * rate
    );
  };

  const getLotTotalRon = lot => {
    const acquisition = toNumber(
      lot.acquisitionRon ??
      (
        toNumber(lot.acquisitionAmount) *
        toNumber(lot.exchangeRate || 1)
      )
    );

    return (
      acquisition +
      getLotLegacyCosts(lot) +
      getOwnerExpenseTotal('lot', lot.id)
    );
  };

  const getCarDirectTotal = car => {
    const acquisition = toNumber(
      car.acquisitionRon ??
      (
        toNumber(car.acquisitionAmount) *
        toNumber(car.exchangeRate || 1)
      )
    );

    return (
      acquisition +
      getOwnerExpenseTotal('car', car.id)
    );
  };

  const saveLot = async () => {
    if (saving) return;

    if (!lotForm.name.trim()) {
      Alert.alert('Date lipsă', 'Introdu numele lotului.');
      return;
    }

    const amount = toNumber(lotForm.amount);
    const rate =
      lotForm.currency === 'RON'
        ? 1
        : toNumber(lotForm.rate);

    if (amount < 0 || rate <= 0) {
      Alert.alert(
        'Valori incorecte',
        'Verifică suma achiziției și cursul valutar.'
      );
      return;
    }

    const lot = {
      ...(editingLot || {}),
      id: editingLot?.id || `LOT-${Date.now()}`,
      type: 'lot',
      name: lotForm.name.trim(),
      acquisitionDate: lotForm.date,
      acquisitionAmount: amount,
      currency: lotForm.currency,
      exchangeRate: rate,
      acquisitionRon: amount * rate,
      transportAmount: editingLot?.transportAmount || 0,
      customsAmount: editingLot?.customsAmount || 0,
      otherExpensesAmount: editingLot?.otherExpensesAmount || 0,
      expenses: editingLot?.expenses || [],
      notes: lotForm.notes.trim(),
      photos: lotForm.photos || [],
      createdAt: new Date().toISOString(),
    };

    try {
      setSaving(true);
      await onSaveLot(lot);
      setLotForm(emptyLot);
      setEditingLot(null);
      setShowLotForm(false);
      Alert.alert(
        'Salvat',
        'Lotul a fost înregistrat. Transportul și taxele pot fi adăugate separat la cheltuieli.'
      );
    } catch (error) {
      Alert.alert('Eroare', 'Lotul nu a putut fi salvat.');
    } finally {
      setSaving(false);
    }
  };

  const saveCar = async () => {
    if (saving) return;

    if (!carForm.brand.trim() || !carForm.model.trim()) {
      Alert.alert(
        'Date lipsă',
        'Completează marca și modelul mașinii.'
      );
      return;
    }



    const amount = toNumber(carForm.amount);
    const rate =
      carForm.currency === 'RON'
        ? 1
        : toNumber(carForm.rate);

    if (amount < 0 || rate <= 0) {
      Alert.alert(
        'Valori incorecte',
        'Verifică suma și cursul valutar.'
      );
      return;
    }

    const car = {
      ...(editingCar || {}),
      id: editingCar?.id || `CAR-${Date.now()}`,
      type: 'donorCar',
      lotId: carForm.lotId || null,
      brand: carForm.brand.trim(),
      model: carForm.model.trim(),
      year: carForm.year.trim(),
      engine: carForm.engine.trim(),
      engineCode: carForm.engineCode.trim(),
      vin: String(carForm.vin || '').trim(),
      colorCode: String(carForm.colorCode || '').trim(),
      acquisitionDate: carForm.date,
      acquisitionAmount: amount,
      currency: carForm.currency,
      exchangeRate: rate,
      acquisitionRon: amount * rate,
      allocatedLotCostRon: editingCar?.allocatedLotCostRon || 0,
      directExpenses: editingCar?.directExpenses || [],
      notes: carForm.notes.trim(),
      photos: carForm.photos || [],
      createdAt: new Date().toISOString(),
    };

    try {
      setSaving(true);
      await onSaveDonorCar(car);
      setCarForm({
        ...emptyCar,
        lotId: carForm.lotId,
      });
      setShowCarForm(false);
      setEditingCar(null);
      Alert.alert(
        'Salvat',
        'Mașina donatoare a fost înregistrată.'
      );
    } catch (error) {
      Alert.alert('Eroare', 'Mașina nu a putut fi salvată.');
    } finally {
      setSaving(false);
    }
  };

  const saveExpense = async () => {
    if (saving) return;

    if (!expenseTarget || !selectedExpenseOwner) {
      Alert.alert('Eroare', 'Nu este selectată o înregistrare.');
      return;
    }

    const amount = toNumber(expenseForm.amount);
    const rate =
      expenseForm.currency === 'RON'
        ? 1
        : toNumber(expenseForm.rate);

    if (amount <= 0 || rate <= 0) {
      Alert.alert(
        'Valori incorecte',
        'Introdu o sumă și un curs valutar valid.'
      );
      return;
    }

    const owner =
      expenseTarget.type === 'lot'
        ? null
        : selectedExpenseOwner;

    const lotId =
      expenseTarget.type === 'lot'
        ? selectedExpenseOwner.id
        : selectedExpenseOwner.lotId || null;

    const expense = {
      id: `EXP-${Date.now()}`,
      lotId,
      donorCarId: owner ? owner.id : null,
      date: expenseForm.date,
      category: expenseForm.category,
      description: expenseForm.description.trim(),
      amount,
      currency: expenseForm.currency,
      exchangeRate: rate,
      amountRon: amount * rate,
      createdAt: new Date().toISOString(),
    };

    try {
      setSaving(true);
      await onSaveExpense(expense);
      closeExpenseForm();
      Alert.alert('Salvat', 'Cheltuiala a fost înregistrată.');
    } catch (error) {
      Alert.alert('Eroare', 'Cheltuiala nu a putut fi salvată.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteExpense = expense => {
    Alert.alert(
      'Ștergere cheltuială',
      `Ștergi cheltuiala „${expense.category || 'Cheltuială'}”?`,
      [
        { text: 'Anulează', style: 'cancel' },
        {
          text: 'Șterge',
          style: 'destructive',
          onPress: () => onDeleteExpense && onDeleteExpense(expense.id),
        },
      ]
    );
  };

  const confirmDeleteLot = lot => {
    const linkedCars = donorCars.filter(
      car => String(car.lotId) === String(lot.id)
    );

    const linkedExpenses = expenses.some(
      expense => String(expense.lotId) === String(lot.id)
    );

    if (linkedCars.length > 0 || linkedExpenses) {
      Alert.alert(
        'Lot utilizat',
        'Nu poți șterge lotul cât timp are mașini sau cheltuieli asociate.'
      );
      return;
    }

    Alert.alert(
      'Ștergere lot',
      `Ștergi lotul „${lot.name}”?`,
      [
        { text: 'Anulează', style: 'cancel' },
        {
          text: 'Șterge',
          style: 'destructive',
          onPress: () => onDeleteLot && onDeleteLot(lot.id),
        },
      ]
    );
  };

  const confirmDeleteCar = car => {
    const linkedExpenses = expenses.some(
      expense => String(expense.donorCarId) === String(car.id)
    );

    if (linkedExpenses) {
      Alert.alert(
        'Mașină cu cheltuieli',
        'Șterge mai întâi cheltuielile asociate acestei mașini.'
      );
      return;
    }

    Alert.alert(
      'Ștergere mașină',
      `Ștergi ${car.brand} ${car.model}?`,
      [
        { text: 'Anulează', style: 'cancel' },
        {
          text: 'Șterge',
          style: 'destructive',
          onPress: () => onDeleteDonorCar && onDeleteDonorCar(car.id),
        },
      ]
    );
  };

  const renderExpenseList = (type, id) => {
    const list = getOwnerExpenses(type, id);

    if (list.length === 0) {
      return (
        <Text style={styles.helper}>
          Nu există cheltuieli înregistrate separat.
        </Text>
      );
    }

    return list.map(expense => (
      <View key={expense.id} style={styles.expenseLine}>
        <View style={styles.expenseInfo}>
          <Text style={styles.expenseTitle}>
            {expense.category || 'Cheltuială'}
            {expense.description ? ` · ${expense.description}` : ''}
          </Text>
          <Text style={styles.meta}>
            {expense.date || 'Dată nespecificată'} ·{' '}
            {formatOriginalMoney(expense.amount, expense.currency)}
            {' · '}curs {toNumber(expense.exchangeRate || 1).toFixed(4)}
          </Text>
          <Text style={styles.expenseRon}>
            {money(expense.amountRon ?? getExpenseRon(expense))}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.smallDeleteButton}
          onPress={() => confirmDeleteExpense(expense)}
        >
          <Text style={styles.deleteText}>Șterge</Text>
        </TouchableOpacity>
      </View>
    ));
  };

  const renderExpenseForm = () => {
    if (!expenseTarget) return null;

    return (
      <View style={styles.expenseForm}>
        <Text style={styles.cardTitle}>
          Cheltuială nouă
        </Text>

        <Text style={styles.label}>Tip cheltuială</Text>
        <ChoiceRow
          values={[
            'Transport',
            'Taxe vamale',
            'Import',
            'Reparații',
            'Altele',
          ]}
          selected={expenseForm.category}
          onSelect={value => updateExpense('category', value)}
        />

        <Field
          label="Data cheltuielii"
          value={expenseForm.date}
          onChangeText={value => updateExpense('date', value)}
          placeholder="AAAA-LL-ZZ"
        />

        <Field
          label="Descriere"
          value={expenseForm.description}
          onChangeText={value => updateExpense('description', value)}
          placeholder="Ex.: transport Germania – România"
        />

        <Field
          label="Sumă"
          value={expenseForm.amount}
          onChangeText={value => updateExpense('amount', value)}
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Monedă cheltuială</Text>
        <ChoiceRow
          values={CURRENCIES}
          selected={expenseForm.currency}
          onSelect={changeExpenseCurrency}
        />

        {expenseForm.currency !== 'RON' ? (
          <Field
            label={`Curs ${expenseForm.currency} → RON`}
            value={expenseForm.rate}
            onChangeText={value => updateExpense('rate', value)}
            keyboardType="decimal-pad"
          />
        ) : null}

        <Text style={styles.calculated}>
          Valoare convertită: {money(
            toNumber(expenseForm.amount) *
            (
              expenseForm.currency === 'RON'
                ? 1
                : toNumber(expenseForm.rate)
            )
          )}
        </Text>

        <Text style={styles.helper}>
          Dacă moneda este aceeași cu moneda achiziției, cursul este preluat automat.
          Dacă alegi altă monedă, introdu cursul separat. Cursul se salvează
          definitiv pentru această cheltuială.
        </Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={saveExpense}
          disabled={saving}
        >
          <Text style={styles.primaryButtonText}>
            {saving ? 'Se salvează...' : 'Salvează cheltuiala'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={closeExpenseForm}
        >
          <Text style={styles.cancelText}>Renunță</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderLotForm = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Înregistrare lot nou</Text>

      <PhotoManager photos={lotForm.photos} onChange={value => updateLot('photos', value)} />
      <Field
        label="Nume lot *"
        value={lotForm.name}
        onChangeText={value => updateLot('name', value)}
        placeholder="Ex.: Lot Germania noiembrie"
      />

      <Field
        label="Data achiziției"
        value={lotForm.date}
        onChangeText={value => updateLot('date', value)}
        placeholder="AAAA-LL-ZZ"
      />

      <Field
        label="Cost achiziție"
        value={lotForm.amount}
        onChangeText={value => updateLot('amount', value)}
        keyboardType="decimal-pad"
      />

      <Text style={styles.label}>Monedă achiziție</Text>
      <ChoiceRow
        values={CURRENCIES}
        selected={lotForm.currency}
        onSelect={value =>
          setLotForm(current => ({
            ...current,
            currency: value,
            rate: value === 'RON' ? '1' : '',
          }))
        }
      />

      {lotForm.currency !== 'RON' ? (
        <Field
          label={`Curs ${lotForm.currency} → RON`}
          value={lotForm.rate}
          onChangeText={value => updateLot('rate', value)}
          keyboardType="decimal-pad"
        />
      ) : null}

      <Field
        label="Observații"
        value={lotForm.notes}
        onChangeText={value => updateLot('notes', value)}
        multiline
      />

      <Text style={styles.calculated}>
        Achiziție convertită: {money(
          toNumber(lotForm.amount) *
          (
            lotForm.currency === 'RON'
              ? 1
              : toNumber(lotForm.rate)
          )
        )}
      </Text>

      <Text style={styles.helper}>
        Transportul, taxele și celelalte cheltuieli se vor adăuga separat
        după salvarea lotului. Fiecare cheltuială poate avea propria monedă
        și propriul curs, păstrat la data înregistrării.
      </Text>

      <TouchableOpacity
        style={styles.primaryButton}
        onPress={saveLot}
        disabled={saving}
      >
        <Text style={styles.primaryButtonText}>
          {saving ? 'Se salvează...' : 'Salvează lotul'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.cancelButton}
        onPress={() => setShowLotForm(false)}
      >
        <Text style={styles.cancelText}>Renunță</Text>
      </TouchableOpacity>
    </View>
  );

  const renderCarForm = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Înregistrare mașină donatoare</Text>

      <Text style={styles.label}>Lot de proveniență</Text>

      <ChoiceRow values={['Fără lot']} selected={carForm.lotId ? '' : 'Fără lot'} onSelect={() => updateCar('lotId', '')} />
      {lots.length === 0 ? (
        <Text style={styles.helper}>
          Nu există loturi. Poți înregistra mașina ca achiziție individuală.
        </Text>
      ) : (
        <View style={styles.selectorList}>
          {lots.map(lot => (
            <TouchableOpacity
              key={lot.id}
              style={[
                styles.selector,
                carForm.lotId === lot.id && styles.selectorSelected,
              ]}
              onPress={() => setCarForm(current => ({...current, lotId:lot.id, date:lot.acquisitionDate || current.date, currency:lot.currency || current.currency, rate:String(lot.exchangeRate || 1)}))}
            >
              <Text style={styles.selectorText}>{lot.name}</Text>
              {carForm.lotId === lot.id ? (
                <Text style={styles.selectedMark}>✓</Text>
              ) : null}
            </TouchableOpacity>
          ))}
        </View>
      )}

      <PhotoManager photos={carForm.photos} onChange={value => updateCar('photos', value)} />
      <Field
        label="Marcă *"
        catalog="carMake" entries={donorCars.map(car => car.brand).filter(Boolean)} value={carForm.brand}
        onChangeText={value => updateCar('brand', value)}
        placeholder="BMW"
      />

      <Field
        label="Model *"
        catalog="carModel" entries={donorCars.map(car => car.model).filter(Boolean)} value={carForm.model}
        onChangeText={value => updateCar('model', value)}
        placeholder="E65 740d"
      />

      <Field
        label="An fabricație"
        catalog="year" entries={donorCars.map(car => car.year).filter(Boolean)} value={carForm.year}
        onChangeText={value => updateCar('year', value)}
        keyboardType="numeric"
      />

      <Field
        label="Motorizare"
        catalog="engine" entries={donorCars.map(car => car.engine).filter(Boolean)} value={carForm.engine}
        onChangeText={value => updateCar('engine', value)}
        placeholder="4.0 diesel"
      />

      <Field
        label="Cod motor"
        catalog="engineCode" entries={donorCars.map(car => car.engineCode).filter(Boolean)} value={carForm.engineCode}
        onChangeText={value => updateCar('engineCode', value)}
      />

      <Field label="Cod culoare" catalog="colorCode" entries={donorCars.map(car => car.colorCode).filter(Boolean)} value={carForm.colorCode} onChangeText={value => updateCar("colorCode", value)} />
      <Field
        label="Serie șasiu (VIN)"
        value={carForm.vin}
        onChangeText={value => updateCar('vin', value)}
      />

      <Field
        label="Data achiziției"
        value={carForm.date}
        onChangeText={value => updateCar('date', value)}
        placeholder="AAAA-LL-ZZ"
      />

      <Field
        label="Cost achiziție individuală"
        value={carForm.amount}
        onChangeText={value => updateCar('amount', value)}
        keyboardType="decimal-pad"
      />

      <Text style={styles.label}>Monedă achiziție</Text>
      <ChoiceRow
        values={CURRENCIES}
        selected={carForm.currency}
        onSelect={value =>
          setCarForm(current => ({
            ...current,
            currency: value,
            rate: value === 'RON' ? '1' : '',
          }))
        }
      />

      {carForm.currency !== 'RON' ? (
        <Field
          label={`Curs ${carForm.currency} → RON`}
          value={carForm.rate}
          onChangeText={value => updateCar('rate', value)}
          keyboardType="decimal-pad"
        />
      ) : null}

      <Field
        label="Observații"
        value={carForm.notes}
        onChangeText={value => updateCar('notes', value)}
        multiline
      />

      <Text style={styles.calculated}>
        Achiziție convertită: {money(
          toNumber(carForm.amount) *
          (
            carForm.currency === 'RON'
              ? 1
              : toNumber(carForm.rate)
          )
        )}
      </Text>

      <Text style={styles.helper}>
        Cursul se salvează pentru această mașină și nu se modifică atunci
        când înregistrezi alte achiziții. Cheltuielile mașinii se adaugă
        separat după salvare.
      </Text>

      <TouchableOpacity
        style={styles.primaryButton}
        onPress={saveCar}
        disabled={saving}
      >
        <Text style={styles.primaryButtonText}>
          {saving ? 'Se salvează...' : 'Salvează mașina'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.cancelButton}
        onPress={() => setShowCarForm(false)}
      >
        <Text style={styles.cancelText}>Renunță</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => { if(detail){setDetail(null);setExpenseTarget(null);setShowLotForm(false);setShowCarForm(false);} else goBack(); }} style={styles.backButton}>
          <Text style={styles.backText}>‹ Înapoi</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Proveniență</Text>
        <View style={{ width: 64 }} />
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, tab === 'lots' && styles.tabActive]}
          onPress={() => {
            setTab('lots'); setDetail(null);
            setShowCarForm(false);
            setExpenseTarget(null);
          }}
        >
          <Text style={styles.tabText}>LOTURI ({lots.length})</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, tab === 'cars' && styles.tabActive]}
          onPress={() => {
            setTab('cars'); setDetail(null);
            setShowLotForm(false);
            setExpenseTarget(null);
          }}
        >
          <Text style={styles.tabText}>MAȘINI ({donorCars.length})</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {tab === 'lots' ? (
          <>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => {setEditingLot(null);setLotForm(emptyLot);setShowLotForm(value => !value);}}
            >
              <Text style={styles.primaryButtonText}>
                {showLotForm ? 'Închide formularul' : '＋ Adaugă lot'}
              </Text>
            </TouchableOpacity>

            {showLotForm ? renderLotForm() : null}

            {lots.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>Nu există loturi</Text>
                <Text style={styles.helper}>
                  Înregistrează un lot pentru a putea asocia mașinile și piesele.
                </Text>
              </View>
            ) : (
              lots.filter(lot => !detail || detail.id === lot.id).map(lot => {
                const cars = donorCars.filter(
                  car => String(car.lotId) === String(lot.id)
                );

                const total = getLotTotalRon(lot);

                if (!detail) return <TouchableOpacity key={lot.id} style={styles.card} onPress={() => setDetail({id:lot.id,type:'lot'})}><Text style={styles.cardTitle}>{lot.name} ›</Text><Text style={styles.meta}>{cars.length} mașini · {money(total)}</Text></TouchableOpacity>;
                return (
                  <View key={lot.id} style={styles.card}>
                    <PhotoGallery photos={lot.photos} />
                    <Text style={styles.cardTitle}>{lot.name}</Text><TouchableOpacity style={styles.secondaryAction} onPress={() => editLot(lot)}><Text style={styles.secondaryActionText}>Editează lotul</Text></TouchableOpacity>

                    <Text style={styles.meta}>
                      Data: {lot.acquisitionDate || 'Nespecificată'}
                    </Text>

                    <Text style={styles.meta}>
                      Achiziție: {formatOriginalMoney(
                        lot.acquisitionAmount,
                        lot.currency
                      )}
                    </Text>

                    <Text style={styles.meta}>
                      Curs achiziție: {toNumber(lot.exchangeRate || 1).toFixed(4)}
                    </Text>

                    <Text style={styles.total}>
                      Cost total lot: {money(total)}
                    </Text>

                    <Text style={styles.meta}>
                      Mașini asociate: {cars.length}
                    </Text>

                    {cars.map(car => (
                      <Text key={car.id} style={styles.carLine}>
                        {car.brand} {car.model} {car.year}
                      </Text>
                    ))}

                    <View style={styles.expenseSection}>
                      <Text style={styles.expenseHeading}>
                        Cheltuieli ale lotului
                      </Text>

                      {renderExpenseList('lot', lot.id)}

                      <Text style={styles.meta}>
                        Total cheltuieli: {money(
                          getOwnerExpenseTotal('lot', lot.id)
                        )}
                      </Text>

                      <TouchableOpacity
                        style={styles.secondaryAction}
                        onPress={() => openExpenseForm('lot', lot)}
                      >
                        <Text style={styles.secondaryActionText}>
                          ＋ Adaugă transport / taxe / cheltuială
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {lot.notes ? (
                      <Text style={styles.meta}>{lot.notes}</Text>
                    ) : null}

                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => confirmDeleteLot(lot)}
                    >
                      <Text style={styles.deleteText}>Șterge lotul</Text>
                    </TouchableOpacity>
                  </View>
                );
              })
            )}
          </>
        ) : (
          <>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => {setEditingCar(null);setCarForm(emptyCar);setShowCarForm(value => !value);}}
            >
              <Text style={styles.primaryButtonText}>
                {showCarForm ? 'Închide formularul' : '＋ Adaugă mașină donatoare'}
              </Text>
            </TouchableOpacity>

            {showCarForm ? renderCarForm() : null}

            {donorCars.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>
                  Nu există mașini donatoare
                </Text>
                <Text style={styles.helper}>
                  Înregistrează o mașină și asociaz-o unui lot, dacă este cazul.
                </Text>
              </View>
            ) : (
              donorCars.filter(car => !detail || detail.id === car.id).map(car => {
                const lot = lots.find(
                  item => String(item.id) === String(car.lotId)
                );

                if (!detail) return <TouchableOpacity key={car.id} style={styles.card} onPress={() => setDetail({id:car.id,type:'car'})}><Text style={styles.cardTitle}>{car.brand} {car.model} ›</Text><Text style={styles.meta}>{car.year} · {lot?.name || 'Fără lot'}</Text></TouchableOpacity>;
                return (
                  <View key={car.id} style={styles.card}>
                    <Text style={styles.cardTitle}>
                      {car.brand} {car.model}
                    </Text><PhotoGallery photos={car.photos} /><TouchableOpacity style={styles.secondaryAction} onPress={() => editCar(car)}><Text style={styles.secondaryActionText}>Editează mașina</Text></TouchableOpacity><Text style={styles.meta}>Cod culoare: {car.colorCode || 'Nespecificat'}</Text>

                    <Text style={styles.meta}>
                      An: {car.year || 'Nespecificat'}
                    </Text>

                    <Text style={styles.meta}>
                      Motor: {[car.engine, car.engineCode].filter(Boolean).join(' · ') || 'Nespecificat'}
                    </Text>

                    <Text style={styles.meta}>
                      VIN: {car.vin || 'Nespecificat'}
                    </Text>

                    <Text style={styles.meta}>
                      Lot: {lot ? lot.name : 'Achiziție individuală / fără lot'}
                    </Text>

                    <Text style={styles.meta}>
                      Achiziție: {formatOriginalMoney(
                        car.acquisitionAmount,
                        car.currency
                      )}
                    </Text>

                    <Text style={styles.meta}>
                      Curs achiziție: {toNumber(car.exchangeRate || 1).toFixed(4)}
                    </Text>

                    <Text style={styles.total}>
                      Cost direct mașină: {money(getCarDirectTotal(car))}
                    </Text>

                    <Text style={styles.meta}>
                      Cost comun alocat: {money(car.allocatedLotCostRon)}
                    </Text>

                    <View style={styles.expenseSection}>
                      <Text style={styles.expenseHeading}>
                        Cheltuieli directe ale mașinii
                      </Text>

                      {renderExpenseList('car', car.id)}

                      <Text style={styles.meta}>
                        Total cheltuieli directe: {money(
                          getOwnerExpenseTotal('car', car.id)
                        )}
                      </Text>

                      <TouchableOpacity
                        style={styles.secondaryAction}
                        onPress={() => openExpenseForm('car', car)}
                      >
                        <Text style={styles.secondaryActionText}>
                          ＋ Adaugă cheltuială pentru mașină
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {car.notes ? (
                      <Text style={styles.meta}>{car.notes}</Text>
                    ) : null}

                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => confirmDeleteCar(car)}
                    >
                      <Text style={styles.deleteText}>Șterge mașina</Text>
                    </TouchableOpacity>
                  </View>
                );
              })
            )}
          </>
        )}

        {expenseTarget ? renderExpenseForm() : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  header: {
    minHeight: 60,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  backButton: {
    width: 64,
  },
  backText: {
    color: theme.link,
    fontSize: 15,
    fontWeight: '700',
  },
  headerTitle: {
    color: theme.text,
    fontSize: 18,
    fontWeight: '800',
  },
  tabs: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
  },
  tab: {
    flex: 1,
    padding: 12,
    borderRadius: 9,
    backgroundColor: theme.surface,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: theme.successSurface,
    borderWidth: 1,
    borderColor: theme.success,
  },
  tabText: {
    color: theme.muted,
    fontWeight: '800',
    fontSize: 12,
  },
  content: {
    padding: 14,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  cardTitle: {
    color: theme.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 10,
  },
  label: {
    color: theme.muted,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  field: {
    marginBottom: 10,
  },
  input: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    color: theme.text,
    paddingHorizontal: 11,
    paddingVertical: 11,
    fontSize: 14,
  },
  multiline: {
    minHeight: 76,
    textAlignVertical: 'top',
  },
  choiceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  choice: {
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surface,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  choiceSelected: {
    backgroundColor: theme.successSurface,
    borderColor: theme.success,
  },
  choiceText: {
    color: theme.muted,
    fontWeight: '700',
    fontSize: 12,
  },
  choiceTextSelected: {
    color: theme.success,
  },
  primaryButton: {
    backgroundColor: theme.success,
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryButtonText: {
    color: theme.inverse,
    fontWeight: '800',
    fontSize: 14,
  },
  secondaryAction: {
    backgroundColor: theme.mutedSurface,
    borderRadius: 8,
    padding: 11,
    alignItems: 'center',
    marginTop: 8,
  },
  secondaryActionText: {
    color: theme.muted,
    fontWeight: '700',
    fontSize: 12,
    textAlign: 'center',
  },
  cancelButton: {
    padding: 12,
    alignItems: 'center',
  },
  cancelText: {
    color: theme.danger,
    fontWeight: '700',
  },
  helper: {
    color: theme.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 8,
  },
  calculated: {
    color: theme.success,
    fontWeight: '800',
    marginVertical: 8,
  },
  meta: {
    color: theme.muted,
    fontSize: 12,
    marginBottom: 6,
  },
  total: {
    color: theme.success,
    fontWeight: '800',
    marginVertical: 7,
  },
  carLine: {
    color: theme.muted,
    fontSize: 12,
    marginTop: 5,
  },
  emptyCard: {
    backgroundColor: theme.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border,
    padding: 18,
    alignItems: 'center',
    marginTop: 8,
  },
  emptyTitle: {
    color: theme.text,
    fontWeight: '800',
    fontSize: 15,
    marginBottom: 6,
  },
  selectorList: {
    marginBottom: 12,
  },
  selector: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    padding: 12,
    borderRadius: 8,
    marginBottom: 7,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  selectorSelected: {
    borderColor: theme.success,
    backgroundColor: theme.successSurface,
  },
  selectorText: {
    color: theme.muted,
    fontWeight: '600',
  },
  selectedMark: {
    color: theme.success,
    fontWeight: '900',
  },
  expenseSection: {
    borderTopWidth: 1,
    borderTopColor: theme.border,
    marginTop: 12,
    paddingTop: 12,
  },
  expenseHeading: {
    color: theme.text,
    fontWeight: '800',
    fontSize: 13,
    marginBottom: 8,
  },
  expenseLine: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    paddingVertical: 8,
    gap: 8,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseTitle: {
    color: theme.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  expenseRon: {
    color: theme.success,
    fontWeight: '800',
    fontSize: 12,
    marginTop: 3,
  },
  smallDeleteButton: {
    borderWidth: 1,
    borderColor: theme.danger,
    borderRadius: 7,
    padding: 7,
  },
  expenseForm: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.success,
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
    marginBottom: 12,
  },
  deleteButton: {
    borderWidth: 1,
    borderColor: theme.danger,
    borderRadius: 8,
    padding: 9,
    marginTop: 10,
    alignItems: 'center',
  },
  deleteText: {
    color: theme.danger,
    fontWeight: '700',
    fontSize: 12,
  },
});
