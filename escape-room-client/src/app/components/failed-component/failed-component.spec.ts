import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FailedComponent } from './failed-component';

describe('FailedComponent', () => {
  let component: FailedComponent;
  let fixture: ComponentFixture<FailedComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FailedComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(FailedComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
