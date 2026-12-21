import { parseVehiclesCsv } from './vehicles-csv';

describe('parseVehiclesCsv', () => {
  it('reads the full header with accents on the year column', () => {
    const result = parseVehiclesCsv(
      'placa,marca,modelo,año,combustible,tanque,rendimiento,km_por_dia\nABC-123,Nissan,Versa,2024,Magna,41,15.2,120',
    );

    expect(result.problem).toBeNull();
    expect(result.rows).toEqual([
      {
        plate: 'ABC-123',
        brand: 'Nissan',
        model: 'Versa',
        year: 2024,
        fuelType: 'Magna',
        tankLiters: 41,
        kmPerLiter: 15.2,
        kmPerDay: 120,
      },
    ]);
    expect(result.lines).toEqual([2]);
  });

  it('accepts only the required columns and leaves the rest empty', () => {
    const [row] = parseVehiclesCsv('placa;marca;modelo;ano\nABC-123;Nissan;Versa;2024').rows;

    expect(row).toMatchObject({
      fuelType: null,
      tankLiters: null,
      kmPerLiter: null,
      kmPerDay: null,
    });
  });

  it('reads comma decimals in a semicolon file', () => {
    const [row] = parseVehiclesCsv('placa;marca;modelo;año;tanque\nA;N;V;2024;41,5').rows;

    expect(row.tankLiters).toBe(41.5);
  });

  it('rejects an empty file, a missing required column and a file without rows', () => {
    expect(parseVehiclesCsv('').problem).toContain('vacío');
    expect(parseVehiclesCsv('placa,marca\nA,B').problem).toContain('encabezado');
    expect(parseVehiclesCsv('placa,marca,modelo,año\n').problem).toContain('no tiene');
  });
});
