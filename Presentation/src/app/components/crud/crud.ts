import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ApiService, AccountInput, MemberSearchResult, Plan } from '../../shared/services/api.service';

type AccountRole = 'Admin' | 'Trainer' | 'Member';

interface UserAccount {
  id: number;
  username: string;
  role: AccountRole;
  pendingRole: AccountRole;
  active: boolean | number;
}

interface MemberAccount {
  id: number;
  user_id: number;
  document_id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  active: boolean | number;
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

      <section class="panel" aria-labelledby="members-title">
        <div class="panel-heading">
          <div><p class="eyebrow">PERSONAS REGISTRADAS</p><h2 id="members-title">Socios y usuarios</h2></div>
          <span class="record-count">{{ members().length }} socios</span>
        </div>
        @if (membersError()) { <p class="feedback error" role="alert">{{ membersError() }}</p> }
        @if (membersLoading()) {
          <p class="muted" role="status">Cargando socios…</p>
        } @else {
          <div class="table-wrap">
            <table>
              <thead><tr><th>Socio</th><th>Usuario de acceso</th><th>Documento</th><th>Correo</th><th>Estado</th></tr></thead>
              <tbody>
                @for (member of members(); track member.id) {
                  <tr>
                    <td><strong>{{ member.full_name }}</strong></td>
                    <td>{{ usernameFor(member.user_id) }}</td>
                    <td>{{ member.document_id }}</td>
                    <td>{{ member.email || '—' }}</td>
                    <td><span class="account-status" [class.inactive]="!member.active">{{ member.active ? 'Activo' : 'Inactivo' }}</span></td>
                  </tr>
                } @empty {
                  <tr><td colspan="5">Todavía no hay socios registrados.</td></tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>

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
                <p class="days-left" [class.expired]="member.membership.days_remaining === 0">
                  {{ member.membership.days_remaining > 0 ? 'Días restantes: ' + member.membership.days_remaining : 'Membresía vencida' }}
                </p>
              } @else { <p>Este socio no tiene una membresía registrada.</p> }
            </div>
            <form class="renew-form" (ngSubmit)="renewMembership()">
              <label for="renew-plan">Renovar con un plan</label>
              <select id="renew-plan" name="renewPlan" [(ngModel)]="renewPlanId" required>
                <option [ngValue]="0" disabled>Selecciona un plan</option>
                @for (plan of activePlans(); track plan.id) {
                  <option [ngValue]="plan.id">{{ plan.name }} · {{ plan.duration_days }} días</option>
                }
              </select>
              <button type="submit" [disabled]="savingRenewal() || !renewPlanId">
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
              <option value="Member">Usuario (socio)</option><option value="Trainer">Entrenador</option><option value="Admin">Administrador</option>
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
                  <option [ngValue]="plan.id">{{ plan.name }} · {{ plan.duration_days }} días</option>
                }
              </select>
            </label>
          }
          @if (account.role === 'Trainer') {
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
        @if (usersError()) { <p class="feedback error" role="alert">{{ usersError() }}</p> }
        <div class="table-wrap">
          <table>
            <thead><tr><th>Usuario</th><th>Rol actual</th><th>Nuevo rol</th><th></th></tr></thead>
            <tbody>
              @for (user of users(); track user.id) {
                <tr>
                  <td>{{ user.username }}</td><td>{{ roleLabel(user.role) }}</td>
                  <td><select [name]="'role-' + user.id" [(ngModel)]="user.pendingRole">
                    <option value="Admin">Administrador</option><option value="Trainer">Entrenador</option><option value="Member">Usuario (socio)</option>
                  </select></td>
                  <td><button type="button" (click)="saveRole(user)" [disabled]="user.pendingRole === user.role">Guardar rol</button></td>
                </tr>
              } @empty {
                <tr><td colspan="4">No hay cuentas para mostrar.</td></tr>
              }
            </tbody>
          </table>
        </div>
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
    .account-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px; align-items: end; }
    .account-form button { min-height: 43px; }
    .table-wrap { overflow: auto; border: 1px solid var(--border); border-radius: 10px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 11px 13px; border-bottom: 1px solid var(--border); text-align: left; }
    th { color: var(--muted); font-size: .7rem; }
    td strong { color: var(--text); }
    .account-status { display: inline-block; border-radius: 20px; padding: 4px 9px; background: #ffff001a; color: var(--primary); font-size: .7rem; font-weight: 750; }
    .account-status.inactive { background: #ff77771a; color: var(--danger); }
    .feedback { margin: 12px 0 0; font-size: .85rem; }
    .error { color: var(--danger) !important; }
    .success { color: var(--success) !important; }
    @media (max-width: 650px) {
      .member-result { grid-template-columns: 1fr; }
      .panel-heading { display: block; }
    }
  `]
})
export class Crud implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private searchSubscription?: Subscription;
  private searchTimer?: ReturnType<typeof setTimeout>;

  readonly plans = signal<Plan[]>([]);
  readonly users = signal<UserAccount[]>([]);
  readonly members = signal<MemberAccount[]>([]);
  readonly membersLoading = signal(true);
  readonly membersError = signal('');
  readonly suggestions = signal<MemberSearchResult[]>([]);
  readonly selectedMember = signal<MemberSearchResult | null>(null);
  readonly searchText = signal('');
  readonly searching = signal(false);
  readonly searchError = signal('');
  readonly savingRenewal = signal(false);
  readonly creatingAccount = signal(false);
  readonly accountError = signal('');
  readonly accountNotice = signal('');
  readonly usersError = signal('');
  readonly notice = signal('');
  renewPlanId = 0;
  account: AccountInput = {
    username: '', password: '', role: 'Member', full_name: '', phone: '',
    email: '', document_id: '', birth_date: '', plan_id: 0, discipline: '', license_number: ''
  };

  ngOnInit(): void {
    this.api.list<Plan>('plans').subscribe({
      next: response => this.plans.set(response.data.filter(plan => Boolean(plan.active))),
      error: () => this.accountError.set('No se pudieron cargar los planes. Intenta actualizar la página.')
    });
    this.loadUsers();
    this.loadMembers();
  }

  ngOnDestroy(): void {
    clearTimeout(this.searchTimer);
    this.searchSubscription?.unsubscribe();
  }

  activePlans(): Plan[] { return this.plans(); }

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
  }

  renewMembership(): void {
    const member = this.selectedMember();
    if (!member || !this.renewPlanId) return;
    this.savingRenewal.set(true);
    this.notice.set('');
    this.api.renewMembership(member.id, this.renewPlanId).subscribe({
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
              days_remaining: response.data.days_remaining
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
          email: '', document_id: '', birth_date: '', plan_id: 0, discipline: '', license_number: ''
        };
        this.creatingAccount.set(false);
        this.loadUsers();
        this.loadMembers();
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

  roleLabel(role: AccountRole): string {
    return role === 'Admin' ? 'Administrador' : role === 'Trainer' ? 'Entrenador' : 'Usuario (socio)';
  }

  usernameFor(userId: number): string {
    return this.users().find(user => user.id === userId)?.username ?? `Cuenta #${userId}`;
  }

  private loadUsers(): void {
    this.api.list<UserAccount>('users').subscribe({
      next: response => this.users.set(response.data.map(user => ({ ...user, pendingRole: user.role }))),
      error: () => this.usersError.set('No se pudieron cargar las cuentas.')
    });
  }

  private loadMembers(): void {
    this.membersLoading.set(true);
    this.membersError.set('');
    this.api.list<MemberAccount>('members').subscribe({
      next: response => {
        this.members.set(response.data);
        this.membersLoading.set(false);
      },
      error: () => {
        this.membersError.set('No se pudieron cargar los socios.');
        this.membersLoading.set(false);
      }
    });
  }
}
