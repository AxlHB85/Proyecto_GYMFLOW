import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import {
  ApiService,
  MemberCondition,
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
        <div><p class="eyebrow">ESPACIO DEL ENTRENADOR</p><h1>Socios y planes diarios</h1>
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
              <div class="client-entry">
                <button type="button" class="client-chip" [class.selected]="selectedClient()?.id === client.id" (click)="selectClient(client)">
                  <strong>{{ client.full_name }}</strong><small>{{ client.document_id }}</small>
                </button>
                <button type="button" class="remove-client" (click)="removeClient(client)">Quitar</button>
              </div>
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
            <section class="conditions">
              <div class="section-title"><div><p class="eyebrow">SALUD Y SEGURIDAD</p><h3>Afectaciones y restricciones</h3></div></div>
              <form class="condition-form" (ngSubmit)="saveCondition()">
                <label>Afectación o restricción
                  <input name="conditionTitle" [(ngModel)]="conditionForm.title" maxlength="150" required
                    placeholder="Ej. Lesión de rodilla">
                </label>
                <label>Detalles relevantes
                  <textarea name="conditionDetails" [(ngModel)]="conditionForm.details" rows="3" maxlength="10000" required
                    placeholder="Anota lo que el socio te comunicó y las precauciones indicadas."></textarea>
                </label>
                <button type="submit" [disabled]="savingCondition()">{{ savingCondition() ? 'Guardando…' : 'Registrar afectación' }}</button>
              </form>
              @if (conditionError()) { <p class="error" role="alert">{{ conditionError() }}</p> }
              @if (conditionNotice()) { <p class="success" role="status">{{ conditionNotice() }}</p> }
              @if (loadingConditions()) { <p class="muted" role="status">Cargando afectaciones…</p> }
              @else if (clientConditions().length) {
                <div class="condition-list">
                  @for (condition of clientConditions(); track condition.id) {
                    <article><strong>{{ condition.title }}</strong>
                      <small>{{ condition.recorded_on }} · Registrado por {{ condition.coach_name }}</small>
                      <p>{{ condition.details }}</p>
                    </article>
                  }
                </div>
              } @else { <p class="muted">No hay afectaciones registradas para este socio.</p> }
            </section>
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
        <div class="week-navigation" aria-label="Seleccionar día de la semana">
          <button type="button" class="week-arrow" (click)="moveWeek(-7)" aria-label="Semana anterior">‹</button>
          @for (day of weekDays(); track day.date) {
            <button type="button" class="week-day" [class.selected]="day.date === selectedDate()"
              [attr.aria-pressed]="day.date === selectedDate()" (click)="selectDate(day.date)">
              {{ day.label }}
            </button>
          }
          <button type="button" class="week-arrow" (click)="moveWeek(7)" aria-label="Semana siguiente">›</button>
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
                @if (item.member_request) {
                  <p class="member-request">Solicitud del socio: {{ item.member_request }}</p>
                }
                <div class="assignment-actions">
                  <button type="button" (click)="editAssignment(item)">Modificar</button>
                  <button type="button" class="delete-action" (click)="deleteAssignment(item)">Eliminar</button>
                </div>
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
    .client-entry { display: flex; align-items: stretch; gap: 5px; }
    .remove-client, .assignment-actions button { border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; background: #2b2c30; color: var(--text); cursor: pointer; font-size: .72rem; }
    .remove-client, .assignment-actions .delete-action { color: #ff9d9d; }
    .progress { margin-top: 20px; padding-top: 17px; border-top: 1px solid var(--border); }
    .progress h3 { margin: 0; color: var(--text); }
    .conditions { margin-top: 20px; padding-top: 17px; border-top: 1px solid var(--border); }
    .conditions h3 { margin: 0; color: var(--text); }
    .condition-form { display: grid; gap: 12px; }
    .condition-form input, .condition-form textarea { width: 100%; min-height: 43px; border: 1px solid var(--border); border-radius: 9px; padding: 9px 12px; background: #222326; color: var(--text); }
    .condition-form textarea { resize: vertical; }
    .condition-form button { min-height: 40px; justify-self: start; }
    .condition-list { display: grid; gap: 9px; margin-top: 12px; }
    .condition-list article { padding: 12px; border: 1px solid var(--border); border-radius: 9px; }
    .condition-list small { display: block; margin-top: 3px; color: var(--muted); font-size: .72rem; }
    .condition-list p { margin: 8px 0 0; white-space: pre-wrap; }
    .assignment-form { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 15px; align-items: end; }
    .assignment-form .wide { grid-column: span 3; }
    .assignment-form button { min-height: 43px; }
    .date-filter { min-width: 180px; }
    .week-navigation { display: grid; grid-template-columns: repeat(9, minmax(0, 1fr)); gap: 7px; margin: -5px 0 18px; }
    .week-navigation button { min-height: 39px; border: 1px solid var(--border); border-radius: 8px; background: #222326; color: var(--text); cursor: pointer; }
    .week-navigation .week-day { font-size: .73rem; }
    .week-navigation .week-day.selected { border-color: var(--primary); background: #ffff0014; color: var(--primary); font-weight: 800; }
    .week-navigation .week-arrow { font-size: 1.2rem; }
    .assignment-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 13px; }
    .assignment-card { padding: 17px; border: 1px solid var(--border); border-radius: 12px; background: #222326; }
    .tag { color: var(--primary); font-size: .65rem; font-weight: 850; letter-spacing: .1em; }
    .tag.diet { color: #9edbca; }
    .member-name { margin: 8px 0 0; color: var(--muted); font-size: .78rem; }
    .assignment-card h3 { margin: 3px 0 8px; }
    .details { margin-bottom: 0; color: #d3d3d0; white-space: pre-wrap; }
    .member-request { margin: 10px 0 0; padding: 8px; border-left: 3px solid #ff9d9d; background: rgba(255,157,157,.07); color: #ffc1c1; font-size: .78rem; }
    .assignment-actions { display: flex; gap: 8px; margin-top: 12px; }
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
  readonly clientConditions = signal<MemberCondition[]>([]);
  readonly selectedClient = signal<TrainerClient | null>(null);
  readonly loadingClients = signal(true);
  readonly loadingAssignments = signal(false);
  readonly searching = signal(false);
  readonly loadingMeasurements = signal(false);
  readonly loadingConditions = signal(false);
  readonly savingCondition = signal(false);
  readonly addingClient = signal(false);
  readonly saving = signal(false);
  readonly searchText = signal('');
  readonly selectedDate = signal(this.today());
  readonly searchError = signal('');
  readonly clientError = signal('');
  readonly clientNotice = signal('');
  readonly measurementError = signal('');
  readonly conditionError = signal('');
  readonly conditionNotice = signal('');
  readonly assignmentError = signal('');
  readonly assignmentNotice = signal('');
  form: TrainingAssignmentInput = {
    member_id: 0, assignment_type: 'routine', title: '', details: '', assigned_for: this.today()
  };
  conditionForm = { title: '', details: '' };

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

  removeClient(client: TrainerClient): void {
    if (!confirm(`¿Quitar a ${client.full_name} de tu cartera?`)) return;
    this.api.removeTrainerClient(client.id).subscribe({
      next: response => {
        this.clientNotice.set(response.message);
        if (this.selectedClient()?.id === client.id) this.selectedClient.set(null);
        this.loadClients();
      },
      error: error => this.clientError.set(error?.error?.message ?? 'No se pudo quitar al socio.')
    });
  }

  editAssignment(item: TrainingAssignment): void {
    const title = prompt('Nuevo título', item.title)?.trim();
    if (!title) return;
    const details = prompt('Nuevos detalles', item.details)?.trim();
    if (!details) return;
    const assignedFor = prompt('Fecha (AAAA-MM-DD)', item.assigned_for)?.trim();
    if (!assignedFor) return;
    this.api.updateTrainingAssignment(item.id, {
      member_id: item.member_id,
      assignment_type: item.assignment_type,
      title,
      details,
      assigned_for: assignedFor
    }).subscribe({
      next: response => {
        this.assignmentNotice.set(response.message);
        this.selectDate(assignedFor);
      },
      error: error => this.assignmentError.set(error?.error?.message ?? 'No se pudo modificar la asignación.')
    });
  }

  deleteAssignment(item: TrainingAssignment): void {
    if (!confirm(`¿Eliminar "${item.title}"?`)) return;
    this.api.deleteTrainingAssignment(item.id).subscribe({
      next: response => {
        this.assignmentNotice.set(response.message);
        this.loadAssignments();
      },
      error: error => this.assignmentError.set(error?.error?.message ?? 'No se pudo eliminar la asignación.')
    });
  }

  selectClient(client: TrainerClient): void {
    this.selectedClient.set(client);
    this.form.member_id = client.id;
    this.measurementError.set('');
    this.conditionError.set('');
    this.conditionNotice.set('');
    this.loadingMeasurements.set(true);
    this.loadingConditions.set(true);
    this.clientMeasurements.set([]);
    this.clientConditions.set([]);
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
    this.api.trainerClientConditions(client.id).subscribe({
      next: response => {
        this.clientConditions.set(response.data);
        this.loadingConditions.set(false);
      },
      error: error => {
        this.conditionError.set(error?.error?.message ?? 'No se pudieron cargar las afectaciones del socio.');
        this.loadingConditions.set(false);
      }
    });
  }

  saveCondition(): void {
    const client = this.selectedClient();
    if (!client || !this.conditionForm.title.trim() || !this.conditionForm.details.trim()) return;
    this.savingCondition.set(true);
    this.conditionError.set('');
    this.conditionNotice.set('');
    this.api.addTrainerClientCondition(client.id, {
      title: this.conditionForm.title.trim(),
      details: this.conditionForm.details.trim()
    }).subscribe({
      next: response => {
        this.conditionForm = { title: '', details: '' };
        this.savingCondition.set(false);
        this.selectClient(client);
        this.conditionNotice.set(response.message);
      },
      error: error => {
        this.conditionError.set(error?.error?.message ?? 'No se pudo registrar la afectación.');
        this.savingCondition.set(false);
      }
    });
  }

  saveAssignment(): void {
    this.saving.set(true);
    this.assignmentError.set('');
    this.assignmentNotice.set('');
    const assignedFor = this.form.assigned_for;
    this.api.createTrainingAssignment(this.form).subscribe({
      next: response => {
        this.assignmentNotice.set(response.message);
        this.form = { ...this.form, assigned_for: assignedFor, title: '', details: '' };
        this.saving.set(false);
        this.selectDate(assignedFor);
      },
      error: error => {
        this.assignmentError.set(error?.error?.message ?? 'No se pudo guardar la asignación.');
        this.saving.set(false);
      }
    });
  }

  changeDate(event: Event): void {
    const date = (event.target as HTMLInputElement).value;
    if (date) this.selectDate(date);
  }

  selectDate(date: string): void {
    this.selectedDate.set(date);
    this.form.assigned_for = date;
    this.loadAssignments();
  }

  moveWeek(days: number): void {
    const date = new Date(`${this.selectedDate()}T00:00:00`);
    date.setDate(date.getDate() + days);
    this.selectDate(this.formatDate(date));
  }

  weekDays(): { date: string; label: string }[] {
    const date = new Date(`${this.selectedDate()}T00:00:00`);
    const offset = date.getDay() === 0 ? -6 : 1 - date.getDay();
    date.setDate(date.getDate() + offset);
    const labelFormat = new Intl.DateTimeFormat('es', { weekday: 'short', day: 'numeric' });
    return Array.from({ length: 7 }, (_, index) => {
      const current = new Date(date);
      current.setDate(date.getDate() + index);
      return { date: this.formatDate(current), label: labelFormat.format(current) };
    });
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
    return this.formatDate(now);
  }

  private formatDate(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }
}
