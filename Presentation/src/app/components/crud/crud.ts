import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import {
  ApiService,
  AccountInput,
  FacilityAccessOption,
  GymClass,
  GymClassInput,
  MemberSearchResult,
  Plan,
  TrainerClient,
  TrainerInfo
} from '../../shared/services/api.service';

type AccountRole = 'Admin' | 'Coach' | 'Member';

interface UserAccount {
  id: number;
  username: string;
  full_name: string;
  role: AccountRole;
  pendingRole: AccountRole;
  active: boolean | number;
  membership_active: boolean | number;
}

interface GymClassForm {
  trainer_id: number;
  name: string;
  discipline: string;
  starts_at: string;
  ends_at: string;
  registration_opens_at: string;
  registration_closes_at: string;
  capacity: number;
}

@Component({
  standalone: true,
  imports: [FormsModule, DatePipe],
  template: `
    <section class="page admin-page">
      <header class="page-heading">
        <div><p class="eyebrow">GESTIÓN DEL GIMNASIO</p><h1>Socios y cuentas</h1>
          <p>Los socios y sus usuarios son la misma persona, vinculada a su cuenta de acceso.</p></div>
      </header>

      <section class="panel" aria-labelledby="membership-title">
        <div class="panel-heading"><div><p class="eyebrow">RECEPCIÓN</p><h2 id="membership-title">Buscar socio y vencimiento</h2></div></div>
        <label for="member-search">Nombre del socio</label>
        <div class="search-wrap">
          <input id="member-search" type="search" autocomplete="off" placeholder="Escribe al menos 2 letras, por ejemplo Axel"
            [value]="searchText()" (input)="searchMembers($event)" aria-controls="member-suggestions">
          @if (searching()) { <span class="search-status" role="status">Buscando…</span> }
          @if (suggestions().length) {
            <ul id="member-suggestions" class="suggestions" role="listbox" aria-label="Socios encontrados">
              @for (member of suggestions(); track member.id) {
                <li role="option" [attr.aria-selected]="selectedMember()?.id === member.id">
                  <button type="button" (click)="selectMember(member)">
                    <strong>{{ member.full_name }}</strong><span>Documento: {{ member.document_id }}</span>
                  </button>
                </li>
              }
            </ul>
          }
        </div>
        @if (searchError()) { <p class="feedback error" role="alert">{{ searchError() }}</p> }
        @if (searchText().trim().length >= 2 && !searching() && !suggestions().length && !searchError() && !selectedMember()) {
          <p class="muted">No se encontraron socios con ese nombre.</p>
        }

        @if (selectedMember(); as member) {
          <article class="member-result">
            <div>
              <p class="eyebrow">SOCIO SELECCIONADO</p><h3>{{ member.full_name }}</h3>
              <p>{{ member.document_id }} · {{ member.phone || 'Sin teléfono' }} · {{ member.email || 'Sin correo' }}</p>
              @if (member.membership) {
                <p>Plan: <strong>{{ member.membership.plan_name }}</strong> · Vence: <strong>{{ member.membership.end_date | date:'longDate' }}</strong></p>
                <p>Acceso: <strong>{{ member.membership.facility_access_name }}</strong></p>
                <p class="days-left" [class.expired]="member.membership.days_remaining === 0">
                  {{ member.membership.days_remaining > 0 ? 'Días restantes: ' + member.membership.days_remaining : 'Membresía vencida' }}
                </p>
              } @else { <p>Este socio no tiene una membresía registrada.</p> }
              @if (!member.membership_active) {
                <p class="membership-status-warning" role="alert">Advertencia: no tiene una membresía vigente en este momento.</p>
              }
            </div>
            <form class="renew-form" (ngSubmit)="renewMembership()">
              <label for="renew-plan">Renovar con un plan</label>
              <select id="renew-plan" name="renewPlan" [(ngModel)]="renewPlanId" required>
                <option [ngValue]="0" disabled>Selecciona un plan</option>
                @for (plan of activePlans(); track plan.id) {
                  <option [ngValue]="plan.id">{{ plan.name }} · {{ plan.duration_days }} días · {{ money(plan.price) }}</option>
                }
              </select>
              <label for="renew-access">Nivel de acceso
                <select id="renew-access" name="renewAccess" [(ngModel)]="renewFacilityAccessCode" required>
                  @for (access of accessOptions(); track access.code) {
                    <option [value]="access.code">{{ access.name }}</option>
                  }
                </select>
              </label>
              <p class="price-preview">Total estimado: <strong>{{ money(membershipPrice(renewPlanId, renewFacilityAccessCode)) }}</strong></p>
              <button type="submit" [disabled]="savingRenewal() || !renewPlanId || !renewFacilityAccessCode">
                {{ savingRenewal() ? 'Guardando…' : 'Renovar membresía' }}
              </button>
            </form>
          </article>
        }
        @if (notice()) { <p class="feedback success" role="status">{{ notice() }}</p> }
      </section>

      <section class="panel" aria-labelledby="account-title">
        <div class="panel-heading"><div><p class="eyebrow">ADMINISTRACIÓN</p><h2 id="account-title">Crear cuenta</h2></div>
          <p>Elige si la cuenta será de administrador, entrenador o socio.</p></div>
        <form class="account-form" (ngSubmit)="createAccount()">
          <label>Rol
            <select name="role" [(ngModel)]="account.role">
              <option value="Member">Usuario (socio)</option><option value="Coach">Entrenador</option><option value="Admin">Administrador</option>
            </select>
          </label>
          <label>Nombre completo
            <input name="fullName" [(ngModel)]="account.full_name" required maxlength="150" autocomplete="name">
          </label>
          <label>Nombre de usuario
            <input name="username" [(ngModel)]="account.username" required maxlength="80" autocomplete="username">
          </label>
          <label>Contraseña inicial
            <input name="password" [(ngModel)]="account.password" required minlength="8" type="password" autocomplete="new-password">
          </label>
          <label>Teléfono
            <input name="phone" [(ngModel)]="account.phone" maxlength="20" autocomplete="tel">
          </label>
          @if (account.role === 'Member') {
            <label>Documento de identidad
              <input name="documentId" [(ngModel)]="account.document_id" required maxlength="20">
            </label>
            <label>Fecha de nacimiento
              <input name="birthDate" [(ngModel)]="account.birth_date" type="date" required>
            </label>
            <label>Correo electrónico
              <input name="email" [(ngModel)]="account.email" type="email" maxlength="150" autocomplete="email">
            </label>
            <label>Plan inicial de membresía
              <select name="planId" [(ngModel)]="account.plan_id" required>
                <option [ngValue]="0" disabled>Selecciona un plan</option>
                @for (plan of activePlans(); track plan.id) {
                  <option [ngValue]="plan.id">{{ plan.name }} · {{ plan.duration_days }} días · {{ money(plan.price) }}</option>
                }
              </select>
            </label>
            <label>Nivel de acceso
              <select name="facilityAccess" [(ngModel)]="account.facility_access_code" required>
                @for (access of accessOptions(); track access.code) {
                  <option [value]="access.code">{{ access.name }} · {{ access.description }} ({{ access.price_multiplier }}×)</option>
                }
              </select>
            </label>
            <p class="price-preview">Total estimado: <strong>{{ money(membershipPrice(account.plan_id ?? 0, account.facility_access_code ?? 'training')) }}</strong></p>
          }
          @if (account.role === 'Coach') {
            <label>Disciplina
              <input name="discipline" [(ngModel)]="account.discipline" required maxlength="100">
            </label>
            <label>Número de licencia
              <input name="licenseNumber" [(ngModel)]="account.license_number" required maxlength="50">
            </label>
          }
          <button type="submit" [disabled]="creatingAccount()">
            {{ creatingAccount() ? 'Creando…' : 'Crear cuenta' }}
          </button>
        </form>
        @if (accountError()) { <p class="feedback error" role="alert">{{ accountError() }}</p> }
        @if (accountNotice()) { <p class="feedback success" role="status">{{ accountNotice() }}</p> }
      </section>

      <section class="panel" aria-labelledby="roles-title">
        <div class="panel-heading"><div><p class="eyebrow">PERMISOS</p><h2 id="roles-title">Roles de las cuentas</h2></div></div>
        <label for="role-search">Buscar por nombre, usuario, correo o documento</label>
        <input id="role-search" type="search" autocomplete="off" placeholder="Escribe al menos 2 caracteres"
          [value]="roleSearchQuery()" (input)="searchRoleUsers($event)">
        @if (roleSearchLoading()) { <p class="muted" role="status">Buscando cuentas…</p> }
        @if (usersError()) { <p class="feedback error" role="alert">{{ usersError() }}</p> }
        @if (usersNotice()) { <p class="feedback success" role="status">{{ usersNotice() }}</p> }
        @if (roleSearchQuery().trim().length < 2) {
          <p class="muted">Busca una cuenta para consultar o cambiar su rol.</p>
        } @else if (!roleSearchLoading()) {
          <div class="table-wrap">
            <table>
              <thead><tr><th>Usuario</th><th>Rol actual</th><th>Estado</th><th>Nuevo rol</th><th></th></tr></thead>
              <tbody>
                @for (user of users(); track user.id) {
                  <tr>
                    <td><strong>{{ user.full_name || user.username }}</strong><small class="username">{{ user.username }}</small></td>
                    <td>{{ roleLabel(user.role) }}</td>
                    <td>
                      <span class="account-status" [class.inactive]="!user.active">{{ user.active ? 'Cuenta activa' : 'Cuenta inactiva' }}</span>
                      @if (user.role === 'Member' && !user.membership_active) {
                        <small class="membership-status-warning">Sin membresía vigente · acceso limitado</small>
                      }
                    </td>
                    <td><select [name]="'role-' + user.id" [(ngModel)]="user.pendingRole">
                      <option value="Admin">Administrador</option><option value="Coach">Entrenador</option><option value="Member">Usuario (socio)</option>
                    </select></td>
                    <td class="user-actions">
                      <button type="button" (click)="saveRole(user)" [disabled]="user.pendingRole === user.role">Guardar rol</button>
                      <button type="button" class="account-toggle" (click)="setAccountActive(user, !user.active)"
                        [disabled]="changingUserId() === user.id">
                        {{ changingUserId() === user.id ? 'Guardando…' : user.active ? 'Desactivar' : 'Activar' }}
                      </button>
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="5">No se encontraron cuentas.</td></tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>

      <section class="panel" aria-labelledby="trainer-clients-title">
        <div class="panel-heading"><div><p class="eyebrow">ASIGNACIONES</p><h2 id="trainer-clients-title">Socios por entrenador</h2></div></div>
        <label for="admin-trainer">Entrenador
          <select id="admin-trainer" name="adminTrainer" [ngModel]="selectedTrainerId"
            (ngModelChange)="selectAdminTrainer($event)">
            <option [ngValue]="0" disabled>Selecciona un entrenador</option>
            @for (trainer of trainers(); track trainer.id) {
              <option [ngValue]="trainer.id">{{ trainer.full_name }} · {{ trainer.discipline }}</option>
            }
          </select>
        </label>
        @if (trainerManagementError()) { <p class="feedback error" role="alert">{{ trainerManagementError() }}</p> }
        @if (trainerManagementNotice()) { <p class="feedback success" role="status">{{ trainerManagementNotice() }}</p> }
        @if (selectedTrainerId) {
          @if (loadingTrainerClients()) { <p class="muted" role="status">Cargando socios asignados…</p> }
          @else if (trainerClients().length) {
            <div class="trainer-client-list">
              @for (client of trainerClients(); track client.id) {
                <div><span><strong>{{ client.full_name }}</strong><small>Documento: {{ client.document_id }}</small></span>
                  <button type="button" class="account-toggle" (click)="removeAdminTrainerClient(client)">Quitar del entrenador</button>
                </div>
              }
            </div>
          } @else { <p class="muted">Este entrenador no tiene socios asignados.</p> }
        } @else { <p class="muted">No hay entrenadores activos disponibles.</p> }
      </section>

      <section class="panel" aria-labelledby="classes-management-title">
        <div class="panel-heading">
          <div><p class="eyebrow">AGENDA DEL GIMNASIO</p><h2 id="classes-management-title">Crear clases y asignar socios</h2></div>
          <p>Las clases, horarios e inscripciones se guardan en la base de datos.</p>
        </div>
        <form class="account-form" (ngSubmit)="createClass()">
          <label>Actividad (por ejemplo, Zumba)
            <input name="className" [(ngModel)]="classForm.name" required maxlength="100">
          </label>
          <label>Disciplina
            <input name="classDiscipline" [(ngModel)]="classForm.discipline" required maxlength="100">
          </label>
          <label>Entrenador
            <select name="classCoach" [(ngModel)]="classForm.trainer_id" required>
              <option [ngValue]="0" disabled>Selecciona un entrenador</option>
              @for (trainer of trainers(); track trainer.id) {
                <option [ngValue]="trainer.id">{{ trainer.full_name }} · {{ trainer.discipline }}</option>
              }
            </select>
          </label>
          <label>Inscripciones desde
            <input name="classRegistrationOpens" type="datetime-local" [(ngModel)]="classForm.registration_opens_at" required>
          </label>
          <label>Inscripciones hasta
            <input name="classRegistrationCloses" type="datetime-local" [(ngModel)]="classForm.registration_closes_at" required>
          </label>
          <label>Inicio
            <input name="classStart" type="datetime-local" [(ngModel)]="classForm.starts_at" required>
          </label>
          <label>Fin
            <input name="classEnd" type="datetime-local" [(ngModel)]="classForm.ends_at" required>
          </label>
          <label>Cupo máximo
            <input name="classCapacity" type="number" min="1" max="500" [(ngModel)]="classForm.capacity" required>
          </label>
          <button type="submit" [disabled]="savingClass() || !trainers().length">
            {{ savingClass() ? 'Guardando…' : 'Guardar clase' }}
          </button>
        </form>
        @if (classManagementError()) { <p class="feedback error" role="alert">{{ classManagementError() }}</p> }
        @if (classManagementNotice()) { <p class="feedback success" role="status">{{ classManagementNotice() }}</p> }

        <h3 class="subheading">Clases guardadas</h3>
        @if (loadingClasses()) { <p class="muted" role="status">Cargando clases…</p> }
        @else if (gymClasses().length) {
          <div class="gym-class-list">
            @for (gymClass of gymClasses(); track gymClass.id) {
              <article class="gym-class-card">
                <div>
                  <p class="eyebrow">{{ gymClass.discipline }}</p>
                  <h3>{{ gymClass.name }}</h3>
                  <p>Horario: {{ formatClassDateTime(gymClass.starts_at) }} – {{ formatClassDateTime(gymClass.ends_at) }}</p>
                  <p>Inscripciones: {{ formatClassDateTime(gymClass.registration_opens_at) }} – {{ formatClassDateTime(gymClass.registration_closes_at) }}</p>
                  <p>Cupos: {{ gymClass.booked_count }} / {{ gymClass.capacity }}</p>
                </div>
                <div class="class-enrollment">
                  <label [for]="'class-member-' + gymClass.id">Buscar socio para agregar</label>
                  <input [id]="'class-member-' + gymClass.id" type="search" autocomplete="off"
                    [value]="classMemberSearch(gymClass.id)"
                    (input)="searchClassMembers(gymClass.id, $event)"
                    placeholder="Escribe al menos 2 letras">
                  @if (classMemberSearching(gymClass.id)) { <small role="status">Buscando socios…</small> }
                  @if (classMemberMatches(gymClass.id).length) {
                    <ul class="class-member-matches">
                      @for (member of classMemberMatches(gymClass.id); track member.id) {
                        <li>
                          <button type="button" [disabled]="!member.membership_active"
                            (click)="selectClassMember(gymClass.id, member)">
                            <strong>{{ member.full_name }}</strong>
                            <small>{{ member.membership_active ? 'Membresía vigente' : 'Sin membresía vigente' }} · Documento: {{ member.document_id }}</small>
                          </button>
                        </li>
                      }
                    </ul>
                  }
                  @if (classMemberSelection(gymClass.id)) {
                    <p class="selected-class-member">Socio seleccionado: {{ classMemberSelectionName(gymClass.id) }}</p>
                  }
                  <button type="button" (click)="enrollMemberInClass(gymClass)"
                    [disabled]="savingEnrollmentId() === gymClass.id || !classMemberSelection(gymClass.id) || gymClass.booked_count >= gymClass.capacity">
                    {{ savingEnrollmentId() === gymClass.id ? 'Guardando…' : 'Agregar a la clase' }}
                  </button>
                </div>
              </article>
            }
          </div>
        } @else { <p class="muted">Todavía no hay clases registradas.</p> }
      </section>

    </section>
  `,
  styles: [`
    .admin-page { display: grid; gap: 20px; }
    .page-heading { padding: 8px 0 3px; }
    .page-heading p:not(.eyebrow), .panel-heading > p, .member-result p, .muted { color: var(--muted); }
    .eyebrow { margin: 0 0 7px; color: var(--primary); font-size: .68rem; font-weight: 800; letter-spacing: .13em; }
    .panel { padding: clamp(18px, 3vw, 26px); border: 1px solid var(--border); border-radius: 16px; background: var(--surface); }
    .panel-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; margin-bottom: 20px; }
    .panel-heading h2 { margin: 0; color: var(--text); }
    .record-count { color: var(--muted); font-size: .76rem; }
    label { display: grid; gap: 7px; color: #dededb; font-size: .78rem; font-weight: 700; }
    input, select { width: 100%; min-height: 43px; border: 1px solid var(--border); border-radius: 9px; padding: 9px 12px; background: #222326; color: var(--text); }
    .search-wrap { position: relative; max-width: 640px; }
    .search-status { position: absolute; right: 12px; top: 11px; color: var(--muted); font-size: .76rem; }
    .suggestions { position: absolute; z-index: 4; top: 100%; right: 0; left: 0; max-height: 260px; overflow: auto; margin: 4px 0 0; padding: 5px; list-style: none; border: 1px solid var(--border); border-radius: 10px; background: #303136; box-shadow: 0 12px 30px #0007; }
    .suggestions button { width: 100%; display: grid; gap: 3px; text-align: left; border: 0; background: transparent; }
    .suggestions button:hover { background: #ffffff0c; }
    .suggestions span { color: var(--muted); font-size: .74rem; }
    .member-result { display: grid; grid-template-columns: minmax(0, 1fr) minmax(220px, .7fr); gap: 24px; margin-top: 20px; padding: 18px; border: 1px solid var(--border); border-radius: 12px; background: #222326; }
    .member-result h3 { margin: 0; }
    .member-result p { margin: 7px 0; font-size: .83rem; }
    .days-left { color: var(--success) !important; font-weight: 800; }
    .days-left.expired { color: var(--danger) !important; }
    .renew-form { display: grid; align-content: center; gap: 10px; }
    .price-preview { margin: 0; color: var(--muted); font-size: .82rem; }
    .price-preview strong { color: var(--primary); }
    .account-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px; align-items: end; }
    .account-form button { min-height: 43px; }
    .table-wrap { overflow: auto; border: 1px solid var(--border); border-radius: 10px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 11px 13px; border-bottom: 1px solid var(--border); text-align: left; }
    th { color: var(--muted); font-size: .7rem; }
    td strong { color: var(--text); }
    .account-status { display: inline-block; border-radius: 20px; padding: 4px 9px; background: #ffff001a; color: var(--primary); font-size: .7rem; font-weight: 750; }
    .account-status.inactive { background: #ff77771a; color: var(--danger); }
    .membership-status-warning { display: block; margin-top: 5px; color: var(--danger); font-size: .68rem; }
    .username { display: block; margin-top: 3px; color: var(--muted); font-size: .72rem; }
    .user-actions { display: flex; flex-wrap: wrap; gap: 7px; }
    .account-toggle { border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; background: #2b2c30; color: #ff9d9d; cursor: pointer; font-size: .72rem; }
    .account-toggle:disabled { opacity: .6; cursor: wait; }
    .trainer-client-list { display: grid; gap: 8px; margin-top: 15px; }
    .trainer-client-list > div { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 11px 13px; border: 1px solid var(--border); border-radius: 9px; }
    .trainer-client-list span { display: grid; gap: 3px; }
    .trainer-client-list small { color: var(--muted); font-size: .72rem; }
    .subheading { margin: 24px 0 12px; }
    .gym-class-list { display: grid; gap: 12px; }
    .gym-class-card { display: grid; grid-template-columns: minmax(0, 1fr) minmax(230px, .7fr); gap: 18px; padding: 15px; border: 1px solid var(--border); border-radius: 10px; }
    .gym-class-card h3, .gym-class-card p { margin: 5px 0; }
    .gym-class-card p { color: var(--muted); font-size: .82rem; }
    .class-enrollment { position: relative; display: grid; align-content: center; gap: 9px; }
    .class-enrollment button { min-height: 40px; }
    .class-member-matches { position: absolute; z-index: 4; top: 53px; right: 0; left: 0; max-height: 230px; overflow: auto; margin: 0; padding: 5px; list-style: none; border: 1px solid var(--border); border-radius: 10px; background: #303136; box-shadow: 0 12px 30px #0007; }
    .class-member-matches button { width: 100%; display: grid; gap: 3px; padding: 9px; text-align: left; }
    .class-member-matches small, .selected-class-member { color: var(--muted); font-size: .72rem; }
    .class-member-matches button:disabled { opacity: .65; cursor: not-allowed; }
    .feedback { margin: 12px 0 0; font-size: .85rem; }
    .error { color: var(--danger) !important; }
    .success { color: var(--success) !important; }
    @media (max-width: 650px) {
      .member-result { grid-template-columns: 1fr; }
      .gym-class-card { grid-template-columns: 1fr; }
      .panel-heading { display: block; }
    }
  `]
})
export class Crud implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private searchSubscription?: Subscription;
  private searchTimer?: ReturnType<typeof setTimeout>;
  private roleSearchSubscription?: Subscription;
  private roleSearchTimer?: ReturnType<typeof setTimeout>;

  readonly plans = signal<Plan[]>([]);
  readonly accessOptions = signal<FacilityAccessOption[]>([]);
  readonly users = signal<UserAccount[]>([]);
  readonly gymClasses = signal<GymClass[]>([]);
  readonly trainers = signal<TrainerInfo[]>([]);
  readonly trainerClients = signal<TrainerClient[]>([]);
  readonly suggestions = signal<MemberSearchResult[]>([]);
  readonly classMemberSearches = signal<Record<number, string>>({});
  readonly classMemberResults = signal<Record<number, MemberSearchResult[]>>({});
  readonly classMemberLoading = signal<Record<number, boolean>>({});
  readonly classMemberSelected = signal<Record<number, MemberSearchResult>>({});
  readonly selectedMember = signal<MemberSearchResult | null>(null);
  readonly searchText = signal('');
  readonly searching = signal(false);
  readonly searchError = signal('');
  readonly savingRenewal = signal(false);
  readonly creatingAccount = signal(false);
  readonly accountError = signal('');
  readonly accountNotice = signal('');
  readonly usersError = signal('');
  readonly usersNotice = signal('');
  readonly roleSearchQuery = signal('');
  readonly roleSearchLoading = signal(false);
  readonly trainerManagementError = signal('');
  readonly trainerManagementNotice = signal('');
  readonly classManagementError = signal('');
  readonly classManagementNotice = signal('');
  readonly loadingTrainerClients = signal(false);
  readonly loadingClasses = signal(true);
  readonly savingClass = signal(false);
  readonly savingEnrollmentId = signal<number | null>(null);
  readonly changingUserId = signal<number | null>(null);
  readonly notice = signal('');
  selectedTrainerId = 0;
  classMemberIds: Record<number, number> = {};
  private readonly classSearchSubscriptions = new Map<number, Subscription>();
  private readonly classSearchTimers = new Map<number, ReturnType<typeof setTimeout>>();
  renewPlanId = 0;
  renewFacilityAccessCode = 'training';
  account: AccountInput = {
    username: '', password: '', role: 'Member', full_name: '', phone: '',
    email: '', document_id: '', birth_date: '', plan_id: 0, facility_access_code: 'training',
    discipline: '', license_number: ''
  };
  classForm: GymClassForm = {
    trainer_id: 0, name: '', discipline: '', starts_at: '', ends_at: '',
    registration_opens_at: '', registration_closes_at: '', capacity: 20
  };

  ngOnInit(): void {
    this.api.list<Plan>('plans').subscribe({
      next: response => this.plans.set(response.data.filter(plan => Boolean(plan.active))),
      error: () => this.accountError.set('No se pudieron cargar los planes. Intenta actualizar la página.')
    });
    this.api.list<FacilityAccessOption>('facility_access_options').subscribe({
      next: response => this.accessOptions.set(response.data.filter(option => Boolean(option.active))),
      error: () => this.accountError.set('No se pudieron cargar los niveles de acceso.')
    });
    this.loadTrainers();
    this.loadClasses();
  }

  ngOnDestroy(): void {
    clearTimeout(this.searchTimer);
    this.searchSubscription?.unsubscribe();
    clearTimeout(this.roleSearchTimer);
    this.roleSearchSubscription?.unsubscribe();
    for (const timer of this.classSearchTimers.values()) clearTimeout(timer);
    for (const subscription of this.classSearchSubscriptions.values()) subscription.unsubscribe();
  }

  activePlans(): Plan[] { return this.plans(); }

  membershipPrice(planId: number, accessCode: string): number {
    const plan = this.plans().find(item => item.id === Number(planId));
    const access = this.accessOptions().find(item => item.code === accessCode);
    return plan && access ? Number(plan.price) * Number(access.price_multiplier) : 0;
  }

  money(amount: number): string {
    return new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', maximumFractionDigits: 0 }).format(amount);
  }

  searchMembers(event: Event): void {
    const query = (event.target as HTMLInputElement).value.trim();
    this.searchText.set(query);
    this.selectedMember.set(null);
    this.notice.set('');
    this.searchError.set('');
    this.searchSubscription?.unsubscribe();
    clearTimeout(this.searchTimer);
    if (query.length < 2) {
      this.suggestions.set([]);
      this.searching.set(false);
      return;
    }
    this.searching.set(true);
    this.searchTimer = setTimeout(() => {
      this.searchSubscription = this.api.searchMembers(query).subscribe({
        next: response => {
          this.suggestions.set(response.data);
          this.searching.set(false);
        },
        error: () => {
          this.searching.set(false);
          this.searchError.set('No se pudo completar la búsqueda de socios.');
        }
      });
    }, 220);
  }

  selectMember(member: MemberSearchResult): void {
    this.selectedMember.set(member);
    this.suggestions.set([]);
    this.searchText.set(member.full_name);
    this.renewPlanId = 0;
    this.renewFacilityAccessCode = member.membership?.facility_access_code ?? 'training';
  }

  renewMembership(): void {
    const member = this.selectedMember();
    if (!member || !this.renewPlanId || !this.renewFacilityAccessCode) return;
    this.savingRenewal.set(true);
    this.notice.set('');
    this.api.renewMembership(member.id, this.renewPlanId, this.renewFacilityAccessCode).subscribe({
      next: response => {
        if (member) {
          const endDate = response.data.end_date;
          this.selectedMember.set({
            ...member,
            membership: {
              id: response.data.id,
              start_date: response.data.start_date,
              end_date: endDate,
              status: 'Vigente',
              plan_name: response.data.plan_name,
              days_remaining: response.data.days_remaining,
              facility_access_code: response.data.facility_access_code,
              facility_access_name: response.data.facility_access_name
            }
          });
        }
        this.notice.set(response.message);
        this.savingRenewal.set(false);
      },
      error: error => {
        this.notice.set(error?.error?.message ?? 'No se pudo renovar la membresía.');
        this.savingRenewal.set(false);
      }
    });
  }

  createAccount(): void {
    this.creatingAccount.set(true);
    this.accountError.set('');
    this.accountNotice.set('');
    this.api.createAccount(this.account).subscribe({
      next: response => {
        this.accountNotice.set(response.message);
        this.account = {
          username: '', password: '', role: 'Member', full_name: '', phone: '',
          email: '', document_id: '', birth_date: '', plan_id: 0, facility_access_code: 'training',
          discipline: '', license_number: ''
        };
        this.creatingAccount.set(false);
        const roleQuery = this.roleSearchQuery().trim();
        if (roleQuery.length >= 2) this.loadRoleUsers(roleQuery);
      },
      error: error => {
        this.accountError.set(error?.error?.message ?? 'No se pudo crear la cuenta. Revisa los datos ingresados.');
        this.creatingAccount.set(false);
      }
    });
  }

  saveRole(user: UserAccount): void {
    this.usersError.set('');
    this.api.setUserRole(user.id, user.pendingRole).subscribe({
      next: () => {
        this.users.update(items => items.map(item => item.id === user.id
          ? { ...item, role: item.pendingRole }
          : item));
      },
      error: error => this.usersError.set(error?.error?.message ?? 'No se pudo cambiar el rol de la cuenta.')
    });
  }

  setAccountActive(user: UserAccount, active: boolean): void {
    if (!active && !confirm(`¿Desactivar "${user.username}"? Sus membresías vigentes se cancelarán.`)) return;
    this.changingUserId.set(user.id);
    this.usersError.set('');
    this.usersNotice.set('');
    this.api.setUserActive(user.id, active).subscribe({
      next: response => {
        this.users.update(items => items.map(item => item.id === user.id ? { ...item, active } : item));
        this.changingUserId.set(null);
        this.usersNotice.set(response.message);
        if (user.role === 'Member') {
          this.loadTrainerClients();
        }
        if (user.role === 'Coach') this.loadTrainers();
      },
      error: error => {
        this.usersError.set(error?.error?.message ?? 'No se pudo actualizar el estado de la cuenta.');
        this.changingUserId.set(null);
      }
    });
  }

  selectAdminTrainer(trainerId: number): void {
    this.selectedTrainerId = Number(trainerId);
    this.trainerManagementNotice.set('');
    this.loadTrainerClients();
  }

  removeAdminTrainerClient(client: TrainerClient): void {
    if (!confirm(`¿Quitar a ${client.full_name} de este entrenador?`)) return;
    this.trainerManagementError.set('');
    this.trainerManagementNotice.set('');
    this.api.removeAdminTrainerClient(this.selectedTrainerId, client.id).subscribe({
      next: response => {
        this.trainerManagementNotice.set(response.message);
        this.loadTrainerClients();
      },
      error: error => this.trainerManagementError.set(error?.error?.message ?? 'No se pudo quitar el socio del entrenador.')
    });
  }

  classMemberSelection(classId: number): number {
    return this.classMemberIds[classId] ?? 0;
  }

  classMemberSearch(classId: number): string {
    return this.classMemberSearches()[classId] ?? '';
  }

  classMemberSearching(classId: number): boolean {
    return this.classMemberLoading()[classId] ?? false;
  }

  classMemberMatches(classId: number): MemberSearchResult[] {
    return this.classMemberResults()[classId] ?? [];
  }

  classMemberSelectionName(classId: number): string {
    return this.classMemberSelected()[classId]?.full_name ?? '';
  }

  formatClassDateTime(value: string): string {
    const date = new Date(`${value.replace(' ', 'T')}Z`);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat('es-CR', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }

  searchClassMembers(classId: number, event: Event): void {
    const query = (event.target as HTMLInputElement).value.trim();
    this.classMemberSearches.update(searches => ({ ...searches, [classId]: query }));
    this.classMemberIds[classId] = 0;
    this.classMemberSelected.update(selected => {
      const next = { ...selected };
      delete next[classId];
      return next;
    });
    this.classSearchSubscriptions.get(classId)?.unsubscribe();
    const currentTimer = this.classSearchTimers.get(classId);
    if (currentTimer) clearTimeout(currentTimer);
    if (query.length < 2) {
      this.classMemberResults.update(results => ({ ...results, [classId]: [] }));
      this.classMemberLoading.update(loading => ({ ...loading, [classId]: false }));
      return;
    }

    this.classMemberLoading.update(loading => ({ ...loading, [classId]: true }));
    const timer = setTimeout(() => {
      const subscription = this.api.searchMembers(query).subscribe({
        next: response => {
          this.classMemberResults.update(results => ({ ...results, [classId]: response.data }));
          this.classMemberLoading.update(loading => ({ ...loading, [classId]: false }));
        },
        error: error => {
          this.classMemberLoading.update(loading => ({ ...loading, [classId]: false }));
          this.classManagementError.set(error?.error?.message ?? 'No se pudo buscar socios para la clase.');
        }
      });
      this.classSearchSubscriptions.set(classId, subscription);
    }, 220);
    this.classSearchTimers.set(classId, timer);
  }

  selectClassMember(classId: number, member: MemberSearchResult): void {
    if (!member.membership_active) return;
    this.classMemberIds[classId] = member.id;
    this.classMemberSelected.update(selected => ({ ...selected, [classId]: member }));
    this.classMemberSearches.update(searches => ({ ...searches, [classId]: member.full_name }));
    this.classMemberResults.update(results => ({ ...results, [classId]: [] }));
  }

  createClass(): void {
    this.classManagementError.set('');
    this.classManagementNotice.set('');
    if (!this.classForm.trainer_id || !this.classForm.name.trim() || !this.classForm.discipline.trim()
      || !this.classForm.starts_at || !this.classForm.ends_at
      || !this.classForm.registration_opens_at || !this.classForm.registration_closes_at || this.classForm.capacity < 1) {
      this.classManagementError.set('Completa la actividad, disciplina, entrenador, periodo de inscripción, horario y cupo.');
      return;
    }
    if (this.classForm.ends_at <= this.classForm.starts_at) {
      this.classManagementError.set('La hora de fin debe ser posterior al inicio.');
      return;
    }
    if (this.classForm.registration_opens_at >= this.classForm.registration_closes_at
      || this.classForm.registration_closes_at > this.classForm.starts_at) {
      this.classManagementError.set('El periodo de inscripción debe tener fechas válidas y cerrar antes del inicio de la clase.');
      return;
    }
    const body: GymClassInput = {
      ...this.classForm,
      name: this.classForm.name.trim(),
      discipline: this.classForm.discipline.trim(),
      starts_at: this.toApiDateTime(this.classForm.starts_at),
      ends_at: this.toApiDateTime(this.classForm.ends_at),
      registration_opens_at: this.toApiDateTime(this.classForm.registration_opens_at),
      registration_closes_at: this.toApiDateTime(this.classForm.registration_closes_at),
      capacity: Number(this.classForm.capacity)
    };
    this.savingClass.set(true);
    this.api.createGymClass(body).subscribe({
      next: response => {
        this.classManagementNotice.set(response.message);
        this.classForm = {
          ...this.classForm, name: '', discipline: '', starts_at: '', ends_at: '',
          registration_opens_at: '', registration_closes_at: ''
        };
        this.savingClass.set(false);
        this.loadClasses();
      },
      error: error => {
        this.classManagementError.set(error?.error?.message ?? 'No se pudo guardar la clase.');
        this.savingClass.set(false);
      }
    });
  }

  enrollMemberInClass(gymClass: GymClass): void {
    const memberId = this.classMemberSelection(gymClass.id);
    if (!memberId) {
      this.classManagementError.set('Selecciona un socio para agregarlo a la clase.');
      return;
    }
    this.classManagementError.set('');
    this.classManagementNotice.set('');
    this.savingEnrollmentId.set(gymClass.id);
    this.api.enrollMemberInClass({ member_id: memberId, class_id: gymClass.id }).subscribe({
      next: response => {
        this.classManagementNotice.set(response.message);
        this.classMemberIds[gymClass.id] = 0;
        this.classMemberSearches.update(searches => ({ ...searches, [gymClass.id]: '' }));
        this.classMemberSelected.update(selected => {
          const next = { ...selected };
          delete next[gymClass.id];
          return next;
        });
        this.savingEnrollmentId.set(null);
        this.loadClasses();
      },
      error: error => {
        this.classManagementError.set(error?.error?.message ?? 'No se pudo agregar el socio. Verifica que tenga una membresía vigente.');
        this.savingEnrollmentId.set(null);
      }
    });
  }

  roleLabel(role: AccountRole): string {
    return role === 'Admin' ? 'Administrador' : role === 'Coach' ? 'Entrenador' : 'Usuario (socio)';
  }

  searchRoleUsers(event: Event): void {
    const query = (event.target as HTMLInputElement).value.trim();
    this.roleSearchQuery.set(query);
    this.usersError.set('');
    this.usersNotice.set('');
    this.roleSearchSubscription?.unsubscribe();
    clearTimeout(this.roleSearchTimer);
    if (query.length < 2) {
      this.users.set([]);
      this.roleSearchLoading.set(false);
      return;
    }
    this.roleSearchLoading.set(true);
    this.roleSearchTimer = setTimeout(() => this.loadRoleUsers(query), 220);
  }

  private loadRoleUsers(query: string): void {
    this.roleSearchSubscription?.unsubscribe();
    this.roleSearchLoading.set(true);
    this.usersError.set('');
    this.roleSearchSubscription = this.api.searchAdminUsers(query).subscribe({
      next: response => {
        this.users.set(response.data.map(user => ({ ...user, pendingRole: user.role })));
        this.roleSearchLoading.set(false);
      },
      error: error => {
        this.users.set([]);
        this.usersError.set(error?.error?.message ?? 'No se pudieron buscar las cuentas.');
        this.roleSearchLoading.set(false);
      }
    });
  }

  private loadClasses(): void {
    this.loadingClasses.set(true);
    this.classManagementError.set('');
    this.api.list<GymClass>('classes').subscribe({
      next: response => {
        this.gymClasses.set(response.data);
        this.loadingClasses.set(false);
      },
      error: error => {
        this.classManagementError.set(error?.error?.message ?? 'No se pudieron cargar las clases.');
        this.loadingClasses.set(false);
      }
    });
  }

  private toApiDateTime(value: string): string {
    return new Date(value).toISOString().slice(0, 19).replace('T', ' ');
  }

  private loadTrainers(): void {
    this.api.list<TrainerInfo>('trainers').subscribe({
      next: response => {
        const activeTrainers = response.data.filter(trainer => Boolean(trainer.active ?? true));
        this.trainers.set(activeTrainers);
        if (!activeTrainers.some(trainer => trainer.id === this.classForm.trainer_id)) {
          this.classForm.trainer_id = activeTrainers[0]?.id ?? 0;
        }
        if (!activeTrainers.some(trainer => trainer.id === this.selectedTrainerId)) {
          this.selectedTrainerId = activeTrainers[0]?.id ?? 0;
        }
        this.loadTrainerClients();
      },
      error: () => this.trainerManagementError.set('No se pudieron cargar los entrenadores.')
    });
  }

  private loadTrainerClients(): void {
    if (!this.selectedTrainerId) {
      this.trainerClients.set([]);
      return;
    }
    this.loadingTrainerClients.set(true);
    this.trainerManagementError.set('');
    this.api.adminTrainerClients(this.selectedTrainerId).subscribe({
      next: response => {
        this.trainerClients.set(response.data);
        this.loadingTrainerClients.set(false);
      },
      error: error => {
        this.trainerManagementError.set(error?.error?.message ?? 'No se pudieron cargar los socios del entrenador.');
        this.loadingTrainerClients.set(false);
      }
    });
  }

}
