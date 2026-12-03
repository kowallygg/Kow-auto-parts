const normalizeText = value => {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
};

// Transformă numele câmpurilor în etichete lizibile.
const getCodeLabel = path => {
  const labels = {
    baraFata: 'Bară față', qrCode: 'Cod piesă', producerCodes: 'Coduri producător',
    oemCode: 'Cod OEM',
    oemCodes: 'Coduri OEM',
    producerCode: 'Cod producător',
    manufacturerCode: 'Cod producător',
    manufacturerCodes: 'Coduri producător',
    sensorCodes: 'Coduri senzori',
    sensorCode: 'Cod senzor',
    grilleCodes: 'Coduri grile',
    codes: 'Coduri componente',
    code: 'Cod componentă',
    colorCode: 'Cod culoare',
    left: 'Stânga',
    right: 'Dreapta',
    washers: 'Spălătoare faruri',
    fogLights: 'Proiectoare',
    grilles: 'Grile',
    sensors: 'Senzori',
    extraFeatures: 'Dotări suplimentare',
  };

  const parts = path
    .replace(/\[(\d+)\]/g, (_, n) => `.${Number(n) + 1}`)
    .split('.')
    .filter(Boolean);

  return parts
    .map(part => labels[part] || (/^\d+$/.test(part) ? `nr. ${part}` : 'Detalii componentă'))
    .join(' → ');
};

// Verifică dacă un câmp reprezintă un cod.
const isCodeField = key => {
  const normalized = normalizeText(key).replace(/[^a-z0-9]/g, '');

  return (
    normalized === 'code' ||
    normalized.includes('oem') ||
    normalized.includes('producercode') ||
    normalized.includes('manufacturercode') ||
    normalized.includes('sensorcode') ||
    normalized.includes('grillecode') ||
    normalized.includes('partcode') ||
    normalized.includes('componentcode') ||
    normalized.includes('cod')
  );
};

// Caută recursiv codurile din toate obiectele și subcategoriile.
const getNestedCodeMatches = part => {
  const matches = [];
  const visited = new Set();

  const walk = (value, path = '', parentIsCode = false) => {
    if (value === null || value === undefined) return;

    if (typeof value === 'string' || typeof value === 'number') {
      if (parentIsCode && String(value).trim()) {
        matches.push({
          value: String(value).trim(),
          label: getCodeLabel(path),
          path,
        });
      }
      return;
    }

    if (typeof value !== 'object') return;
    if (visited.has(value)) return;

    visited.add(value);

    if (Array.isArray(value)) {
      value.forEach((item, index) => {
        walk(item, `${path}[${index}]`, parentIsCode);
      });
      return;
    }

    Object.entries(value).forEach(([key, child]) => {
      const childPath = path ? `${path}.${key}` : key;
      const codeField = isCodeField(key);

      // Câmpurile cu nume explicite de cod sunt preluate.
      // În interiorul unui câmp de cod, sunt acceptate și valorile
      // din obiecte sau liste.
      walk(child, childPath, codeField || parentIsCode);
    });
  };

  walk(part);

  // Elimină doar duplicatele identice din aceeași înregistrare.
  const unique = [];
  const seen = new Set();

  matches.forEach(match => {
    const key = `${normalizeText(match.value)}|${match.path}`;

    if (!seen.has(key)) {
      seen.add(key);
      unique.push(match);
    }
  });

  return unique;
};

const getPartCodeMatches = part => {
  const matches = getNestedCodeMatches(part);

  // Câmpurile principale sunt tratate separat pentru compatibilitate
  // cu înregistrările mai vechi din aplicație.
  const mainFields = [
    ['oemCode', part.oemCode],
    ['producerCode', part.producerCode],
    ['qrCode', part.qrCode],
  ];

  mainFields.forEach(([key, value]) => {
    if (!value) return;

    const normalized = normalizeText(value);

    if (
      !matches.some(
        item =>
          normalizeText(item.value) === normalized &&
          item.path === key
      )
    ) {
      matches.push({
        value: String(value).trim(),
        label: getCodeLabel(key),
        path: key,
      });
    }
  });

  return matches;
};

const getPartSearchText = part => {
  const bumper = part.baraFata || {};

  const values = [
    part.partName,
    part.qrCode,
    part.id,
    part.oemCode,
    part.producerCode,
    part.carMake,
    part.carModel,
    part.engine,
    part.engineCode,
    part.year,
    part.transmissionType,
    part.transmissionCode,
    part.position,
    part.axlePosition,
    part.colorCode,
    part.wheelType,
    part.diameter,
    part.rimWidth,
    part.offset,
    part.pcd,
    part.tireSize,
    part.category,
    part.subcategoryName,
    part.car,
    bumper.carMake,
    bumper.carModel,
    bumper.year,
    bumper.colorCode,
  ];

  const nestedCodes = getPartCodeMatches(part).map(item => item.value);

  return normalizeText(
    [...values, ...nestedCodes].filter(Boolean).join(' ')
  );
};

const getPartSearchMatches = (part, query) => {
  const normalizedQuery = normalizeText(query);

  if (!normalizedQuery) return [];

  return getPartCodeMatches(part).filter(match =>
    normalizeText(match.value).includes(normalizedQuery) || (compactCode(normalizedQuery) && compactCode(match.value).includes(compactCode(normalizedQuery)))
  );
};


const compactCode = value => normalizeText(value).replace(/[\s-]/g, '');
const matchesPart = (part, query) => getPartSearchText(part).includes(normalizeText(query)) || getPartSearchMatches(part, query).length > 0;
const normalizeQr = value => String(value || '').trim().toUpperCase();
const validQr = value => normalizeQr(value).length > 0;
const codeSuggestions = (parts, query) => {
 const q = compactCode(query);
 if (!q) return [];
 return [...new Set(parts.flatMap(p => getPartCodeMatches(p).filter(m => !/qrCode|colorCode|engineCode/i.test(m.path)).map(m => m.value)))].filter(c => compactCode(c).includes(q) && compactCode(c) !== q).slice(0,6);
};
export { normalizeText, getPartSearchMatches, matchesPart, normalizeQr, validQr, codeSuggestions };
