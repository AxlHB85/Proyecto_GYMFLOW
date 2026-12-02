import { Component, OnInit, inject, signal, WritableSignal } from '@angular/core';
import { ApiService } from '../../shared/services/api.service';
import { API_BASE_URL } from '../../shared/services/api-base-url';

@Component({
  standalone: true,
  template: `
    <section class="page">
      <h1>Reportes</h1>
      <div class="cards">
        <article><h2>Reservas</h2><button type="button" (click)="exportCsv('reservations')">Exportar CSV</button><p>{{ reservations().length }} registros</p></article>
        <article><h2>Ingresos</h2><button type="button" (click)="exportCsv('revenue')">Exportar CSV</button><p>{{ revenue().length }} períodos</p></article>
        <article><h2>Ocupación</h2><button type="button" (click)="exportCsv('occupancy')">Exportar CSV</button><p>{{ occupancy().length }} clases</p></article>
        <article><h2>Membresías</h2><button type="button" (click)="exportCsv('memberships')">Exportar CSV</button><p>{{ memberships().length }} estados</p></article>
        <article><h2>Pagos</h2><button type="button" (click)="exportCsv('payments')">Exportar CSV</button><p>{{ payments().length }} registros sin datos personales</p></article>
      </div>
    </section>
  `,
  styles: [`.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}`]
})
export class Reports implements OnInit {
  private api = inject(ApiService);
  reservations = signal<any[]>([]);
  revenue = signal<any[]>([]);
  occupancy = signal<any[]>([]);
  memberships = signal<any[]>([]);
  payments = signal<any[]>([]);
  ngOnInit() {
    this.load('reservations', this.reservations);
    this.load('revenue', this.revenue);
    this.load('occupancy', this.occupancy);
    this.load('memberships', this.memberships);
    this.load('payments', this.payments);
  }
  private load(report: string, target: WritableSignal<any[]>) {
    fetch(`${API_BASE_URL}/reports/${report}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('gymflow_token') ?? ''}` }
    }).then(r => r.json()).then(r => target.set(r.data ?? []));
  }
  exportCsv(report: string) {
    const map: Record<string, any[]> = {
      reservations: this.reservations(), revenue: this.revenue(),
      occupancy: this.occupancy(), memberships: this.memberships(), payments: this.payments()
    };
    const rows = map[report];
    if (!rows.length) return;
    const headers = Object.keys(rows[0]);
    const csv = [headers.join(','), ...rows.map(row => headers.map(h => JSON.stringify(row[h] ?? '')).join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = `gymflow_${report}.csv`; link.click(); URL.revokeObjectURL(url);
  }
}
