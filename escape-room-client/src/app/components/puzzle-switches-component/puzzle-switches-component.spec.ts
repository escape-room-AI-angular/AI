import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PuzzleSwitchesComponent } from './puzzle-switches-component';

describe('PuzzleComponent', () => {
  let component: PuzzleSwitchesComponent;
  let fixture: ComponentFixture<PuzzleSwitchesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PuzzleSwitchesComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PuzzleSwitchesComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
