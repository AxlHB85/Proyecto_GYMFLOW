import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { API_BASE_URL } from './api-base-url';

export interface LoginResponse {
  success: boolean;
  data: { accessToken: string; user: { id: number; username: string; role: string } };
  message: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly token = signal<string | null>(localStorage.getItem('gymflow_token'));
  readonly user = signal<LoginResponse['data']['user'] | null>(
    JSON.parse(localStorage.getItem('gymflow_user') ?? 'null')
  );
  constructor(private http: HttpClient) {}

  login(username: string, password: string) {
    return this.http.post<LoginResponse>(`${API_BASE_URL}/auth/login`, { username, password }).pipe(
      tap(response => {
        if (response.success) {
          this.token.set(response.data.accessToken);
          this.user.set(response.data.user);
          localStorage.setItem('gymflow_token', response.data.accessToken);
          localStorage.setItem('gymflow_user', JSON.stringify(response.data.user));
        }
      })
    );
  }
  logout() {
    this.token.set(null);
    this.user.set(null);
    localStorage.removeItem('gymflow_token');
    localStorage.removeItem('gymflow_user');
  }
  isAuthenticated() { return !!this.token(); }
}
