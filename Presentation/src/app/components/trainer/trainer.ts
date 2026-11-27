import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import {
  ApiService,
  Measurement,
  TrainingAssignment,
  TrainingAssignmentInput,
  TrainerClient
} from '../../shared/services/api.service';

@Component({
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="page trainer-page">
      <header class="heading">
        <div><p class="eyebrow">ESPACIO DEL ENTRENADOR</p><h1>Clientes y planes diarios</h1>
          <p>Asigna socios a tu cartera y prepara sus rutinas y alimentación.</p></div>
      </header>

      <section class="panel">
        <div class="section-title"><div><p class="eyebrow">MIS CLIENTES</p><h2>Socios asignados</h2></div>
          <span class="count">{{ clients().length }} clientes</span></div>
        <div class="search">
          <label for="client-search">Agregar un socio por nombre</label>
          <input id="client-search" type="search" [value]="searchText()" (input)="searchClients($event)"
            placeholder="Escribe al menos 2 letras para buscar socios">
          @if (searching()) { <p class="muted" role="status">Buscando socios…</p> }
          @if (searchError()) { <p class="error" role="alert">{{ searchError() }}</p> }
          @if (matches().length) {
            <ul class="matches">
              @for (match of matches(); track match.id) {
                <li><span><strong>{{ match.full_name }}</strong><small>Documento: {{ match.document_id }}</small></span>
                  <button type="button" (click)="addClient(match)" [disabled]="addingClient()">{{ addingClient() ? 'Agregando…' : 'Agregar' }}</button>
                </li>
              }
            </ul>
          }
        </div>
        @if (clientError()) { <p class="error" role="alert">{{ clientError() }}</p> }
        @if (clientNotice()) { <p class="success" role="status">{{ clientNotice() }}</p> }
        @if (clients().length) {
          <div class="client-list">
            @for (client of clients(); track client.id) {
              <button type="button" class="client-chip" [class.selected]="selectedClient()?.id === client.id" (click)="selectClient(client)">
                <strong>{{ client.full_name }}</strong><small>{{ client.document_id }}</small>
              </button>
            }
          </div>
        } @else if (!loadingClients()) {
          <p class="muted">Aún no tienes socios asignados. Busca uno arriba para agregarlo.</p>
        }
        @if (selectedClient(); as client) {
          <section class="progress">
            <div class="section-title"><div><p class="eyebrow">PROGRESO DEL CLIENTE</p><h3>{{ client.full_name }}</h3></div></div>
            @if (loadingMeasurements()) { <p class="muted" role="status">Cargando medidas…</p> }
            @else if (clientMeasurements().length) {
              <div class="table-wrap">
                <table><thead><tr><th>Fecha</th><th>Peso</th><th>Estatura</th><th>Notas</th></tr></thead>
                  <tbody>@for (item of clientMeasurements(); track item.id) {
                    <tr><td>{{ item.measured_on }}</td><td>{{ item.weight_kg ? item.weight_kg + ' kg' : '—' }}</td>
                      <td>{{ item.height_cm ? item.height_cm + ' cm' : '—' }}</td><td>{{ item.notes || '—' }}</td></tr>
                  }</tbody>
                </table>
              </div>
            } @else { <p class="muted">Este cliente todavía no ha registrado medidas.</p> }
            @if (measurementError()) { <p class="error" role="alert">{{ measurementError() }}</p> }
          </section>
        }
      </section>

      <section class="panel">
        <div class="section-title"><div><p class="eyebrow">PLANIFICACIÓN</p><h2>Asignar rutina o alimentación</h2></div></div>
        @if (!clients().length) {
          <p class="muted">Primero agrega un socio a tu lista de clientes.</p>
        } @else {
          <form class="assignment-form" (ngSubmit)="saveAssignment()">
            <label>Socio
              <select name="client" [(ngModel)]="form.member_id" required>
                <option [ngValue]="0" disabled>Selecciona un cliente</option>
                @for (client of clients(); track client.id) { <option [ngValue]="client.id">{{ client.full_name }}</option> }
              </select>
            </label>
            <label>Tipo
              <select name="type" [(ngModel)]="form.assignment_type">
                <option value="routine">Rutina del día</option><option value="diet">Alimentación del día</option>
              </select>
            </label>
            <label>Fecha
              <input name="date" type="date" [(ngModel)]="form.assigned_for" required>
            </label>
            <label class="wide">Título
              <input name="title" [(ngModel)]="form.title" required maxlength="150" placeholder="Ej. Fuerza tren superior">
            </label>
            <label class="wide">Detalle
              <textarea name="details" [(ngModel)]="form.details" required rows="5"
                placeholder="Ejercicios, series y repeticiones; o comidas, porciones e indicaciones."></textarea>
            </label>
            <button type="submit" [disabled]="saving() || !form.member_id">{{ saving() ? 'Guardando…' : 'Guardar asignación' }}</button>
          </form>
        }
        @if (assignmentError()) { <p class="error" role="alert">{{ assignmentError() }}</p> }
        @if (assignmentNotice()) { <p class="success" role="status">{{ assignmentNotice() }}</p> }
      </section>

      <section class="panel">
        <div class="section-title">
          <div><p class="eyebrow">AGENDA</p><h2>Rutinas y alimentación</h2></div>
          <label class="date-filter">Mostrar fecha <input type="date" [value]="selectedDate()" (change)="changeDate($event)"></label>
        </div>
        @if (loadingAssignments()) { <p class="muted" role="status">Cargando planes…</p> }
        @else if (!assignments().length) { <p class="muted">No hay rutinas o dietas asignadas para esta fecha.</p> }
        @else {
          <div class="assignment-list">
            @for (item of assignments(); track item.id) {
              <article class="assignment-card">
                <span class="tag" [class.diet]="item.assignment_type === 'diet'">{{ item.assignment_type === 'routine' ? 'RUTINA' : 'ALIMENTACIÓN' }}</span>
                <p class="member-name">{{ item.full_name }}</p><h3>{{ item.title }}</h3>
                <p class="details">{{ item.details }}</p>
              </article>
            }
          </div>
        }
      </section>
    </section>
  `,
  styles: [`
    .trainer-page { display: grid; gap: 20px; }
    .heading { padding: 8px 0 3px; }
    .heading > div > p:last-child, .muted { color: var(--muted); }
    .eyebrow { margin: 0 0 6px; color: var(--primary); font-size: .67rem; font-weight: 800; letter-spacing: .13em; }
    .panel { padding: clamp(18px, 3vw, 26px); border: 1px solid var(--border); border-radius: 16px; background: var(--surface); }
    .section-title { display: flex; align-items: flex-start; justify-content: space-between; gap: 15px; margin-bottom: 20px; }
    .section-title h2 { margin: 0; color: var(--text); }
    .count { color: var(--muted); font-size: .77rem; }
    label { display: grid; gap: 7px; color: #dededb; font-size: .78rem; font-weight: 700; }
    input, select, textarea { width: 100%; min-height: 43px; border: 1px solid var(--border); border-radius: 9px; padding: 9px 12px; background: #222326; color: var(--text); }
    textarea { resize: vertical; }
    .search { max-width: 680px; }
    .matches { display: grid; gap: 7px; max-height: 230px; overflow: auto; margin: 8px 0; padding: 0; list-style: none; }
    .matches li { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 12px; border: 1px solid var(--border); border-radius: 9px; }
    .matches li span { display: grid; gap: 2px; }
    .matches small, .client-chip small { display: block; color: var(--muted); font-size: .72rem; }
    .client-list { display: flex; flex-wrap: wrap; gap: 9px; margin-top: 16px; }
    .client-chip { display: grid; gap: 3px; border: 1px solid var(--border) !important; text-align: left; }
    .client-chip.selected { border-color: var(--primary) !important; }
    .progress { margin-top: 20px; padding-top: 17px; border-top: 1px solid var(--border); }
    .progress h3 { margin: 0; color: var(--text); }
    .assignment-form { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 15px; align-items: end; }
    .assignment-form .wide { grid-column: span 3; }
    .assignment-form button { min-height: 43px; }
    .date-filter { min-width: 180px; }
    .assignment-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 13px; }
    .assignment-card { padding: 17px; border: 1px solid var(--border); border-radius: 12px; background: #222326; }
    .tag { color: var(--primary); font-size: .65rem; font-weight: 850; letter-spacing: .1em; }
    .tag.diet { color: #9edbca; }
    .member-name { margin: 8px 0 0; color: var(--muted); font-size: .78rem; }
    .assignment-card h3 { margin: 3px 0 8px; }
    .details { margin-bottom: 0; color: #d3d3d0; white-space: pre-wrap; }
    .error { color: var(--danger) !important; }
    .success { color: var(--success) !important; }
    @media (max-width: 700px) { .assignment-form { grid-template-columns: 1fr; } .assignment-form .wide { grid-column: auto; } .section-title { flex-direction: column; } }
  `]
})
export class Trainer implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private searchSubscription?: Subscription;
  private searchTimer?: ReturnType<typeof setTimeout>;
  readonly clients = signal<TrainerClient[]>([]);
  readonly matches = signal<TrainerClient[]>([]);
  readonly assignments = signal<TrainingAssignment[]>([]);
  readonly clientMeasurements = signal<Measurement[]>([]);
  readonly selectedClient = signal<TrainerClient | null>(null);
  readonly loadingClients = signal(true);
  readonly loadingAssignments = signal(false);
  readonly searching = signal(false);
  readonly loadingMeasurements = signal(false);
  readonly addingClient = signal(false);
  readonly saving = signal(false);
  readonly searchText = signal('');
  readonly selectedDate = signal(this.today());
  readonly searchError = signal('');
  readonly clientError = signal('');
  readonly clientNotice = signal('');
  readonly measurementError = signal('');
  readonly assignmentError = signal('');
  readonly assignmentNotice = signal('');
  form: TrainingAssignmentInput = {
    member_id: 0, assignment_type: 'routine', title: '', details: '', assigned_for: this.today()
  };

  ngOnInit(): void {
    this.loadClients();
    this.loadAssignments();
  }

  ngOnDestroy(): void {
    clearTimeout(this.searchTimer);
    this.searchSubscription?.unsubscribe();
  }

  searchClients(event: Event): void {
    const query = (event.target as HTMLInputElement).value.trim();
    this.searchText.set(query);
    this.searchError.set('');
    this.searchSubscription?.unsubscribe();
    clearTimeout(this.searchTimer);
    if (query.length < 2) {
      this.matches.set([]);
      this.searching.set(false);
      return;
    }
    this.searching.set(true);
    this.searchTimer = setTimeout(() => {
      this.searchSubscription = this.api.searchTrainerClients(query).subscribe({
        next: response => {
          this.matches.set(response.data);
          this.searching.set(false);
        },
        error: () => {
          this.searching.set(false);
          this.searchError.set('No se pudo buscar socios disponibles.');
        }
      });
    }, 220);
  }

  addClient(client: TrainerClient): void {
    this.addingClient.set(true);
    this.clientError.set('');
    this.clientNotice.set('');
    this.api.addTrainerClient(client.id).subscribe({
      next: response => {
        this.clientNotice.set(response.message);
        this.matches.set([]);
        this.searchText.set('');
        this.addingClient.set(false);
        this.loadClients();
      },
      error: error => {
        this.clientError.set(error?.error?.message ?? 'No se pudo agregar el socio.');
        this.addingClient.set(false);
      }
    });
  }

  selectClient(client: TrainerClient): void {
    this.selectedClient.set(client);
    this.form.member_id = client.id;
    this.measurementError.set('');
    this.loadingMeasurements.set(true);
    this.clientMeasurements.set([]);
    this.api.trainerMeasurements(client.id).subscribe({
      next: response => {
        this.clientMeasurements.set(response.data);
        this.loadingMeasurements.set(false);
      },
      error: error => {
        this.measurementError.set(error?.error?.message ?? 'No se pudieron cargar las medidas del cliente.');
        this.loadingMeasurements.set(false);
      }
    });
  }

  saveAssignment(): void {
    this.saving.set(true);
    this.assignmentError.set('');
    this.assignmentNotice.set('');
    this.api.createTrainingAssignment(this.form).subscribe({
      next: response => {
        this.assignmentNotice.set(response.message);
        this.form = { ...this.form, title: '', details: '' };
        this.saving.set(false);
        this.loadAssignments();
      },
      error: error => {
        this.assignmentError.set(error?.error?.message ?? 'No se pudo guardar la asignación.');
        this.saving.set(false);
      }
    });
  }

  changeDate(event: Event): void {
    const date = (event.target as HTMLInputElement).value;
    this.selectedDate.set(date);
    this.form.assigned_for = date;
    this.loadAssignments();
  }

  private loadClients(): void {
    this.loadingClients.set(true);
    this.api.trainerClients().subscribe({
      next: response => {
        this.clients.set(response.data);
        this.loadingClients.set(false);
      },
      error: () => {
        this.clientError.set('No se pudieron cargar tus clientes.');
        this.loadingClients.set(false);
      }
    });
  }

  private loadAssignments(): void {
    this.loadingAssignments.set(true);
    this.api.trainerAssignments(this.selectedDate()).subscribe({
      next: response => {
        this.assignments.set(response.data);
        this.loadingAssignments.set(false);
      },
      error: () => {
        this.assignmentError.set('No se pudieron cargar las rutinas y dietas.');
        this.loadingAssignments.set(false);
      }
    });
  }

  private today(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
}
