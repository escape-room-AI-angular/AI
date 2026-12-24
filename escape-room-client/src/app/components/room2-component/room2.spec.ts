import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Room2 } from './room2';

describe('Room2', () => {
  let component: Room2;
  let fixture: ComponentFixture<Room2>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Room2],
    }).compileComponents();

    fixture = TestBed.createComponent(Room2);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
