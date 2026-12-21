import { ImportTripRow } from './trip.model';

export interface ParsedCsv {
  rows: ImportTripRow[];
  /** Line of the file (1 = header) of each row, to point at it when the API rejects one. */
  lines: number[];
  /** Why the file cannot be sent at all; null when it can. */
  problem: string | null;
}

export const CSV_HEADER = 'fecha,conductor,placa,ruta';

const COLUMNS = ['fecha', 'conductor', 'placa', 'ruta'] as const;

/** Splits one CSV line; a field in double quotes may hold the delimiter and `""` for a quote. */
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

/** `YYYY-MM-DD` or `dd/MM/yyyy`; anything else is sent as null so the API reports the row. */
function toIsoDate(text: string): string | null {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (iso) {
    return text;
  }
  const local = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  return local ? `${local[3]}-${local[2].padStart(2, '0')}-${local[1].padStart(2, '0')}` : null;
}

/** Reads the CSV `fecha,conductor,placa,ruta` (comma or semicolon); blank lines are skipped. */
export function parseAssignmentsCsv(text: string): ParsedCsv {
  const fileLines = text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
  const headerIndex = fileLines.findIndex((line) => line.trim() !== '');
  if (headerIndex === -1) {
    return { rows: [], lines: [], problem: 'El archivo está vacío.' };
  }

  const delimiter = fileLines[headerIndex].includes(',') ? ',' : ';';
  const header = splitLine(fileLines[headerIndex], delimiter).map((h) => h.toLowerCase());
  const positions = COLUMNS.map((column) => header.indexOf(column));
  if (positions.some((position) => position === -1)) {
    return {
      rows: [],
      lines: [],
      problem: `El encabezado debe ser «${CSV_HEADER}».`,
    };
  }

  const rows: ImportTripRow[] = [];
  const lines: number[] = [];
  fileLines.slice(headerIndex + 1).forEach((line, offset) => {
    if (line.trim() === '') {
      return;
    }
    const fields = splitLine(line, delimiter);
    rows.push({
      date: toIsoDate(fields[positions[0]] ?? ''),
      driver: fields[positions[1]] ?? '',
      plate: fields[positions[2]] ?? '',
      route: fields[positions[3]] ?? '',
    });
    lines.push(headerIndex + offset + 2);
  });
  return {
    rows,
    lines,
    problem: rows.length === 0 ? 'El archivo no tiene asignaciones.' : null,
  };
}
