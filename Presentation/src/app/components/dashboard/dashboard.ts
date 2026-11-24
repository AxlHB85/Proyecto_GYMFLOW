import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiService } from '../../shared/services/api.service';

@Component({
  standalone: true,
  template: `
    <section class="dashboard">
      <h1>Dashboard</h1>
      <div class="kpis">
        <article><span>Socios</span><strong>{{ members().length }}</strong></article>
        <article><span>Clases</span><strong>{{ classes().length }}</strong></article>
        <article><span>Reservas</span><strong>{{ reservations().length }}</strong></article>
        <article><span>Pagos</span><strong>{{ payments().length }}</strong></article>
      </div>
      <h2>Reservas recientes</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Socio</th><th>Clase</th><th>Estado</th></tr></thead>
          <tbody>
            @for (reservation of reservations(); track reservation.id) {
              <tr><td>{{ reservation.id }}</td><td>{{ reservation.member_id }}</td><td>{{ reservation.class_id }}</td><td>{{ reservation.reservation_status }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
  styles: [`
    .dashboard { padding:24px; }
    .kpis { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:16px; }
    .kpis article { display:grid; gap:8px; background:white; border-radius:10px; padding:20px; }
    .kpis strong { font-size:28px; color:#245b4f; }
    .table-wrap { overflow:auto; background:white; }
    table { width:100%; border-collapse:collapse; }
    th,td { padding:12px; border-bottom:1px solid #dde5e2; text-align:left; }
  `]
})
export class Dashboard implements OnInit {
  private api = inject(ApiService);
  members = signal<any[]>([]);
  classes = signal<any[]>([]);
  reservations = signal<any[]>([]);
  payments = signal<any[]>([]);
  ngOnInit() {
    this.api.list<any>('members').subscribe(r => this.members.set(r.data));
    this.api.list<any>('classes').subscribe(r => this.classes.set(r.data));
    this.api.list<any>('reservations').subscribe(r => this.reservations.set(r.data));
    this.api.list<any>('payments').subscribe(r => this.payments.set(r.data));
  }
}
