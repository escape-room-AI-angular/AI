import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { User } from '../../Models/User';
import { LogInService } from '../../services/login/login.service';
import { SettingsService } from '../../services/settings/settings';

interface AgentLog {
  user_id: string;
  feature: string;
  cost_usd: number;
  latency_ms: number;
  status: string;
  createdAt: string;
}

@Component({
  imports: [ReactiveFormsModule, DatePipe, DecimalPipe],
  selector: 'app-admin-component',
  styleUrl: './admin-component.css',
  templateUrl: './admin-component.html',
})
export class AdminComponent implements OnInit {
  private http = inject(HttpClient);
  loginService = inject(LogInService);
  router = inject(Router);
  users = signal<User[]>([]);
  errorMessage = signal('');
  settings = inject(SettingsService);
  timeMessage = signal('');
  time = new FormControl<number | null>(null, [Validators.required, Validators.min(10), Validators.max(7200)]);

  logs = signal<AgentLog[]>([]);
  openUserId = signal<string | null>(null);
    showTime = signal(false);
  totalCost = computed(() => this.sum(this.logs()));
  averageSeconds = computed(() => {
    const logs = this.logs();
    if (!logs.length) return 0;
    return logs.reduce((total, log) => total + log.latency_ms, 0) / logs.length / 1000;
  });

  logsOf(userId: unknown) {
    return this.logs().filter(log => log.user_id === String(userId));
  }

  costOf(userId: unknown) {
    return this.sum(this.logsOf(userId));
  }

  showCosts(userId: unknown) {
    const id = String(userId);
    this.openUserId.update(open => (open === id ? null : id));
  }

  isOpen(userId: unknown) {
    return this.openUserId() === String(userId);
  }

  private sum(logs: AgentLog[]) {
    return logs.reduce((total, log) => total + log.cost_usd, 0);
  }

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
    const headers = { Authorization: this.loginService.deatalseUser()?.token ?? '' };
    this.http.get<AgentLog[]>('http://localhost:3000/api/logs', { headers }).subscribe({
      next: (logs) => this.logs.set(logs),
      error: (err) => this.errorMessage.set(err.error?.message || 'שגיאה בטעינת הלוגים'),
    });
  }

  exit() {
    this.loginService.deatalseUser.set(null);
    this.router.navigate(['/home']);
  }

  toHome() {
    this.router.navigate(['/game']);
  }
}