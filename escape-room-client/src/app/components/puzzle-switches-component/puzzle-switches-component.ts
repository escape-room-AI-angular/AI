import { Component, EventEmitter, Input, Output, signal } from '@angular/core';

@Component({
  selector: 'app-puzzle-switches-component',
  templateUrl: './puzzle-switches-component.html',
  styleUrl: './puzzle-switches-component.css',
})
export class PuzzleSwitchesComponent {
  @Input() answer = '';                         
  @Output() solved = new EventEmitter<void>();  
  @Output() closed = new EventEmitter<void>();  

  switches = signal<number[]>([0, 0, 0, 0, 0]);
  message = signal('');

  toggle(i: number) {
    this.switches.set(this.switches().map((v, idx) => (idx === i ? 1 - v : v)));
  }

  run() {
    if (this.switches().join('') === this.answer) {
      this.solved.emit();
    } else {
      this.message.set('ההגדרה לא נכונה. מישהו השאיר רמזים בחדר.');
    }
  }
}