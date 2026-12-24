import { Component, Input } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-notes-component',
  styleUrl: './notes-component.css',
  templateUrl: './notes-component.html',
})
export class NotesComponent {
    @Input() notes: string[] = [];
  
}
