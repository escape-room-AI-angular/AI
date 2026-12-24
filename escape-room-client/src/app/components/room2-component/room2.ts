import { Component, EventEmitter, Output, signal } from '@angular/core';

@Component({
  selector: 'app-room2',
  styleUrl:  './room2.css',
  templateUrl: './room2.html',
})
export class Room2 {
  @Output() note = new EventEmitter<number>();      
  @Output() openPuzzle = new EventEmitter<void>();  

  shelfChecked = signal(false);  
  paintingOpen = signal(false);   
}