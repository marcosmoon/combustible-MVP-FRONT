import { parseCsvNumber, readCsv } from './csv';

describe('readCsv', () => {
  it('returns null for an empty file', () => {
    expect(readCsv('\n  \n')).toBeNull();
  });

  it('normalizes the header and keeps the line of each record', () => {
    const table = readCsv('\uFEFFPlaca;Año\r\nAAA-111;2024\r\n\r\nBBB-222;2023')!;

    expect(table.header).toEqual(['placa', 'ano']);
    expect(table.delimiter).toBe(';');
    expect(table.records).toEqual([
      { line: 2, fields: ['AAA-111', '2024'] },
      { line: 4, fields: ['BBB-222', '2023'] },
    ]);
  });
});

describe('parseCsvNumber', () => {
  it('reads dot decimals and, in semicolon files, comma decimals', () => {
    expect(parseCsvNumber('45.5', ',')).toBe(45.5);
    expect(parseCsvNumber('45,5', ';')).toBe(45.5);
  });

  it('returns null for blank or non numeric text', () => {
    expect(parseCsvNumber('', ',')).toBeNull();
    expect(parseCsvNumber(undefined, ',')).toBeNull();
    expect(parseCsvNumber('abc', ',')).toBeNull();
  });
});
