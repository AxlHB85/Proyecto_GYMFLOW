import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ApiService,
  MemberOverview,
  Measurement,
  MeasurementInput,
  TrainerInfo,
  TrainingAssignment
} from '../../shared/services/api.service';
import { DevicePreferencesService } from '../../shared/services/device-preferences.service';

@Component({
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="page member-page">
      <header class="welcome">
        <div><p class="eyebrow">MI ESPACIO</p><h1>{{ overview()?.member?.full_name || 'Mi entrenamiento' }}</h1>
          <p>Tu plan, tus indicaciones y tu progreso en un solo lugar.</p></div>
        @if (overview()?.membership; as membership) {
          <div class="membership-card">
            <span>MEMBRESÍA · {{ membership.plan_name }}</span>
            <strong [class.expired]="membership.days_remaining === 0">
              {{ membership.days_remaining > 0 ? membership.days_remaining : 'Vencida' }}
            </strong>
            @if (membership.days_remaining > 0) { <small>días restantes</small> }
            <small>Vence el {{ membership.end_date }}</small>
          </div>
        }
      </header>

      @if (overviewError()) { <p class="error" role="alert">{{ overviewError() }}</p> }
      @if (!loadingOverview() && overview() && !overview()?.membership_active) {
        <div class="membership-warning" role="alert">
          <strong>Advertencia: no tienes una membresía vigente.</strong>
          <span>Tu acceso a los servicios del gimnasio está inactivo. Consulta en recepción para renovar o activar tu membresía.</span>
        </div>
      }

      <section class="panel reminder-panel">
        <label class="reminder-setting">
          <input type="checkbox" [checked]="remindersEnabled()" [disabled]="savingReminderPreference()"
            (change)="saveReminderPreference($event)">
          <span>Mostrar recordatorios de membresía en este dispositivo</span>
        </label>
        <small>Esta preferencia se guarda localmente en el dispositivo.</small>
        @if (preferenceError()) { <p class="error" role="alert">{{ preferenceError() }}</p> }
      </section>

      @if (remindersEnabled() && overview()?.notifications?.length) {
        <section class="panel" aria-labelledby="member-notifications-title">
          <p class="eyebrow">AVISOS</p>
          <h2 id="member-notifications-title">Recordatorios</h2>
          <ul class="notification-list">
            @for (notification of overview()?.notifications ?? []; track $index) {
              <li><strong>{{ notification.title }}</strong><span>{{ notification.message }}</span></li>
            }
          </ul>
        </section>
      }

      <section class="panel">
        <div class="section-heading"><div><p class="eyebrow">PLANES DEL COACH</p><h2>Rutinas y alimentación</h2></div>
          <label class="date-picker">Fecha
            <input type="date" [value]="assignmentDate()" (change)="changeAssignmentDate($event)">
          </label>
        </div>
        @if (loadingAssignments()) { <p class="muted" role="status">Cargando las rutinas y alimentación del entrenador…</p> }
        @else if (assignmentsError()) { <p class="error" role="alert">{{ assignmentsError() }}</p> }
        @else if (assignments().length) {
          <div class="daily-grid">
            @for (item of assignments(); track item.id) {
              <article class="daily-card" [class.diet]="item.assignment_type === 'diet'">
                <span>{{ item.assignment_type === 'routine' ? 'RUTINA DE HOY' : 'ALIMENTACIÓN DE HOY' }}</span>
                <h3>{{ item.title }}</h3>
                <p class="details">{{ item.details }}</p>
                <small>Preparado por {{ item.trainer_name }}</small>
                @if (item.status === 'rejected') {
                  <p class="review-note">Rechazaste esta asignación: {{ item.member_request }}</p>
                } @else if (item.status === 'change_requested') {
                  <p class="review-note">Solicitud enviada: {{ item.member_request }}</p>
                } @else if (item.status === 'accepted') {
                  <p class="review-note accepted">Asignación aceptada</p>
                } @else {
                  <div class="review-actions">
                    <button type="button" (click)="reviewAssignment(item.id, 'accepted')">Aceptar</button>
                    <button type="button" class="danger-action" (click)="openRejection(item.id)">Rechazar / solicitar cambio</button>
                  </div>
                }
              </article>
            }
          </div>
        } @else {
          <p class="muted">El entrenador todavía no ha asignado rutinas ni alimentación para esta fecha.</p>
        }
      </section>

      <section class="panel">
        <div class="section-heading"><div><p class="eyebrow">TU EQUIPO</p><h2>Entrenadores</h2></div></div>
        @if (overview()?.trainers?.length) {
          <div class="trainer-list">
            @for (trainer of overview()?.trainers ?? []; track trainer.id) {
              <article><span class="trainer-mark">{{ trainer.full_name.slice(0, 1).toUpperCase() }}</span>
                <div><strong>{{ trainer.full_name }}</strong><small>{{ trainer.discipline }}</small></div>
                <button type="button" class="danger-action" (click)="removeTrainer(trainer.id)">Dejar este entrenador</button>
              </article>
            }
          </div>
        } @else { <p class="muted">Aún no tienes un entrenador asignado.</p> }
        @if (availableTrainers().length) {
          <div class="assign-trainer">
            <label>Asignarme a otro entrenador
              <select [ngModel]="selectedTrainerId" name="selectedTrainer" (ngModelChange)="selectedTrainerId = $event">
                <option [ngValue]="0" disabled>Selecciona un entrenador</option>
                @for (trainer of availableTrainers(); track trainer.id) {
                  <option [ngValue]="trainer.id">{{ trainer.full_name }} · {{ trainer.discipline }}</option>
                }
              </select>
            </label>
            <button type="button" [disabled]="!selectedTrainerId" (click)="assignTrainer()">Cambiar / asignar entrenador</button>
          </div>
        }
      </section>

      <section class="panel progress-panel">
        <div class="section-heading"><div><p class="eyebrow">PROGRESO</p><h2>Registra tus medidas</h2>
          <p>Comparte tu peso, estatura u otra información útil con tu entrenador.</p></div></div>
        <form class="measurement-form" (ngSubmit)="saveMeasurement()">
          <label>Peso (kg)<input name="weight" type="number" min="1" max="500" step="0.1" [(ngModel)]="measurement.weight_kg"></label>
          <label>Estatura (cm)<input name="height" type="number" min="1" max="300" step="0.1" [(ngModel)]="measurement.height_cm"></label>
          <label class="notes">Notas para tu entrenador<textarea name="notes" rows="3" maxlength="500" [(ngModel)]="measurement.notes"
            placeholder="Objetivos, lesiones, energía o cualquier detalle importante."></textarea></label>
          <button type="submit" [disabled]="savingMeasurement()">{{ savingMeasurement() ? 'Guardando…' : 'Guardar medidas' }}</button>
        </form>
        @if (measurementError()) { <p class="error" role="alert">{{ measurementError() }}</p> }
        @if (measurementNotice()) { <p class="success" role="status">{{ measurementNotice() }}</p> }
        @if (measurements().length) {
          <h3 class="history-heading">Historial reciente</h3>
          <div class="table-wrap">
            <table><thead><tr><th>Fecha</th><th>Peso</th><th>Estatura</th><th>Notas</th></tr></thead>
              <tbody>@for (item of measurements(); track item.id) {
                <tr><td>{{ item.measured_on }}</td><td>{{ item.weight_kg ? item.weight_kg + ' kg' : '—' }}</td>
                  <td>{{ item.height_cm ? item.height_cm + ' cm' : '—' }}</td><td>{{ item.notes || '—' }}</td></tr>
              }</tbody>
            </table>
          </div>
        }
      </section>
    </section>
  `,
  styles: [`
    .member-page { display: grid; gap: 20px; }
    .welcome { display: flex; justify-content: space-between; align-items: flex-start; gap: 22px; padding: 24px; border: 1px solid var(--border); border-radius: 17px; background: radial-gradient(ellipse at 87% 20%, #ffff0016, transparent 38%), var(--surface); }
    .welcome > div > p:last-child, .section-heading > div > p:last-child, .muted { color: var(--muted); }
    .eyebrow { margin: 0 0 7px; color: var(--primary); font-size: .67rem; font-weight: 800; letter-spacing: .13em; }
    .welcome h1 { margin: 0; }
    .membership-card { min-width: 190px; display: grid; gap: 3px; justify-items: end; padding: 13px 15px; border: 1px solid #ffff0038; border-radius: 12px; background: #ffff000a; }
    .membership-card span { color: var(--muted); font-size: .65rem; font-weight: 800; letter-spacing: .08em; }
    .membership-card strong { color: var(--success); font-size: 1.7rem; }
    .membership-card strong.expired { color: var(--danger); font-size: 1.3rem; }
    .membership-card small { color: var(--muted); font-size: .72rem; }
    .membership-warning { display: grid; gap: 5px; padding: 14px 17px; border: 1px solid rgba(255,119,119,.4); border-radius: 12px; background: rgba(255,119,119,.09); color: #ffb0b0; font-size: .84rem; }
    .membership-warning strong { color: var(--danger); }
    .panel { padding: clamp(18px, 3vw, 26px); border: 1px solid var(--border); border-radius: 16px; background: var(--surface); }
    .reminder-panel { display: grid; gap: 7px; }
    .reminder-setting { display: flex; align-items: center; gap: 10px; }
    .reminder-setting input { width: 18px; min-height: 18px; accent-color: var(--primary); }
    .reminder-panel small { color: var(--muted); }
    .notification-list { display: grid; gap: 10px; padding-left: 20px; }
    .notification-list li { padding-left: 4px; }
    .notification-list span { display: block; margin-top: 3px; color: var(--muted); }
    .section-heading { display: flex; justify-content: space-between; align-items: flex-start; gap: 15px; margin-bottom: 20px; }
    .section-heading h2 { margin: 0; color: var(--text); }
    .today { color: var(--muted); font-size: .78rem; }
    .date-picker { min-width: 180px; }
    .daily-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 13px; }
    .daily-card { padding: 17px; border: 1px solid #ffff0033; border-radius: 12px; background: #222326; }
    .daily-card.diet { border-color: #9edbca44; }
    .daily-card > span { color: var(--primary); font-size: .65rem; font-weight: 850; letter-spacing: .1em; }
    .daily-card.diet > span { color: #9edbca; }
    .daily-card h3 { margin: 7px 0 9px; }
    .daily-card .details { color: #dededb; white-space: pre-wrap; }
    .daily-card small { color: var(--muted); }
    .trainer-list { display: flex; flex-wrap: wrap; gap: 12px; }
    .trainer-list article { display: flex; align-items: center; gap: 11px; min-width: 215px; padding: 12px; border: 1px solid var(--border); border-radius: 11px; }
    .trainer-mark { width: 36px; height: 36px; display: grid; place-items: center; border-radius: 50%; background: #ffff0014; color: var(--primary); font-weight: 850; }
    .trainer-list article div { display: grid; gap: 2px; }
    .trainer-list small { color: var(--muted); }
    .trainer-list article button { margin-left: auto; }
    .assign-trainer { display: flex; align-items: end; gap: 12px; margin-top: 16px; }
    .assign-trainer label { min-width: 280px; }
    .assign-trainer button { min-height: 43px; }
    .review-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .review-actions button, .danger-action { border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; background: #2b2c30; color: var(--text); cursor: pointer; font-size: .72rem; }
    .review-actions button:first-child { border-color: rgba(182,232,154,.45); color: var(--success); }
    .danger-action { color: #ff9d9d; }
    .review-note { margin: 10px 0 0; color: #ffb0b0; font-size: .78rem; }
    .review-note.accepted { color: var(--success); }
    .measurement-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; align-items: end; }
    label { display: grid; gap: 7px; color: #dededb; font-size: .78rem; font-weight: 700; }
    input, textarea { width: 100%; min-height: 43px; border: 1px solid var(--border); border-radius: 9px; padding: 9px 12px; background: #222326; color: var(--text); }
    .notes { grid-column: span 2; }
    textarea { resize: vertical; }
    .measurement-form button { min-height: 43px; justify-self: start; }
    .history-heading { margin-top: 24px; }
    .table-wrap { overflow: auto; border: 1px solid var(--border); border-radius: 10px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 11px 13px; border-bottom: 1px solid var(--border); text-align: left; }
    th { color: var(--muted); font-size: .7rem; }
    .error { color: var(--danger) !important; }
    .success { color: var(--success) !important; }
    @media (max-width: 620px) { .welcome { flex-direction: column; } .membership-card { justify-items: start; } .measurement-form { grid-template-columns: 1fr; } .notes { grid-column: auto; } }
  `]
})
export class Member implements OnInit {
  private readonly api = inject(ApiService);
  private readonly devicePreferences = inject(DevicePreferencesService);
  readonly overview = signal<MemberOverview | null>(null);
  readonly measurements = signal<Measurement[]>([]);
  readonly loadingOverview = signal(true);
  readonly savingMeasurement = signal(false);
  readonly availableTrainers = signal<TrainerInfo[]>([]);
  readonly assignments = signal<TrainingAssignment[]>([]);
  readonly assignmentDate = signal(this.today());
  readonly loadingAssignments = signal(false);
  readonly assignmentsError = signal('');
  readonly overviewError = signal('');
  readonly measurementError = signal('');
  readonly measurementNotice = signal('');
  readonly remindersEnabled = signal(true);
  readonly savingReminderPreference = signal(false);
  readonly preferenceError = signal('');
  measurement: MeasurementInput = { weight_kg: null, height_cm: null, notes: '' };
  selectedTrainerId = 0;
  ngOnInit(): void {
    this.loadOverview();
    this.loadAssignments();
    this.loadMeasurements();
    this.loadAvailableTrainers();
    void this.loadReminderPreference();
  }

  async saveReminderPreference(event: Event): Promise<void> {
    const enabled = (event.target as HTMLInputElement).checked;
    this.savingReminderPreference.set(true);
    this.preferenceError.set('');
    try {
      await this.devicePreferences.setMembershipRemindersEnabled(enabled);
      this.remindersEnabled.set(enabled);
    } catch {
      this.preferenceError.set('No se pudo guardar la preferencia en este dispositivo.');
    } finally {
      this.savingReminderPreference.set(false);
    }
  }

  private async loadReminderPreference(): Promise<void> {
    try {
      this.remindersEnabled.set(await this.devicePreferences.membershipRemindersEnabled());
    } catch {
      this.preferenceError.set('No se pudo leer la preferencia guardada en este dispositivo.');
    }
  }

  reviewAssignment(id: number, status: 'accepted' | 'rejected' | 'change_requested'): void {
    let request = '';
    if (status !== 'accepted') {
      request = prompt('Explica el motivo del rechazo o el cambio solicitado:', '')?.trim() ?? '';
      if (!request) return;
    }
    this.api.reviewTrainingAssignment(id, { status, request }).subscribe({
      next: () => {
        this.loadOverview();
        this.loadAssignments();
      },
      error: error => this.overviewError.set(error?.error?.message ?? 'No se pudo enviar tu respuesta.')
    });
  }

  openRejection(id: number): void {
    this.reviewAssignment(id, 'rejected');
  }

  changeAssignmentDate(event: Event): void {
    const date = (event.target as HTMLInputElement).value;
    if (!date) return;
    this.assignmentDate.set(date);
    this.loadAssignments();
  }

  removeTrainer(trainerId: number): void {
    this.api.removeTrainer(trainerId).subscribe({
      next: () => {
        this.loadOverview();
        this.loadAvailableTrainers();
      },
      error: error => this.overviewError.set(error?.error?.message ?? 'No se pudo retirar al entrenador.')
    });
  }

  assignTrainer(): void {
    if (!this.selectedTrainerId) return;
    this.api.assignTrainer(this.selectedTrainerId).subscribe({
      next: () => {
        this.selectedTrainerId = 0;
        this.loadOverview();
        this.loadAvailableTrainers();
      },
      error: error => this.overviewError.set(error?.error?.message ?? 'No se pudo asignar al entrenador.')
    });
  }

  saveMeasurement(): void {
    this.savingMeasurement.set(true);
    this.measurementError.set('');
    this.measurementNotice.set('');
    this.api.addMemberMeasurement(this.measurement).subscribe({
      next: response => {
        this.measurementNotice.set(response.message);
        this.measurement = { weight_kg: null, height_cm: null, notes: '' };
        this.savingMeasurement.set(false);
        this.loadMeasurements();
        this.loadOverview();
      },
      error: error => {
        this.measurementError.set(error?.error?.message ?? 'No se pudieron guardar tus medidas.');
        this.savingMeasurement.set(false);
      }
    });
  }

  private loadOverview(): void {
    this.loadingOverview.set(true);
    this.api.memberOverview().subscribe({
      next: response => {
        this.overview.set(response.data);
        this.loadingOverview.set(false);
      },
      error: error => {
        this.overviewError.set(error?.error?.message ?? 'No se pudo cargar tu información.');
        this.loadingOverview.set(false);
      }
    });
  }

  private loadMeasurements(): void {
    this.api.memberMeasurements().subscribe({
      next: response => this.measurements.set(response.data),
      error: () => this.measurementError.set('No se pudo cargar tu historial de medidas.')
    });
  }

  private loadAvailableTrainers(): void {
    this.api.availableTrainers().subscribe({
      next: response => this.availableTrainers.set(response.data),
      error: () => this.availableTrainers.set([])
    });
  }

  private loadAssignments(): void {
    this.loadingAssignments.set(true);
    this.assignmentsError.set('');
    this.api.memberAssignments(this.assignmentDate()).subscribe({
      next: response => {
        this.assignments.set(response.data);
        this.loadingAssignments.set(false);
      },
      error: error => {
        this.assignmentsError.set(error?.error?.message ?? 'No se pudieron cargar las rutinas y alimentación.');
        this.loadingAssignments.set(false);
      }
    });
  }

  private today(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
}
