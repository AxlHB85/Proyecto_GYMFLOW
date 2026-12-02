import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiService } from '../../shared/services/api.service';

@Component({
  standalone: true,
  template: `
    <section class="page">
      <h1>Reservas de clases</h1>
      @if (message()) { <p role="status">{{ message() }}</p> }
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Socio</th><th>Actividad</th><th>Horario</th><th>Estado</th><th>Acción</th></tr></thead>
          <tbody>
            @for (item of reservations(); track item.id) {
              <tr>
                <td>{{ item.id }}</td><td>{{ item.member_name }}</td><td>{{ item.class_name }}</td>
                <td>{{ formatDateTime(item.starts_at) }} – {{ formatDateTime(item.ends_at) }}</td>
                <td>{{ item.reservation_status }}</td>
                <td><button class="cancel-button" type="button" (click)="cancel(item.id)">Cancelar</button></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
  styles: [`
    .cancel-button { color: #ff9999 !important; }
    .cancel-button:hover { border-color: #ff9999 !important; background: rgba(255,119,119,.08) !important; }
  `]
})
export class Reservations implements OnInit {
  private api = inject(ApiService);
  reservations = signal<any[]>([]);
  message = signal('');
  ngOnInit() { this.load(); }
  load() { this.api.list<any>('reservations').subscribe(r => this.reservations.set(r.data)); }
  formatDateTime(value: string): string {
    const date = new Date(`${value.replace(' ', 'T')}Z`);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat('es-CR', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }
  cancel(id: number) {
    if (!confirm('¿Cancelar esta reserva?')) return;
    this.api.update<any>('reservations', id, { reservation_status: 'Cancelada', cancelled_at: new Date().toISOString().slice(0, 19).replace('T', ' ') })
      .subscribe({ next: r => { this.message.set(r.message); this.load(); }, error: () => this.message.set('No fue posible cancelar') });
  }
}
