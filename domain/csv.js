export function csvCell(value) {
  let text = typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value ?? '');
  if (typeof value !== 'number' && /^[\s]*[=+\-@\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function inventoryCsv(rows, columns) {
  return '\uFEFF' + [columns.map(([key, title]) => title || key), ...rows.map(row => columns.map(([key]) => row[key]))]
    .map(values => values.map(csvCell).join(',')).join('\r\n');
}

export function parseCsv(text) {
  const values = [];
  let row = [];
  let cell = '';
  let quoted = false;
  let closed = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (!i && char === '\uFEFF') continue;
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') { quoted = false; closed = true; }
      else cell += char;
      continue;
    }
    if (char === ',' || char === '\n' || char === '\r') {
      row.push(cell);
      cell = '';
      closed = false;
      if (char === ',') continue;
      if (char === '\r' && text[i + 1] === '\n') i++;
      if (row.some(Boolean)) values.push(row);
      row = [];
    } else if (char === '"' && !cell && !closed) quoted = true;
    else if (closed || char === '"') throw new Error('Sintaxă CSV invalidă.');
    else cell += char;
  }
  if (quoted) throw new Error('Câmp CSV fără ghilimele de închidere.');
  if (row.length || cell) values.push([...row, cell]);
  if (!values.length) throw new Error('Fișierul CSV este gol.');
  return values;
}
