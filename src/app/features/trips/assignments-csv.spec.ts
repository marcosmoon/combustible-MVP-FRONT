import { parseAssignmentsCsv } from './assignments-csv';

describe('parseAssignmentsCsv', () => {
  it('reads the example rows and remembers their lines', () => {
    const result = parseAssignmentsCsv(
      'fecha,conductor,placa,ruta\r\n2026-10-31,Luis Ortega,UFR-482-A,Norte – Autopista\r\n\r\n2026-11-01,Ana,AAA-111,Sur\r\n',
    );

    expect(result.problem).toBeNull();
    expect(result.rows).toEqual([
      { date: '2026-10-31', driver: 'Luis Ortega', plate: 'UFR-482-A', route: 'Norte – Autopista' },
      { date: '2026-11-01', driver: 'Ana', plate: 'AAA-111', route: 'Sur' },
    ]);
    expect(result.lines).toEqual([2, 4]);
  });

  it('accepts a BOM, semicolons, any column order and dd/MM/yyyy dates', () => {
    const result = parseAssignmentsCsv(
      '\uFEFFRuta;Fecha;Placa;Conductor\nSur;1/11/2026;AAA-111;Ana',
    );

    expect(result.rows).toEqual([
      { date: '2026-11-01', driver: 'Ana', plate: 'AAA-111', route: 'Sur' },
    ]);
  });

  it('keeps commas inside quoted names', () => {
    const result = parseAssignmentsCsv(
      'fecha,conductor,placa,ruta\n2026-11-01,"Pérez, Ana",AAA-111,"Sur ""rápida"""',
    );

    expect(result.rows[0].driver).toBe('Pérez, Ana');
    expect(result.rows[0].route).toBe('Sur "rápida"');
  });

  it('sends an unreadable date as null so the API reports the row', () => {
    expect(
      parseAssignmentsCsv('fecha,conductor,placa,ruta\nmañana,Ana,AAA-111,Sur').rows[0].date,
    ).toBeNull();
  });

  it('rejects an empty file, a wrong header and a file without rows', () => {
    expect(parseAssignmentsCsv('').problem).toContain('vacío');
    expect(parseAssignmentsCsv('a,b,c\n1,2,3').problem).toContain('encabezado');
    expect(parseAssignmentsCsv('fecha,conductor,placa,ruta\n').problem).toContain('no tiene');
  });
});
