import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PuzzleCodeComponent } from './puzzle-code-component';

describe('PuzzleCodeComponent', () => {
  let component: PuzzleCodeComponent;
  let fixture: ComponentFixture<PuzzleCodeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PuzzleCodeComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PuzzleCodeComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
