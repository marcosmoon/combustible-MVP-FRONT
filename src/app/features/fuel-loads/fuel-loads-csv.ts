import { parseCsvNumber, readCsv } from '../../shared/csv/csv';
import { ImportFuelLoadRow } from './fuel-load.model';

export interface FuelLoadsCsvError {
  /** Line of the file (1 = header). */
  line: number;
  message: string;
}

export interface ParsedFuelLoadsCsv {
  /** The rows read, even those with a format error (they are never sent in that case). */
  rows: ImportFuelLoadRow[];
  /** Line of the file (1 = header) of each row, to point at it when the API rejects one. */
  lines: number[];
  /** Format problems of single lines (a bad date, a text where a number goes...). */
  errors: FuelLoadsCsvError[];
  /** Why the file cannot be read at all; null when it can. */
  problem: string | null;
}

/** The API accepts at most this many rows per request. */
export const FUEL_LOADS_MAX_ROWS = 500;

export const FUEL_LOADS_CSV_HEADER =
  'fecha,hora,placa,tarjeta,estacion,litros,importe,precio_litro,odometro,km_ruta,uuid_ticket,monto_ticket';

export const FUEL_LOADS_CSV_TEMPLATE = `${FUEL_LOADS_CSV_HEADER}
2026-12-09,14:30,ABC-123,,PL/12345/EXP/ES/2015,34.5,,25.54,45230,140,,
2026-12-09,16:05,,1234567890123456,Gasolinera Centro,,850.00,24.99,80120,,,
`;

const REQUIRED = ['fecha', 'hora', 'estacion', 'precio_litro', 'odometro'] as const;

/** `YYYY-MM-DD` or `dd/MM/yyyy` to `YYYY-MM-DD`; null when it is not a real calendar date. */
function toIsoDate(text: string): string | null {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  const local = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  const [year, month, day] = iso
    ? [iso[1], iso[2], iso[3]]
    : local
      ? [local[3], local[2], local[1]]
      : [];
  if (!year || !month || !day) {
    return null;
  }
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  const valid =
    date.getUTCFullYear() === Number(year) &&
    date.getUTCMonth() === Number(month) - 1 &&
    date.getUTCDate() === Number(day);
  return valid ? `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}` : null;
}

/** `HH:mm` or `H:mm` to `HH:mm`; null when it is not a time of the day. */
function toTime(text: string): string | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(text);
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) {
    return null;
  }
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

/**
 * Reads the fuel loads CSV (columns by name, in any order; comma or semicolon). It only checks the
 * format of each cell: which of plate/card or liters/amount applies is up to the API.
 */
export function parseFuelLoadsCsv(text: string): ParsedFuelLoadsCsv {
  const table = readCsv(text);
  if (table === null) {
    return { rows: [], lines: [], errors: [], problem: 'El archivo está vacío.' };
  }

  const at = (name: string): number => table.header.indexOf(name);
  const missing = REQUIRED.filter((column) => at(column) === -1);
  if (missing.length > 0) {
    return {
      rows: [],
      lines: [],
      errors: [],
      problem: `Al encabezado le faltan las columnas ${missing.map((c) => `«${c}»`).join(', ')}. Completo: «${FUEL_LOADS_CSV_HEADER}».`,
    };
  }

  const rows: ImportFuelLoadRow[] = [];
  const errors: FuelLoadsCsvError[] = [];
  for (const { line, fields } of table.records) {
    const problems: string[] = [];
    const cell = (name: string): string => (fields[at(name)] ?? '').trim();
    const required = (name: string, label: string): string => {
      const value = cell(name);
      if (value === '') {
        problems.push(`${label} es obligatoria`);
      }
      return value;
    };
    const number = (name: string, label: string): number | null => {
      const value = cell(name);
      const parsed = parseCsvNumber(value, table.delimiter);
      if (value !== '' && parsed === null) {
        problems.push(`${label} no es un número válido`);
      }
      return parsed;
    };

    const dateText = required('fecha', 'La fecha');
    const loadDate = toIsoDate(dateText);
    if (dateText !== '' && loadDate === null) {
      problems.push('La fecha debe ser AAAA-MM-DD o dd/MM/yyyy');
    }
    const timeText = required('hora', 'La hora');
    const loadTime = toTime(timeText);
    if (timeText !== '' && loadTime === null) {
      problems.push('La hora debe ser HH:mm');
    }
    const station = required('estacion', 'La estación');
    const pricePerLiter = number('precio_litro', 'El precio por litro');
    if (cell('precio_litro') === '') {
      problems.push('El precio por litro es obligatorio');
    }
    const odometer = number('odometro', 'El odómetro');
    if (cell('odometro') === '') {
      problems.push('El odómetro es obligatorio');
    }
    const liters = number('litros', 'Los litros');
    const amount = number('importe', 'El importe');
    const routeKm = number('km_ruta', 'Los km de ruta');
    const ticketAmount = number('monto_ticket', 'El monto del ticket');

    if (problems.length > 0) {
      errors.push({ line, message: `${problems.join('; ')}.` });
    }
    const optionalText = (name: string): string | undefined => cell(name) || undefined;
    const plate = optionalText('placa');
    const card = optionalText('tarjeta');
    const ticketUuid = optionalText('uuid_ticket');
    rows.push({
      ...(plate === undefined ? {} : { plate }),
      ...(card === undefined ? {} : { card }),
      station,
      loadDate: loadDate ?? '',
      loadTime: loadTime ?? '',
      ...(liters === null ? {} : { liters }),
      ...(amount === null ? {} : { amount }),
      pricePerLiter: pricePerLiter ?? 0,
      odometer: odometer ?? 0,
      ...(routeKm === null ? {} : { routeKm }),
      ...(ticketUuid === undefined ? {} : { ticketUuid }),
      ...(ticketAmount === null ? {} : { ticketAmount }),
    });
  }

  return {
    rows,
    lines: table.records.map((record) => record.line),
    errors,
    problem: rows.length === 0 ? 'El archivo no tiene cargas.' : null,
  };
}
