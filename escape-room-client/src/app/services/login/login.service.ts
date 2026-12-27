import { inject, Injectable, Service, signal } from '@angular/core';
import { LoginForm } from '../../Models/LoginModel';
import { HttpClient } from '@angular/common/http';
import { User } from '../../Models/User';


@Injectable({
  providedIn: 'root'
})
export class LogInService {

  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/api';
  deatalseUser = signal<{ username: string; password: string; isAdmin?: boolean; token?: string } | null>(null);

  login(username: string, password: string) {
    return this.http.post<{ success: boolean; isAdmin?: boolean; token?: string }>(`${this.apiUrl}/login`, { username, password });
  }


  register(username: string, password: string, email: string) {
    return this.http.post<{ success: boolean; message?: string }>(`${this.apiUrl}/register`, { username, password, email });
  }


  getUsers() {
    const admin = this.deatalseUser();
    return this.http.post<User[]>(`${this.apiUrl}/admin/users`, { username: admin?.username, password: admin?.password });
  }
}


