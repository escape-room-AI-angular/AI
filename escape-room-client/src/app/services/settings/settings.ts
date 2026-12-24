import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { LogInService } from '../login/login.service';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private http = inject(HttpClient);
  private loginService = inject(LogInService);
  private apiUrl = 'http://localhost:3000/api';

  readonly totalTime = signal(2400);
  readonly roomsCount = signal(0);
  readonly totalTimeText = computed(() => {
    const m = Math.floor(this.totalTime() / 60).toString().padStart(2, '0');
    const s = (this.totalTime() % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  });

  load() {
    this.http.get<{ totalTime: number; roomsCount: number }>(`${this.apiUrl}/settings`)
      .subscribe((res) => {
        this.totalTime.set(res.totalTime);
        this.roomsCount.set(res.roomsCount);
      });
  }

  saveTime(totalTime: number) {
    const admin = this.loginService.deatalseUser();
    return this.http.post<{ totalTime: number }>(`${this.apiUrl}/admin/time`, {
      username: admin?.username,
      password: admin?.password,
      totalTime,
    }).pipe(tap((res) => this.totalTime.set(res.totalTime)));
  }
}