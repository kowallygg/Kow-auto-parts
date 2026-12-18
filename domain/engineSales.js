import { engineRoots } from '../config/engineForms.js';

export function engineSaleOptions(part, components) {
  if (!engineRoots.has(part.subcategory)) return null;
  const direct = components.filter(item => item.assemblyParentId === part.id);
  const base = direct.filter(item => /^motor-(bloc|chiulasa|capac|baie)$/.test(item.assemblySlot));
  const cores = base.filter(item => item.assemblySlot === 'motor-bloc' || item.assemblySlot === 'motor-chiulasa');
  return { direct, baseIds: base.map(item => item.id), coreIds: cores.map(item => item.id), complete: cores.length === 2 };
}

export function assertEngineSale(parent, components, chosen, dismantleRemaining) {
  const options = engineSaleOptions(parent, components);
  if (!options) return;
  if (chosen.includes(parent.id) && !options.complete) throw new Error('Blocul sau chiulasa a fost deja vândută.');
  if (dismantleRemaining && !chosen.some(id => options.coreIds.includes(id))) {
    throw new Error('Poți transfera piesele rămase numai la vânzarea blocului, chiulasei sau motorului gol.');
  }
}
