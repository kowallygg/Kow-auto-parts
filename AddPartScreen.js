import { bodyworkForms, bodyworkSchemas } from './forms/caroserie/registry';
import { rememberBodyworkFields } from './forms/caroserie/BodyworkFields';
import { bodyworkEquipment, editableBodywork } from './domain/bodywork';
import CategoryTile from './components/CategoryTile';
import VehicleFields, { rememberVehicles } from './components/VehicleFields';
import { cleanCodes } from './domain/formValues';
import PageScroll from './components/PageScroll';
import { useRouteBack, confirmDiscard } from './components/AppHeader';
import { Text, TextInput, TouchableOpacity, View } from './components/Chrome';
import { theme } from './config/theme';
import React, { useState, useRef, useEffect } from 'react';
import { Alert, Modal, StyleSheet } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera } from 'expo-camera';
import QrScannerScreen from './QrScannerScreen';
import CaroserieExterior from './forms/caroserie/CaroserieExterior';
import BaraFataForm from './forms/caroserie/BaraFataForm';

import { normalizeQr, validQr, codeEntries } from './partSearch';
import { fold, qrOf, matchesLegacyQr, componentsOf, codesOf } from './domain/inventory';
import SmartInput from './components/SmartInput';
import { CodeList } from './components/ComponentForm';
import YearSelect from './components/YearSelect';
import { validatePdc } from './domain/pdc';
import PhotoManager from './components/PhotoManager';
import { readCatalog, remember } from './storage/catalog';
import { categoryRegistry, categoryFields } from './config/categories';

const BUMPER_POSITIONS = [
  'stânga',
  'dreapta',
  'față',
  'spate',
  'stânga față',
  'stânga spate',
  'dreapta față',
  'dreapta spate',
  'mijloc',
  'sus',
  'jos',
];

const INITIAL_FORM = {
  partName: '',
  baraFata: null,
  bodywork: null,
  carMake: '',
  carModel: '',
  engine: '',
  engineCode: '',
  year: '',
  oemCode: '',
  producerCode: '',
  transmissionType: '',
  transmissionCode: '',
  position: '',
  axlePosition: '',
  colorCode: '',
  wheelType: '',
  diameter: '',
  rimWidth: '',
  offset: '',
  pcd: '',
  tireSize: '',
  lot: '',
  car: '',
  lotId: null,
  donorCarId: null,
  qrCode: '',
  price: '',
  quantity: '1',
  currency: 'RON',
  condition: 'Stare bună',
  verification: 'Neverificat',
  defectDetails: '',
  observations: '',
  locationType: '',
  shelf: '',
  column: '',
  level: '',
  locationDetails: '',
};

