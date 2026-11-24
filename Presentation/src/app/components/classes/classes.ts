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
            <p>{{ item.discipline }} · {{ item.starts_at }}</p>
            <p>Cupos: {{ item.booked_count }} / {{ item.capacity }}</p>
          </article>
        }
      </div>
    </section>
  `,
  styles: [`.page{padding:24px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}.grid article{background:white;padding:16px;border-radius:10px}`]
})
export class Classes implements OnInit {
  private api = inject(ApiService);
  classes = signal<any[]>([]);
  ngOnInit() { this.api.list<any>('classes').subscribe(r => this.classes.set(r.data)); }
}
