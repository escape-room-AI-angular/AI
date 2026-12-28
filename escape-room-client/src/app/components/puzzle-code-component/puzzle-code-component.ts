import { Component, EventEmitter, inject, Output, signal } from '@angular/core'; // ***
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Rooms } from '../../services/rooms/rooms'; // ***

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-puzzle-code-component',
  styleUrl: './puzzle-code-component.css',
  templateUrl: './puzzle-code-component.html',
})
export class PuzzleCodeComponent {
  private roomService = inject(Rooms); // ***
  @Output() solved = new EventEmitter<void>();   
  @Output() closed = new EventEmitter<void>();   
  message = signal('');
  code = new FormControl('', [Validators.required, Validators.minLength(4), Validators.maxLength(4),  Validators.pattern(/^[0-9]+$/),]);

  
  run() {
    // *** הבדיקה נעשית בשרת ***
    this.roomService.checkAnswer(this.code.value ?? '').subscribe({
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
