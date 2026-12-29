import { hasQr, sameQr } from './qr.js';
import { compatibilityPositions, doorPosition } from './positionCompatibility.js';
import { availableSlots, findComponent, flattenComponents, removeComponent } from './componentTree.js';
import { EMPTY, isAssembly, legacyAssemblyType, manualAssemblyStatus, markAccessoriesRemoved, unitAssemblyStatus } from './assembly.js';
import { bodyworkEquipment, editableBodywork, isEquipmentActive } from './bodywork.js';
import { groupQuantity, isPdc } from './pdc.js';

export const fold = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
export const normalizeQr = value => String(value ?? '');
export const validQr = value => normalizeQr(value).trim().length > 0;
export const identity = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
export const codesOf = value => (Array.isArray(value) ? value : String(value ?? '').split(',')).map(value => String(value).trim()).filter(Boolean);

export function componentsOf(part) {
  if (part.bodywork) return bodyworkEquipment(part.bodywork);
  const data = part.baraFata;
  if (Array.isArray(part.components)) return part.components;
  if (!data) return [];
  if (Array.isArray(data.components)) return data.components;
  const components = [];
  const add = (id, name, item, group = name) => {
    components.push({ ...item, id, group, name, details: item.details || item.value || '', codes: codesOf(item.codes || item.code), photos: item.photos || [] });
  };
  if (data.sensorsEnabled || codesOf(data.sensorCodes).length) {
    const codes = codesOf(data.sensorCodes);
    const count = Math.max(1, Number(data.sensorCount) || 0, codes.length);
    for (let i = 0; i < count; i++) {
      add(`pdc-${i}`, 'Senzori parcare PDC', { codes: codes.slice(i, i + 1) });
    }
  }
  for (const [field, group] of [['washers', 'Spălătoare faruri'], ['fogLights', 'Proiectoare ceață']]) {
    for (const [side, position] of [['left', 'Stânga'], ['right', 'Dreapta']]) {
      const item = data[field]?.[side];
      if (item && (item.enabled || item.code || item.codes?.length || item.photos?.length)) add(`${field}-${side}`, group, { ...item, position }, group);
    }
  }
  (data.grilles || []).forEach((item, index) => {
    if (!item) return;
    if (typeof item === 'string') { add(`grille-${index}`, item, {}); return; }
    if (item.name || codesOf(item.codes).length || item.photos?.length || data.grillesEnabled) add(`grille-${index}`, item.name || `Grila nr. ${index + 1}`, item);
  });
  (data.extraFeatures || []).forEach((item, index) => {
    if (!item) return;
    if (typeof item === 'string') { add(`extra-${index}`, item, {}); return; }
    if (item.name || item.value || codesOf(item.codes).length || item.photos?.length) add(`extra-${index}`, item.name || `Dotare nr. ${index + 1}`, item);
  });
  return components;
}

export const componentLabel = item => item.position && !fold(item.name).endsWith(fold(item.position))
  ? `${item.name} · ${item.position}` : item.name;
export const availableComponents = part => flattenComponents(Array.isArray(part.units) ? unitsOf(part).flatMap(unit => unit.components)
  : manualAssemblyStatus(part) === EMPTY ? [] : componentsOf(part));
export const allPartPhotos = part => [...new Set([...(part.photos || []), ...availableComponents(part).flatMap(item => item.photos || [])])];
export const qrOf = item => normalizeQr(item.qrCode || item.partId || item.id);

export function migrate(state) {
  const usedQr = [...new Set([...state.usedQr.map(normalizeQr), ...state.stock.map(qrOf), ...state.sales.map(qrOf)].filter(validQr))];
  const legacyQr = state.legacyQr || usedQr.filter(value => value === value.trim().toUpperCase());
  const stock = state.stock.map(part => part.baraFata && !part.baraFata.components
    ? { ...part, baraFata: { ...part.baraFata, schemaVersion: 1, components: componentsOf(part) } }
    : part);
  return { ...state, version: 1, stock, usedQr, legacyQr, drafts: state.drafts || [], archivedSales: state.archivedSales || [], archivedParts: state.archivedParts || [], trash: state.trash || [] };
}

