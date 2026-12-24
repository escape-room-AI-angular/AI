import { TestBed } from '@angular/core/testing';
import { CanActivateFn } from '@angular/router';
import { endGuardGuard } from './end-guard-guard';

describe('endGuardGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => endGuardGuard(...guardParameters));

  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  it('should be created', () => {
    expect(executeGuard).toBeTruthy();
  });
});
