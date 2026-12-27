import { Component, EventEmitter, Output, computed, inject, signal } from '@angular/core';
import { Rooms } from '../../services/rooms/rooms';
import { NotesComponent } from '../notes-component/notes-component';
import { HintsComponent } from '../hints-component/hints-component';
import { PuzzleSwitchesComponent } from '../puzzle-switches-component/puzzle-switches-component';
import { Room1Component } from '../room1-component/room1-component';
import { Room2 } from '../room2-component/room2';
import { AiRoomComponent } from '../ai-room-component/ai-room-component';
import { PuzzleCodeComponent } from '../puzzle-code-component/puzzle-code-component';

@Component({
  selector: 'app-room-component',
  imports: [NotesComponent, HintsComponent, PuzzleSwitchesComponent, Room1Component,Room2,PuzzleCodeComponent, AiRoomComponent],
  templateUrl: './room-component.html',
  styleUrl: './room-component.css',
})
export class RoomComponent {
  roomService = inject(Rooms);
  puzzleOpen = signal(false);
  dots = computed(() => this.roomService.rooms().map((_, i) => i + 1));
  @Output() roomSolved = new EventEmitter<void>();

  hints() {
    this.roomService.hints();
  }

  onSolved() {
    this.puzzleOpen.set(false);
    this.roomSolved.emit();
  }
}