export const matchesLegacyQr = (legacy, qr) => hasQr(legacy, qr.trim().toUpperCase());

export function inventoryQrTaken(state, code) {
  const hasRecord = part => sameQr(part?.qrCode, code) || sameQr(part?.reservedQr, code);
  return hasQr(state.usedQr || [], code) || matchesLegacyQr(state.legacyQr || [], code) ||
    state.stock.some(item => hasRecord(item) || !item.assemblyParentId && sameQr(qrOf(item), code)) || (state.drafts || []).some(hasRecord) ||
    ['trash', 'archivedParts', 'returnedDefects'].some(key => (state[key] || []).some(entry => hasRecord(entry.part))) ||
    ['sales', 'archivedSales', 'returnAudit'].some(key => (state[key] || []).some(entry =>
      hasRecord(entry) || hasRecord(entry.originalPart) || sameQr(entry.returnQr, code) || entry.assemblyItems?.some(hasRecord)));
}

export function putPart(state, part, { editId, draftId } = {}) {
  const qr = normalizeQr(part.qrCode);
  const old = state.stock.find(item => item.id === editId);
  if (editId && !old) throw new Error('Piesa nu mai există.');
  if (draftId && !state.drafts.some(item => item.id === draftId)) throw new Error('Ciorna a fost deja publicată.');
  if ((!validQr(qr) && !old?.assemblyParentId) || (validQr(qr) && qrOf(old || {}) !== qr && state.drafts.find(item => item.id === draftId)?.reservedQr !== qr && inventoryQrTaken(state, qr))) throw new Error('Cod QR invalid sau deja utilizat.');
  const draft = state.drafts.find(item => item.id === draftId);
  const { assemblyDraft, reservedQr, ...data } = part;
  const saved = { ...data, id: editId || (draft?.assemblyDraft ? draft.id : part.id), qrCode: qr };
  if (old && Number(old.quantity ?? 1) !== Number(saved.quantity)) throw new Error('Cantitatea unei piese existente se modifică prin vânzare.');
  return {
    ...state,
    stock: old ? state.stock.map(item => item.id === editId ? saved : item) : [saved, ...state.stock],
    usedQr: validQr(qr) ? [...new Set([...state.usedQr, qr])] : state.usedQr,
    drafts: state.drafts.filter(item => item.id !== draftId),
    lastPart: { ...saved, photos: [], qrCode: '', id: '' },
  };
}

export function individualHandleParts(part, handles, qrByPosition) {
  return handles.map((handle, index) => {
    const position = doorPosition(handle.slot);
    const qrCode = qrByPosition[position];
    return { ...part, id: index === 0 ? part.id : qrCode, qrCode,
      partName: part.individualHandleSlot ? part.partName : `${part.partName} – ${position}`,
      ...(index > 0 ? { assemblyCost: undefined } : {}),
      individualHandleSlot: position, discriminator: 'individual-position', quantity: 1, position,
      positionCompatibility: compatibilityPositions(position, handle.positionCompatibility),
      accessoryAttributes: handle.flags || {},
      oemCodes: codesOf(handle.codes), oemCode: codesOf(handle.codes).join(', '),
      producerCodes: codesOf(handle.producerCodes), producerCode: codesOf(handle.producerCodes).join(', '),
      photos: [...new Set([...(handle.photos || []), ...(part.photos || [])])],
      bodywork: { ...part.bodywork, components: handle.components || [], activeSlots: undefined },
      units: part.individualHandleSlot ? part.units?.map(unit => ({ ...unit, components: handle.components || [] })) : undefined,
    };
  });
}

// The inventory store writes once after every QR has passed the same validation as an ordinary listing.
export function putHandleParts(state, parts, options) {
  if (!parts.length || new Set(parts.map(part => part.qrCode)).size !== parts.length ||
      new Set(parts.map(part => part.position)).size !== parts.length) throw new Error('Fiecare mâner are nevoie de o poziție și un QR distinct.');
  return parts.reduce((current, part, index) => putPart(current, part, index === 0 ? options : {}), state);
}

