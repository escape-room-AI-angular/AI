import { Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { User } from '../../Models/User';
import { LogInService } from '../../services/login/login.service';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { SettingsService } from '../../services/settings/settings';
@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-admin-component',
  styleUrl: './admin-component.css',
  templateUrl: './admin-component.html',
})
export class AdminComponent implements OnInit {
  loginService = inject(LogInService);
  router = inject(Router);
  users = signal<User[]>([]);
  errorMessage = signal('');
  settings = inject(SettingsService);
  timeMessage = signal('');
  time = new FormControl<number | null>(null, [Validators.required, Validators.min(10), Validators.max(7200)]);

  saveTime() {
    if (this.time.invalid) {
      this.timeMessage.set('יש להזין מספר בין 10 ל-7200');
      return;
    }
    this.settings.saveTime(this.time.value!).subscribe({
      next: () => this.timeMessage.set('הזמן נשמר'),
      error: (err) => this.timeMessage.set(err.error?.message || 'שגיאת שרת, נסו שוב'),
    });
  }
  ngOnInit() {
    this.settings.load();
    this.loginService.getUsers().subscribe({
      next: (users) => this.users.set(users),
      error: (err) => this.errorMessage.set(err.error?.message || 'שגיאת שרת, נסו שוב'),
    });
  }

  exit() {
    this.loginService.deatalseUser.set(null);
    this.router.navigate(['/home']);
  }

  toHome(){
    this.router.navigate(['/game']);
  }
}