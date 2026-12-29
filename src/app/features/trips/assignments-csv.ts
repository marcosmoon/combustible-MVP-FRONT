import { readCsv } from '../../shared/csv/csv';
import { ImportTripRow } from './trip.model';

export interface ParsedCsv {
  rows: ImportTripRow[];
  /** Line of the file (1 = header) of each row, to point at it when the API rejects one. */
  lines: number[];
  /** Why the file cannot be sent at all; null when it can. */
  problem: string | null;
}

export const CSV_HEADER = 'fecha,conductor,placa,ruta';

export const CSV_TEMPLATE = `${CSV_HEADER}
2026-10-31,Luis Ortega,UFR-482-A,Norte – Autopista
`;

const COLUMNS = ['fecha', 'conductor', 'placa', 'ruta'] as const;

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
  const table = readCsv(text);
  if (table === null) {
    return { rows: [], lines: [], problem: 'El archivo está vacío.' };
  }

  const positions = COLUMNS.map((column) => table.header.indexOf(column));
  if (positions.some((position) => position === -1)) {
    return { rows: [], lines: [], problem: `El encabezado debe ser «${CSV_HEADER}».` };
  }

  const rows = table.records.map(({ fields }) => ({
    date: toIsoDate(fields[positions[0]] ?? ''),
    driver: fields[positions[1]] ?? '',
    plate: fields[positions[2]] ?? '',
    route: fields[positions[3]] ?? '',
  }));
  return {
    rows,
    lines: table.records.map((record) => record.line),
    problem: rows.length === 0 ? 'El archivo no tiene asignaciones.' : null,
  };
}
