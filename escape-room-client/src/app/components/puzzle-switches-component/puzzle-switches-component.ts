import { Component, EventEmitter, inject, Output, signal } from '@angular/core'; // ***
import { Rooms } from '../../services/rooms/rooms'; // ***

@Component({
  selector: 'app-puzzle-switches-component',
  templateUrl: './puzzle-switches-component.html',
  styleUrl: './puzzle-switches-component.css',
})
export class PuzzleSwitchesComponent {
  private roomService = inject(Rooms); // ***
  @Output() solved = new EventEmitter<void>();  
  @Output() closed = new EventEmitter<void>();  

  switches = signal<number[]>([0, 0, 0, 0, 0]);
  message = signal('');

  toggle(i: number) {
    this.switches.set(this.switches().map((v, idx) => (idx === i ? 1 - v : v)));
  }

  run() {
    // *** הבדיקה נעשית בשרת ***
    this.roomService.checkAnswer(this.switches().join('')).subscribe({
      next: res => {
        if (res.correct) {
          this.solved.emit();
        } else {
          this.message.set('ההגדרה לא נכונה. מישהו השאיר רמזים בחדר.');
        }
      },
      error: () => this.message.set('אין תקשורת עם השרת. נסו שוב.'),
    });
  }
}