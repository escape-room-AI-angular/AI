import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { NavService } from '../../services/nav/nav.service';
import { Rooms } from '../../services/rooms/rooms';

@Component({
  imports: [],
  selector: 'app-end-component',
  styleUrl: './end-component.css',
  templateUrl: './end-component.html',
})
export class EndComponent implements OnInit {
  navService = inject(NavService);
  roomService = inject(Rooms);
  router = inject(Router);
  elapsed = this.navService.totalTime() - this.navService.timeLeft();
  min = Math.floor(this.elapsed / 60);
  sec = this.elapsed % 60;

  ngOnInit() {
    this.navService.stopTimer();
    this.navService.stopSound();
  }
  toHome() {
    this.router.navigate(['/home']);
  }
}