export interface CsvRecord {
  /** Line of the file (1 = the first one), to point at it when a row is rejected. */
  line: number;
  fields: string[];
}

export interface CsvTable {
  /** Header cells, lower case and without accents. */
  header: string[];
  delimiter: ',' | ';';
  records: CsvRecord[];
}

/** Splits one line; a field in double quotes may hold the delimiter and `""` for a quote. */
function splitLine(line: string, delimiter: string): string[] {
  const fields: string[] = [];
  let current = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        current += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      fields.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  fields.push(current.trim());
  return fields;
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Reads a CSV with a header (comma or semicolon, BOM and blank lines tolerated). Returns null for an empty file.
 * It only splits text: what each column means is up to the feature.
 */
export function readCsv(text: string): CsvTable | null {
  const lines = text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
  const headerIndex = lines.findIndex((line) => line.trim() !== '');
  if (headerIndex === -1) {
    return null;
  }

  const delimiter = lines[headerIndex].includes(',') ? ',' : ';';
  const records: CsvRecord[] = [];
  lines.slice(headerIndex + 1).forEach((line, offset) => {
    if (line.trim() !== '') {
      records.push({ line: headerIndex + offset + 2, fields: splitLine(line, delimiter) });
    }
  });
  return {
    header: splitLine(lines[headerIndex], delimiter).map(normalize),
    delimiter,
    records,
  };
}

/** A number written with `.` or, in a `;` file, with `,` as decimal mark; null when it is not a number. */
export function parseCsvNumber(text: string | undefined, delimiter: ',' | ';'): number | null {
  const value = (text ?? '').trim();
  if (value === '') {
    return null;
  }
  const number = Number(delimiter === ';' ? value.replace(',', '.') : value);
  return Number.isFinite(number) ? number : null;
}

/** Saves a CSV built in the browser; the BOM lets Excel read the accents. */
export function downloadCsv(fileName: string, content: string): void {
  const url = URL.createObjectURL(
    new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
