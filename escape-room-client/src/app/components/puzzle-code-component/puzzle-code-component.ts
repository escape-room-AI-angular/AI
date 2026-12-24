import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-puzzle-code-component',
  styleUrl: './puzzle-code-component.css',
  templateUrl: './puzzle-code-component.html',
})
export class PuzzleCodeComponent {
  @Input() answer = '';                          
  @Output() solved = new EventEmitter<void>();   
  @Output() closed = new EventEmitter<void>();   
  message = signal('');
  code = new FormControl('', [Validators.required, Validators.minLength(4), Validators.maxLength(4),  Validators.pattern(/^[0-9]+$/),]);

  
  run() {
    if (this.code.value === this.answer) {
      this.solved.emit();
    } else {
            this.message.set('ההגדרה לא נכונה. מישהו השאיר רמזים בחדר.');
    }
  }
}
