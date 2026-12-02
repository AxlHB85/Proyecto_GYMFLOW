import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../shared/services/auth.service';

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="login-layout">
      <section class="brand-panel" aria-label="GymFlow">
        <a class="brand" routerLink="/" aria-label="GymFlow, volver al inicio">
          <span class="brand-mark" aria-hidden="true">G</span>
          <span>GYMFLOW</span>
        </a>
        <div class="brand-message">
          <p>GESTIÓN DE GIMNASIO</p>
          <h1>Tu operación.<br><span>En movimiento.</span></h1>
          <div class="motion-line" aria-hidden="true"><i></i><i></i><i></i></div>
        </div>
        <span class="panel-caption">PLATAFORMA ADMINISTRATIVA</span>
      </section>

      <section class="form-panel" aria-labelledby="login-title">
        <div class="form-inner">
          <p class="eyebrow">BIENVENIDO DE VUELTA</p>
          <h2 id="login-title">Iniciar sesión</h2>
          <p class="form-description">Ingresa tus credenciales para acceder a la plataforma.</p>

          <form (ngSubmit)="submit()">
            <label for="username">Usuario</label>
            <input id="username" [(ngModel)]="username" name="username" autocomplete="username" placeholder="Tu usuario" required>

            <label for="password">Contraseña</label>
            <input id="password" [(ngModel)]="password" name="password" type="password" autocomplete="current-password" placeholder="Tu contraseña" required>

            @if (error()) { <p class="error" role="alert">{{ error() }}</p> }

            <button type="submit" [disabled]="loading()">
              {{ loading() ? 'Ingresando…' : 'Ingresar' }} <span aria-hidden="true">→</span>
            </button>
          </form>

          <p class="security-note"><span aria-hidden="true">●</span> Acceso seguro para personal autorizado</p>
        </div>
      </section>
    </div>
  `,
  styles: [`
    :host { min-height: 100vh; display: block; }
    .login-layout { min-height: 100vh; display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(400px, .95fr); }
    .brand-panel { position: relative; min-height: 100vh; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden; padding: 38px clamp(28px, 6vw, 82px); background: radial-gradient(ellipse at 75% 55%, rgba(255,255,0,.13), transparent 34%), linear-gradient(145deg, #2d2e31, #1d1e20 76%); }
    .brand-panel::before, .brand-panel::after { position: absolute; z-index: 0; width: min(42vw, 500px); aspect-ratio: 1; border: 1px solid rgba(255,255,0,.13); border-radius: 50%; content: ""; pointer-events: none; }
    .brand-panel::before { top: 24%; right: -14%; }
    .brand-panel::after { top: 32%; right: -7%; width: min(29vw, 350px); border-color: rgba(242,242,240,.09); }
    .brand, .brand-message, .panel-caption { position: relative; z-index: 1; }
    .brand { display: flex; align-items: center; gap: 12px; width: fit-content; color: inherit; font-size: .92rem; font-weight: 900; letter-spacing: .15em; text-decoration: none; }
    .brand-mark { width: 40px; height: 40px; display: grid; place-items: center; border-radius: 11px; background: var(--primary); color: #222326; font-size: 1.2rem; letter-spacing: 0; }
    .brand-message > p, .eyebrow { color: var(--primary); font-size: .68rem; font-weight: 800; letter-spacing: .15em; }
    .brand-message h1 { margin: 15px 0; font-size: clamp(2.6rem, 5vw, 5rem); line-height: .98; letter-spacing: -.06em; }
    .brand-message h1 span { color: var(--primary); }
    .motion-line { display: flex; align-items: center; gap: 5px; margin-top: 30px; }
    .motion-line i { width: 30px; height: 3px; border-radius: 4px; background: var(--primary); }
    .motion-line i:nth-child(2) { width: 13px; opacity: .5; }
    .motion-line i:nth-child(3) { width: 6px; opacity: .25; }
    .panel-caption { color: #848487; font-size: .63rem; font-weight: 700; letter-spacing: .13em; }
    .form-panel { display: grid; place-items: center; padding: 40px 30px; background: var(--background); }
    .form-inner { width: min(100%, 390px); }
    .eyebrow { margin: 0 0 10px; }
    .form-inner h2 { margin: 0; font-size: 2rem; letter-spacing: -.05em; }
    .form-description { margin: 9px 0 30px; color: var(--muted); font-size: .86rem; }
    form { display: grid; gap: 10px; }
    form label { margin-top: 8px; color: #d7d7d5; font-size: .78rem; font-weight: 700; }
    form input { width: 100%; height: 48px; border: 1px solid rgba(242,242,240,.13); border-radius: 9px; padding: 0 14px; background: var(--surface); color: var(--text); font-size: .86rem; transition: border-color 160ms ease; }
    form input::placeholder { color: #77787b; }
    form input:focus { border-color: rgba(255,255,0,.65); outline: none; }
    form button { display: flex; justify-content: space-between; align-items: center; width: 100%; height: 48px; margin-top: 12px; border: 0; border-radius: 9px; padding: 0 16px; background: var(--primary); color: #222326; font-size: .87rem; font-weight: 850; cursor: pointer; transition: background 160ms ease, transform 160ms ease; }
    form button:hover:not(:disabled) { transform: translateY(-1px); background: #e6e600; }
    form button:disabled { cursor: wait; opacity: .7; }
    .error { margin: 4px 0; color: var(--danger); font-size: .8rem; }
    .security-note { display: flex; align-items: center; gap: 8px; margin-top: 25px; color: var(--muted); font-size: .72rem; }
    .security-note span { color: var(--success); font-size: .6rem; }
    @media (max-width: 760px) {
      .login-layout { grid-template-columns: 1fr; }
      .brand-panel { min-height: auto; height: 220px; padding: 22px 24px; }
      .brand-panel::before { top: -30%; right: -18%; width: 300px; }
      .brand-panel::after { top: -12%; right: -8%; width: 210px; }
      .brand { font-size: .8rem; }
      .brand-mark { width: 34px; height: 34px; }
      .brand-message { margin-top: auto; }
      .brand-message > p { margin: 0; font-size: .59rem; }
      .brand-message h1 { margin: 6px 0 0; font-size: 2rem; }
      .motion-line, .panel-caption { display: none; }
      .form-panel { place-items: start center; padding: 38px 24px; }
    }
  `]
})
export class Login {
  readonly auth = inject(AuthService);
  readonly router = inject(Router);
  username = '';
  password = '';
  readonly loading = signal(false);
  readonly error = signal('');

  submit(): void {
    this.loading.set(true);
    this.error.set('');
    this.auth.login(this.username, this.password).subscribe({
      next: response => {
        if (response.success) {
          const role = response.data.user.role.toLowerCase();
          const destination = role === 'admin' ? '/admin' : role === 'coach' ? '/trainer' : '/my-training';
          this.router.navigate([destination]);
        }
        else this.error.set(response.message);
      },
      error: () => {
        this.error.set('No fue posible iniciar sesión. Verifica tus datos e inténtalo de nuevo.');
        this.loading.set(false);
      },
      complete: () => this.loading.set(false)
    });
  }
}
