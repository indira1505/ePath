import { Routes } from '@angular/router';
import { authGuard } from './services/auth.guard';

// /profile is private (authGuard): only logged-in users see their EV profiles.
export const routes: Routes = [
  {
    path: '',
    title: 'ePath — Map',
    loadComponent: () => import('./pages/map-page/map-page.component').then((m) => m.MapPageComponent),
  },
  {
    path: 'login',
    title: 'ePath — Log in',
    loadComponent: () => import('./pages/login/login-page.component').then((m) => m.LoginPageComponent),
  },
  {
    path: 'register',
    title: 'ePath — Sign up',
    loadComponent: () => import('./pages/register/register-page.component').then((m) => m.RegisterPageComponent),
  },
  {
    path: 'profile',
    title: 'ePath — My EV profiles',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/profile-page.component').then((m) => m.ProfilePageComponent),
  },
  { path: '**', redirectTo: '' },
];
