export const split = value => value.split('|');
export const group = (title, items) => ({ title, items });
export const distribution = split('Ansamblu distribuție|Capace distribuție|Întinzător distribuție|Ansamblu VANOS|Variatoare axe cu came VANOS/VVT|Electrovalve VANOS/VVT|Motor Valvetronic|Ax excentric Valvetronic|Actuatoare Audi Valvelift');
export const oilPump = name => ({ name, flags: ['Conține sorb'] });
export const timingCover = { name: 'Capace distribuție', fields: [{ key: 'position', label: 'Poziție' }] };
export const content = ['Conține capac culbutori', 'Conține baie ulei'];
export const turboModes = ['Single Turbo', 'BiTurbo', 'TriTurbo', 'QuadTurbo'];
