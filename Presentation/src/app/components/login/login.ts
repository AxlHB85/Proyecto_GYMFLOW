import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../shared/services/auth.service';

@Component({
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="login-card" aria-labelledby="login-title">
      <h1 id="login-title">Iniciar sesión</h1>
      <form (ngSubmit)="submit()">
        <label>Usuario
          <input [(ngModel)]="username" name="username" autocomplete="username" required>
        </label>
        <label>Contraseña
          <input [(ngModel)]="password" name="password" type="password" autocomplete="current-password" required>
        </label>
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        <button type="submit" [disabled]="loading()">Ingresar</button>
      </form>
    </section>
  `,
  styles: [`
    :host { min-height:100vh; display:grid; place-items:center; }
    .login-card { width:min(420px, calc(100% - 32px)); background:white; padding:32px; border-radius:12px; box-shadow:0 8px 28px #234; }
    form, label { display:grid; gap:8px; }
    form { gap:16px; }
    input { border:1px solid #9aa7a2; border-radius:6px; padding:12px; }
    button { background:#245b4f; color:white; border:0; border-radius:6px; padding:12px; cursor:pointer; }
    .error { color:#a94442; }
  `]
})
export class Login {
  readonly auth = inject(AuthService);
  readonly router = inject(Router);
  username = '';
  password = '';
  readonly loading = signal(false);
  readonly error = signal('');
  submit() {
    this.loading.set(true);
    this.error.set('');
    this.auth.login(this.username, this.password).subscribe({
      next: response => response.success ? this.router.navigate(['/']) : this.error.set(response.message),
      error: () => this.error.set('No fue posible iniciar sesión'),
      complete: () => this.loading.set(false)
    });
  }
}
