import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../shared/services/api.service';

interface DashboardRecord {
  id: number;
  member_id?: number;
  class_id?: number;
  reservation_status?: string;
}

@Component({
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="page dashboard">
      <div class="welcome">
        <div>
          <p class="eyebrow"><span></span> PANEL DE CONTROL</p>
          <h1>Resumen general</h1>
          <p class="intro">Consulta la información disponible de la operación del gimnasio.</p>
        </div>
        <div class="welcome-actions">
          <a routerLink="/reservations" class="button-secondary">Ver reservas <span aria-hidden="true">↗</span></a>
          <a routerLink="/classes" class="button-primary">Explorar clases <span aria-hidden="true">↗</span></a>
        </div>
      </div>

      @if (error()) {
        <div class="feedback error" role="alert">{{ error() }}</div>
      }

      <div class="section-label">
        <span>DATOS DISPONIBLES</span>
        <span class="live"><i></i>{{ loading() ? 'CONSULTANDO API' : error() ? 'API NO DISPONIBLE' : 'API DISPONIBLE' }}</span>
      </div>
      <div class="kpis">
        <article class="kpi-card">
          <div class="kpi-top"><span class="kpi-icon members" aria-hidden="true">S</span><span class="kpi-label">SOCIOS</span></div>
          <strong>{{ loading() ? '—' : members().length }}</strong>
          <span class="kpi-note">Registros consultados</span>
        </article>
        <article class="kpi-card">
          <div class="kpi-top"><span class="kpi-icon classes" aria-hidden="true">C</span><span class="kpi-label">CLASES</span></div>
          <strong>{{ loading() ? '—' : classes().length }}</strong>
          <span class="kpi-note">Registros consultados</span>
        </article>
        <article class="kpi-card">
          <div class="kpi-top"><span class="kpi-icon reservations" aria-hidden="true">R</span><span class="kpi-label">RESERVAS</span></div>
          <strong>{{ loading() ? '—' : reservations().length }}</strong>
          <span class="kpi-note">Registros consultados</span>
        </article>
        <article class="kpi-card">
          <div class="kpi-top"><span class="kpi-icon payments" aria-hidden="true">P</span><span class="kpi-label">PAGOS</span></div>
          <strong>{{ loading() ? '—' : payments().length }}</strong>
          <span class="kpi-note">Registros consultados</span>
        </article>
      </div>

      <section class="activity-panel" aria-labelledby="reservations-title">
        <div class="panel-heading">
          <div>
            <p class="eyebrow">GESTIÓN DIARIA</p>
            <h2 id="reservations-title">Reservas consultadas</h2>
          </div>
          <a routerLink="/reservations">Ir a reservas <span aria-hidden="true">→</span></a>
        </div>

        @if (loading()) {
          <div class="empty-state" role="status">Cargando información de la API…</div>
        } @else if (reservations().length === 0) {
          <div class="empty-state">
            <span class="empty-mark" aria-hidden="true">—</span>
            <strong>No hay reservas para mostrar</strong>
            <span>Cuando existan registros, aparecerán aquí.</span>
          </div>
        } @else {
          <div class="table-wrap">
            <table>
              <thead><tr><th>Reserva</th><th>Socio</th><th>Clase</th><th>Estado</th></tr></thead>
              <tbody>
                @for (reservation of reservations(); track reservation.id) {
                  <tr>
                    <td><span class="record-id">#{{ reservation.id }}</span></td>
                    <td>{{ reservation.member_id ?? '—' }}</td>
                    <td>{{ reservation.class_id ?? '—' }}</td>
                    <td><span class="status">{{ reservation.reservation_status || 'Sin estado' }}</span></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </section>
  `,
  styles: [`
    .dashboard { padding-top: 34px; }
    .welcome { position: relative; display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; padding: 27px 30px; overflow: hidden; border: 1px solid var(--border); border-radius: 20px; background: radial-gradient(ellipse at 86% 20%, rgba(255,255,0,.1), transparent 34%), linear-gradient(120deg, #2b2c30, #252629); }
    .welcome::after { position: absolute; top: -88px; right: 12%; width: 220px; height: 220px; border: 1px solid rgba(255,255,0,.12); border-radius: 50%; content: ""; pointer-events: none; }
    .eyebrow { display: flex; align-items: center; gap: 8px; margin: 0 0 10px; color: var(--primary); font-size: .68rem; font-weight: 800; letter-spacing: .14em; }
    .eyebrow span { width: 7px; height: 7px; border-radius: 50%; background: var(--primary); }
    .intro { margin: 12px 0 0; color: var(--muted); font-size: .9rem; }
    .welcome-actions { z-index: 1; display: flex; flex-wrap: wrap; gap: 10px; }
    .welcome-actions a { display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 42px; padding: 0 15px; border-radius: 9px; font-size: .78rem; font-weight: 750; text-decoration: none; transition: transform 160ms ease, background 160ms ease; }
    .welcome-actions a:hover { transform: translateY(-2px); }
    .button-primary { background: var(--primary); color: #222326; }
    .button-primary:hover { background: #e6e600; }
    .button-secondary { border: 1px solid rgba(242,242,240,.2); background: rgba(34,35,38,.45); color: var(--text); }
    .section-label { display: flex; justify-content: space-between; align-items: center; margin: 30px 0 13px; color: var(--muted); font-size: .68rem; font-weight: 800; letter-spacing: .11em; }
    .live { display: flex; align-items: center; gap: 7px; font-size: .62rem; }
    .live i { width: 7px; height: 7px; border-radius: 50%; background: var(--success); box-shadow: 0 0 10px rgba(182,232,154,.5); }
    .kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
    .kpi-card { min-width: 0; padding: 18px 20px; border: 1px solid var(--border); border-radius: 15px; background: var(--surface); transition: border-color 160ms ease, transform 160ms ease; }
    .kpi-card:hover { transform: translateY(-2px); border-color: rgba(255,255,0,.4); }
    .kpi-top { display: flex; justify-content: space-between; align-items: center; }
    .kpi-icon { width: 34px; height: 34px; display: grid; place-items: center; border-radius: 10px; background: rgba(255,255,0,.1); color: var(--primary); font-size: .8rem; font-weight: 900; }
    .kpi-label { color: var(--muted); font-size: .65rem; font-weight: 800; letter-spacing: .11em; }
    .kpi-card > strong { display: block; margin-top: 20px; font-size: 2rem; line-height: 1; letter-spacing: -.05em; }
    .kpi-note { display: block; margin-top: 9px; color: var(--muted); font-size: .72rem; }
    .activity-panel { margin-top: 28px; overflow: hidden; border: 1px solid var(--border); border-radius: 16px; background: var(--surface); }
    .panel-heading { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 20px 22px; border-bottom: 1px solid var(--border); }
    .panel-heading .eyebrow { margin-bottom: 5px; font-size: .61rem; }
    .panel-heading h2 { margin: 0; font-size: 1.08rem; letter-spacing: -.02em; }
    .panel-heading > a { color: var(--primary); font-size: .78rem; font-weight: 700; text-decoration: none; }
    .panel-heading > a:hover { text-decoration: underline; }
    .record-id { color: var(--primary); font-weight: 750; }
    .status { display: inline-block; padding: 4px 9px; border: 1px solid rgba(242,242,240,.12); border-radius: 20px; color: var(--text); font-size: .72rem; }
    .empty-state { min-height: 170px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px; padding: 25px; color: var(--muted); font-size: .82rem; text-align: center; }
    .empty-state strong { color: var(--text); font-size: .9rem; }
    .empty-mark { color: var(--primary); font-size: 1.6rem; font-weight: 800; }
    .feedback { margin-top: 16px; padding: 12px 15px; border: 1px solid rgba(255,119,119,.3); border-radius: 10px; background: rgba(255,119,119,.08); color: var(--danger); font-size: .84rem; }
    @media (max-width: 920px) { .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 640px) {
      .dashboard { padding-top: 20px; }
      .welcome { align-items: flex-start; flex-direction: column; padding: 23px 20px; }
      .welcome-actions { width: 100%; }
      .welcome-actions a { flex: 1; padding-inline: 8px; font-size: .72rem; }
      .kpis { gap: 10px; }
      .kpi-card { padding: 15px; }
      .kpi-card > strong { margin-top: 16px; font-size: 1.7rem; }
      .section-label { margin-top: 23px; font-size: .62rem; }
      .live { font-size: .54rem; }
      .panel-heading { padding: 17px 15px; }
      .activity-panel table { min-width: 520px; }
    }
  `]
})
export class Dashboard implements OnInit {
  private readonly api = inject(ApiService);
  readonly members = signal<DashboardRecord[]>([]);
  readonly classes = signal<DashboardRecord[]>([]);
  readonly reservations = signal<DashboardRecord[]>([]);
  readonly payments = signal<DashboardRecord[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  ngOnInit(): void {
    forkJoin({
      members: this.api.list<DashboardRecord>('members'),
      classes: this.api.list<DashboardRecord>('classes'),
      reservations: this.api.list<DashboardRecord>('reservations'),
      payments: this.api.list<DashboardRecord>('payments')
    }).subscribe({
      next: result => {
        this.members.set(result.members.data);
        this.classes.set(result.classes.data);
        this.reservations.set(result.reservations.data);
        this.payments.set(result.payments.data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('No se pudieron cargar los datos del dashboard. Verifica la conexión con la API e inténtalo de nuevo.');
        this.loading.set(false);
      }
    });
  }
}
