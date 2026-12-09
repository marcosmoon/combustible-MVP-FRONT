import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { SessionService } from './session.service';
import { superadminGuard } from './superadmin.guard';

function run(isSuperadmin: boolean): ReturnType<typeof superadminGuard> {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: SessionService, useValue: { isSuperadmin: signal(isSuperadmin) } },
    ],
  });
  return TestBed.runInInjectionContext(() => superadminGuard({} as never, {} as never));
}

describe('superadminGuard', () => {
  it('lets a superadmin in', () => {
    expect(run(true)).toBe(true);
  });

  it('sends anyone else to the rules page', () => {
    const result = run(false);
    expect(result instanceof UrlTree).toBe(true);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/rules');
  });
});
