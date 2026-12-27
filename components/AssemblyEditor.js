import { engineSlots } from '../config/engineForms';
import { canonicalQr, sameQr } from '../domain/qr';
import { hasPaintFields } from '../config/partFormRules';
import React from 'react';
import { Alert, Modal } from 'react-native';
import AppHeader, { RouteBack } from './AppHeader';
import PageScroll, { PageHeading } from './PageScroll';
import { Button, IconButton, Text, View } from './Chrome';
import SmartInput from './SmartInput';
import QrScannerScreen from '../QrScannerScreen';
import { theme } from '../config/theme';
import { assemblySlotsFor, ensembleChildren, individualStockUnit, inheritAssemblyValues } from '../domain/ensemble';
import { identity, qrOf, unitsOf } from '../domain/inventory';
import { freeOppositeSlot, pairedComponent } from '../domain/assemblyPairs';
import { bodyworkSchemas } from '../forms/caroserie/registry';
import { FormCheckbox } from './SpecialFormFields';
import { matchesPart } from '../partSearch';

const fitsSlot = (part, slot) => (!slot?.engineRole || slot.engineRole === part.engineRole) &&
  (!slot?.sharedLocation || !part.ensemble) &&
  (!slot?.position || !part.position ||
    part.subcategory === 'portbagaj' && !part.hayonType && part.position === 'Spate' ||
    [].concat(part.position).includes(slot.position));

function occupiedPlanQr(plan) {
  return plan.flatMap(row => {
    if (row.detach) return [];
    const item = row.part || row.edit || row.preview || row;
    const qrCode = row.commercial?.qrCode ?? item.qrCode;
    return [...(qrCode ? [{ id: item.id, qrCode }] : []), ...occupiedPlanQr(row.children || [])];
  });
}

