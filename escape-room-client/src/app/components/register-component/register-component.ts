import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { LogInService } from '../../services/login/login.service';
import { Router } from '@angular/router';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-register-component',
  styleUrl: './register-component.css',
  templateUrl: './register-component.html',
})
export class RegisterComponent implements OnInit {
  errorMessage = signal('');
   router = inject(Router);  
  logInService = inject(LogInService);
  registerForm = new FormGroup({
    userName: new FormControl('', [Validators.required, Validators.minLength(2)]),
    password: new FormControl('', [Validators.required, Validators.minLength(8)]),
    email: new FormControl('', [Validators.required, Validators.email]),
  });

  ngOnInit() {
  const user = this.logInService.deatalseUser();
  if (user) {
    this.registerForm.patchValue({ userName: user.username, password: user.password });
    this.logInService.deatalseUser.set(null);
  }
}

addUser() {
this.logInService.register(this.registerForm.value.userName!, this.registerForm.value.password!,  this.registerForm.value.email!
).subscribe({

  next: (res) => {
    if (res.success) {
              this.logInService.deatalseUser.set({ username: this.registerForm.value.userName!, password: this.registerForm.value.password! });

      this.router.navigate(['/game']);
    } else {
      console.error('Registration failed:', res.message);
    }
  },
  error: (err) =>    this.errorMessage.set(err.error?.message || 'שגיאת שרת, נסו שוב'),
})
}
}