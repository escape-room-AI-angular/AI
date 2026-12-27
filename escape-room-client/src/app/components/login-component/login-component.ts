import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { LoginForm } from '../../Models/LoginModel';
import { LogInService } from '../../services/login/login.service';
import { Router } from '@angular/router';



@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-login-component',
  styleUrl: './login-component.css',
  templateUrl: './login-component.html',
})


export class LoginComponent {
  logInService = inject(LogInService);
  private router = inject(Router);
  showPassword = signal(false);
  userLogIn = new FormGroup({
    "username": new FormControl('', [Validators.required, Validators.minLength(2)]),
    "password": new FormControl('', [Validators.required, Validators.minLength(8)]),
  });

  login() {
    const username = this.userLogIn.get('username')?.value ?? '';
    const password = this.userLogIn.get('password')?.value ?? '';
    if (!username || !password) {
      return;
    }
    this.logInService.login(username!, password!).subscribe({
      next: (res) => {
        this.logInService.deatalseUser.set({ username: username, password: password, isAdmin: res.isAdmin, token: res.token });
        if (res.success && res.isAdmin) {
          this.router.navigate(['/admin']);
        } else if (res.success) {
          this.router.navigate(['/game']);
        } else {
          this.router.navigate(['/register']);
        }
      },
      error: (err) => console.error('שגיאת שרת', err),
    });

  }
  togglePassword() {
    this.showPassword.update(v => !v);
  }
  goToRegister() {
    this.router.navigate(['/register']);
  }
}