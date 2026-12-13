import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface User {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

const TOKEN_KEY = 'epath_token';

// localStorage can throw (private mode, blocked storage): never let it break the app.
function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}
function writeToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Session state. The JWT is kept in localStorage so the user stays logged in
 * after a refresh; on startup the token is checked with GET /api/auth/me.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/auth`;

  private readonly currentUser = signal<User | null>(null);
  readonly user = this.currentUser.asReadonly();
  readonly isLoggedIn = computed(() => this.currentUser() !== null);

  /** Resolves once the saved session (if any) has been checked with the backend. */
  readonly ready: Promise<void>;

  constructor() {
    this.ready = new Promise((resolve) => {
      if (!readToken()) {
        resolve();
        return;
      }
      this.http.get<{ user: User }>(`${this.baseUrl}/me`).subscribe({
        next: ({ user }) => {
          this.currentUser.set(user);
          resolve();
        },
        // Expired / invalid token: forget it. (Network errors keep it for next time.)
        error: (err) => {
          if (err.status === 401) writeToken(null);
          resolve();
        },
      });
    });
  }

  /** Token for the HTTP interceptor. */
  token(): string | null {
    return readToken();
  }

  register(fullName: string, email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.baseUrl}/register`, { full_name: fullName, email, password })
      .pipe(tap((res) => this.startSession(res)));
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.baseUrl}/login`, { email, password })
      .pipe(tap((res) => this.startSession(res)));
  }

  logout(): void {
    writeToken(null);
    this.currentUser.set(null);
    this.router.navigateByUrl('/');
  }

  private startSession({ token, user }: AuthResponse): void {
    writeToken(token);
    this.currentUser.set(user);
  }
}
