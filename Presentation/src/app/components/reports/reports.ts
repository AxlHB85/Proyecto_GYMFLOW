import { Component, OnInit, inject, signal, WritableSignal } from '@angular/core';
import { ApiService } from '../../shared/services/api.service';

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
      </div>
    </section>
  `,
  styles: [`.page{padding:24px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}.cards article{background:white;border-radius:10px;padding:16px}button{background:#245b4f;color:white;border:0;border-radius:6px;padding:8px 12px}`]
})
export class Reports implements OnInit {
  private api = inject(ApiService);
  reservations = signal<any[]>([]);
  revenue = signal<any[]>([]);
  occupancy = signal<any[]>([]);
  memberships = signal<any[]>([]);
  ngOnInit() {
    this.load('reservations', this.reservations);
    this.load('revenue', this.revenue);
    this.load('occupancy', this.occupancy);
    this.load('memberships', this.memberships);
  }
  private load(report: string, target: WritableSignal<any[]>) {
    fetch(`http://localhost:9090/api/reports/${report}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('gymflow_token') ?? ''}` }
    }).then(r => r.json()).then(r => target.set(r.data ?? []));
  }
  exportCsv(report: string) {
    const map: Record<string, any[]> = {
      reservations: this.reservations(), revenue: this.revenue(),
      occupancy: this.occupancy(), memberships: this.memberships()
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
