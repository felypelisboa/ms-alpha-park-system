import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login.component').then((m) => m.LoginComponent)
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/shell/shell.component').then((m) => m.ShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then(
            (m) => m.DashboardComponent
          )
      },
      {
        path: 'establishments',
        canActivate: [roleGuard('SUPER_ADMIN', 'MANAGER')],
        loadComponent: () =>
          import(
            './features/establishments/establishment-list.component'
          ).then((m) => m.EstablishmentListComponent)
      },
      {
        path: 'establishments/new',
        canActivate: [roleGuard('SUPER_ADMIN')],
        loadComponent: () =>
          import(
            './features/establishments/establishment-form.component'
          ).then((m) => m.EstablishmentFormComponent)
      },
      {
        path: 'establishments/:id',
        canActivate: [roleGuard('SUPER_ADMIN')],
        loadComponent: () =>
          import(
            './features/establishments/establishment-form.component'
          ).then((m) => m.EstablishmentFormComponent)
      }
    ]
  },
  { path: '**', redirectTo: '' }
];