export default function AddPartScreen({
  goBack,
  onSavePartToStock,
  lots = [],
  donorCars = [],
  stockParts = [],
  usedQrParts = [],
  legacyQr = [],
  lastPart = null,
  existingPart,
  seed,
  mode = 'add',
  onSaveDraft,
}) {
  const isEdit = mode === 'edit';
  const isRestock = mode === 'restock';
  const isDraft = mode === 'draft-edit';
  const [category, setCategory] = useState(existingPart?.category || seed?.category || '');
  const [categories, setCategories] = useState([]);
  const [newCategory, setNewCategory] = useState('');
  const historicalUnits = isEdit ? existingPart?.units : undefined;
  useEffect(() => { readCatalog('categories').then(setCategories).catch(() => {}); }, []);
  const mainCategories = [...categoryRegistry, ...categories.map(({ value }) => ({ id: 'custom:' + fold(value), label: value }))];
  const addCategory = async () => {
    const label = newCategory.trim();
    if (!label || mainCategories.some(item => fold(item.label) === fold(label))) return;
    try {
      setCategories(await remember('categories', label));
      setCategory('custom:' + fold(label));
      setSelectedSubcategory(null);
      setNewCategory('');
    } catch { Alert.alert('Eroare', 'Categoria nu a putut fi memorată.'); }
  };
  const [caroserieOpen, setCaroserieOpen] = useState(seed?.subcategory?.id === 'bara_fata');
  const [choosingSubcategory, setChoosingSubcategory] = useState(false);
  const [selectedSubcategory, setSelectedSubcategory] = useState(existingPart?.subcategory ? { id: existingPart.subcategory, name: existingPart.subcategoryName } : seed?.subcategory || null);
  const [form, setForm] = useState(() => ({
    ...INITIAL_FORM, ...existingPart,
    bodywork: bodyworkForms[existingPart?.subcategory] ? editableBodywork(existingPart) : existingPart?.bodywork,
    currency: existingPart?.currency || String(existingPart?.price || '').match(/\b(RON|EUR|GBP)\b/)?.[0] || 'RON',
    qrCode: isEdit ? existingPart.qrCode || existingPart.id : '',
    quantity: existingPart?.quantity ?? '1',
    price: String(existingPart?.price ?? '').replace(/\s+(RON|EUR|GBP)$/i, ''),
  }));
  const specialId = category === 'caroserie' ? selectedSubcategory?.id : null;
  const SpecialForm = bodyworkForms[specialId];
  const specialSchema = bodyworkSchemas[specialId];
  const specialValue = form.bodywork?.id === specialId ? form.bodywork : null;
  const [photos, setPhotos] = useState(existingPart?.photos || []);
  const [qrValidated, setQrValidated] = useState(isEdit);
  const [qrScannerVisible, setQrScannerVisible] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [provenanceMode, setProvenanceMode] = useState(existingPart?.donorCarId ? 'car' : existingPart?.lotId ? 'lot' : 'none');
  const [selectedLotId, setSelectedLotId] = useState(existingPart?.lotId || null);
  const [selectedCarId, setSelectedCarId] = useState(existingPart?.donorCarId || null);
  const draftState = JSON.stringify([category, selectedSubcategory, form, photos, provenanceMode, selectedLotId, selectedCarId]);
  const initialDraft = useRef(draftState);
  useRouteBack(() => {
    if (qrScannerVisible) setQrScannerVisible(false);
    else if (caroserieOpen) { setChoosingSubcategory(false); setCaroserieOpen(false); }
    else if (!isSaving) confirmDiscard(initialDraft.current !== draftState, goBack);
    return true;
  });
  const savingRef = useRef(false);

  const update = (key, value) => {
    setForm(current => ({
      ...current,
      [key]: value,
    }));

    if (key === 'qrCode') {
      setQrValidated(false);
    }
  };

  const acceptQrCode = rawCode => {
    const code = normalizeQr(rawCode);

    if (!validQr(code)) {
      setQrValidated(false);
      Alert.alert('Cod QR lipsă', 'Introdu sau scanează un cod QR.');
      return false;
    }

    const duplicate = (!isEdit || code !== qrOf(existingPart)) &&
      [...stockParts, ...usedQrParts].find(part => qrOf(part) === code);

    if (duplicate || ((!isEdit || code !== qrOf(existingPart)) && matchesLegacyQr(legacyQr, code))) {
      Alert.alert(
        'Cod QR deja folosit',
        `Codul ${code} aparține deja piesei „${duplicate?.partName || 'fără denumire'}”.`
      );
      setQrValidated(false);
      return false;
    }

    setForm(current => ({
      ...current,
      qrCode: code,
    }));

    setQrValidated(true);
    return true;
  };

  const reuseLastPart = () => {
    if (!lastPart) return;
    const next = {...INITIAL_FORM};
    Object.keys(next).forEach(key => { if (lastPart[key] != null) next[key] = lastPart[key]; });
    Object.assign(next, {qrCode:'', quantity:'1', price:String(lastPart.price || '').replace(/\s+(RON|EUR|GBP)$/i,''), donorCarId:null, lotId:null});
    if (next.bodywork) next.bodywork = { ...next.bodywork, components: (next.bodywork.components || []).map(item => ({ ...item, photos: [] })) };
    if (next.baraFata) next.baraFata = {
      ...next.baraFata, components: componentsOf(lastPart).map(item => ({ ...item, photos: [] })),
    };
    setForm(next); setPhotos([]); setQrValidated(false); setCategory(lastPart.category || '');
    setSelectedSubcategory(lastPart.subcategory ? {id:lastPart.subcategory,name:lastPart.subcategoryName} : null);
    setSelectedCarId(lastPart.donorCarId || null); setSelectedLotId(lastPart.lotId || null); setProvenanceMode(lastPart.donorCarId ? 'car' : lastPart.lotId ? 'lot' : 'none'); setCaroserieOpen(false);
  };
  const validateQr = () => {
    acceptQrCode(form.qrCode);
  };

  const readQrFromGallery = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permisiune necesară',
          'Permite accesul la fotografii.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: false,
        quality: 1,
      });

      if (result.canceled || !result.assets?.length) return;

      const imageUri = result.assets[0].uri;

      const codes = await Camera.scanFromURLAsync(
        imageUri,
        ['qr']
      );

      if (!codes || codes.length === 0) {
        Alert.alert(
          'Cod QR negăsit',
          'Fotografia selectată nu conține un cod QR care poate fi citit. Încearcă o fotografie mai clară.'
        );
        return;
      }

      if (codes.length === 1) acceptQrCode(codes[0].data);
      else Alert.alert('Mai multe coduri QR', 'Alege o fotografie cu o singură etichetă.');
    } catch (error) {
      console.log('Eroare la citirea QR din fotografie:', error);
      Alert.alert(
        'Eroare',
        'Nu am putut citi codul QR din fotografie.'
      );
    }
  };

  const selectedCar = donorCars.find(
    car => String(car.id) === String(selectedCarId)
  );

  const selectedLot = lots.find(
    lot => String(lot.id) === String(selectedLotId)
  );

  const chooseLot = lot => {
    setProvenanceMode('lot');
    setSelectedLotId(lot.id);
    setSelectedCarId(null);
  };

  const rearTypeForVehicle = (current, carMake, carModel) => specialId === 'bara_spate' && current.bodywork?.id === specialId &&
    (fold(current.carMake) !== fold(carMake) || fold(current.carModel) !== fold(carModel)) ? { bodywork: {
      ...current.bodywork, fields: { ...current.bodywork.fields, 'Tip bară': '' },
    } } : {};

  const chooseCar = car => {
    setProvenanceMode('car');
    setSelectedCarId(car.id);
    setSelectedLotId(car.lotId || null);
    const vehicle = { carMake: String(car.brand || ''), carModel: String(car.model || ''), year: String(car.year || ''), colorCode: String(car.colorCode || '') };
    setForm(current => ({ ...current, ...vehicle, ...rearTypeForVehicle(current, vehicle.carMake, vehicle.carModel), engine: String(car.engine || ''), engineCode: String(car.engineCode || ''), baraFata: { ...(current.baraFata || {}), ...vehicle } }));
  };

  const clearProvenance = () => {
    setProvenanceMode('none');
    setSelectedLotId(null);
    setSelectedCarId(null);
  };

  const continueFromBaraFata = () => {
    const bumper = form.baraFata || { type: 'completa', bumperType: 'Standard', components: [], schemaVersion: 1 };

    const oemCodes = (bumper.oemCodes || [])
      .map(code => String(code).trim())
      .filter(Boolean);

    setForm(current => ({
      ...current,
      baraFata: bumper,
      partName: current.partName.trim()
        || `Bară față ${bumper.carMake || ''} ${bumper.carModel || ''}`.trim(),
      carMake: bumper.carMake || '',
      carModel: bumper.carModel || '',
      year: bumper.year || '',
      colorCode: bumper.colorCode || '',
      oemCodes,
      oemCode: oemCodes.join(', '),
      producerCodes: codesOf(bumper.producerCodes),
      producerCode: codesOf(bumper.producerCodes).join(', '),
    }));

    setCaroserieOpen(false);
  };

  const chooseLocation = type => {
    setForm(current => ({
      ...current,
      locationType: type,
      shelf: '',
      column: '',
      level: '',
      locationDetails: '',
    }));
  };

  const savePart = async (keepDraft = false) => {
    if (savingRef.current) return;

    if (!category) {
      Alert.alert('Atenție', 'Selectează categoria piesei.');
      return;
    }

    if (!form.partName.trim()) {
      Alert.alert('Atenție', 'Completează denumirea piesei.');
      return;
    }

    if (!keepDraft && (!validQr(form.qrCode) || !qrValidated)) {
      Alert.alert(
        'Cod QR',
        'Introdu și confirmă codul QR înainte de salvare.'
      );
      return;
    }

    const qrAlreadyUsed = !keepDraft && (!isEdit || form.qrCode !== qrOf(existingPart)) &&
      [...stockParts, ...usedQrParts].some(part => qrOf(part) === form.qrCode);

    if (qrAlreadyUsed) {
      Alert.alert(
        'Cod QR duplicat',
        'Acest cod QR există deja în stoc. Folosește un cod diferit.'
      );
      setQrValidated(false);
      return;
    }

    if (!form.locationType && !existingPart?.location && !keepDraft) {
      Alert.alert(
        'Atenție',
        'Selectează locația piesei.'
      );
      return;
    }

    const location =
      form.locationType === 'Depozit' ||
      form.locationType === 'Afară'
        ? `${form.locationType} - Raft: ${form.shelf || '-'}, Coloană: ${form.column || '-'}, Nivel: ${form.level || '-'}`
        : form.locationType ? `${form.locationType} - ${form.locationDetails || '-'}` : existingPart?.location || '';

    const quantity = Number(form.quantity);

    if (String(form.quantity).trim() === '' || !Number.isSafeInteger(quantity) || quantity < (isEdit ? 0 : 1)) {
      Alert.alert(
        'Cantitate invalidă',
        'Introdu o cantitate validă, mai mare decât zero.'
      );
      return;
    }

    if (form.baraFata && selectedSubcategory?.id === 'bara_fata') {
      const pairs = form.baraFata.compatibilities || [];
      if (pairs.some(item => !!fold(item.make) !== !!fold(item.model))) {
        Alert.alert('Compatibilitate', 'Completează marca și modelul pentru fiecare asociere.');
        return;
      }
      const error = validatePdc(componentsOf(form), form.baraFata.pdcTotal ?? form.baraFata.sensorCount);
      if (error) { Alert.alert('Grupuri PDC', error); return; }
      if (!Array.isArray(form.baraFata.compatibleYears) && Number(form.baraFata.compatibleFrom) > Number(form.baraFata.compatibleTo) && form.baraFata.compatibleTo) {
        Alert.alert('Compatibilitate', 'Anul final trebuie să fie cel puțin egal cu anul de început.');
        return;
      }
    }

    if (SpecialForm && specialValue) {
      if ((specialValue.compatibilities || []).some(item => !!fold(item.make) !== !!fold(item.model))) {
        Alert.alert('Compatibilitate', 'Completează marca și modelul pentru fiecare asociere.');
        return;
      }
      const error = validatePdc(bodyworkEquipment(specialValue), specialValue.pdcTotal);
      if (error) { Alert.alert('Grupuri PDC', error); return; }
    }

    const priceNumber = Number(
      String(form.price || '0').replace(',', '.')
    );

    if (!Number.isFinite(priceNumber) || priceNumber < 0) {
      Alert.alert(
        'Preț invalid',
        'Introdu un preț valid.'
      );
      return;
    }

    const linkedCar = selectedCarId
      ? donorCars.find(
          car => String(car.id) === String(selectedCarId)
        )
      : null;

    const finalLotId = linkedCar
      ? linkedCar.lotId || null
      : provenanceMode === 'lot'
        ? selectedLotId
        : provenanceMode === 'car' ? selectedLotId : null;

    const bodywork = SpecialForm && (specialValue || specialSchema.states) ? cleanCodes({
      id: specialId, schemaVersion: 1,
      ...(specialSchema.states ? { state: specialSchema.states[0] } : {}),
      ...specialValue,
      ...(specialValue?.compatibilities ? { compatibilities: specialValue.compatibilities.filter(item => fold(item.make) && fold(item.model)) } : {}),
    }) : null;
    const updatedEquipment = bodywork && bodyworkEquipment(bodywork);
    const previousEquipment = bodyworkEquipment(editableBodywork(existingPart || {}));
    const specialEdited = bodywork && JSON.stringify(updatedEquipment) !== JSON.stringify(previousEquipment);

    const newPart = {
      ...cleanCodes(form),
      categoryName: mainCategories.find(item => item.id === category)?.label || existingPart?.categoryName,
      baraFata: category === 'caroserie' && selectedSubcategory?.id === 'bara_fata' ? cleanCodes({
        ...form.baraFata, ...(form.baraFata?.compatibilities ? { compatibilities: form.baraFata.compatibilities.filter(item => fold(item.make) && fold(item.model)) } : {}),
      }) : null,
      id: isEdit ? existingPart.id : form.qrCode,
      qrCode: form.qrCode,
      bodywork,
      units: bodywork ? (specialEdited ? historicalUnits?.map(unit => ({
        ...unit, ...(unit.originalComponents ? {} : { originalComponents: unit.components }), components: updatedEquipment,
      })) : historicalUnits) : historicalUnits && form.baraFata !== existingPart?.baraFata
        ? historicalUnits.map(unit => JSON.stringify(componentsOf(existingPart)) === JSON.stringify(componentsOf(form)) ? unit : {
          ...unit, ...(unit.originalComponents ? {} : { originalComponents: unit.components }),
          components: cleanCodes(componentsOf(form)), pdcTotal: form.baraFata?.pdcTotal,
        })
        : historicalUnits,
      category,
      subcategory: selectedSubcategory?.id || '',
      subcategoryName: selectedSubcategory?.name || '',
      partName: form.partName.trim(),
      lotId: finalLotId,
      donorCarId: provenanceMode === 'car' ? selectedCarId : null,
      lotName: lots.find(
        lot => String(lot.id) === String(finalLotId)
      )?.name || (provenanceMode !== 'none' ? existingPart?.lotName || '' : ''),
      donorCarName: linkedCar
        ? `${linkedCar.brand || ''} ${linkedCar.model || ''}`.trim()
        : provenanceMode === 'car' ? existingPart?.donorCarName || '' : '',
      location,
      price: keepDraft && !String(form.price).trim() ? '' : `${priceNumber} ${form.currency || 'RON'}`,
      currency: form.currency || 'RON',
      photos,
      dateAdded: (!isRestock && existingPart?.dateAdded) || new Date().toLocaleDateString('ro-RO'),
      quantity,
    };

    if (typeof onSavePartToStock !== 'function') {
      Alert.alert(
        'Eroare',
        'Funcția de salvare nu este disponibilă.'
      );
      return;
    }

    savingRef.current = true;
    setIsSaving(true);

    try {
      if (keepDraft) await onSaveDraft(newPart, existingPart.id);
      else await onSavePartToStock(newPart, { editId: isEdit ? existingPart.id : undefined, draftId: isDraft ? existingPart.id : undefined });

      await Promise.all([rememberVehicles([newPart]), ...(bodywork ? [rememberBodyworkFields(specialSchema, bodywork, newPart.carMake, newPart.carModel)] : [])]).catch(() => {});
      savingRef.current = false;
      setIsSaving(false);

      Alert.alert(
        'Salvat',
        keepDraft ? 'Ciorna a fost actualizată.' : 'Piesa a fost salvată în stoc.'
      );

      goBack();
    } catch (error) {
      console.log('Eroare la salvarea piesei:', error);

      savingRef.current = false;
      setIsSaving(false);

      Alert.alert(
        'Salvarea a eșuat',
        error.message || 'Piesa nu a putut fi salvată.'
      );
    }
  };
    if (category && caroserieOpen) {
    if (!choosingSubcategory && category === 'caroserie' && selectedSubcategory?.id === 'bara_fata') {
      return (
        <View style={styles.container}>


          <PageScroll key="bumper" scrollId="bumper"
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            {selectedSubcategory.id === 'bara_fata' ? (
              <>
                <BaraFataForm
                  value={form.baraFata}
                  photos={photos}
                  stockParts={stockParts}
                  onChange={value => update('baraFata', value)}
                />

                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={continueFromBaraFata}
                >
                  <Text style={styles.saveButtonText}>
                    ✓ Salvează datele și continuă
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <Text style={{ color: theme.text }}>
                Formularul acestei subcategorii va fi construit ulterior.
              </Text>
            )}
          </PageScroll>
        </View>
      );
    }

    return (
      <CaroserieExterior
        key={category}
        category={category}
        categoryName={mainCategories.find(item => item.id === category)?.label || existingPart?.categoryName}
        onSelectSubcategory={item =>
          { setSelectedSubcategory(item); setChoosingSubcategory(false); if (item.id !== 'bara_fata') setCaroserieOpen(false); }
        }
        goBack={() => {
          setChoosingSubcategory(false);
          setCaroserieOpen(false);

        }}
      />
    );
  }

  const fields = categoryFields[category] || categoryFields.caroserie;

  const visibleFields =
    category === 'caroserie' &&
    selectedSubcategory?.id === 'bara_fata'
      ? fields.filter(([, key]) => key === 'partName')
      : fields;

  return (
    <View style={styles.container}>


      <PageScroll
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Section title="1. Fotografii și cod QR">
          {mode === 'add' && lastPart ? <ActionButton label="Folosește datele ultimei piese" onPress={reuseLastPart} /> : null}
          <PhotoManager photos={photos} onChange={setPhotos} />



          <TextInput
            style={styles.input}
            value={form.qrCode}
            onChangeText={value => update('qrCode', value)}
            placeholder="Introdu codul QR"
            placeholderTextColor="#7C8494"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <View style={styles.buttonRow}>
            <ActionButton
              label="Scanează cu camera"
              onPress={() => setQrScannerVisible(true)}
            />

            <ActionButton
              label="Citește din galerie"
              onPress={readQrFromGallery}
            />
          </View>

          <ActionButton
            label="✓ Confirmă codul QR"
            onPress={validateQr}
          />

          {qrValidated ? (
            <Text style={styles.validQr}>
              ✓ Cod confirmat: {form.qrCode}
            </Text>
          ) : null}
        </Section>

        <Section title="2. Proveniență">
          <Text style={styles.helper}>
            Alege de unde provine piesa. Poți selecta un lot sau o mașină
            donatoare. Dacă alegi o mașină, lotul ei este preluat automat.
          </Text>

          <View style={styles.choiceRow}>
            <Choice
              label="Fără asociere"
              selected={provenanceMode === 'none'}
              onPress={clearProvenance}
            />
            <Choice
              label="Dintr-un lot"
              selected={provenanceMode === 'lot'}
              onPress={() => {
                setProvenanceMode('lot');
                setSelectedCarId(null);
              }}
            />
            <Choice
              label="Dintr-o mașină"
              selected={provenanceMode === 'car'}
              onPress={() => {
                setProvenanceMode('car');
                setSelectedLotId(null);
              }}
            />
          </View>

          {provenanceMode === 'lot' ? (
            <>
              {lots.length === 0 ? (
                <Text style={styles.helper}>
                  Nu ai loturi înregistrate. Adaugă mai întâi un lot în
                  secțiunea Proveniență.
                </Text>
              ) : (
                <View style={styles.selectorList}>
                  {lots.map(lot => (
                    <TouchableOpacity
                      key={lot.id}
                      style={[
                        styles.selector,
                        selectedLotId === lot.id &&
                          styles.selectorSelected,
                      ]}
                      onPress={() => chooseLot(lot)}
                    >
                      <View style={styles.selectorInfo}>
                        <Text style={styles.selectorTitle}>
                          {lot.name}
                        </Text>
                        <Text style={styles.selectorMeta}>
                          {lot.acquisitionDate || 'Dată nespecificată'}
                        </Text>
                      </View>
                      {selectedLotId === lot.id ? (
                        <Text style={styles.selectedMark}>✓</Text>
                      ) : null}
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </>
          ) : null}

          {provenanceMode === 'car' ? (
            <>
              {donorCars.length === 0 ? (
                <Text style={styles.helper}>
                  Nu ai mașini donatoare înregistrate. Adaugă mai întâi
                  o mașină în secțiunea Proveniență.
                </Text>
              ) : (
                <View style={styles.selectorList}>
                  {donorCars.map(car => {
                    const parentLot = lots.find(
                      lot => String(lot.id) === String(car.lotId)
                    );

                    return (
                      <TouchableOpacity
                        key={car.id}
                        style={[
                          styles.selector,
                          selectedCarId === car.id &&
                            styles.selectorSelected,
                        ]}
                        onPress={() => chooseCar(car)}
                      >
                        <View style={styles.selectorInfo}>
                          <Text style={styles.selectorTitle}>
                            {car.brand} {car.model}
                          </Text>
                          <Text style={styles.selectorMeta}>
                            {car.year || 'An nespecificat'}
                            {car.engineCode ? ` · ${car.engineCode}` : ''}
                          </Text>
                          <Text style={styles.selectorMeta}>
                            Lot: {parentLot?.name || 'Fără lot asociat'}
                          </Text>
                        </View>
                        {selectedCarId === car.id ? (
                          <Text style={styles.selectedMark}>✓</Text>
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </>
          ) : null}

          {provenanceMode === 'lot' && selectedLot ? (
            <Text style={styles.provenanceSelected}>
              Lot selectat: {selectedLot.name}
            </Text>
          ) : null}

          {provenanceMode === 'car' && selectedCar ? (
            <Text style={styles.provenanceSelected}>
              Mașină selectată: {selectedCar.brand} {selectedCar.model}
              {selectedLot ? ` · Lot: ${selectedLot.name}` : ''}
            </Text>
          ) : null}
        </Section>

        <Section title="3. Categoria principală">
          <View style={styles.categoryGrid}>
            {mainCategories.map(item => (
              <CategoryTile key={item.id} art={item.id} label={item.label} selected={category === item.id}
                onPress={() => {
                  if (item.id === category) return;
                  setCategory(item.id);
                  setSelectedSubcategory(null);
                  setCaroserieOpen(item.id === 'caroserie');
                }} />
            ))}
          </View>
        </Section>

        <SmartInput label="Categorie nouă" value={newCategory} onChangeText={setNewCategory} />
        <ActionButton label="+ Adaugă categorie" onPress={addCategory} />
        {category ? (
          <Section title="4. Datele piesei">
            {selectedSubcategory?.id !== 'bara_fata' && <VehicleFields make={form.carMake} model={form.carModel}
              onChange={(carMake, carModel) => setForm(current => ({
                ...current, carMake, carModel,
                ...rearTypeForVehicle(current, carMake, carModel),
              }))} />}
            {(selectedSubcategory?.id === 'bara_fata' ? visibleFields : [...visibleFields, ['Cod producător', 'producerCode']]).filter(([, key]) => !['carMake', 'carModel'].includes(key)).map(([label, key]) => (
              ['oemCode', 'producerCode'].includes(key) ? <CodeList key={key} label={label}
                values={form[key + 's'] || codesOf(form[key])}
                onChange={values => setForm(current => ({
                  ...current, [key + 's']: values, [key]: codesOf(values).join(', '),
                }))}
                entries={codeEntries(stockParts)} entryLabel={form.partName}
              /> : key === 'year' ? <YearSelect key={key} label={label} value={form[key]} onChange={value => update(key, value)} /> : <Field key={key} label={label} catalog={key} entryLabel={form.partName}
                entries={[...stockParts.map(part => part[key]), ...donorCars.map(car => car[{ carMake: 'brand', carModel: 'model' }[key] || key])].filter(value => value && (key !== 'position' || !['interior', 'exterior'].includes(fold(value))))}
                value={form[key]}
                onChangeText={value => update(key, value)}
                keyboardType={key === 'year' ? 'numeric' : 'default'}
              />
            ))}

            <Text style={styles.label}>Subcategorie: {selectedSubcategory?.name || 'Nespecificată'}</Text>
            <ActionButton label="Alege subcategoria" onPress={() => { setChoosingSubcategory(true); setCaroserieOpen(true); }} />
            {category === 'caroserie' &&
            selectedSubcategory?.id === 'bara_fata' ? (
              <View style={styles.positionSection}>
                <ActionButton label="Editează datele barei" onPress={() => setCaroserieOpen(true)} />
                <Text style={styles.label}>Poziție / parte</Text>

                <View style={styles.positionGrid}>
                  {BUMPER_POSITIONS.map(item => {
                    const selected = Array.isArray(form.position)
                      ? form.position.includes(item)
                      : false;

                    return (
                      <TouchableOpacity
                        key={item}
                        style={styles.positionOption}
                        onPress={() => {
                          const current = Array.isArray(form.position)
                            ? form.position
                            : [];

                          const next = selected
                            ? current.filter(value => value !== item)
                            : [...current, item];

                          update('position', next);
                        }}
                      >
                        <View
                          style={[
                            styles.checkbox,
                            selected && styles.checkboxSelected,
                          ]}
                        >
                          {selected ? (
                            <Text style={styles.checkmark}>✓</Text>
                          ) : null}
                        </View>
                        <Text style={styles.positionText}>{item}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.helper}>
                  Poți selecta mai multe poziții.
                </Text>
              </View>
            ) : null}
            {SpecialForm && <SpecialForm key={specialId} value={specialValue} onChange={value => update('bodywork', value)}
              photos={photos} stockParts={stockParts} make={form.carMake} model={form.carModel} />}
          </Section>
        ) : null}

        <Section title="5. Locația piesei">
          <View style={styles.choiceRow}>
            {['Depozit', 'Afară', 'Pe mașină', 'Curte'].map(item => (
              <Choice
                key={item}
                label={item}
                selected={form.locationType === item}
                onPress={() => chooseLocation(item)}
              />
            ))}
          </View>

          {['Depozit', 'Afară'].includes(form.locationType) ? (
            <View style={styles.threeFields}>
              <View style={styles.smallField}>
                <Field
                  label="Raft"
                  catalog="shelf" entries={stockParts.map(part => part.shelf).filter(Boolean)}
                  value={form.shelf}
                  onChangeText={value => update('shelf', value)}
                />
              </View>
              <View style={styles.smallField}>
                <Field
                  label="Coloană"
                  catalog="column" entries={stockParts.map(part => part.column).filter(Boolean)}
                  value={form.column}
                  onChangeText={value => update('column', value)}
                />
              </View>
              <View style={styles.smallField}>
                <Field
                  label="Nivel" focusLast
                  catalog="level" entries={stockParts.map(part => part.level).filter(Boolean)}
                  value={form.level}
                  onChangeText={value => update('level', value)}
                />
              </View>
            </View>
          ) : null}

          {['Pe mașină', 'Curte'].includes(form.locationType) ? (
            <Field
              label="Detalii locație"
              value={form.locationDetails}
              onChangeText={value => update('locationDetails', value)}
              placeholder="Descrie locația..."
            />
          ) : null}
        </Section>
        <Section title="6. Stare și verificare">
          <Text style={styles.label}>Starea piesei</Text>

          <View style={styles.choiceRow}>
            {['Stare bună', 'Mic defect'].map(item => (
              <Choice
                key={item}
                label={item}
                selected={form.condition === item}
                onPress={() => update('condition', item)}
              />
            ))}
          </View>

          {form.condition === 'Mic defect' || form.defectDetails ? (
            <Field
              label="Descriere defect"
              value={form.defectDetails}
              onChangeText={value => update('defectDetails', value)}
              multiline
              placeholder="Descrie defectul..."
            />
          ) : null}

          <Text style={styles.label}>Verificare</Text>

          <View style={styles.choiceRow}>
            {['Verificat', 'Neverificat'].map(item => (
              <Choice
                key={item}
                label={item}
                selected={form.verification === item}
                onPress={() => update('verification', item)}
              />
            ))}
          </View>
        </Section>

        <Section title="7. Preț">
          <Field
            label="Cantitate în stoc"
            value={form.quantity}
            onChangeText={value => { if (!isEdit) update('quantity', value); }}
            keyboardType="number-pad"
            placeholder="1"
          />

          <Field
            label={`Preț de vânzare (${form.currency || 'RON'})`}
            value={form.price}
            onChangeText={value => update('price', value)}
            keyboardType="decimal-pad"
            placeholder="0,00"
          />


        </Section>

        <Section title="8. Observații generale">
          <Field
            label="Observații suplimentare"
            value={form.observations}
            onChangeText={value => update('observations', value)}
            multiline
            placeholder="Alte detalii despre piesă..."
          />
        </Section>

        {isDraft && <ActionButton label="Salvează ciorna" onPress={() => savePart(true)} />}
        <TouchableOpacity
          style={[
            styles.saveButton,
            isSaving && styles.saveButtonDisabled,
          ]}
          onPress={() => savePart()}
          disabled={isSaving}
        >
          <Text style={styles.saveButtonText}>
            {isSaving
              ? 'Se salvează...'
              : '✓ Salvează piesa în stoc'}
          </Text>
        </TouchableOpacity>
      </PageScroll>

      <Modal
        visible={qrScannerVisible}
        animationType="slide"
        onRequestClose={() => setQrScannerVisible(false)}
      >
        <QrScannerScreen
          onClose={() => setQrScannerVisible(false)}
          onCodeScanned={code => {
            const accepted = acceptQrCode(code);

            if (accepted) {
              setQrScannerVisible(false);
            }
          }}
        />
      </Modal>
    </View>
  );
}

function Section({ title, children }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Field({ value, ...props }) {
  return <SmartInput {...props} value={value == null ? '' : String(value)} />;
}

function ActionButton({ label, onPress }) {
  return (
    <TouchableOpacity
      style={styles.actionButton}
      onPress={onPress}
    >
      <Text style={styles.actionButtonText}>{label}</Text>
    </TouchableOpacity>
  );
}

function Choice({ label, selected, onPress }) {
  return (
    <TouchableOpacity
      style={[
        styles.choice,
        selected && styles.choiceSelected,
      ]}
      onPress={onPress}
    >
      <Text
        style={[
          styles.choiceText,
          selected && styles.choiceTextSelected,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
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
    paddingVertical: 10,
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
    color: theme.muted,
    fontSize: 15,
    fontWeight: '600',
  },
  headerTitle: {
    color: theme.text,
    fontSize: 19,
    fontWeight: '800',
  },
  content: {
    padding: 14,
    paddingBottom: 40,
  },
  section: {
    backgroundColor: theme.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: theme.border,
  },
  sectionTitle: {
    color: theme.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 14,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    backgroundColor: theme.mutedSurface,
    borderRadius: 9,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  actionButtonText: {
    color: theme.muted,
    fontWeight: '700',
    fontSize: 13,
    textAlign: 'center',
  },
  photoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginTop: 8,
  },
  photo: {
    width: 76,
    height: 76,
    borderRadius: 8,
    backgroundColor: theme.mutedSurface,
  },
  removePhoto: {
    color: theme.danger,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 3,
  },
  helper: {
    color: theme.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 6,
    marginBottom: 8,
  },
  label: {
    color: theme.muted,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
    marginTop: 5,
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
    marginBottom: 9,
  },
  multilineInput: {
    minHeight: 82,
    textAlignVertical: 'top',
  },
  validQr: {
    color: theme.positiveText,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 4,
  },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  categorySelected: {
    borderColor: theme.success,
    backgroundColor: theme.successSurface,
  },
  categoryIcon: {
    fontSize: 24,
    marginBottom: 6,
  },
  categoryText: {
    color: theme.muted,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  choiceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 7,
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
    fontSize: 12,
    fontWeight: '600',
  },
  choiceTextSelected: {
    color: theme.positiveText,
  },
  selectorList: {
    marginTop: 6,
    marginBottom: 8,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 9,
    padding: 11,
    marginBottom: 7,
  },
  selectorSelected: {
    backgroundColor: theme.successSurface,
    borderColor: theme.success,
  },
  selectorInfo: {
    flex: 1,
  },
  selectorTitle: {
    color: theme.text,
    fontWeight: '700',
    fontSize: 13,
  },
  selectorMeta: {
    color: theme.muted,
    fontSize: 11,
    marginTop: 3,
  },
  selectedMark: {
    color: theme.positiveText,
    fontWeight: '900',
    fontSize: 18,
    marginLeft: 8,
  },
  provenanceSelected: {
    color: theme.positiveText,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 8,
  },
  positionSection: {
    marginTop: 8,
  },
  positionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  positionOption: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 9,
    marginBottom: 7,
  },
  positionText: {
    color: theme.muted,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
    marginLeft: 8,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: theme.success,
    borderColor: theme.success,
  },
  checkmark: {
    color: theme.text,
    fontSize: 14,
    fontWeight: '900',
  },
  threeFields: {
    flexDirection: 'row',
    gap: 7,
  },
  smallField: {
    flex: 1,
  },
  fieldWrap: {
    flex: 1,
  },
  saveButton: {
    backgroundColor: theme.success,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 20,
  },
  saveButtonDisabled: {
    backgroundColor: theme.mutedSurface,
    opacity: 0.8,
  },
  saveButtonText: {
    color: theme.inverse,
    fontSize: 16,
    fontWeight: '800',
  },
});
