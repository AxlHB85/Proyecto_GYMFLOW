import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './shared/services/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    @if (auth.isAuthenticated()) {
      <header class="topbar">
        <strong>GymFlow</strong>
        <span>{{ auth.user()?.username }} · {{ auth.user()?.role }}</span>
        <button type="button" (click)="logout()">Cerrar sesión</button>
      </header>
      <nav aria-label="Navegación principal">
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Dashboard</a>
        <a routerLink="/reservations" routerLinkActive="active">Reservas</a>
        <a routerLink="/classes" routerLinkActive="active">Clases</a>
        <a routerLink="/members" routerLinkActive="active">Socios</a>
        <a routerLink="/reports" routerLinkActive="active">Reportes</a>
      </nav>
    }
    <main><router-outlet /></main>
  `,
  styles: [`
    .topbar { height: 64px; padding: 0 24px; display:flex; align-items:center; gap:16px; background:#245b4f; color:white; }
    .topbar button { margin-left:auto; border:1px solid white; background:transparent; color:white; padding:8px 12px; cursor:pointer; }
    nav { display:flex; gap:8px; padding:12px 24px; background:white; }
    nav a { color:#245b4f; text-decoration:none; padding:8px 12px; border-radius:6px; }
    nav a.active { background:#dfeae6; font-weight:bold; }
    main { min-height:calc(100vh - 120px); }
  `]
})
export class App {
  readonly auth = inject(AuthService);
  logout() { this.auth.logout(); location.href = '/login'; }
}
