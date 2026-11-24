import { Routes } from '@angular/router';
import { authGuard } from './shared/guards/auth.guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./components/login/login').then(m => m.Login) },
  { path: '', canActivate: [authGuard], loadComponent: () => import('./components/dashboard/dashboard').then(m => m.Dashboard) },
  { path: 'reservations', canActivate: [authGuard], loadComponent: () => import('./components/reservations/reservations').then(m => m.Reservations) },
  { path: 'classes', canActivate: [authGuard], loadComponent: () => import('./components/classes/classes').then(m => m.Classes) },
  { path: 'members', canActivate: [authGuard], loadComponent: () => import('./components/crud/crud').then(m => m.Crud) },
  { path: 'reports', canActivate: [authGuard], loadComponent: () => import('./components/reports/reports').then(m => m.Reports) },
  { path: '**', redirectTo: '' }
];
