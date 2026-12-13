import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="auth-card">
      <h1>Log in</h1>
      @if (returnUrl()) {
        <p class="form-error">Please log in to see this page.</p>
      }
      <p class="hint">Welcome back! Log in to access your EV profiles and trips.</p>

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <label>
          Email
          <input formControlName="email" type="email" autocomplete="email" />
        </label>
        @if (form.controls.email.invalid && form.controls.email.touched) {
          <span class="field-error">Please enter a valid email address.</span>
        }

        <label>
          Password
          <input formControlName="password" type="password" autocomplete="current-password" />
        </label>
        @if (form.controls.password.invalid && form.controls.password.touched) {
          <span class="field-error">Please enter your password.</span>
        }

        @if (serverError()) {
          <p class="form-error">{{ serverError() }}</p>
        }

        <button type="submit" class="auth-btn" [disabled]="loading()">
          {{ loading() ? 'Logging in…' : 'Log in' }}
        </button>
      </form>

      <p class="switch">Don't have an account? <a routerLink="/register">Sign up</a></p>
    </section>
  `,
})
export class LoginPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  readonly loading = signal(false);
  readonly serverError = signal('');
  /** Set by authGuard when a private page sent the user here (?returnUrl=...). */
  readonly returnUrl = input<string>();

  // Only accept paths inside the app (e.g. "/profile"), never "//other-site".
  private safeReturnUrl(): string {
    const url = this.returnUrl();
    return url && url.startsWith('/') && !url.startsWith('//') ? url : '/';
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const { email, password } = this.form.getRawValue();
    this.loading.set(true);
    this.serverError.set('');
    this.auth.login(email.trim(), password).subscribe({
      next: () => this.router.navigateByUrl(this.safeReturnUrl()),
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.serverError.set(err.error?.error ?? 'Could not reach the server. Is the backend running?');
      },
    });
  }
}