export function unitsOf(part) {
  if (Array.isArray(part.units)) return part.units.filter(unit => unit && typeof unit === 'object').map(unit => {
    const components = Array.isArray(unit.components) ? unit.components.filter(Boolean) : [];
    return { ...unit, components: unitAssemblyStatus(part, unit) === EMPTY ? []
      : part.bodywork ? components.filter(item => isEquipmentActive(item, part.bodywork)) : components };
  });
  return Array.from({ length: Number(part.quantity ?? 1) || 0 }, (_, index) => ({
    id: `${part.id}/${index + 1}`,
    label: `Unitatea ${index + 1}`,
    components: manualAssemblyStatus(part) === EMPTY ? [] : componentsOf(part),
  }));
}

function componentPart(part, component, unitId) {
  return {
    ...part, qrCode: '', parentQr: qrOf(part), parentUnitId: unitId,
    ...(component.slot ? { id: component.id } : {}),
    physicalId: component.physicalId || `${unitId}/${component.id}`,
    partName: component.slot ? `${part.partName} – ${component.slot}` : componentLabel(component),
    subcategory: component.slot ? part.subcategory : component.group || component.id,
    subcategoryName: component.slot ? part.subcategoryName : component.group || component.name,
    baraFata: null, bodywork: null, units: undefined, components: component.components || [],
    assemblyParentId: undefined, assemblySlot: undefined, ensemble: undefined,
    discriminator: component.slot ? 'individual-position' : undefined, individualHandleSlot: undefined,
    accessoryAttributes: component.attributes || component.flags ? { ...component.attributes, ...component.flags } : undefined,
    speakerModel: component.speakerModel,
    oemCode: (component.codes || []).join(', '), oemCodes: component.codes || [], producerCode: (component.producerCodes || []).join(', '), producerCodes: component.producerCodes || [],
    photos: component.photos || [], type: undefined,
    assemblyStatus: undefined,
    quantity: isPdc(component) ? groupQuantity(component) : component.quantity || 1,
    price: '', position: component.position || '',
    positionCompatibility: component.positionCompatibility,
    compatibility: part.compatibility || (part.bodywork?.years ? { years: part.bodywork.years } : undefined) ||
      (part.baraFata ? { from: part.baraFata.compatibleFrom, to: part.baraFata.compatibleTo,
        ...(Array.isArray(part.baraFata.compatibleYears) ? { years: part.baraFata.compatibleYears } : {}) } : undefined),
    ...(part.bodywork?.compatibilities ? { compatibilities: part.bodywork.compatibilities } : {}),
    observations: [part.observations, component.details].filter(Boolean).join('\n'),
  };
}

export function positionedPartSide(subcategory, components) {
  const slots = availableSlots(components);
  return subcategory === 'stopuri' ? ['Stânga', 'Dreapta'].filter(side => slots.some(slot => fold(slot).includes(fold(side)))) : slots;
}

export function projectedAccessories(part) {
  if (!part.assemblyParentId && !['stopuri', 'maner', 'ornament', 'bandou'].includes(part.subcategory)) return [];
  return unitsOf(part).flatMap(unit => flattenComponents(unit.components).map(component => {
    const row = componentPart(part, component, unit.id);
    return { ...row, id: row.physicalId, assemblyParentId: part.id, assemblySlot: component.slot || component.name,
      componentSource: { partId: part.id, unitId: unit.id, componentId: component.id },
      category: part.category, subcategory: part.subcategory, subcategoryName: part.subcategoryName,
    };
  }));
}

export function positionedDescription(part) {
  if (!['stopuri', 'maner', 'ornament', 'bandou'].includes(part.subcategory)) return '';
  const slots = [...new Set(availableComponents(part).filter(item => item.slot).map(item => item.slot))];
  const type = part.bodywork?.fields?.Montaj || part.bodywork?.fields?.['Tip ornament'] || part.bodywork?.fields?.['Tip bandou'];
  return [type, slots.join(', ') || (part.discriminator ? part.position : '')].filter(Boolean).join(' · ');
}

