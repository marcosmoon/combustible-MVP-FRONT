import {
  FUEL_LOADS_CSV_HEADER,
  FUEL_LOADS_CSV_TEMPLATE,
  parseFuelLoadsCsv,
} from './fuel-loads-csv';

const HEADER = FUEL_LOADS_CSV_HEADER;

describe('parseFuelLoadsCsv', () => {
  it('reads a load by plate with liters and omits the empty cells', () => {
    const result = parseFuelLoadsCsv(
      `${HEADER}\n2026-12-09,14:30,ABC-123,,PL/12345/EXP/ES/2015,34.5,,25.54,45230,140,,`,
    );

    expect(result.problem).toBeNull();
    expect(result.errors).toEqual([]);
    expect(result.lines).toEqual([2]);
    expect(result.rows).toEqual([
      {
        plate: 'ABC-123',
        station: 'PL/12345/EXP/ES/2015',
        loadDate: '2026-12-09',
        loadTime: '14:30',
        liters: 34.5,
        pricePerLiter: 25.54,
        odometer: 45230,
        routeKm: 140,
      },
    ]);
  });

  it('reads a load by card with amount and ticket', () => {
    const [row] = parseFuelLoadsCsv(
      `${HEADER}\n2026-12-09,16:05,,1234567890123456,Gasolinera Centro,,850.00,24.99,80120,,3F2504E0-4F89-41D3-9A0C-0305E82C3301,850`,
    ).rows;

    expect(row).toEqual({
      card: '1234567890123456',
      station: 'Gasolinera Centro',
      loadDate: '2026-12-09',
      loadTime: '16:05',
      amount: 850,
      pricePerLiter: 24.99,
      odometer: 80120,
      ticketUuid: '3F2504E0-4F89-41D3-9A0C-0305E82C3301',
      ticketAmount: 850,
    });
  });

  it('accepts the columns in any order, with accents-free names and optional ones missing', () => {
    const [row] = parseFuelLoadsCsv(
      'odometro,precio_litro,estacion,hora,fecha,litros,placa\n100,20,Norte,8:05,09/12/2026,10,A-1',
    ).rows;

    expect(row).toEqual({
      plate: 'A-1',
      station: 'Norte',
      loadDate: '2026-12-09',
      loadTime: '08:05',
      liters: 10,
      pricePerLiter: 20,
      odometer: 100,
    });
  });

  it('reads a semicolon file with comma decimals and a BOM', () => {
    const [row] = parseFuelLoadsCsv(
      `\uFEFF${HEADER.replaceAll(',', ';')}\n2026-12-09;14:30;A-1;;Norte;34,5;;25,54;45230;;;`,
    ).rows;

    expect(row.liters).toBe(34.5);
    expect(row.pricePerLiter).toBe(25.54);
  });

  it('does not decide business rules: both plate and card, or both liters and amount, pass through', () => {
    const result = parseFuelLoadsCsv(`${HEADER}\n2026-12-09,14:30,A-1,T-1,Norte,10,200,20,100,,,`);

    expect(result.errors).toEqual([]);
    expect(result.rows[0]).toMatchObject({ plate: 'A-1', card: 'T-1', liters: 10, amount: 200 });
  });

  it('reports the format errors by file line and skips blank lines', () => {
    const result = parseFuelLoadsCsv(
      [
        HEADER,
        '2026-12-09,14:30,A-1,,Norte,10,,20,100,,,',
        '',
        '2026-13-45,25:00,A-1,,Norte,diez,,20,100,,,',
        '2026-12-09,14:30,A-1,,,10,,,,,,',
      ].join('\n'),
    );

    expect(result.lines).toEqual([2, 4, 5]);
    expect(result.errors).toEqual([
      {
        line: 4,
        message:
          'La fecha debe ser AAAA-MM-DD o dd/MM/yyyy; La hora debe ser HH:mm; Los litros no es un número válido.',
      },
      {
        line: 5,
        message:
          'La estación es obligatoria; El precio por litro es obligatorio; El odómetro es obligatorio.',
      },
    ]);
  });

  it('rejects a date that does not exist', () => {
    const result = parseFuelLoadsCsv(`${HEADER}\n31/02/2026,14:30,A-1,,Norte,10,,20,100,,,`);

    expect(result.errors).toHaveLength(1);
  });

  it('names the missing required columns', () => {
    const result = parseFuelLoadsCsv('fecha,hora,placa\n2026-12-09,14:30,A-1');

    expect(result.problem).toContain('«estacion», «precio_litro», «odometro»');
    expect(result.rows).toEqual([]);
  });

  it('reports an empty file and a file without rows', () => {
    expect(parseFuelLoadsCsv('  \n').problem).toBe('El archivo está vacío.');
    expect(parseFuelLoadsCsv(`${HEADER}\n`).problem).toBe('El archivo no tiene cargas.');
  });

  it('reads its own template without errors', () => {
    const result = parseFuelLoadsCsv(FUEL_LOADS_CSV_TEMPLATE);

    expect(result.problem).toBeNull();
    expect(result.errors).toEqual([]);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]).toMatchObject({ plate: 'ABC-123', liters: 34.5 });
    expect(result.rows[1]).toMatchObject({ card: '1234567890123456', amount: 850 });
  });
});
