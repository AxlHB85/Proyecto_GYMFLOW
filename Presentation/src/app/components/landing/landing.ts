import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../shared/services/api.service';

interface PublicPlan {
  id: number;
  name: string;
  duration_days: number;
  price: number;
  active: boolean;
}

interface PublicClass {
  id: number;
  name: string;
  discipline: string;
  starts_at: string;
  ends_at: string;
  registration_opens_at: string;
  registration_closes_at: string;
  capacity: number;
  booked_count: number;
  active: boolean;
}

@Component({
  standalone: true,
  imports: [RouterLink],
  template: `
    <header class="public-header">
      <a routerLink="/" class="brand" aria-label="GymFlow, inicio">
        <span class="brand-mark" aria-hidden="true">G</span>
        <span>GYMFLOW</span>
      </a>
      <nav aria-label="Navegación de la página">
        <a href="#planes">Planes</a>
        <a href="#clases">Clases</a>
      </nav>
      <a routerLink="/login" class="login-link">Acceso <span aria-hidden="true">↗</span></a>
    </header>

    <main>
      <section class="hero">
        <div class="hero-content">
          <p class="eyebrow"><span></span> ENTRENAMIENTO · COMUNIDAD · PROGRESO</p>
          <h1>Tu próximo<br>entrenamiento <em>empieza aquí.</em></h1>
          <p class="hero-copy">Conoce los planes y las clases disponibles. Para gestionar tus reservas, inicia sesión.</p>
          <div class="hero-actions">
            <a href="#planes" class="button-primary">Ver planes <span aria-hidden="true">↓</span></a>
            <a routerLink="/login" class="button-outline">Iniciar sesión <span aria-hidden="true">↗</span></a>
          </div>
        </div>
        <div class="hero-art" aria-hidden="true">
          <div class="art-ring ring-one"></div>
          <div class="art-ring ring-two"></div>
          <div class="art-core"><span>GF</span><i></i><i></i><i></i></div>
          <span class="art-caption">FUERZA / MOVIMIENTO / ENERGÍA</span>
        </div>
        <div class="hero-bottom"><span>GYMFLOW · PLATAFORMA DE GESTIÓN</span><a href="#planes">DESCUBRE LOS PLANES ↓</a></div>
      </section>

      <section id="planes" class="offers-section">
        <div class="section-heading">
          <div><p class="eyebrow">ENCUENTRA TU OPCIÓN</p><h2>Planes disponibles<span>.</span></h2></div>
          <p>Información cargada desde los planes activos registrados en el sistema.</p>
        </div>

        @if (plansError()) {
          <p class="feedback" role="alert">{{ plansError() }}</p>
        } @else if (plansLoading()) {
          <p class="section-state" role="status">Cargando planes…</p>
        } @else if (plans().length === 0) {
          <p class="section-state">No hay planes activos disponibles en este momento.</p>
        } @else {
          <div class="plan-grid">
            @for (plan of plans(); track plan.id) {
              <article class="plan-card">
                <p class="plan-label">PLAN {{ plan.id }}</p>
                <h3>{{ plan.name }}</h3>
                <p class="plan-duration">{{ plan.duration_days }} días de duración</p>
                <div class="plan-price"><span>{{ formatAmount(plan.price) }}</span><small>Monto registrado</small></div>
                <a routerLink="/login" class="plan-action">Inicia sesión para continuar <span aria-hidden="true">↗</span></a>
              </article>
            }
          </div>
        }
        <p class="booking-note"><span aria-hidden="true">i</span> Para reservar clases o administrar tu cuenta es necesario iniciar sesión.</p>
      </section>

      <section id="clases" class="classes-section">
        <div class="section-heading">
          <div><p class="eyebrow">ACTIVIDADES REGISTRADAS</p><h2>Clases disponibles<span>.</span></h2></div>
          <p>Consulta las clases activas que están registradas actualmente.</p>
        </div>
        @if (classesError()) {
          <p class="feedback" role="alert">{{ classesError() }}</p>
        } @else if (classesLoading()) {
          <p class="section-state" role="status">Cargando clases…</p>
        } @else if (classes().length === 0) {
          <p class="section-state">No hay clases activas disponibles en este momento.</p>
        } @else {
          <div class="class-grid">
            @for (item of classes(); track item.id) {
              <article class="class-card">
                <div class="class-card-top"><span class="class-category">{{ item.discipline }}</span><span class="class-number">#{{ item.id }}</span></div>
                <h3>{{ item.name }}</h3>
                <p class="class-time">{{ formatDate(item.starts_at) }} a {{ formatTime(item.ends_at) }}</p>
                <p class="class-time">Inscripciones: {{ formatDate(item.registration_opens_at) }} – {{ formatDate(item.registration_closes_at) }}</p>
                <div class="capacity">
                  <div class="capacity-copy"><span>Disponibilidad registrada</span><strong>{{ availableSpots(item) }} / {{ item.capacity }}</strong></div>
                  <div class="capacity-track"><span [style.width.%]="capacityPercent(item)"></span></div>
                </div>
                <a routerLink="/login" class="class-action">Inicia sesión para gestionar tu reserva <span aria-hidden="true">↗</span></a>
              </article>
            }
          </div>
        }
      </section>
    </main>

    <footer class="public-footer">
      <a routerLink="/" class="brand"><span class="brand-mark" aria-hidden="true">G</span><span>GYMFLOW</span></a>
      <span>Plataforma de gestión de gimnasio</span>
      <a routerLink="/login">Acceso al sistema <span aria-hidden="true">↗</span></a>
    </footer>
  `,
  styles: [`
    :host { display: block; --public-bg: #222326; --public-surface: #2b2c30; --public-line: rgba(242,242,240,.12); }
    .public-header { position: sticky; z-index: 10; top: 0; height: 72px; display: flex; align-items: center; justify-content: space-between; padding: 0 clamp(20px, 6vw, 88px); border-bottom: 1px solid var(--public-line); background: rgba(34,35,38,.93); backdrop-filter: blur(14px); }
    .brand { display: inline-flex; align-items: center; gap: 10px; color: var(--text); font-size: .88rem; font-weight: 950; letter-spacing: .15em; text-decoration: none; }
    .brand-mark { width: 35px; height: 35px; display: grid; place-items: center; border-radius: 9px; background: var(--primary); color: var(--background); font-size: 1rem; letter-spacing: 0; }
    .public-header nav { display: flex; gap: clamp(18px, 3vw, 38px); }
    .public-header nav a, .login-link { color: #d3d3d1; font-size: .77rem; font-weight: 700; text-decoration: none; }
    .public-header nav a:hover, .public-footer > a:last-child:hover { color: var(--primary); }
    .login-link { display: inline-flex; align-items: center; gap: 12px; border: 1px solid rgba(255,255,0,.5); border-radius: 8px; padding: 10px 14px; color: var(--primary); }
    .hero { position: relative; min-height: min(660px, calc(100svh - 72px)); display: flex; align-items: center; overflow: hidden; padding: 70px clamp(24px, 9vw, 140px) 110px; background: radial-gradient(ellipse at 74% 48%, rgba(255,255,0,.08), transparent 30%), linear-gradient(110deg, #222326 0%, #222326 47%, #28292b 100%); }
    .hero::after { position: absolute; inset: 0; background: linear-gradient(90deg, transparent 49.9%, rgba(242,242,240,.035) 50%, transparent 50.1%); content: ""; pointer-events: none; }
    .hero-content { position: relative; z-index: 2; width: min(680px, 65%); }
    .eyebrow { margin: 0 0 15px; color: var(--primary); font-size: .65rem; font-weight: 850; letter-spacing: .15em; }
    .hero .eyebrow { display: flex; align-items: center; gap: 8px; }
    .hero .eyebrow span { width: 7px; height: 7px; border-radius: 50%; background: var(--primary); }
    .hero h1 { margin: 0; font-size: clamp(3rem, 6.7vw, 6.5rem); font-weight: 950; line-height: .96; letter-spacing: -.075em; }
    .hero h1 em { color: var(--primary); font-style: normal; }
    .hero-copy { max-width: 430px; margin: 24px 0 28px; color: #b6b6b4; font-size: .97rem; }
    .hero-actions { display: flex; flex-wrap: wrap; gap: 11px; }
    .hero-actions a { display: inline-flex; align-items: center; justify-content: center; gap: 18px; min-height: 46px; padding: 0 17px; border-radius: 8px; font-size: .76rem; font-weight: 800; text-decoration: none; transition: transform 160ms ease; }
    .hero-actions a:hover { transform: translateY(-2px); }
    .button-primary { background: var(--primary); color: var(--background); }
    .button-outline { border: 1px solid rgba(242,242,240,.3); color: var(--text); }
    .hero-art { position: absolute; top: 50%; right: clamp(20px, 9vw, 130px); width: min(36vw, 440px); aspect-ratio: 1; transform: translateY(-50%); }
    .art-ring { position: absolute; inset: 4%; border: 1px solid rgba(255,255,0,.16); border-radius: 50%; }
    .ring-two { inset: 16%; border-color: rgba(242,242,240,.11); }
    .art-core { position: absolute; inset: 27%; display: flex; align-items: center; justify-content: center; gap: 9px; overflow: hidden; border: 1px solid rgba(255,255,0,.34); border-radius: 50%; background: radial-gradient(circle, rgba(255,255,0,.14), rgba(43,44,48,.84) 66%); box-shadow: 0 0 90px rgba(255,255,0,.08); }
    .art-core > span { position: relative; z-index: 1; color: var(--primary); font-size: clamp(2.4rem, 6vw, 5rem); font-weight: 950; letter-spacing: -.1em; }
    .art-core i { position: absolute; width: 34%; height: 160%; transform: rotate(38deg); background: rgba(255,255,0,.055); }
    .art-core i:nth-child(2) { transform: rotate(-38deg); }
    .art-core i:nth-child(3) { width: 70%; height: 1px; background: rgba(242,242,240,.23); transform: rotate(0); }
    .art-caption { position: absolute; right: 3%; bottom: 12%; color: #898a8c; font-size: .54rem; font-weight: 700; letter-spacing: .14em; }
    .hero-bottom { position: absolute; right: clamp(24px, 9vw, 140px); bottom: 23px; left: clamp(24px, 9vw, 140px); z-index: 2; display: flex; justify-content: space-between; gap: 16px; padding-top: 15px; border-top: 1px solid var(--public-line); color: #858588; font-size: .58rem; font-weight: 750; letter-spacing: .12em; }
    .hero-bottom a { color: var(--primary); text-decoration: none; }
    .offers-section, .classes-section { padding: 76px clamp(24px, 9vw, 140px); }
    .offers-section { background: #1d1e20; }
    .classes-section { background: var(--public-bg); }
    .section-heading { display: flex; justify-content: space-between; align-items: flex-end; gap: 25px; margin-bottom: 28px; }
    .section-heading .eyebrow { margin-bottom: 9px; }
    .section-heading h2 { margin: 0; font-size: clamp(1.75rem, 3.5vw, 2.8rem); line-height: 1.05; letter-spacing: -.055em; }
    .section-heading h2 span { color: var(--primary); }
    .section-heading > p { max-width: 300px; margin: 0; color: var(--muted); font-size: .79rem; }
    .plan-grid, .class-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); gap: 14px; }
    .plan-card, .class-card { min-width: 0; border: 1px solid var(--public-line); border-radius: 13px; padding: 21px; background: var(--public-surface); transition: border-color 160ms ease, transform 160ms ease; }
    .plan-card:hover, .class-card:hover { transform: translateY(-3px); border-color: rgba(255,255,0,.45); }
    .plan-label, .class-category { margin: 0; color: var(--primary); font-size: .63rem; font-weight: 850; letter-spacing: .12em; }
    .plan-card h3, .class-card h3 { margin: 12px 0 4px; font-size: 1.35rem; letter-spacing: -.035em; }
    .plan-duration { margin: 0; color: var(--muted); font-size: .76rem; }
    .plan-price { display: flex; align-items: baseline; gap: 9px; margin: 27px 0 22px; }
    .plan-price span { color: var(--text); font-size: 1.55rem; font-weight: 850; letter-spacing: -.05em; }
    .plan-price small { color: var(--muted); font-size: .65rem; }
    .plan-action, .class-action { display: flex; justify-content: space-between; gap: 10px; padding-top: 13px; border-top: 1px solid var(--public-line); color: var(--primary); font-size: .72rem; font-weight: 750; text-decoration: none; }
    .plan-action:hover, .class-action:hover { text-decoration: underline; }
    .booking-note { display: flex; align-items: center; gap: 8px; margin: 19px 0 0; color: var(--muted); font-size: .72rem; }
    .booking-note span { width: 16px; height: 16px; display: grid; place-items: center; border: 1px solid #777; border-radius: 50%; font-size: .61rem; }
    .class-card { display: flex; flex-direction: column; min-height: 230px; }
    .class-card-top { display: flex; justify-content: space-between; align-items: center; }
    .class-number { color: #858588; font-size: .68rem; }
    .class-card h3 { margin-top: 22px; }
    .class-time { margin: 1px 0 20px; color: var(--muted); font-size: .77rem; }
    .capacity { margin-top: auto; margin-bottom: 18px; }
    .capacity-copy { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 8px; color: var(--muted); font-size: .66rem; }
    .capacity-copy strong { color: var(--text); }
    .capacity-track { height: 4px; overflow: hidden; border-radius: 4px; background: rgba(242,242,240,.12); }
    .capacity-track span { display: block; height: 100%; background: var(--primary); }
    .section-state, .feedback { border: 1px solid var(--public-line); border-radius: 11px; padding: 20px; color: var(--muted); font-size: .84rem; }
    .feedback { border-color: rgba(255,119,119,.3); color: #ff9999; }
    .public-footer { min-height: 80px; display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 18px clamp(24px, 9vw, 140px); border-top: 1px solid var(--public-line); background: #1d1e20; }
    .public-footer .brand { font-size: .73rem; }
    .public-footer .brand-mark { width: 29px; height: 29px; font-size: .85rem; }
    .public-footer > span { color: var(--muted); font-size: .68rem; }
    .public-footer > a:last-child { color: var(--primary); font-size: .7rem; font-weight: 750; text-decoration: none; }
    @media (max-width: 760px) {
      .public-header { height: 62px; padding-inline: 16px; }
      .public-header nav { gap: 14px; }
      .public-header nav a, .login-link { font-size: .68rem; }
      .login-link { gap: 6px; padding: 8px 10px; }
      .brand { gap: 7px; font-size: .76rem; }
      .brand-mark { width: 31px; height: 31px; }
      .hero { min-height: 600px; align-items: flex-start; padding: 78px 22px 100px; }
      .hero-content { width: 100%; }
      .hero h1 { font-size: clamp(3rem, 14vw, 5rem); }
      .hero-copy { max-width: 340px; font-size: .87rem; }
      .hero-art { top: auto; right: 0; bottom: 45px; width: 205px; opacity: .48; transform: none; }
      .hero-bottom { right: 22px; bottom: 17px; left: 22px; font-size: .49rem; }
      .hero-bottom span { max-width: 50%; }
      .offers-section, .classes-section { padding: 52px 20px; }
      .section-heading { align-items: flex-start; flex-direction: column; gap: 10px; margin-bottom: 20px; }
      .section-heading > p { max-width: 100%; }
      .plan-grid, .class-grid { grid-template-columns: 1fr; }
      .plan-card, .class-card { padding: 19px; }
      .public-footer { align-items: flex-start; flex-direction: column; gap: 12px; padding: 20px; }
    }
    @media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition-duration: .01ms !important; } }
  `]
})
export class Landing implements OnInit {
  private readonly api = inject(ApiService);
  readonly plans = signal<PublicPlan[]>([]);
  readonly classes = signal<PublicClass[]>([]);
  readonly plansLoading = signal(true);
  readonly classesLoading = signal(true);
  readonly plansError = signal('');
  readonly classesError = signal('');

