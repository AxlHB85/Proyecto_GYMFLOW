import { Component, effect, inject, OnDestroy, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './shared/services/auth.service';
import { ApiService, MemberNotification } from './shared/services/api.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    @if (auth.isAuthenticated()) {
      <div class="app-shell">
        <aside class="sidebar" aria-label="Navegación lateral">
          <a class="brand" routerLink="/" aria-label="GymFlow, inicio">
            <span class="brand-mark" aria-hidden="true">G</span>
            <span>GYMFLOW<small>GESTIÓN DE GIMNASIO</small></span>
          </a>

          <p class="nav-caption">MENÚ PRINCIPAL</p>
          <nav aria-label="Navegación principal"
            [class.admin-nav]="auth.user()?.role?.toLowerCase() === 'admin'"
            [class.trainer-nav]="auth.user()?.role?.toLowerCase() === 'coach'"
            [class.member-nav]="auth.user()?.role?.toLowerCase() === 'member'">
            @if (auth.user()?.role?.toLowerCase() === 'admin') {
              <a routerLink="/admin" routerLinkActive="active">
                <span class="nav-indicator" aria-hidden="true"></span>Administración
              </a>
              <a routerLink="/reservations" routerLinkActive="active">
                <span class="nav-indicator" aria-hidden="true"></span>Reservas
              </a>
              <a routerLink="/members" routerLinkActive="active">
                <span class="nav-indicator" aria-hidden="true"></span>Socios
              </a>
              <a routerLink="/reports" routerLinkActive="active">
                <span class="nav-indicator" aria-hidden="true"></span>Reportes
              </a>
            }
            <a routerLink="/classes" routerLinkActive="active">
              <span class="nav-indicator" aria-hidden="true"></span>Clases
            </a>
            @if (auth.user()?.role?.toLowerCase() === 'coach') {
              <a routerLink="/trainer" routerLinkActive="active">
              <span class="nav-indicator" aria-hidden="true"></span>Entrenador
              </a>
            }
            @if (auth.user()?.role?.toLowerCase() === 'member') {
              <a routerLink="/my-training" routerLinkActive="active">
                <span class="nav-indicator" aria-hidden="true"></span>Mi entrenamiento
              </a>
            }
          </nav>

          <div class="sidebar-footer">
            <span class="footer-mark" aria-hidden="true">GF</span>
            <span><strong>Plataforma</strong><small>{{ platformLabel }}</small></span>
          </div>
        </aside>

        <section class="workspace">
          <header class="topbar">
            <div class="mobile-brand"><span class="brand-mark" aria-hidden="true">G</span> GYMFLOW</div>
            <div class="account">
              <span class="account-copy">
                <strong>{{ auth.user()?.username }}</strong>
                <small>{{ auth.user()?.role }}</small>
              </span>
              @if (isMember) {
                <button type="button" class="notification-button" (click)="notificationsOpen.set(!notificationsOpen())"
                  [attr.aria-label]="notificationLabel" aria-haspopup="true">
                  <span aria-hidden="true">🔔</span>
                  @if (notifications().length) { <b>{{ notifications().length }}</b> }
                </button>
                @if (notificationsOpen()) {
                  <div class="notifications">
                    <strong>Notificaciones</strong>
                    @if (notificationError()) { <small role="alert">{{ notificationError() }}</small> }
                    @if (notifications().length) {
                      @for (item of notifications(); track item.title) {
                        <article><b>{{ item.title }}</b><small>{{ item.message }}</small></article>
                      }
                    } @else { <small>No tienes novedades.</small> }
                  </div>
                }
              } @else {
                <span class="account-avatar" aria-hidden="true">{{ initials }}</span>
              }
              <button type="button" class="logout-button" (click)="logout()">Cerrar sesión</button>
            </div>
          </header>
          <main class="content"><router-outlet /></main>
        </section>
      </div>
    } @else {
      <main class="public-content"><router-outlet /></main>
    }
  `,
  styles: [`
    :host { display: block; min-height: 100vh; }
    .app-shell { min-height: 100vh; display: grid; grid-template-columns: 248px minmax(0, 1fr); }
    .sidebar { position: sticky; top: 0; height: 100vh; padding: 28px 18px 20px; display: flex; flex-direction: column; background: #1d1e20; border-right: 1px solid rgba(242,242,240,.08); }
    .brand { display: flex; align-items: center; gap: 12px; color: var(--text); text-decoration: none; font-size: 1rem; font-weight: 900; letter-spacing: .13em; }
    .brand small, .sidebar-footer small, .account small { display: block; color: var(--muted); font-size: .64rem; font-weight: 600; letter-spacing: .12em; }
    .brand-mark { width: 38px; height: 38px; display: grid; place-items: center; border-radius: 11px; background: var(--primary); color: #222326; font-size: 1.15rem; font-weight: 950; letter-spacing: 0; }
    .nav-caption { margin: 48px 10px 12px; color: #77787b; font-size: .67rem; font-weight: 800; letter-spacing: .14em; }
    nav { display: grid; gap: 6px; }
    nav a { min-height: 46px; display: flex; align-items: center; gap: 13px; padding: 0 12px; border-radius: 10px; color: #b7b7b5; font-size: .9rem; font-weight: 600; text-decoration: none; transition: background 160ms ease, color 160ms ease; }
    nav a:hover { background: rgba(255,255,255,.05); color: var(--text); }
    nav a.active { background: rgba(255,255,0,.1); color: var(--primary); }
    .nav-indicator { width: 7px; height: 7px; border: 1px solid currentColor; border-radius: 2px; }
    nav a.active .nav-indicator { background: var(--primary); border-color: var(--primary); }
    .sidebar-footer { display: flex; align-items: center; gap: 11px; margin-top: auto; padding: 16px 10px 4px; border-top: 1px solid rgba(242,242,240,.08); }
    .sidebar-footer strong { font-size: .82rem; }
    .sidebar-footer small { margin-top: 2px; font-size: .68rem; letter-spacing: 0; }
    .footer-mark { width: 34px; height: 34px; display: grid; place-items: center; border-radius: 10px; background: #323338; color: var(--primary); font-size: .68rem; font-weight: 800; }
    .workspace { min-width: 0; }
    .topbar { height: 76px; display: flex; align-items: center; justify-content: flex-end; padding: 0 clamp(20px, 4vw, 42px); border-bottom: 1px solid var(--border); background: rgba(34,35,38,.9); }
    .account { position: relative; display: flex; align-items: center; gap: 14px; }
    .account-copy { text-align: right; }
    .account-copy strong { font-size: .83rem; }
    .account small { margin-top: 2px; font-size: .68rem; letter-spacing: .02em; }
    .account-avatar { width: 38px; height: 38px; display: grid; place-items: center; border: 1px solid rgba(255,255,0,.4); border-radius: 50%; background: rgba(255,255,0,.1); color: var(--primary); font-size: .75rem; font-weight: 800; }
    .notification-button { position: relative; width: 38px; height: 38px; border: 1px solid rgba(255,255,0,.35); border-radius: 50%; background: rgba(255,255,0,.08); color: var(--primary); cursor: pointer; }
    .notification-button b { position: absolute; top: -5px; right: -5px; min-width: 17px; height: 17px; display: grid; place-items: center; border-radius: 9px; background: var(--danger); color: white; font-size: .58rem; }
    .notifications { position: absolute; z-index: 40; top: 48px; right: 76px; width: min(330px, calc(100vw - 32px)); display: grid; gap: 8px; padding: 14px; border: 1px solid var(--border); border-radius: 12px; background: #292a2d; box-shadow: 0 16px 40px rgba(0,0,0,.35); }
    .notifications article { display: grid; gap: 3px; padding: 9px; border-radius: 8px; background: #222326; }
    .notifications article b { color: var(--primary); font-size: .78rem; }
    .notifications small { color: var(--muted); font-size: .72rem; }
    .logout-button { border: 1px solid var(--border); border-radius: 9px; padding: 9px 13px; background: transparent; color: var(--text); font-size: .78rem; cursor: pointer; }
    .logout-button:hover { border-color: var(--primary); color: var(--primary); }
    .content { min-width: 0; }
    .mobile-brand { display: none; }
    .public-content { min-height: 100vh; }
    @media (max-width: 760px) {
      .app-shell { display: block; padding-bottom: 70px; }
      .sidebar { position: fixed; z-index: 20; inset: auto 0 0; width: 100%; height: 70px; padding: 5px 8px max(5px, env(safe-area-inset-bottom)); border: 0; border-top: 1px solid var(--border); background: #1d1e20; }
      .brand, .nav-caption, .sidebar-footer { display: none; }
      nav { height: 100%; grid-template-columns: repeat(5, 1fr); gap: 2px; }
      nav.admin-nav { grid-template-columns: repeat(5, 1fr); }
      nav.trainer-nav, nav.member-nav { grid-template-columns: repeat(2, 1fr); }
      nav a { min-height: 0; flex-direction: column; justify-content: center; gap: 5px; padding: 5px 2px; font-size: .64rem; }
      nav a.active { background: transparent; }
      .nav-indicator { width: 6px; height: 6px; }
      .topbar { height: 62px; justify-content: space-between; padding: 0 16px; }
      .mobile-brand { display: flex; align-items: center; gap: 8px; font-size: .78rem; font-weight: 900; letter-spacing: .11em; }
      .mobile-brand .brand-mark { width: 30px; height: 30px; border-radius: 9px; font-size: .9rem; }
      .account { gap: 9px; }
      .account-copy, .account-avatar { display: none; }
      .logout-button { padding: 8px 10px; font-size: .72rem; }
    }
  `]
})
export class App implements OnDestroy {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  readonly notifications = signal<MemberNotification[]>([]);
  readonly notificationsOpen = signal(false);
  readonly notificationError = signal('');
  private notificationTimer?: ReturnType<typeof setInterval>;
  constructor() {
    effect(() => {
      if (this.isMember) {
        this.refreshNotifications();
        if (!this.notificationTimer) {
          this.notificationTimer = setInterval(() => this.refreshNotifications(), 15 * 60 * 1000);
        }
      } else {
        if (this.notificationTimer) clearInterval(this.notificationTimer);
        this.notificationTimer = undefined;
        this.notifications.set([]);
        this.notificationsOpen.set(false);
        this.notificationError.set('');
      }
    });
  }

  ngOnDestroy(): void {
    if (this.notificationTimer) clearInterval(this.notificationTimer);
  }

  private refreshNotifications(): void {
    this.api.memberOverview().subscribe({
      next: response => {
        this.notifications.set(response.data.notifications ?? []);
        this.notificationError.set('');
      },
      error: () => this.notificationError.set('No se pudieron actualizar las notificaciones.')
    });
  }
  get isMember(): boolean {
    return this.auth.user()?.role?.toLowerCase() === 'member';
  }
  get platformLabel(): string {
    const role = this.auth.user()?.role?.toLowerCase();
    if (role === 'admin') return 'Administración';
    if (role === 'coach') return 'Entrenador';
    return 'Usuario';
  }
  get notificationLabel(): string {
    const count = this.notifications().length;
    return count ? `Notificaciones: ${count} pendientes` : 'Sin notificaciones';
  }
  get initials(): string {
    const username = this.auth.user()?.username?.trim() ?? '';
    return username.slice(0, 2).toUpperCase() || 'U';
  }
  logout() { this.auth.logout(); location.href = '/login'; }
}