export function sellPart(state, request) {
  if ([...state.sales, ...(state.archivedSales || []), ...(state.returnAudit || [])].some(sale => sale.id === request.id && sale.partId === request.partId)) return state;
  if ([...state.sales, ...(state.archivedSales || []), ...(state.returnAudit || [])].some(sale => sale.id === request.id)) throw new Error('Identificator de vânzare duplicat.');
  const part = state.stock.find(item => item.id === request.partId);
  if (!part) throw new Error('Piesa nu mai există în stoc.');
  const units = unitsOf(part);
  const unordered = !request.units;
  const picks = request.units || units.slice(0, request.quantity).map(unit => ({ id: unit.id, mode: 'complete' }));
  if (!request.id) throw new Error('Identificator de vânzare lipsă.');
  const price = Number(request.unitPrice);
  if (!Number.isFinite(price) || price < 0 || !Number.isInteger(request.quantity) || request.quantity < 1 ||
      picks.length !== request.quantity || new Set(picks.map(unit => unit.id)).size !== picks.length ||
      (unordered && request.quantity > units.length)) throw new Error('Verifică unitățile, cantitatea și prețul.');
  const accessoryOnly = picks.some(pick => pick.mode === 'accessory');
  if (accessoryOnly && (!isAssembly(part) || picks.length !== 1 || picks[0].components?.length !== 1)) {
    throw new Error('Selectează un singur accesoriu de pe o unitate.');
  }
  const physicalUnits = part.units || units.map(unit => part.bodywork
    ? { ...unit, components: part.bodywork.components || unit.components } : unit);
  const drafts = [];
  const soldUnits = picks.map(pick => {
    const unit = units.find(unit => unit.id === pick.id);
    if (!unit) throw new Error('O unitate selectată nu mai este în stoc.');
    if (!['complete', 'bare', 'partial', 'accessory'].includes(pick.mode)) throw new Error('Mod de vânzare invalid.');
    if (['partial', 'accessory'].includes(pick.mode) && (!pick.components?.length || pick.components.some(id => !(pick.mode === 'accessory' ? findComponent(unit.components, id) : unit.components.some(item => item.id === id))))) {
      throw new Error('Verifică accesoriile selectate.');
    }
    const kept = pick.mode === 'complete' ? unit.components : pick.mode === 'bare' ? []
      : unit.components.filter(item => pick.components?.includes(item.id));
    if (accessoryOnly) return { ...unit, components: [findComponent(unit.components, pick.components[0]).item] };
    for (const component of unit.components.filter(item => !kept.includes(item))) {
      const id = `${request.id}/${drafts.length + 1}`;
      drafts.push({ ...componentPart(part, component, unit.id), id, saleId: request.id });
    }
    const physical = physicalUnits.find(row => row.id === unit.id) || unit;
    if (pick.mode === 'complete') return physical;
    const removed = unit.components.filter(item => !kept.includes(item));
    return isAssembly(part) ? markAccessoriesRemoved(physical, removed,
      physical.components.filter(item => !removed.some(row => row.id === item.id))) : { ...unit, components: kept };
  });
  const soldVisible = accessoryOnly ? soldUnits : soldUnits.map((unit, index) => {
    const visible = units.find(row => row.id === unit.id).components;
    const kept = picks[index].mode === 'complete' ? visible : visible.filter(item => picks[index].components?.includes(item.id) && picks[index].mode !== 'bare');
    return { ...unit, components: kept };
  });
  const accessory = accessoryOnly ? soldUnits[0].components[0] : null;
  const sourceUnitId = accessoryOnly ? soldUnits[0].id : null;
  const remaining = accessoryOnly ? physicalUnits.map(unit => unit.id === sourceUnitId
    ? markAccessoriesRemoved(unit, [accessory], removeComponent(unit.components, accessory.id)) : unit)
    : physicalUnits.filter(unit => !picks.some(pick => pick.id === unit.id));
  const currency = part.currency || String(part.price || '').match(/\b(RON|EUR|GBP)\b/)?.[0] || 'RON';
  const exchangeRate = currency === 'RON' ? 1 : Number(request.exchangeRate);
  if (!Number.isFinite(exchangeRate) || exchangeRate <= 0) throw new Error('Curs valutar invalid.');
  const total = Math.round(price * soldUnits.length * 100) / 100;
  const sale = {
    ...request,
    ...(accessoryOnly ? {
      accessorySource: { unitId: sourceUnitId, component: accessory,
        componentParentId: findComponent(units.find(unit => unit.id === sourceUnitId).components, accessory.id).parent },
      partName: accessory.slot ? `${part.partName} – ${accessory.slot}` : componentLabel(accessory),
      originalPart: { ...componentPart(part, accessory, sourceUnitId), qrCode: qrOf(part), quantity: 1 },
    } : { originalPart: { ...part, units: physicalUnits.filter(unit => picks.some(pick => pick.id === unit.id)), quantity: soldUnits.length } }),
    units: accessoryOnly ? undefined : soldVisible,
    ...(!accessoryOnly && soldUnits.some((unit, index) => unit.components.length !== soldVisible[index].components.length)
      ? { physicalUnits: soldUnits } : {}),
    quantity: soldUnits.length, total, totalRon: Math.round(total * exchangeRate * 100) / 100, exchangeRate,
    originalUnitPrice: accessoryOnly ? undefined : Number(String(part.price || '0').match(/\d+(?:[.,]\d+)?/)?.[0]?.replace(',', '.') || 0),
    unitPrice: price, currency, qrCode: qrOf(part), lotId: part.lotId || state.donorCars?.find(car => car.id === part.donorCarId)?.lotId || null, donorCarId: part.donorCarId || null,
    date: request.date || new Date().toISOString(),
  };
  return {
    ...state, stock: state.stock.map(item => item.id === part.id ? { ...item, units: remaining, quantity: remaining.length,
      ...(part.bodywork?.activeSlots ? { position: positionedPartSide(part.subcategory,
        remaining.flatMap(unit => unit.components.filter(component => isEquipmentActive(component, part.bodywork)))) } : {}),
    } : item),
    sales: [sale, ...state.sales], drafts: [...drafts, ...state.drafts], usedQr: [...new Set([...state.usedQr, sale.qrCode])],
  };
}

