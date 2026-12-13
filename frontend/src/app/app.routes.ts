import { Routes } from '@angular/router';

// Login / register / profile are placeholders for now; they get real
// content in the next M2 steps (authentication, EV profiles).
export const routes: Routes = [
  {
    path: '',
    title: 'ePath — Map',
    loadComponent: () => import('./pages/map-page/map-page.component').then((m) => m.MapPageComponent),
  },
  {
    path: 'login',
    title: 'ePath — Log in',
    loadComponent: () => import('./pages/placeholder-page.component').then((m) => m.PlaceholderPageComponent),
    data: { heading: 'Log in', text: 'The login form will be added in the next step.' },
  },
  {
    path: 'register',
    title: 'ePath — Sign up',
    loadComponent: () => import('./pages/placeholder-page.component').then((m) => m.PlaceholderPageComponent),
    data: { heading: 'Create an account', text: 'The sign-up form will be added in the next step.' },
  },
  {
    path: 'profile',
    title: 'ePath — My EV profiles',
    loadComponent: () => import('./pages/placeholder-page.component').then((m) => m.PlaceholderPageComponent),
    data: { heading: 'My EV profiles', text: 'Here you will be able to save the profiles of your electric cars.' },
  },
  { path: '**', redirectTo: '' },
];