export function useAssemblyEditor(parent, stock, plan, onPlan, engineOwner) {
  const [dialog, setDialog] = React.useState(null);
  const items = [...ensembleChildren(stock, parent.id, false).filter(item => !plan.some(row => row.detach === item.id || !row.unitId && row.id === item.id)),
    ...plan.filter(row => !row.detach).map(row => ({ ...(row.part || row.edit || row.preview || stock.find(item => item.id === row.id)), ...row.commercial, assemblySlot: row.slot }))];
  const edit = (slot, part, addOpposite = false) => setDialog({ mode: 'edit', slot, part, addOpposite, newId: part ? undefined : identity() });
  const chooseStock = slot => setDialog({ mode: 'stock', slot });
  const scan = slot => setDialog({ mode: 'scan', slot });
  const openSlot = (slot, part) => {
    if (part && Number(part.quantity ?? 1) > 0) {
      Alert.alert(slot.name, part.partName, [
        { text: 'Renunță', style: 'cancel' },
        { text: 'Editează', onPress: () => edit(slot, part) },
        { text: 'Detașează', onPress: () => {
          const pending = plan.find(row => row.id === part.id || row.part?.id === part.id || row.preview?.id === part.id);
          if (pending && !stock.some(row => row.id === part.id && row.assemblyParentId === parent.id)) {
            onPlan(plan.filter(row => row !== pending));
          } else {
            Alert.alert('Detașează componenta', '', [
              { text: 'Anulează', style: 'cancel' },
              ...[['draft', 'În De postat'], ['stock', 'În stoc']].map(([destination, text]) => ({
                text, onPress: () => onPlan([...plan.filter(row => row.id !== part.id), { detach: part.id, destination }]),
              })),
            ]);
          }
        } },
      ]);
    } else {
      setDialog({ mode: 'choose', slot });
    }
  };
  const patchCommercial = (part, patch) => onPlan(current => {
    if (patch.inlineConfirmed === undefined && Object.keys(patch).some(key => JSON.stringify(part[key]) !== JSON.stringify(patch[key]))) {
      patch = { ...patch, inlineConfirmed: false, inlineEdited: true };
    }
    const entry = current.find(row => !row.detach && (row.part?.id || row.preview?.id || row.id) === part.id);
    if (entry) return current.map(row => row === entry ? { ...row, commercial: { ...row.commercial, ...patch } } : row);
    return [...current, { id: part.id, slot: part.assemblySlot, commercial: patch }];
  });
  const entryId = row => row.part?.id || row.preview?.id || row.id;
  const newPart = slot => ({
    id: identity(), category: 'motor', subcategory: slot.subcategory, partName: slot.name, quantity: 1,
    engineRole: slot.engineRole, engineLeaf: !!(slot.sharedLocation || slot.engineLeaf || slot.id.startsWith('banc-') ||
      ['baie-sus', 'baie-jos'].includes(slot.id) || ['piston', 'biela'].includes(slot.engineRole)),
    position: slot.position, photos: [], qrCode: '', inlineConfirmed: false,
    ...(engineOwner || parent.subcategory === 'motor_complet' ? { engineAnnexOwn: {} } : {}),
    inlineBatch: slot.id.startsWith('anexa-') && slot.subcategory !== 'turbosuflanta',
  });
  const stage = slots => {
    const entries = slots.map(slot => ({ slot: slot.id, part: newPart(slot) }));
    onPlan(current => [...current, ...entries.filter(entry => !current.some(row => row.slot === entry.slot))]);
    return entries[0]?.part.id;
  };
  const removeInline = part => Alert.alert('Retragi piesa din ansamblu?', 'Confirmă înainte de a elimina datele din acest formular.', [
    { text: 'Renunță', style: 'cancel' },
    { text: 'Retrage', style: 'destructive', onPress: () => onPlan(current => {
      const remaining = current.filter(row => entryId(row) !== part.id);
      if (!stock.some(row => row.id === part.id && row.assemblyParentId === parent.id)) return remaining;
      return [...current, { detach: part.id, destination: 'draft' }];
    }) },
  ]);
  const childrenFor = part => plan.find(row => entryId(row) === part.id)?.children;
  const replaceChildren = (part, change) => onPlan(current => {
    const previous = current.find(row => entryId(row) === part.id);
    const children = typeof change === 'function' ? change(previous?.children || []) : change;
    const updated = { ...(previous || { id: part.id, slot: part.assemblySlot }), children,
      commercial: { ...previous?.commercial, inlineConfirmed: false, inlineEdited: true, ensemble: !!(part.ensemble || children.length) } };
    return [...current.filter(row => row !== previous), updated];
  });
  return { dialog, setDialog, items, patchCommercial, openSlot, edit, chooseStock, scan, parent, stock, plan, onPlan,
    stage, removeInline, childrenFor, replaceChildren, pendingQr: occupiedPlanQr(plan) };

}

