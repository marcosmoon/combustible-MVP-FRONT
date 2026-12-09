import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { VehicleModel } from '../../vehicle-reference/vehicle-models/vehicle-model.model';
import { VehicleModelsService } from '../../vehicle-reference/vehicle-models/vehicle-models.service';
import { VehicleModelPicker } from './vehicle-model-picker';

const model: VehicleModel = {
  id: 'm1',
  brand: 'NISSAN',
  model: 'VERSA',
  year: 2026,
  fuelTypeId: 'f1',
  fuelTypeName: 'Magna',
  combinedKmPerLiter: 17.5,
  tankLiters: 41,
  origin: 'Manual',
  vehicleReferenceDataId: null,
  allowedFuelTypeIds: ['f1'],
  conueeVersionFileName: null,
};

describe('VehicleModelPicker', () => {
  it('lists the models and emits the chosen one', async () => {
    const list = vi.fn().mockReturnValue(of({ items: [model], page: 1, pageSize: 10, total: 1 }));
    TestBed.configureTestingModule({
      imports: [VehicleModelPicker],
      providers: [{ provide: VehicleModelsService, useValue: { list } }],
    });
    const fixture = TestBed.createComponent(VehicleModelPicker);
    let picked: VehicleModel | null = null;
    fixture.componentInstance.picked.subscribe((value) => (picked = value));
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(list.mock.calls[0][0]).toMatchObject({ page: 1, pageSize: 10 });
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.textContent).toContain('NISSAN');

    el.querySelector<HTMLButtonElement>('tbody button')?.click();
    expect(picked).toEqual(model);
  });
});
