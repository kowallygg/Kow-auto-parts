import { completeEngineOwner, editEngineAnnex } from './domain/engineAnnexes';
import { engineEntries } from './config/engineCatalog';
import { readQrFromGallery as pickQrFromGallery } from './services/qrGallery';
import { engineIdentification, engineSpecifications } from './domain/engineIdentification';
import EngineCatalog from './components/EngineCatalog';
import { engineSchema, engineSlots, engineRoots, coreSlots } from './config/engineForms';
import { canonicalCategoryId, mainCategoryRows } from './domain/categoryAdmin';
import DynamicFields from './components/DynamicFields';
import { fieldsFor, validateCustomFields } from './domain/formSchema';
import { hayonSchema, hayonTypes } from './config/hayon';
import BodyworkTypeField from './components/BodyworkTypeField';
import QrInput from './components/QrInput';
import { canonicalQr, sameQr } from './domain/qr';
import { readPrice } from './domain/priceTotals';
import LocationFields from './components/LocationFields';
import { formatPartLocation } from './domain/partLocation';
import DoorPositionFields from './components/DoorPositionFields';
import { compatibilityPositions, doorPosition } from './domain/positionCompatibility';
import AssemblyEditor, { useAssemblyEditor } from './components/AssemblyEditor';
import { identity, individualHandleParts, positionedPartSide } from './domain/inventory';
import { speakerField } from './config/accessoryFields';
import { fixedPartPosition, hasPaintFields, hideGeneralBodyCodes, partPositions, positionsOf } from './config/partFormRules';
import { FormCheckbox, IdentificationFields } from './components/SpecialFormFields';
import { COMPLETE, isAssembly, legacyAssemblyType, manualAssemblyStatus } from './domain/assembly';
import { compatibleYearsOf } from './domain/years';
import { presetPosition } from './config/accessoryPositions';
import { bodyworkSchemas } from './forms/caroserie/registry';
import { rememberBodyworkFields } from './forms/caroserie/BodyworkFields';
import { bodyworkEquipment, editableBodywork } from './domain/bodywork';
import CategoryTile from './components/CategoryTile';
import { rememberVehicles } from './components/VehicleFields';
import { cleanCodes } from './domain/formValues';
import PageScroll from './components/PageScroll';
import AppHeader, { useRouteBack, confirmDiscard } from './components/AppHeader';
import { Button, IconButton, Text, TextInput, TouchableOpacity, View } from './components/Chrome';
import { theme } from './config/theme';
import React, { useState, useRef, useEffect } from 'react';
import { Alert, Modal, StyleSheet } from 'react-native';
import QrScannerScreen from './QrScannerScreen';
import CaroserieExterior from './forms/caroserie/CaroserieExterior';
import SpecialFormPage from './forms/caroserie/SpecialFormPage';

import { validQr, codeEntries } from './partSearch';
import { fold, qrOf, matchesLegacyQr, componentsOf, codesOf } from './domain/inventory';
import SmartInput from './components/SmartInput';
import { AccessoryFields } from './components/ComponentForm';
import { validatePdc } from './domain/pdc';
import PhotoManager from './components/PhotoManager';
import { readCatalog, remember } from './storage/catalog';
import { bodyworkSubcategories, categoryRegistry, categoryFields, trimHasPosition, trimSubcategory } from './config/categories';

const identificationKeys = ['carMake', 'carModel', 'year', 'color', 'colorCode', 'oemCodes', 'producerCodes', 'compatibleYears', 'compatibilities'];
const provenanceKeys = ['carMake', 'carModel', 'year', 'color', 'colorCode', 'engine', 'engineCode', 'km', ...engineSpecifications];
function provenanceValues(...records) {
  const values = {};
  for (const record of records) {
    if (!record) continue;
    const candidate = { ...record, km: record.km ?? record.mileage, carMake: record.brand ?? record.carMake, carModel: record.model ?? record.carModel };
    for (const key of provenanceKeys) {
      if (candidate[key] != null && String(candidate[key]).trim()) values[key] = String(candidate[key]);
    }
  }
  return values;
}
const identificationPatch = data => Object.fromEntries(identificationKeys.map(key => [key, data[key]]));
const savePositions = (components, formId) => (components || []).map(item => {
  const position = presetPosition(item.group || item.name, formId);
  return position ? { ...item, position } : item;
});
const identificationFrom = part => {
  const bumper = part?.baraFata;
  return {
    ...Object.fromEntries(['carMake', 'carModel', 'year', 'color', 'colorCode'].map(key => [key, part?.[key] || bumper?.[key] || ''])),
    oemCodes: part?.oemCodes || bumper?.oemCodes || codesOf(part?.oemCode),
    producerCodes: part?.producerCodes || bumper?.producerCodes || codesOf(part?.producerCode),
    compatibleYears: part?.compatibleYears || (bumper ? compatibleYearsOf(bumper) : part?.bodywork?.years || []),
    compatibilities: part?.compatibilities || bumper?.compatibilities || part?.bodywork?.compatibilities || [],
  };
};