export default function AssemblyEditor({ editor, renderPart }) {
  const { dialog, setDialog, parent, stock, items, plan, onPlan } = editor;
  const slots = parent.category === 'motor' ? engineSlots(parent) : assemblySlotsFor(parent.subcategory, parent.hayonType);
  const [query, setQuery] = React.useState('');
  const back = React.useRef(null);
  const register = React.useCallback(handler => {
    back.current = handler;
    return () => { if (back.current === handler) back.current = null; };
  }, []);
  if (!dialog) return null;
  const close = () => { setDialog(null); setQuery(''); };
  const eligible = stock.filter(item => item.id !== parent.id && !item.assemblyParentId && Number(item.quantity ?? 1) > 0 &&
    !items.some(row => row.id === item.id) && (!dialog.slot?.subcategory || dialog.slot.subcategory === item.subcategory) && fitsSlot(item, dialog.slot) &&
    (parent.subcategory !== 'portbagaj' || !item.ensemble && (!item.hayonType || item.hayonType === parent.hayonType && item.hayonSlot === dialog.slot?.id)));
  const select = (part, selectedUnit) => {
    if (Number(part.quantity ?? 1) > 1 && !selectedUnit) {
      setDialog({ mode: 'unit', part, slot: dialog.slot });
      return;
    }
    const candidate = selectedUnit ? { id: part.id, unitId: selectedUnit.id, preview: individualStockUnit(part, selectedUnit.id) } : { id: part.id };
    const candidates = slots.filter(slot => slot.subcategory === part.subcategory && fitsSlot(part, slot) &&
      !items.some(item => item.assemblySlot === slot.id && Number(item.quantity ?? 1) > 0));
    const attach = slot => {
      const configure = parent.subcategory === 'portbagaj' && !part.hayonType
        ? { commercial: { hayonType: parent.hayonType, hayonSlot: slot.id, ...(slot.position ? { position: slot.position } : {}) } }
        : slot.sharedLocation ? { commercial: { engineLeaf: true } } : {};
      onPlan([...plan, { ...candidate, ...configure, slot: slot.id }]);
      close();
    };
    if (dialog.slot) attach(dialog.slot);
    else if (candidates.length === 1) attach(candidates[0]);
    else if (!candidates.length) attach({ id: identity() });
    else setDialog({ mode: 'slot', candidate, candidates });
  };
  if (dialog.mode === 'choose') return <Modal transparent onRequestClose={close}>
    <View style={{ flex: 1, justifyContent: 'center', padding: 18, backgroundColor: '#0009' }}>
      <View style={{ backgroundColor: theme.surface, borderRadius: 16, padding: 12, gap: 5 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontWeight: '800', flexShrink: 1 }}>{dialog.slot.name}</Text>
          <IconButton label="Închide selectorul" icon="close" onPress={close} />
        </View>
        <Button title="Scanează QR" onPress={() => setDialog({ ...dialog, mode: 'scan' })} />
        <Button title="Din stoc" onPress={() => setDialog({ ...dialog, mode: 'stock' })} />
        <Button title="Adaugă piesă nouă" onPress={() => setDialog({ ...dialog, mode: 'edit', newId: identity() })} />
        <Button title="Anulează" onPress={close} />
      </View>
    </View>
  </Modal>;
  if (dialog.mode === 'commercial-qr') return <Modal onRequestClose={close}>
    <QrScannerScreen onClose={close} onCodeScanned={qrCode => {
      if (dialog.onScan) { if (dialog.onScan(qrCode)) close(); return; }
      const currentQr = dialog.part.qrCode;
      if (currentQr && sameQr(currentQr, qrCode)) {
        close();
        return;
      }
      const value = canonicalQr(qrCode);
      if (!value) {
        Alert.alert('Cod QR invalid', 'Folosește formatul KOW-1 – KOW-99999999.');
        return;
      }
      editor.patchCommercial(dialog.part, { qrCode: value });
      close();
    }} />
  </Modal>;
  if (dialog.mode === 'scan') return <Modal onRequestClose={close}>
    <QrScannerScreen onClose={close} onCodeScanned={code => {
      const match = eligible.find(item => qrOf(item) === code) || eligible.find(item => sameQr(qrOf(item), code));
      if (match) select(match);
      else Alert.alert('Piesă indisponibilă', 'QR-ul nu indică o piesă fizică disponibilă pentru această poziție.');
    }} />
  </Modal>;
  if (dialog.mode === 'edit') {
    const slot = dialog.slot;
    const original = dialog.part;
    const opposite = !original && freeOppositeSlot(slot, slots, items);
    const pairControl = opposite ? <FormCheckbox checked={!!dialog.copyOpposite}
      label={`Copiază detaliile la ${opposite.name}`}
      onPress={() => setDialog(current => ({ ...current, copyOpposite: !current.copyOpposite }))} /> : null;
    const hayon = parent.subcategory === 'portbagaj';
    const seed = slot.subcategory ? { category: slot.category || 'caroserie', subcategory: { id: slot.subcategory, name: slot.name }, engineRole: slot.engineRole, engineLeaf: !!slot.sharedLocation || ['piston', 'biela'].includes(slot.engineRole) || slot.id.startsWith('banc-') || ['baie-sus', 'baie-jos'].includes(slot.id) } : { category: 'caroserie' };
    const part = inheritAssemblyValues(original || {
      id: dialog.newId, category: seed.category, subcategory: seed.subcategory?.id, subcategoryName: seed.subcategory?.name,
      partName: slot.name, engineLeaf: seed.engineLeaf, engineRole: seed.engineRole, engineCode: parent.engineCode, km: parent.km, carMake: parent.carMake, carModel: parent.carModel, year: parent.year, position: slot.position,
      ...(seed.category === 'motor' ? {} : { compatibleYears: [...(parent.compatibleYears || [])],
        compatibilities: (parent.compatibilities || []).map(item => ({ ...item })) }),
      ...(hasPaintFields(slot.subcategory, seed.category) ? { colorCode: parent.colorCode, color: parent.color } : {}),
    }, parent);
    if (hayon && !original) {
      part.hayonType = parent.hayonType;
      part.hayonSlot = slot.id;
      part.bodywork = { id: 'portbagaj', flags: { ...parent.bodywork?.flags }, fields: { ...parent.bodywork?.fields }, flagConditions: { ...parent.bodywork?.flagConditions } };
    }
    const childBack = () => back.current ? back.current() : close();
    return <Modal onRequestClose={childBack}>
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <RouteBack.Provider value={register}>
          <PageHeading.Provider value={<AppHeader title={slot.name} onBack={childBack} />}>
          {renderPart(part, seed, close, async (saved, options) => {
            const copyOpposite = opposite && dialog.copyOpposite;
            if (copyOpposite && saved.bodywork?.flags?.['Set complet']) {
              const { ['Set complet']: _setComplete, ...flags } = saved.bodywork.flags;
              saved = { ...saved, position: slot.position, bodywork: { ...saved.bodywork, flags } };
            }
            if (slot.sharedLocation) {
              const { location, locationType, locationDetails, locationCarId, shelf, column, level, ...common } = saved;
              saved = { ...common, engineLeaf: true };
            }
            const previous = plan.find(row => row.id === saved.id || row.part?.id === saved.id || (row.preview?.id || row.unitId) === saved.id);
            const exists = stock.some(row => row.id === saved.id);
            const entry = previous?.unitId ? { ...previous, commercial: undefined, edit: saved, children: options?.assemblyPlan }
              : exists ? { id: saved.id, edit: saved, slot: slot.id, children: options?.assemblyPlan }
              : { part: saved, slot: slot.id, children: options?.assemblyPlan };
            const counterpart = opposite && (copyOpposite || dialog.addOpposite)
              ? pairedComponent(copyOpposite ? saved : part, opposite, bodyworkSchemas[slot.subcategory]?.defects) : null;
            onPlan(current => {
              const next = [...current.filter(row => row !== previous && row.part?.id !== saved.id), entry];
              if (counterpart && parent.category === 'motor') {
                counterpart.engineLeaf = true;
                counterpart.engineCode = saved.engineCode;
                counterpart.km = saved.km;
              }
              if (counterpart && hayon) Object.assign(counterpart, { hayonType: parent.hayonType, hayonSlot: opposite.id });
              if (counterpart && !current.some(row => !row.detach && row.slot === opposite.id)) {
                next.push({ part: counterpart, slot: opposite.id });
              }
              return next;
            });
          }, pairControl)}
          </PageHeading.Provider>
        </RouteBack.Provider>
      </View>
    </Modal>;
  }
  return <Modal onRequestClose={close}>
    <AppHeader title={dialog.mode === 'slot' ? 'Alege poziția' : dialog.mode === 'unit' ? 'Alege unitatea fizică' : 'Piesă din stoc'} onBack={close} />
    <PageScroll header={false} contentContainerStyle={{ padding: 10, gap: 6, backgroundColor: theme.background, flexGrow: 1 }}>
      {dialog.mode === 'slot' ? dialog.candidates.map(slot => <Button key={slot.id} title={slot.name} onPress={() => {
        onPlan([...plan, { ...dialog.candidate, slot: slot.id }]); close();
      }} />) : dialog.mode === 'unit' ? unitsOf(dialog.part).filter(unit => !plan.some(row => row.unitId === unit.id))
        .map(unit => <Button key={unit.id} title={unit.label} onPress={() => select(dialog.part, unit)} />) : <>
        <SmartInput label="Caută în stoc" value={query} onChangeText={setQuery} search />
        {eligible.filter(item => matchesPart(item, query)).map(item =>
          <Button key={item.id} title={[item.partName, item.qrCode].filter(Boolean).join(' · ')} onPress={() => select(item)} />)}
        {!eligible.length && <Text>Nu există piese fizice disponibile pentru asociere.</Text>}
      </>}
    </PageScroll>
  </Modal>;
}
