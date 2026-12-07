import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { CatalogItem } from '../../conuee-catalog.model';
import { ConueeCatalogService } from '../../conuee-catalog.service';
import { ConueeCatalogPicker } from './conuee-catalog-picker';

const item: CatalogItem = {
  id: 'c1',
  brand: 'NISSAN',
  model: 'VERSA',
  year: 2026,
  fuelTypeText: 'Gasolina',
  combinedKmPerLiter: 17.5,
  isApplicable: true,
  notApplicableReason: null,
  versionId: 'v1',
  versionFileName: 'f.csv',
  versionImportedAt: '2026-01-01T00:00:00',
  versionSourceUrl: 'upload',
  allowedFuelTypeIds: ['f1', 'f2'],
};

describe('ConueeCatalogPicker', () => {
  it('lists only applicable vehicles and emits the chosen one', async () => {
    const list = vi.fn().mockReturnValue(of({ items: [item], page: 1, pageSize: 10, total: 1 }));
    TestBed.configureTestingModule({
      imports: [ConueeCatalogPicker],
      providers: [{ provide: ConueeCatalogService, useValue: { list } }],
    });
    const fixture = TestBed.createComponent(ConueeCatalogPicker);
    let picked: CatalogItem | null = null;
    fixture.componentInstance.picked.subscribe((value) => (picked = value));
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(list.mock.calls[0][0]).toMatchObject({ applicable: true, page: 1 });
    expect(el.querySelectorAll('tbody tr').length).toBe(1);

    el.querySelector<HTMLButtonElement>('tbody button')?.click();
    expect(picked).toEqual(item);
  });
});
