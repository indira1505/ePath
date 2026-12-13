import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth.service';

// App shell: top navbar + the current page (router outlet).
@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  selector: 'app-root',
  template: `
    <header class="navbar">
      <a routerLink="/" class="brand">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" fill="currentColor" />
        </svg>
        ePath
      </a>
      <nav class="links">
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Map</a>
        @if (auth.isLoggedIn()) {
          <a routerLink="/profile" routerLinkActive="active">My EV profiles</a>
        }
      </nav>
      <div class="auth">
        @if (auth.user(); as user) {
          <span class="user">Hi, {{ user.full_name }}</span>
          <button type="button" class="logout" (click)="auth.logout()">Log out</button>
        } @else {
          <a routerLink="/login" routerLinkActive="active">Log in</a>
          <a routerLink="/register" class="btn">Sign up</a>
        }
      </div>
    </header>
    <main class="content">
      <router-outlet />
    </main>
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100vh; }
    .navbar {
      display: flex; align-items: center; gap: 24px; flex-wrap: wrap;
      padding: 0 16px; min-height: 56px;
      background: var(--ep-navy); color: #fff;
    }
    .brand {
      display: flex; align-items: center; gap: 6px;
      font-size: 20px; font-weight: 700; color: #fff; text-decoration: none;
    }
    .brand svg { color: var(--ep-accent); }
    .links, .auth { display: flex; align-items: center; gap: 4px; }
    .auth { margin-left: auto; }
    a:not(.brand) {
      color: #cfd8e3; text-decoration: none; padding: 6px 10px; border-radius: 6px;
    }
    a:not(.brand):hover, a.active { color: #fff; background: rgba(255, 255, 255, 0.1); }
    a.btn { background: var(--ep-accent); color: #fff; font-weight: 600; }
    a.btn:hover { background: var(--ep-accent-dark); }
    .user { color: #fff; margin-right: 8px; }
    .logout {
      font: inherit; color: #cfd8e3; background: none; cursor: pointer;
      border: 1px solid rgba(255, 255, 255, 0.3); border-radius: 6px; padding: 5px 10px;
    }
    .logout:hover { color: #fff; background: rgba(255, 255, 255, 0.1); }
    .content { flex: 1; min-height: 0; overflow: auto; }
  `,
})
export class App {
  readonly auth = inject(AuthService);
}
