import { Routes } from '@angular/router';

export const VEHICLE_REFERENCE_ROUTES: Routes = [
  {
    path: 'conuee-catalog',
    loadComponent: () =>
      import('./conuee-catalog-list/conuee-catalog-list').then((m) => m.ConueeCatalogList),
  },
  {
    path: 'vehicle-models',
    loadComponent: () =>
      import('./vehicle-models/vehicle-model-list/vehicle-model-list').then(
        (m) => m.VehicleModelList,
      ),
  },
  {
    path: 'vehicle-models/new',
    loadComponent: () =>
      import('./vehicle-models/vehicle-model-form/vehicle-model-form').then(
        (m) => m.VehicleModelForm,
      ),
  },
  {
    path: 'vehicle-models/:id',
    loadComponent: () =>
      import('./vehicle-models/vehicle-model-form/vehicle-model-form').then(
        (m) => m.VehicleModelForm,
      ),
  },
];
