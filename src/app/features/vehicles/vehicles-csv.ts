import { parseCsvNumber, readCsv } from '../../shared/csv/csv';
import { ImportVehicleRow } from './vehicle.model';

export interface ParsedVehiclesCsv {
  rows: ImportVehicleRow[];
  /** Line of the file (1 = header) of each row. */
  lines: number[];
  problem: string | null;
}

export const VEHICLES_CSV_HEADER =
  'placa,marca,modelo,año,combustible,tanque,rendimiento,km_por_dia';
export const VEHICLES_CSV_TEMPLATE = `${VEHICLES_CSV_HEADER}\nABC-123,Nissan,Versa,2024,Magna,41,15.2,120\n`;

const REQUIRED = ['placa', 'marca', 'modelo', 'ano'] as const;

/** Reads the vehicles CSV; the last four columns are optional (the catalog values apply without them). */
export function parseVehiclesCsv(text: string): ParsedVehiclesCsv {
  const table = readCsv(text);
  if (table === null) {
    return { rows: [], lines: [], problem: 'El archivo está vacío.' };
  }

  const at = (name: string): number => table.header.indexOf(name);
  if (REQUIRED.some((column) => at(column) === -1)) {
    return {
      rows: [],
      lines: [],
      problem: `El encabezado debe tener al menos «placa,marca,modelo,año». Completo: «${VEHICLES_CSV_HEADER}».`,
    };
  }

  const cell = (fields: string[], name: string): string => fields[at(name)] ?? '';
  const number = (fields: string[], name: string): number | null =>
    at(name) === -1 ? null : parseCsvNumber(fields[at(name)], table.delimiter);

  const rows = table.records.map(({ fields }) => ({
    plate: cell(fields, 'placa'),
    brand: cell(fields, 'marca'),
    model: cell(fields, 'modelo'),
    year: number(fields, 'ano'),
    fuelType: cell(fields, 'combustible') || null,
    tankLiters: number(fields, 'tanque'),
    kmPerLiter: number(fields, 'rendimiento'),
    kmPerDay: number(fields, 'km_por_dia'),
  }));
  return {
    rows,
    lines: table.records.map((record) => record.line),
    problem: rows.length === 0 ? 'El archivo no tiene vehículos.' : null,
  };
}
