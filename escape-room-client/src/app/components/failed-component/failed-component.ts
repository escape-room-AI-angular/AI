import { Component, inject } from '@angular/core';
import { NavService } from '../../services/nav/nav.service';
import { Router } from '@angular/router';
import { SettingsService } from '../../services/settings/settings';

@Component({
  imports: [],
  selector: 'app-failed-component',
  styleUrl: './failed-component.css',
  templateUrl: './failed-component.html',
})
export class FailedComponent {
  navService = inject(NavService);
  router = inject(Router);
  settings = inject(SettingsService);
  ngOnInit() {
    this.navService.stopTimer();
    this.navService.stopSound();
  }

  toHome() {
    this.router.navigate(['/home']);
  }
}
