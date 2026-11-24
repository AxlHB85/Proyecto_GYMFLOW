import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiService } from '../../shared/services/api.service';

@Component({
  standalone: true,
  template: `
    <section class="page">
      <h1>Socios</h1>
      <table>
        <thead><tr><th>ID</th><th>Documento</th><th>Nombre</th><th>Correo</th><th>Activo</th></tr></thead>
        <tbody>
          @for (item of members(); track item.id) {
            <tr><td>{{ item.id }}</td><td>{{ item.document_id }}</td><td>{{ item.full_name }}</td><td>{{ item.email }}</td><td>{{ item.active ? 'Sí' : 'No' }}</td></tr>
          }
        </tbody>
      </table>
    </section>
  `,
  styles: [`.page{padding:24px}table{width:100%;background:white;border-collapse:collapse}th,td{padding:12px;border-bottom:1px solid #ddd;text-align:left}`]
})
export class Crud implements OnInit {
  private api = inject(ApiService);
  members = signal<any[]>([]);
  ngOnInit() { this.api.list<any>('members').subscribe(r => this.members.set(r.data)); }
}
