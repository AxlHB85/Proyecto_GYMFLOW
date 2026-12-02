import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiService } from '../../shared/services/api.service';

@Component({
  standalone: true,
  template: `
    <section class="page">
      <h1>Clases</h1>
      <div class="grid">
        @for (item of classes(); track item.id) {
          <article>
            <h2>{{ item.name }}</h2>
            <p>{{ item.discipline }} · {{ formatDateTime(item.starts_at) }} – {{ formatDateTime(item.ends_at) }}</p>
            <p>Inscripciones: {{ formatDateTime(item.registration_opens_at) }} – {{ formatDateTime(item.registration_closes_at) }}</p>
            <p>Cupos: {{ item.booked_count }} / {{ item.capacity }}</p>
          </article>
        }
      </div>
    </section>
  `,
  styles: [`.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}`]
})
export class Classes implements OnInit {
  private api = inject(ApiService);
  classes = signal<any[]>([]);
  ngOnInit() { this.api.list<any>('classes').subscribe(r => this.classes.set(r.data)); }
  formatDateTime(value: string): string {
    const date = new Date(`${value.replace(' ', 'T')}Z`);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat('es-CR', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }
}
