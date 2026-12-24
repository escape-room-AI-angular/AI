import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { NavService } from '../../services/nav/nav.service';
import { LogInService } from '../../services/login/login.service';
import { Rooms } from '../../services/rooms/rooms';
import { RoomComponent } from '../room-component/room-component';
import { Router } from '@angular/router';

@Component({
  selector: 'app-game-component',
  imports: [RoomComponent],
  styleUrl: './game-component.css',
  templateUrl: './game-component.html',
})
export class GameComponent implements OnDestroy, OnInit {
  loginService = inject(LogInService);
  navService = inject(NavService);
  router = inject(Router);
  roomService = inject(Rooms);
  started = signal(false);
  transition = signal(false);

  onRoomSolved() {
    if (this.transition())
       return;
    if (this.roomService.roomNumber() === this.roomService.rooms().length) {
      this.roomService.finished.set(true);
      this.router.navigate(['/end']);
      return;
    }
    this.transition.set(true);
    setTimeout(() => this.roomService.nextRoom(), 800);   
    setTimeout(() => this.transition.set(false), 2800);  
  }

  sound() {
    this.navService.sound();
  }

  exitGame() {
    this.navService.exitGame();
  }

  ngOnDestroy() {
    this.navService.stopSound();
    this.navService.stopTimer();
  }

  ngOnInit() {
    this.navService.reset();
    this.roomService.reset();
    this.roomService.loadRooms();
    this.navService.startSound();
  }

  toStart() {
    if (this.roomService.rooms().length === 0)
   return;
    this.started.set(true);
    this.navService.startTimer();
  }



}