export function asNewStock(part, clearDefect = true) {
  const { returns, parentQr, parentUnitId, returnedAt, returnReason, returnDestination, units, ...data } = part;
  const unit = units?.[0];
  const assemblyStatus = unitAssemblyStatus(part, unit);
  const equipment = part.bodywork ? { bodywork: {
    ...editableBodywork(part), ...(assemblyStatus ? { state: assemblyStatus } : {}),
  } } : part.baraFata ? { baraFata: {
    ...part.baraFata, type: legacyAssemblyType(assemblyStatus),
    ...(unit ? { components: unit.components, pdcTotal: unit.pdcTotal ?? part.baraFata.pdcTotal } : {}),
  } } : unit ? { components: unit.components } : {};
  return { ...data, ...equipment, assemblyStatus, id: '', qrCode: '', condition: clearDefect ? 'Stare bună' : part.condition, defectDetails: clearDefect ? '' : part.defectDetails, dateAdded: '' };
}

export function stockSummary(parts) {
  const values = {};
  let quantity = 0;
  for (const part of parts) {
    if (part.assemblyParentId) continue;
    const units = Number(part.quantity ?? 1);
    const raw = String(part.price || '');
    const currency = part.currency || raw.match(/\b(RON|EUR|GBP)\b/)?.[0] || 'RON';
    let amount = raw.match(/\d[\d.,\s]*/)?.[0].replace(/\s/g, '') || '0';
    if (amount.includes(',')) amount = amount.replace(/\./g, '').replace(',', '.');
    values[currency] = (values[currency] || 0) + (Number(amount) || 0) * units;
    quantity += units;
  }
  return { values, quantity };
}
