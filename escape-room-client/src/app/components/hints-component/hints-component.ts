import { Component, Input } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-hints-component',
  styleUrl: './hints-component.css',
  templateUrl: './hints-component.html',
})
export class HintsComponent {
    @Input() hints: string[] = [];
  
}