  ngOnInit(): void {
    this.api.list<PublicPlan>('plans').subscribe({
      next: response => {
        this.plans.set(response.data.filter(plan => plan.active));
        this.plansLoading.set(false);
      },
      error: () => {
        this.plansError.set('No se pudieron cargar los planes. Inténtalo de nuevo más tarde.');
        this.plansLoading.set(false);
      }
    });

    this.api.list<PublicClass>('classes').subscribe({
      next: response => {
        this.classes.set(response.data.filter(item => item.active));
        this.classesLoading.set(false);
      },
      error: () => {
        this.classesError.set('No se pudieron cargar las clases. Inténtalo de nuevo más tarde.');
        this.classesLoading.set(false);
      }
    });
  }

  formatAmount(value: number): string {
    return new Intl.NumberFormat('es-CR', { maximumFractionDigits: 2 }).format(value);
  }

  formatDate(value: string): string {
    const date = new Date(`${value.replace(' ', 'T')}Z`);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat('es-CR', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }

  formatTime(value: string): string {
    const date = new Date(`${value.replace(' ', 'T')}Z`);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat('es-CR', { hour: '2-digit', minute: '2-digit' }).format(date);
  }

  availableSpots(item: PublicClass): number {
    return Math.max(item.capacity - item.booked_count, 0);
  }

  capacityPercent(item: PublicClass): number {
    if (item.capacity <= 0) return 0;
    return Math.min((item.booked_count / item.capacity) * 100, 100);
  }
}
