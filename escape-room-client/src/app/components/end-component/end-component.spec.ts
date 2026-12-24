import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EndComponent } from './end-component';

describe('EndComponent', () => {
  let component: EndComponent;
  let fixture: ComponentFixture<EndComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EndComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(EndComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
