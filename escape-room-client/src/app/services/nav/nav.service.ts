import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SettingsService } from '../settings/settings';
import { LogInService } from '../login/login.service'; // ***

@Injectable({ providedIn: 'root' })
export class NavService {
    private router = inject(Router);
    private loginService = inject(LogInService); // ***
    private audio = new Audio('audio/ambience_dread.wav');
    readonly soundOn = signal(true);
    readonly totalTime = inject(SettingsService).totalTime;
    readonly timeLeft = signal(this.totalTime());
    readonly timeText = computed(() => {
        const m = Math.floor(this.timeLeft() / 60).toString().padStart(2, '0');
        const s = (this.timeLeft() % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    });
    readonly progress = computed(() => (this.timeLeft() / this.totalTime()) * 100); private endTime = 0;
    private timer: any;

    constructor() {
        this.audio.loop = true;
    }

    startTimer() {
        this.stopTimer();
        this.timeLeft.set(this.totalTime())
        this.endTime = Date.now() + this.timeLeft() * 1000;

        this.timer = setInterval(() => {
            const left = Math.ceil((this.endTime - Date.now()) / 1000);
            this.timeLeft.set(Math.max(left, 0));

            if (left <= 0) {
                this.stopTimer();
                this.router.navigate(['/failed']);

            }
        }, 250);
    }

    stopTimer() {
        clearInterval(this.timer);
    }

    startSound() {
        if (this.soundOn()) {
            this.audio.currentTime = 0;
            this.audio.play().catch(() => { });
        }
    }

    sound() {
        this.soundOn.update(v => !v);
        if (this.soundOn()) {
            this.audio.play().catch(() => { });
        } else {
            this.audio.pause();
        }
    }

    stopSound(): void {
        this.audio.pause();
        this.audio.currentTime = 0;
    }



    exitGame() {
        this.stopSound();
        this.stopTimer();
        // *** יציאה מנתקת את המשתמש, אחרי שמסך המשחק כבר נסגר ***
        this.router.navigate(['/home']).then(() => this.loginService.deatalseUser.set(null));
        this.reset();
    }

    reset() {
        this.soundOn.set(true);
        this.stopSound();
        this.stopTimer();
        this.timeLeft.set(this.totalTime())
    }
}