const list = text => text.split('; ');
const finishes = ['Facelift', 'Non-Facelift'];
const standard = [...finishes, 'Deschidere electrică', 'Soft Close', 'Cameră marșarier', 'Eleron integrat'];
const glass = ['Lunetă încălzită', 'Lunetă fumurie', 'Ștergător lunetă'];
const sedan = list('Broască portbagaj; Buton deschidere portbagaj; Modul iluminare număr; Cameră marșarier; Motor Soft Close; Amortizoare portbagaj; Balamale portbagaj; Instalație electrică; Capitonaj interior portbagaj; Ornament exterior portbagaj; Eleron; Stopuri montate pe portbagaj; Butuc cheie');
const hatch = list('Broască portbagaj; Buton deschidere portbagaj; Modul iluminare număr; Cameră marșarier; Motor Soft Close; Amortizoare hayon; Amortizoare electrice hayon; Balamale hayon; Instalație electrică; Capitonaj interior hayon; Ornament exterior hayon; Eleron; Stopuri montate pe hayon; Butuc cheie');
const rearWindow = list('Lunetă; Motor ștergător lunetă; Braț ștergător lunetă; Lampă frână centrală; Modul antenă lunetă');
const doorGlass = { field: 'Geamuri', value: 'Cu geamuri' };
const windowAccessories = list('Geam ușă; Motor ștergător geam; Braț ștergător geam; Modul antenă geam');
const doorAccessories = list('Broască ușă; Mâner exterior; Mâner interior; Butuc cheie; Balamale ușă; Limitator deschidere ușă; Instalație electrică; Capitonaj interior ușă; Ornament exterior ușă; Modul iluminare număr; Cameră marșarier; Geam ușă; Motor ștergător geam; Braț ștergător geam; Lampă frână centrală; Stopuri montate pe ușă; Modul antenă geam');
const doorAttributes = [...finishes, ...list('Geam încălzit; Geam fumuriu; Ștergător geam').map(name => ({ name, when: doorGlass })),
  ...list('Cameră marșarier; Deschidere la 180°; Deschidere la 270°')];

const slot = (id, name, items, position) => ({ id, name, items, position, subcategory: 'portbagaj' });

export const hayonTypes = {
  sedan: { name: 'Portbagaj Sedan', attributes: standard, items: sedan },
  fixa: { name: 'Hayon cu lunetă fixă', attributes: [...standard, ...glass], items: [...hatch, ...rearWindow] },
  independenta: { name: 'Hayon cu lunetă independentă', attributes: [...standard, ...glass], slots: [
    slot('hayon', 'Hayon', hatch.map(name => name === 'Instalație electrică' ? 'Instalație electrică hayon' : name)),
    slot('luneta', 'Lunetă independentă', list('Broască lunetă; Buton deschidere lunetă; Balamale lunetă; Amortizoare lunetă; Motor ștergător lunetă; Braț ștergător lunetă; Lampă frână centrală; Modul antenă lunetă; Instalație electrică lunetă')),
  ] },
  divizat: { name: 'Hayon divizat orizontal', attributes: [...finishes, 'Deschidere electrică hayon superior', 'Deschidere electrică hayon inferior', ...standard.slice(3), ...glass], slots: [
    slot('superior', 'Hayon superior', [...list('Broască hayon superior; Buton deschidere hayon; Cameră marșarier; Motor Soft Close; Amortizoare hayon; Amortizoare electrice hayon; Balamale hayon superior; Instalație electrică; Capitonaj interior; Ornament exterior; Eleron; Stopuri montate pe hayon; Butuc cheie'), ...rearWindow], 'Sus'),
    slot('inferior', 'Hayon inferior', list('Broască hayon inferior; Buton deschidere hayon inferior; Motor Soft Close inferior; Amortizoare hayon inferior; Balamale hayon inferior; Cabluri / limitatoare deschidere; Instalație electrică hayon inferior; Capitonaj interior hayon inferior; Ornament exterior hayon inferior; Stopuri montate pe hayon inferior'), 'Jos'),
  ] },
  fara: { name: 'Hayon fără lunetă', attributes: standard, items: hatch.map(name => ({ 'Broască portbagaj': 'Broască hayon', 'Buton deschidere portbagaj': 'Buton deschidere hayon' })[name] || name).concat('Lampă frână centrală', 'Mâner interior hayon') },
  laterale: { name: 'Uși spate laterale', attributes: doorAttributes, slots: [
    slot('usa_stanga', 'Ușă spate stânga', doorAccessories, 'Stânga'),
    slot('usa_dreapta', 'Ușă spate dreapta', doorAccessories, 'Dreapta'),
  ] },
};

export function hayonSchema(type, slotId) {
  const definition = hayonTypes[type];
  if (!definition) return undefined;
  const items = slotId ? definition.slots?.find(entry => entry.id === slotId)?.items : definition.items;
  const names = items || [];
  const conditional = type === 'laterale' && slotId;
  return { id: 'portbagaj', catalogScope: [type, slotId].filter(Boolean).join('/'), attributes: !slotId || type === 'laterale' ? definition.attributes : undefined,
    ...(type === 'laterale' ? { fields: [{ name: 'Geamuri', options: ['Cu geamuri', 'Fără geamuri'] }] } : {}),
    noStatus: !items, extras: !!items,
    ...(items ? { groups: [{ title: 'Accesorii', items: names.map(name => conditional && windowAccessories.includes(name)
      ? { name, when: doorGlass } : name) }] } : {}),
  };
}