const INITIAL_FORM = {
  partName: '',
  baraFata: null,
  bodywork: null,
  bodyworkType: '',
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
  onAssemblySaved = goBack,
  assemblyPairControl,
  onSavePartToStock,
  lots = [],
  donorCars = [],
  stockParts = [],
  formSchema = [],
  categoryOverrides = [],
  usedQrParts = [],
  legacyQr = [],
  lastPart = null,
  existingPart,
  seed,
  mode = 'add',
  onSaveDraft,
  assemblyPhotos = [],
}) {
  const isAssemblyChild = mode === 'assembly-child';
  const isEdit = mode === 'edit';
  const optionalQr = isAssemblyChild || !!existingPart?.assemblyParentId;
  const isRestock = mode === 'restock';
  const isDraft = mode === 'draft-edit';
  const initialCategory = canonicalCategoryId(existingPart?.category || seed?.category || '', existingPart?.categoryName || seed?.categoryName, categoryOverrides);
  const [category, setCategory] = useState(initialCategory);
  const [categories, setCategories] = useState([]);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);
  const closeCategoryDialog = () => {
    setCategoryDialogOpen(false);
    setNewCategory('');
  };
  const historicalUnits = (isEdit || isAssemblyChild) ? existingPart?.units : undefined;
  useEffect(() => { readCatalog('categories').then(setCategories).catch(() => {}); }, []);
  const mainCategories = mainCategoryRows(categoryOverrides, categories, stockParts);
  const categoryLabel = newCategory.trim();
  const canAddCategory = !savingCategory && !!categoryLabel &&
    canonicalCategoryId('custom:' + fold(categoryLabel), categoryLabel, categoryOverrides) !== 'motor' &&
    !mainCategories.some(item => fold(item.label) === fold(categoryLabel));
  const addCategory = async () => {
    if (!canAddCategory) return;
    setSavingCategory(true);
    try {
      setCategories(await remember('categories', categoryLabel));
      setCategory('custom:' + fold(categoryLabel));
      setSelectedSubcategory(null);
      closeCategoryDialog();
    } catch {
      Alert.alert('Eroare', 'Categoria nu a putut fi memorată.');
    } finally {
      setSavingCategory(false);
    }
  };
  const [hayonType, setHayonType] = useState(existingPart?.hayonType);
  const hayonSlot = existingPart?.hayonSlot;
  const [hayonBodies, setHayonBodies] = useState(() => existingPart?.hayonType
    ? { [existingPart.hayonType]: editableBodywork(existingPart) } : {});
  const [identifiedSubcategory, setIdentifiedSubcategory] = useState(null);
  const [page, setPage] = useState(() => initialCategory === 'motor' && engineSchema(existingPart?.subcategory || seed?.subcategory?.id) ? 'special' : existingPart?.subcategory === 'portbagaj' && existingPart.hayonType
    ? 'special' : seed?.category === 'caroserie' &&
    (seed.subcategory?.id === 'bara_fata' || bodyworkSchemas[seed.subcategory?.id]) ? 'special' : 'general');
  const engineBack = useRef(null);
  const [selectedSubcategory, setSelectedSubcategory] = useState(existingPart?.subcategory ? { id: existingPart.subcategory, name: existingPart.subcategoryName || engineEntries[existingPart.subcategory]?.name } : seed?.subcategory || null);
  const initialProvenance = useRef({});
  const [form, setForm] = useState(() => {
    const donor = donorCars.find(car => existingPart?.donorCarId != null && String(car.id) === String(existingPart.donorCarId));
    const lotId = donor?.lotId ?? existingPart?.lotId;
    const lot = lots.find(item => lotId != null && String(item.id) === String(lotId));
    const identification = { ...identificationFrom(existingPart),
      ...(initialCategory === 'motor' && existingPart ? engineIdentification(existingPart) : {}) };
    const available = provenanceValues(lot, donor);
    if (initialCategory === 'motor') { delete available.color; delete available.colorCode; }
    if (identification.carMake && available.carMake && fold(identification.carMake) !== fold(available.carMake)) delete available.carModel;
    initialProvenance.current = isAssemblyChild ? {} : Object.fromEntries(Object.entries(available).filter(([key]) => !(identification[key] ?? existingPart?.[key])));
    return {
      ...INITIAL_FORM, ...existingPart, ...identification, ...initialProvenance.current,
      baraFata: existingPart?.baraFata && existingPart.units?.[0]
        ? { ...existingPart.baraFata, components: existingPart.units[0].components,
          type: legacyAssemblyType(existingPart.units[0].manualAssemblyStatus || manualAssemblyStatus(existingPart)),
          pdcTotal: existingPart.units[0].pdcTotal ?? existingPart.baraFata.pdcTotal }
        : existingPart?.baraFata,
      bodywork: existingPart?.individualHandleSlot ? {
        ...existingPart.bodywork, individualHandleSlot: existingPart.individualHandleSlot, components: [{
          id: existingPart.id, slot: existingPart.individualHandleSlot, flags: existingPart.accessoryAttributes,
          positionCompatibility: existingPart.positionCompatibility, codes: identification.oemCodes, producerCodes: identification.producerCodes,
          photos: existingPart.photos, components: editableBodywork(existingPart)?.components || [],
        }],
      } : existingPart?.subcategory === 'maner' && existingPart.bodywork ? {
        ...editableBodywork(existingPart),
        components: (editableBodywork(existingPart)?.components || []).map(item => {
          const slot = doorPosition(item.slot);
          return slot ? { ...item, slot, name: slot, position: slot } : item;
        }),
      } : bodyworkSchemas[existingPart?.subcategory] || engineSchema(existingPart?.subcategory) ? editableBodywork(existingPart || {}) : existingPart?.bodywork,
      currency: existingPart?.currency || readPrice(existingPart?.price)?.currency || 'RON',
      qrCode: optionalQr ? existingPart?.qrCode || '' : isEdit ? existingPart.qrCode || existingPart.id : existingPart?.reservedQr || '',
      quantity: existingPart?.quantity ?? '1',
      price: String(existingPart?.price ?? '').replace(/\s*(RON|EUR|GBP)$/i, ''),
    };
  });
  const specialId = ['caroserie', 'motor'].includes(category) ? selectedSubcategory?.id : null;
  const engineRole = existingPart?.engineRole || seed?.engineRole;
  const engineLeaf = category === 'motor' && !!(existingPart?.engineLeaf || seed?.engineLeaf);
  const engineOwner = existingPart && completeEngineOwner(stockParts, existingPart);
  const sharedTurboLocation = specialId === 'turbosuflanta' && engineLeaf && !!existingPart?.assemblyParentId;
  const specialSchema = specialId === 'portbagaj' && hayonType ? hayonSchema(hayonType, hayonSlot) : category === 'motor' ? engineSchema(specialId) : bodyworkSchemas[specialId];
  const isHayonAssembly = specialId === 'portbagaj' && !hayonSlot && !!hayonTypes[hayonType]?.slots;
  const isFrontBumper = specialId === 'bara_fata';
  const hideGeneralCodes = category === 'motor' ? engineRoots.has(specialId) : category === 'caroserie' && hideGeneralBodyCodes(specialId);
  const independentWindow = isHayonAssembly && hayonType === 'independenta';
  const hasSpecialPage = isFrontBumper || !!specialSchema;
  const closeSubpage = () => setPage('general');
  const backFromSpecial = () => setPage(category === 'motor' && !existingPart ? 'subcategories' : specialId === 'portbagaj' && !hayonSlot && !existingPart?.hayonType ? 'hayon-types' : 'general');
  const selectSubcategory = item => {
    setSelectedSubcategory(item);
    if (category === 'caroserie' && item.id === 'portbagaj' && !hayonType) {
      setPage('hayon-types');
      return;
    }
    setPage((category === 'motor' && engineSchema(item.id) || category === 'caroserie' && (item.id === 'bara_fata' || bodyworkSchemas[item.id]))
      ? 'special' : 'general');
  };
  const ordinarySpecialValue = form.bodywork?.id === specialId ? form.bodywork : null;
  const specialValue = specialId === 'portbagaj' && hayonType ? hayonBodies[hayonType] ?? ordinarySpecialValue : ordinarySpecialValue;
  const engineAssembly = category === 'motor' && engineSlots({ subcategory: specialId, bodywork: specialValue, engineLeaf, engineRole }).length > 0;
  const subcategoryId = selectedSubcategory?.id;
  const customFields = fieldsFor(formSchema, category, subcategoryId);
  const customEditor = () => <DynamicFields fields={customFields} values={form.customFields} onChange={values => update('customFields', values)} />;
  const automaticPosition = (engineLeaf && existingPart?.position) || (hayonSlot && existingPart.position) || fixedPartPosition(subcategoryId, specialValue);
  const showPaint = hasPaintFields(subcategoryId, category);
  const isTrim = category === 'caroserie' && trimSubcategory(selectedSubcategory);
  const manualPartName = useRef(Boolean(existingPart?.partName));
  const managedParts = (specialValue?.components || []).filter(item => item.slot &&
    [...(specialSchema?.positions?.(specialValue) || []), ...(specialValue?.customSlots || [])].includes(item.slot));
  const handleBatch = specialId === 'maner' && !isAssemblyChild && managedParts.length > 0;
  const [handleQrs, setHandleQrs] = useState({});
  const [scanHandleSlot, setScanHandleSlot] = useState(null);
  const [photos, setPhotos] = useState(existingPart?.photos || []);
  const [qrValidated, setQrValidated] = useState(isEdit || !!existingPart?.qrCode && isAssemblyChild || !!existingPart?.reservedQr);
  const [qrScannerVisible, setQrScannerVisible] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [provenanceMode, setProvenanceMode] = useState(existingPart?.donorCarId ? 'car' : existingPart?.lotId ? 'lot' : 'none');
  const [selectedLotId, setSelectedLotId] = useState(existingPart?.lotId || null);
  const [selectedCarId, setSelectedCarId] = useState(existingPart?.donorCarId || null);
  const [assemblyPlans, setAssemblyPlans] = useState(() => isDraft ? existingPart?.pendingAssemblyPlans || {} : {});
  const planKey = specialId === 'portbagaj' ? `portbagaj/${hayonType}` : specialId;
  const assemblyPlan = assemblyPlans[planKey] || [];
  const setAssemblyPlan = change => setAssemblyPlans(current => ({ ...current,
    [planKey]: typeof change === 'function' ? change(current[planKey] || []) : change,
  }));
  const assemblyEditor = useAssemblyEditor({ ...form, category, engineLeaf, engineRole, bodywork: specialValue, id: existingPart?.id, subcategory: specialId, hayonType, photos, lotId: selectedLotId, donorCarId: selectedCarId },
    stockParts, assemblyPlan, setAssemblyPlan);
  const draftState = JSON.stringify([category, selectedSubcategory, form, photos, provenanceMode, selectedLotId, selectedCarId, assemblyPlans, handleQrs, hayonType, hayonBodies]);
  const initialDraft = useRef(draftState);
  useRouteBack(() => {
    if (page === 'subcategories' && category === 'motor' && engineBack.current?.()) return true;
    if (qrScannerVisible) { setQrScannerVisible(false); setScanHandleSlot(null); }
    else if (categoryDialogOpen) { if (!savingCategory) closeCategoryDialog(); }
    else if (page === 'special' && !isAssemblyChild) backFromSpecial();
    else if (['subcategories', 'hayon-types'].includes(page)) closeSubpage();
    else if (!isSaving) confirmDiscard(initialDraft.current !== draftState, goBack);
    return true;
  });
  const savingRef = useRef(false);
  const automatic = useRef(initialProvenance.current);
  const manual = useRef(new Set());

  const update = (key, value) => {
    if (key === 'partName') manualPartName.current = true;
    if (provenanceKeys.includes(key)) manual.current.add(key);
    setForm(current => ({
      ...current,
      [key]: value,
    }));

    if (key === 'qrCode') {
      setQrValidated(false);
    }
  };

  const originalQr = existingPart?.reservedQr || (existingPart && (optionalQr ? existingPart.qrCode : qrOf(existingPart)));
  const acceptQrCode = rawCode => {
    const code = originalQr && rawCode && sameQr(rawCode, originalQr) ? originalQr : canonicalQr(rawCode);

    if (!validQr(code)) {
      setQrValidated(false);
      Alert.alert('Cod QR lipsă', 'Introdu sau scanează un cod între KOW-1 și KOW-99999999.');
      return false;
    }

    const duplicate = (!(isEdit || isAssemblyChild) || code !== (existingPart && qrOf(existingPart))) && code !== existingPart?.reservedQr &&
      [...stockParts, ...usedQrParts].find(part => sameQr(qrOf(part), code));

    if (duplicate || ((!(isEdit || isAssemblyChild) || code !== (existingPart && qrOf(existingPart))) && code !== existingPart?.reservedQr && matchesLegacyQr(legacyQr, code))) {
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
    Object.assign(next, identificationFrom(lastPart), lastPart.category === 'motor' ? engineIdentification(lastPart) : {});
    setIdentifiedSubcategory(null);
    manualPartName.current = Boolean(next.partName);
    automatic.current = {};
    manual.current.clear();
    setForm(next); setPhotos([]); setQrValidated(false); setCategory(canonicalCategoryId(lastPart.category || '', lastPart.categoryName, categoryOverrides));
    if (lastPart.hayonType) {
      const copyComponents = (items = []) => items.map(({ components, ...item }) => ({
        ...item, id: identity(), photos: [], ...(components ? { components: copyComponents(components) } : {}),
      }));
      setHayonBodies({ [lastPart.hayonType]: next.bodywork
        ? { ...next.bodywork, components: copyComponents(next.bodywork.components) } : null });
      setAssemblyPlans(current => Object.fromEntries(Object.entries(current).filter(([key]) => !key.startsWith('portbagaj/'))));
    }
    setHayonType(lastPart.hayonType);
    setSelectedSubcategory(lastPart.subcategory ? {id:lastPart.subcategory,name:lastPart.subcategoryName} : null);
    setSelectedCarId(lastPart.donorCarId || null); setSelectedLotId(lastPart.lotId || null); setProvenanceMode(lastPart.donorCarId ? 'car' : lastPart.lotId ? 'lot' : 'none'); closeSubpage();
  };
  const validateQr = () => {
    return acceptQrCode(form.qrCode);
  };

  const readQrFromGallery = async () => {
    const code = await pickQrFromGallery();
    if (code) acceptQrCode(code);
  };

  const rearTypeForVehicle = (current, carMake, carModel) => specialId === 'bara_spate' && current.bodywork?.id === specialId &&
    (fold(current.carMake) !== fold(carMake) || fold(current.carModel) !== fold(carModel)) ? { bodywork: {
      ...current.bodywork, fields: { ...current.bodywork.fields, 'Tip bară': '' },
    } } : {};

  const applyIdentification = (current, patch) => {
    const updates = { ...patch };
    if ('carMake' in patch) {
      Object.assign(updates, rearTypeForVehicle(current, patch.carMake, patch.carModel));
      if (current.baraFata && (fold(current.carMake) !== fold(patch.carMake) || fold(current.carModel) !== fold(patch.carModel))) {
        updates.baraFata = { ...current.baraFata, bumperType: 'Standard' };
      }
    }
    for (const key of ['oem', 'producer']) {
      if (`${key}Codes` in patch) updates[`${key}Code`] = codesOf(patch[`${key}Codes`]).join(', ');
    }
    return { ...current, ...updates };
  };

  const changeIdentification = patch => {
    Object.keys(patch).filter(key => provenanceKeys.includes(key) && form[key] !== patch[key])
      .forEach(key => manual.current.add(key));
    setForm(current => applyIdentification(current, patch));
  };

  const applyProvenance = fields => {
    const patch = {};
    for (const key of provenanceKeys) {
      if (!showPaint && ['color', 'colorCode'].includes(key)) continue;
      if (manual.current.has(key)) continue;
      if (!form[key] || form[key] === automatic.current[key]) {
        if (fields[key] || automatic.current[key]) patch[key] = fields[key] || '';
      }
    }
    const makeChanges = 'carMake' in patch && fold(form.carMake) !== fold(patch.carMake);
    if (makeChanges && form.carModel && (manual.current.has('carModel') || form.carModel !== automatic.current.carModel)) {
      delete patch.carMake;
    }
    if (form.carMake && fields.carMake && fold(form.carMake) !== fold(fields.carMake) && !patch.carMake) delete patch.carModel;
    Object.assign(automatic.current, patch);
    if ('carMake' in patch || 'carModel' in patch) {
      patch.carMake ??= form.carMake;
      patch.carModel ??= form.carModel;
    }
    setForm(current => applyIdentification(current, patch));
  };

  const chooseLot = lot => {
    setProvenanceMode('lot');
    setSelectedLotId(lot.id);
    setSelectedCarId(null);
    applyProvenance(provenanceValues(lot));
  };
  const chooseCar = car => {
    setProvenanceMode('car');
    setSelectedCarId(car.id);
    setSelectedLotId(car.lotId || null);
    const lot = lots.find(item => car.lotId != null && String(item.id) === String(car.lotId));
    applyProvenance(provenanceValues(lot, car));
  };
  const clearProvenance = () => {
    setProvenanceMode('none');
    setSelectedLotId(null);
    setSelectedCarId(null);
  };

  const changeBumper = bumper => {
    const identification = identificationPatch(bumper);
    Object.keys(identification).filter(key => provenanceKeys.includes(key) && form[key] !== identification[key])
      .forEach(key => manual.current.add(key));
    const details = Object.fromEntries(Object.entries(bumper).filter(([key]) => !identificationKeys.includes(key)));
    setForm(current => ({ ...applyIdentification(current, identification), baraFata: details }));
  };

  const specialName = (specialId === 'portbagaj' && !hayonSlot ? hayonTypes[hayonType]?.name : null) || selectedSubcategory?.name || bodyworkSubcategories.find(item => item.id === specialId)?.name || 'Piesă';
  const continueFromSpecialForm = () => {
    if (!manualPartName.current && specialName) setForm(current => ({ ...current, partName: specialName }));
    setIdentifiedSubcategory(specialId);
    closeSubpage();
  };

  const savePart = async (keepDraft = false, directAssembly = false) => {
    const partName = form.partName.trim() || (directAssembly && !manualPartName.current ? specialName : '');
    if (savingRef.current) return;

    if (!category) {
      Alert.alert('Atenție', 'Selectează categoria piesei.');
      return;
    }

    if (!keepDraft && !isEdit && specialId === 'portbagaj' && !hayonType) {
      Alert.alert('Tip constructiv', 'Alege tipul constructiv pentru Portbagaj / Hayon.');
      setPage('hayon-types');
      return;
    }
    const schemaError = keepDraft ? '' : validateCustomFields(customFields, form.customFields, existingPart?.customFields);
    if (schemaError) { Alert.alert('Verifică rubricile', schemaError); return; }
    if (!partName) {
      Alert.alert('Atenție', 'Completează denumirea piesei.');
      return;
    }

    if (!keepDraft && (!optionalQr || form.qrCode) && (!validQr(form.qrCode) || !qrValidated)) {
      Alert.alert(
        'Cod QR',
        'Introdu și confirmă codul QR înainte de salvare.'
      );
      return;
    }

    const qrAlreadyUsed = !keepDraft && !!form.qrCode && (!(isEdit || isAssemblyChild) || form.qrCode !== (existingPart && qrOf(existingPart))) && form.qrCode !== existingPart?.reservedQr &&
      [...stockParts, ...usedQrParts].some(part => sameQr(qrOf(part), form.qrCode));

    if (qrAlreadyUsed) {
      Alert.alert(
        'Cod QR duplicat',
        'Acest cod QR există deja în stoc. Folosește un cod diferit.'
      );
      setQrValidated(false);
      return;
    }

    if (!form.locationType && !existingPart?.location && !keepDraft && !isAssemblyChild) {
      Alert.alert(
        'Atenție',
        'Selectează locația piesei.'
      );
      return;
    }

    const location = formatPartLocation(form);

    const quantity = Number(form.quantity);

    if (String(form.quantity).trim() === '' || !Number.isSafeInteger(quantity) || quantity < (isEdit ? 0 : 1)) {
      Alert.alert(
        'Cantitate invalidă',
        'Introdu o cantitate validă, mai mare decât zero.'
      );
      return;
    }

    if (form.baraFata && selectedSubcategory?.id === 'bara_fata') {
      const error = validatePdc(componentsOf(form), form.baraFata.pdcTotal ?? form.baraFata.sensorCount);
      if (error) { Alert.alert('Grupuri PDC', error); return; }
      if (!Array.isArray(form.baraFata.compatibleYears) && Number(form.baraFata.compatibleFrom) > Number(form.baraFata.compatibleTo) && form.baraFata.compatibleTo) {
        Alert.alert('Compatibilitate', 'Anul final trebuie să fie cel puțin egal cu anul de început.');
        return;
      }
    }

    if (hasSpecialPage && (form.compatibilities || []).some(item => !!fold(item.make) !== !!fold(item.model))) {
      Alert.alert('Compatibilitate', 'Completează marca și modelul pentru fiecare asociere.');
      return;
    }
    if (specialSchema && specialValue) {
      const error = validatePdc(bodyworkEquipment(specialValue), specialValue.pdcTotal);
      if (error) { Alert.alert('Grupuri PDC', error); return; }
    }

    if ((specialId === 'fata_completa' || isHayonAssembly) && String(form.assemblyCost ?? '').trim() &&
      (!Number.isFinite(Number(String(form.assemblyCost).replace(',', '.'))) || Number(String(form.assemblyCost).replace(',', '.')) < 0)) {
      Alert.alert('Cost invalid', 'Introdu un cost de achiziție valid.');
      return;
    }
    if (isEdit && quantity > 1 && (isHayonAssembly || assemblyPlan.length || managedParts.length > 0)) {
      Alert.alert('Unități fizice distincte', 'Înregistrarea are mai multe unități. Pozițiile distincte se configurează pe o singură unitate fizică.');
      return;
    }
    if (!isEdit && !isAssemblyChild && specialId === 'maner' && !managedParts.length && !keepDraft) {
      Alert.alert('Poziție fizică', 'Selectează cel puțin un mâner fizic în formularul specific.');
      return;
    }
    const qrByPosition = handleBatch ? Object.fromEntries(managedParts.map((item, index) =>
      [doorPosition(item.slot), index === 0 ? form.qrCode : canonicalQr(handleQrs[item.slot]) || ''])) : {};
    if (!keepDraft && handleBatch) {
      const codes = Object.values(qrByPosition);
      if (codes.some(code => !validQr(code) || (code !== originalQr && !canonicalQr(code))) || new Set(codes).size !== codes.length ||
        codes.slice(1).some(code => matchesLegacyQr(legacyQr, code) || [...stockParts, ...usedQrParts].some(part => sameQr(qrOf(part), code)))) {
        Alert.alert('Coduri QR pentru mânere', 'Introdu sau scanează un QR distinct și disponibil pentru fiecare poziție fizică.');
        return;
      }
    }
    const priceNumber = String(form.price ?? '').trim() ? readPrice(form.price)?.amount : 0;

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

    const compatible = (form.compatibilities || []).filter(item => fold(item.make) && fold(item.model));
    const assembly = isFrontBumper || !!(!specialSchema?.noStatus && (specialSchema?.groups || specialSchema?.sections));
    const bodywork = specialSchema ? cleanCodes({
      id: specialId, schemaVersion: 1,
      ...specialValue,
      ...(assembly ? { state: specialValue?.state || COMPLETE } : {}),
      components: savePositions(specialValue?.components, specialId).map(item => {
        if (specialId === 'maner' && item.slot) {
          const slot = doorPosition(item.slot);
          return { ...item, slot, name: slot, position: slot, positionCompatibility: compatibilityPositions(slot, item.positionCompatibility) };
        }
        if (specialId !== 'usa' || !['Mâner exterior', 'Broască ușă'].includes(item.group || item.name)) return item;
        const physical = doorPosition(form.position) || doorPosition(item.position);
        return { ...item, ...(physical ? { position: physical } : {}), positionCompatibility: compatibilityPositions(physical, item.positionCompatibility) };
      }),
      ...(specialSchema.managedPositions ? { activeSlots: [...(specialSchema.positions?.(specialValue || {}) || []), ...(specialValue?.customSlots || [])] } : {}),
      years: form.compatibleYears,
      compatibilities: compatible,
    }) : null;
    const bumper = isFrontBumper ? cleanCodes({
      type: 'completa', bumperType: 'Standard', schemaVersion: 1,
      ...form.baraFata, ...identificationPatch(form), compatibilities: compatible,
      components: savePositions(componentsOf({ baraFata: form.baraFata }), specialId),
    }) : null;
    const manualStatus = assembly ? manualAssemblyStatus({ category, subcategory: specialId, baraFata: bumper, bodywork, assemblyStatus: bodywork?.state }) : undefined;
    const previousStatus = historicalUnits?.[0]?.manualAssemblyStatus || manualAssemblyStatus(existingPart || {});
    const statusEdited = manualStatus !== previousStatus;
    const savedStatus = !statusEdited && historicalUnits?.length && isAssembly(existingPart) ? manualAssemblyStatus(existingPart) : manualStatus;
    const previousEquipment = bodywork ? editableBodywork(existingPart || {})?.components || [] : componentsOf({ baraFata: existingPart?.baraFata });
    const firstUnit = historicalUnits?.[0];
    const originalEquipment = bumper && firstUnit ? firstUnit.components : previousEquipment;
    const editedEquipment = bodywork?.components || bumper?.components || [];
    const originals = new Map(originalEquipment.map(item => [item.id, item]));
    const edited = new Map(editedEquipment.map(item => [item.id, item]));
    const updatedIds = new Set([...originals.keys(), ...edited.keys()].filter(id =>
      JSON.stringify(originals.get(id)) !== JSON.stringify(edited.get(id))));

    let newPart = {
      ...cleanCodes(form),
      pendingAssemblyPlans: keepDraft && category === 'motor' ? assemblyPlans : undefined,
      ...(category === 'motor' ? { ...engineIdentification(form), color: existingPart?.color, colorCode: existingPart?.colorCode } : {}),
      oemCode: hideGeneralCodes ? existingPart?.oemCode || '' : codesOf(form.oemCodes).join(', '),
      ...(hideGeneralCodes ? { oemCodes: existingPart?.oemCodes || [] } : {}),
      producerCode: hideGeneralCodes ? existingPart?.producerCode || '' : codesOf(form.producerCodes).join(', '),
      ...(hideGeneralCodes ? { producerCodes: existingPart?.producerCodes || [] } : {}),
      categoryName: mainCategories.find(item => item.id === category)?.label || existingPart?.categoryName,
      baraFata: bumper,
      compatibleYears: form.compatibleYears,
      compatibilities: compatible,
      assemblyStatus: savedStatus,
      id: isEdit || isAssemblyChild ? existingPart?.id || identity() : form.qrCode,
      ensemble: ((specialId === 'fata_completa' || isHayonAssembly || engineAssembly) && (!isEdit || quantity === 1)) || existingPart?.ensemble || undefined,
      ...(specialId === 'fata_completa' || isHayonAssembly ? { reviewAssemblyPrice: false } : {}),
      qrCode: form.qrCode,
      ...(specialId === 'portbagaj' ? { hayonType, hayonSlot } : {}),
      ...(category === 'motor' && engineLeaf ? { engineLeaf: true } : {}),
      ...(category === 'motor' && engineRole ? { engineRole } : {}),
      bodywork,
      units: historicalUnits?.map(unit => {
        if (!bodywork && !bumper) return unit;
        const status = statusEdited ? { manualAssemblyStatus: manualStatus } : {};
        if (!updatedIds.size && (!bumper || form.baraFata?.pdcTotal === existingPart.baraFata?.pdcTotal)) return { ...unit, ...status };
        const components = unit.components.flatMap(item => updatedIds.has(item.id)
          ? edited.has(item.id) ? [edited.get(item.id)] : [] : [item]);
        const added = editedEquipment.filter(item => !originals.has(item.id) &&
          !components.some(old => old.id === item.id) && !unit.soldAccessoryIds?.includes(item.id));
        return { ...unit, ...status, originalComponents: unit.originalComponents || unit.components,
          components: [...components, ...added], ...(bumper ? { pdcTotal: bumper.pdcTotal ?? unit.pdcTotal } : {}) };
      }),
      category,
      subcategory: selectedSubcategory?.id || '',
      subcategoryName: trimSubcategory(selectedSubcategory) ? 'Alte elemente caroserie' : selectedSubcategory?.name || '',
      partName,
      position: automaticPosition || (specialValue?.flags?.['Set complet'] && specialId === 'faruri' ? ['Stânga', 'Dreapta'] :
        specialSchema?.managedPositions ? positionedPartSide(specialId, managedParts) : form.position),
      lotId: finalLotId,
      donorCarId: provenanceMode === 'car' ? selectedCarId : null,
      ...(linkedCar?.vin ? { vin: linkedCar.vin } : {}),
      lotName: lots.find(
        lot => String(lot.id) === String(finalLotId)
      )?.name || (provenanceMode !== 'none' ? existingPart?.lotName || '' : ''),
      donorCarName: linkedCar
        ? `${linkedCar.brand || ''} ${linkedCar.model || ''}`.trim()
        : provenanceMode === 'car' ? existingPart?.donorCarName || '' : '',
      location,
      price: (keepDraft || optionalQr || (specialId === 'fata_completa' || isHayonAssembly)) && !String(form.price).trim() ? '' : `${priceNumber} ${form.currency || 'RON'}`,
      currency: form.currency || 'RON',
      photos,
      dateAdded: (!isRestock && existingPart?.dateAdded) || new Date().toLocaleDateString('ro-RO'),
      quantity: isAssemblyChild || !isEdit && (specialId === 'fata_completa' || isHayonAssembly || engineAssembly || specialSchema?.managedPositions) ? 1 : quantity,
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
      const implicit = !isEdit && !isAssemblyChild && engineRoots.has(specialId)
      ? coreSlots.filter((slot, index) =>
        (index < 2 || specialValue?.flags?.[index === 2 ? 'Conține capac culbutori' : 'Conține baie ulei']) &&
        !assemblyEditor.items.some(item => item.assemblySlot === slot.id))
        .map(slot => ({ slot: slot.id, part: { id: identity(), category: 'motor', subcategory: slot.subcategory,
          partName: slot.name, carMake: form.carMake, carModel: form.carModel, year: form.year, engineCode: form.engineCode,
          km: form.km, compatibleYears: form.compatibleYears, compatibilities: compatible, quantity: 1, engineImplicit: true } })) : [];
    const handleParts = !keepDraft && handleBatch ? individualHandleParts(newPart,
        bodywork.components.filter(item => item.slot), qrByPosition) : undefined;
      if (engineOwner) newPart = editEngineAnnex(existingPart, engineOwner, newPart);
      if (keepDraft) await onSaveDraft(newPart, existingPart.id);
      else await onSavePartToStock(handleParts?.[0] || newPart, { editId: isEdit ? existingPart.id : undefined,
        draftId: isDraft ? existingPart.id : undefined, assemblyPlan: [...assemblyPlan, ...implicit], handleParts });

      await Promise.all([rememberVehicles([newPart]),
        ...(category === 'motor' ? [...engineSpecifications, 'engineCode'].filter(key => fold(newPart[key]))
          .map(key => remember(key, newPart[key])) : []),
        ...(bodywork ? [rememberBodyworkFields(specialSchema, bodywork, newPart.carMake, newPart.carModel)] : []),
        ...(fold(newPart.speakerModel) ? [remember(speakerField.catalog, newPart.speakerModel)] : [])]).catch(() => {});
      savingRef.current = false;
      setIsSaving(false);

      if (!isAssemblyChild) Alert.alert(
        'Salvat',
        keepDraft ? 'Ciorna a fost actualizată.' : 'Piesa a fost salvată în stoc.'
      );

      (directAssembly ? onAssemblySaved : goBack)();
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
  const qrInput = <QrInput label="Introdu codul QR" value={form.qrCode} onChangeText={value => update('qrCode', value)} onConfirm={acceptQrCode} />;
  const qrFields = <View style={{ flexDirection: 'row', alignItems: 'center' }}>
    {qrInput}
    <IconButton label="✓ Confirmă codul QR" icon="check" onPress={validateQr} />
    {qrValidated && <Text style={{ color: theme.success }}>Confirmat</Text>}
  </View>;
  const compactQrFields = <Section title="Cod QR ansamblu" action={qrValidated ? <Text style={{ color: theme.success }}>Confirmat</Text> : null}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      {qrInput}
      <IconButton label="Scanează cu camera" icon="scan" onPress={() => setQrScannerVisible(true)} />
      <IconButton label="Citește din galerie" icon="gallery" onPress={readQrFromGallery} />
      <IconButton label="✓ Confirmă codul QR" icon="check" onPress={validateQr} />
    </View>
  </Section>;
  const closeQrScanner = () => {
    setQrScannerVisible(false);
    setScanHandleSlot(null);
  };
  const qrScanner = qrScannerVisible && <Modal animationType="slide" onRequestClose={closeQrScanner}>
    <QrScannerScreen onClose={closeQrScanner} onCodeScanned={code => {
      if (scanHandleSlot) {
        if (!canonicalQr(code)) { Alert.alert('Cod QR invalid', 'Folosește formatul KOW-1 – KOW-99999999.'); return; }
        setHandleQrs(current => ({ ...current, [scanHandleSlot]: canonicalQr(code) }));
        closeQrScanner();
      } else if (acceptQrCode(code)) closeQrScanner();
    }} />
  </Modal>;
  const locationFields = <LocationFields value={form} onChange={patch => setForm(current => ({ ...current, ...patch }))}
    stock={stockParts} cars={donorCars} />;
  const isFrontAssembly = specialId === 'fata_completa';
  if (page === 'special' && hasSpecialPage) {
    return <><SpecialFormPage
      id={specialId}
      title={specialName}
      value={isFrontBumper ? { ...form.baraFata, ...identificationPatch(form) } : specialValue}
      identification={isFrontBumper ? undefined : {
        title: `Identificare ${specialName.toLocaleLowerCase('ro')}`,
        data: form, onChange: changeIdentification, engine: category === 'motor', showPaint, hideOem: hideGeneralCodes, hideProducer: hideGeneralCodes,
      }}
      photos={photos}
      stockParts={stockParts}
      make={form.carMake}
      model={form.carModel}
      onChange={isFrontBumper ? changeBumper : value => {
        if (specialId === 'portbagaj' && hayonType) {
          setHayonBodies(current => ({ ...current, [hayonType]: value }));
        } else if (specialId === 'faruri' && value.flags?.['Set complet'] !== specialValue?.flags?.['Set complet']) {
          setForm(current => value.flags?.['Set complet']
            ? { ...current, bodywork: { ...value, manualPosition: current.position } }
            : { ...current, bodywork: value, position: specialValue?.manualPosition || '' });
        } else update('bodywork', value);
      }}
      onBack={isAssemblyChild ? () => { if (!savingRef.current) confirmDiscard(initialDraft.current !== draftState, goBack); } : backFromSpecial}
      onContinue={isFrontAssembly ? undefined : isAssemblyChild ? () => savePart() : continueFromSpecialForm}
      engineLeaf={engineLeaf} engineRole={engineRole}
      hayonType={hayonType}
      hayonSlot={hayonSlot}
      observations={form.observations}
      onObservationsChange={value => update('observations', value)}
      onSaveAssembly={() => savePart(false, true)}
      parentLocation={independentWindow ? locationFields : null}
      assemblyRequiredFields={isFrontAssembly ? <>
        {compactQrFields}
        <Section title="Locația ansamblului">{locationFields}</Section>
      </> : null}
      saving={isSaving}
      assembly={{ ...assemblyEditor, qrReserved: usedQrParts, legacyQr, changePackagePrice: (price, currency) => setForm(current => ({ ...current, price, currency })), changePackageCurrency: value => update('currency', value) }}
      donorCars={donorCars}
      beforeSave={isAssemblyChild ? <>{customEditor()}<PhotoManager association={isAssemblyChild} photos={photos} parentPhotos={assemblyPhotos} onChange={setPhotos} />{assemblyPairControl}</> : isFrontAssembly || category === 'motor' ? customEditor() : null}
    />
    {(isFrontAssembly || isHayonAssembly || engineAssembly) && <AssemblyEditor editor={assemblyEditor} renderPart={(part, seed, close, save, pairControl) =>
      <AddPartScreen assemblyPairControl={pairControl} assemblyPhotos={photos} mode="assembly-child" existingPart={part} seed={seed} goBack={close} onSavePartToStock={save}
        lots={lots} donorCars={donorCars} stockParts={stockParts} formSchema={formSchema} usedQrParts={usedQrParts} legacyQr={legacyQr} />} />}
    {qrScanner}
    </>;
  }

  if (page === 'hayon-types') {
    return <><AppHeader title="Portbagaj / Hayon" onBack={closeSubpage} />
      <PageScroll header={false} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', padding: 10 }}>
        {Object.entries(hayonTypes).map(([id, type]) => <CategoryTile key={id} twoColumns label={type.name} art={`hayon_${id}`}
          selected={id === hayonType} onPress={() => { setHayonType(id); setPage('special'); }} />)}
      </PageScroll>
    </>;
  }
  if (page === 'subcategories' && category === 'motor') return <EngineCatalog overrides={categoryOverrides} onSelect={selectSubcategory} onBack={closeSubpage} selectedId={selectedSubcategory?.id} registerBack={handler => { engineBack.current = handler; return () => { engineBack.current = null; }; }} />;

  if (page === 'subcategories') {
    return <CaroserieExterior overrides={categoryOverrides}
      key={category}
      category={category}
      categoryName={mainCategories.find(item => item.id === category)?.label || existingPart?.categoryName}
      onSelectSubcategory={selectSubcategory}
      goBack={closeSubpage}
    />;
  }

  const fields = [...(categoryFields[category] || categoryFields.caroserie), ['KM', 'km']];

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
        <Section>
          {mode === 'add' && lastPart ? <ActionButton label="Folosește datele ultimei piese" onPress={reuseLastPart} /> : null}
          <PhotoManager association={isAssemblyChild} photos={photos} parentPhotos={assemblyPhotos} onChange={setPhotos} qrActions={!isAssemblyChild ? { scan: () => setQrScannerVisible(true), gallery: readQrFromGallery } : undefined} />



          {qrFields}
          {handleBatch && managedParts.length > 1 && <>
            <Text style={styles.label}>Primul QR · {managedParts[0].slot}</Text>
            {managedParts.slice(1).map(item => <View key={item.id}>
              <QrInput label={`QR · ${item.slot}`} value={handleQrs[item.slot] || ''}
                onChangeText={value => setHandleQrs(current => ({ ...current, [item.slot]: value }))} />
              <ActionButton label={`Scanează QR · ${item.slot}`} onPress={() => {
                setScanHandleSlot(item.slot); setQrScannerVisible(true);
              }} />
            </View>)}
          </>}
        </Section>

        <Section>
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
                  Nu ai loturi înregistrate.
                </Text>
              ) : (
                <View style={styles.selectorList}>
                  {lots.map(lot => (
                    <TouchableOpacity
                      key={lot.id}
                      style={[
                        styles.selector,
                        String(selectedLotId) === String(lot.id) &&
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
                      {String(selectedLotId) === String(lot.id) ? (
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
                  Nu ai mașini donatoare înregistrate.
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
                          String(selectedCarId) === String(car.id) &&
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
                        {String(selectedCarId) === String(car.id) ? (
                          <Text style={styles.selectedMark}>✓</Text>
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </>
          ) : null}

        </Section>

        {!(isAssemblyChild && selectedSubcategory?.id) && <Section action={
          <IconButton label="Adaugă categorie" icon="add" onPress={() => setCategoryDialogOpen(true)} />
        }>
          <View style={styles.categoryGrid}>
            {mainCategories.map(item => (
              <CategoryTile key={item.id} art={item.id} label={item.label} selected={category === item.id}
                onPress={() => {
                  const id = canonicalCategoryId(item.id, item.label, categoryOverrides);
                  if (id === category) { setPage('subcategories'); return; }
                  setCategory(id);
                  setSelectedSubcategory(null);
                  if (['caroserie', 'motor'].includes(id)) setPage('subcategories');
                }} />
            ))}
          </View>
        </Section>}

        {category ? (
          <Section>
            {selectedSubcategory?.id !== 'bara_fata' && (identifiedSubcategory == null || identifiedSubcategory !== specialId) &&
              <IdentificationFields title="Identificare piesă" data={form} onChange={changeIdentification}
                stockParts={stockParts} entries={codeEntries(stockParts)} engine={category === 'motor'}
                showPaint={showPaint && (visibleFields.some(([, key]) => key === 'colorCode') ? 'code' : false)}
                showYear={visibleFields.some(([, key]) => key === 'year')}
                showCompatibleYears={category === 'motor' || isAssemblyChild || hasSpecialPage}
                showCompatibility={category === 'motor' || hasSpecialPage}
                hideOem={hideGeneralCodes || !visibleFields.some(([, key]) => key === 'oemCode')}
                hideProducer={hideGeneralCodes} />}
            {visibleFields.filter(([, key]) => !['carMake', 'carModel', 'position', 'colorCode', 'oemCode', 'year'].includes(key) &&
              (category !== 'motor' || key !== 'engineCode')).map(([label, key]) => (
              <Field key={key} label={label} catalog={key} entryLabel={form.partName}
                entries={[...stockParts.map(part => part[key]), ...donorCars.map(car => car[key])].filter(Boolean)}
                value={form[key]} onChangeText={value => update(key, value)} />
            ))}
            {specialId !== 'maner' && Array.isArray(form.positionCompatibility) && <DoorPositionFields physical={form.position}
              values={form.positionCompatibility} onChange={values => update('positionCompatibility', values)} />}
            {typeof form.speakerModel === 'string' && <AccessoryFields fields={[speakerField]} item={form} onChange={update} />}
            <Text style={styles.label}>Subcategorie: {selectedSubcategory?.name || 'Nespecificată'}</Text>
            {specialSchema?.managedPositions && managedParts.length > 0 && <Text style={styles.label}>
              Poziție / parte: {positionedPartSide(specialId, managedParts).join(', ')}
            </Text>}
            {!specialSchema?.managedPositions && (!isTrim || trimHasPosition(form.bodyworkType)) && ((isFrontBumper || fields.some(([, key]) => key === 'position')) && <View style={styles.positionSection}>
              <Text style={styles.label}>Poziție / parte</Text>
              {automaticPosition || specialId === 'faruri' && specialValue?.flags?.['Set complet'] ? <Text>{automaticPosition || 'Stânga, Dreapta'}</Text> : <View style={styles.positionGrid}>
                {[...new Map([...partPositions, ...positionsOf(form.position)].map(item => [fold(item), item])).values()].map(item => {
                  const current = positionsOf(form.position);
                  const selected = current.some(position => fold(position) === fold(item));
                  return <FormCheckbox key={item} style={styles.positionOption} label={item} checked={selected} onPress={() => update('position',
                      selected ? current.filter(position => fold(position) !== fold(item)) : [...current, item])} />;
                })}
              </View>}
            </View>)}
          </Section>
        ) : null}

        {isTrim && <Section>
          <BodyworkTypeField value={form.bodyworkType} onChange={value => update('bodyworkType', value)} />
        </Section>}
        {!independentWindow && !sharedTurboLocation && !engineOwner && <Section>{locationFields}</Section>}
        <Section>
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

        <Section>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ flex: 1 }}><Field label={`Preț de vânzare (${form.currency || 'RON'})`} value={form.price}
              onChangeText={value => update('price', value)} keyboardType="decimal-pad" /></View>
            {form.currency === 'GBP' && <Text>GBP</Text>}
            {[['EUR', '€'], ['RON', 'Lei']].map(([currency, label]) => <Button key={currency} title={label}
              compact selected={(form.currency || 'RON') === currency}
              color={(form.currency || 'RON') === currency ? theme.black : undefined} onPress={() => update('currency', currency)} />)}
            <View style={{ flex: 1 }}><Field label="Cantitate" value={form.quantity}
              editable={!isEdit && !isAssemblyChild && specialId !== 'fata_completa' && !isHayonAssembly && !engineAssembly && !specialSchema?.managedPositions}
              onChangeText={value => update('quantity', value)} keyboardType="number-pad" /></View>
          </View>
          {(specialId === 'fata_completa' || isHayonAssembly && !independentWindow) && <Field label="Cost achiziție ansamblu (RON)" value={form.assemblyCost}
            onChangeText={value => update('assemblyCost', value)} keyboardType="decimal-pad" />}

        </Section>

        <Section>
          <Field
            label="Observații suplimentare"
            value={form.observations}
            onChangeText={value => update('observations', value)}
            multiline
            placeholder="Alte detalii despre piesă..."
          />
        </Section>

        {(category !== 'motor' || identifiedSubcategory !== specialId) && customEditor()}
        {assemblyPairControl}
        {specialId === 'motor_complet' && assemblyPlan.some(function pending(entry) {
          return !entry.detach && ((entry.commercial?.inlineConfirmed ?? entry.part?.inlineConfirmed) === false ||
            entry.children?.some(pending));
        }) && <Text style={{ color: theme.ruby }}>Există anexe cu detalii neconfirmate.</Text>}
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

      {categoryDialogOpen && (
        <Modal transparent animationType="fade" onRequestClose={() => {
          if (!savingCategory) closeCategoryDialog();
        }}>
          <View style={styles.dialogBackdrop}>
            <View style={styles.dialog} accessibilityViewIsModal>
              <Text style={styles.dialogTitle}>Categorie nouă</Text>
              <TextInput accessibilityLabel="Denumire categorie" placeholder="Denumire categorie"
                value={newCategory} onChangeText={setNewCategory} editable={!savingCategory} />
              <View style={styles.buttonRow}>
                <View style={styles.dialogAction}><Button title="Anulează" onPress={closeCategoryDialog} disabled={savingCategory} /></View>
                <View style={styles.dialogAction}><Button title="Adaugă" icon="add" color={theme.ruby} onPress={addCategory}
                  disabled={!canAddCategory} /></View>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {qrScanner}
    </View>
  );
}

function Section({ title, action, children }) {
  return (
    <View style={styles.section}>
      {action ? <View style={styles.sectionHeading}>
        {title && <Text style={[styles.sectionTitle, styles.headingWithAction]}>{title}</Text>}
        {action}
      </View> : title ? <Text style={styles.sectionTitle}>{title}</Text> : null}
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
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  headingWithAction: { flex: 1, marginBottom: 0 },
  dialogBackdrop: { flex: 1, backgroundColor: '#0009', justifyContent: 'center', padding: 20 },
  dialog: { width: '100%', maxWidth: 420, alignSelf: 'center', backgroundColor: theme.surface, borderRadius: 16, padding: 14, gap: 8 },
  dialogTitle: { fontSize: 16, fontWeight: '800' },
  dialogAction: { flex: 1 },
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
  selectorList: { marginTop: 4 },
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
