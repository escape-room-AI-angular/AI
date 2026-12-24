import { Component, EventEmitter, Output } from '@angular/core';

@Component({
  selector: 'app-room1-component',
  styleUrl: './room1-component.css',
  templateUrl: './room1-component.html',
})
export class Room1Component {
  @Output() note = new EventEmitter<number>();      
  @Output() openPuzzle = new EventEmitter<void>(); 
}