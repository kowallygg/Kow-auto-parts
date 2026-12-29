import { split, group, distribution, timingCover } from './shared.js';

export default { id: 'chiulasa',
    attributes: ['Motor V', 'Conține bujii incandescente'],
    groups: [group('Chiulasă și anexe', [
      ...split('Chiulasă|Ax cu came admisie|Ax cu came evacuare|Semichiulasă cu axe|Capace lagăre axe|Supape admisie|Supape evacuare|Arcuri supape|Tacheți|Culbutori|Ax culbutori|Pinioane axe cu came'),
      ...distribution.filter(name => !['Ansamblu distribuție', 'Capace distribuție'].includes(name)), timingCover, 'Suport injectoare',
    ])], extras: true,
  };
