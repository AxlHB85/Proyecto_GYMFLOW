import { Routes } from '@angular/router';
import { authGuard } from './shared/guards/auth.guard';
import { adminGuard } from './shared/guards/admin.guard';
import { roleGuard } from './shared/guards/role.guard';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./components/landing/landing').then(m => m.Landing) },
  { path: 'login', loadComponent: () => import('./components/login/login').then(m => m.Login) },
  { path: 'admin', canActivate: [adminGuard], loadComponent: () => import('./components/dashboard/dashboard').then(m => m.Dashboard) },
  { path: 'dashboard', canActivate: [adminGuard], loadComponent: () => import('./components/dashboard/dashboard').then(m => m.Dashboard) },
  { path: 'reservations', canActivate: [adminGuard], loadComponent: () => import('./components/reservations/reservations').then(m => m.Reservations) },
  { path: 'classes', canActivate: [authGuard], loadComponent: () => import('./components/classes/classes').then(m => m.Classes) },
  { path: 'members', canActivate: [adminGuard], loadComponent: () => import('./components/crud/crud').then(m => m.Crud) },
  { path: 'trainer', canActivate: [roleGuard(['Trainer'])], loadComponent: () => import('./components/trainer/trainer').then(m => m.Trainer) },
  { path: 'my-training', canActivate: [roleGuard(['Member'])], loadComponent: () => import('./components/member/member').then(m => m.Member) },
  { path: 'reports', canActivate: [adminGuard], loadComponent: () => import('./components/reports/reports').then(m => m.Reports) },
  { path: '**', redirectTo: '' }
];
