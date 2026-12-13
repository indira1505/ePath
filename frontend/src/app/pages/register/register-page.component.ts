import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  return group.get('password')?.value === group.get('confirm')?.value ? null : { mismatch: true };
}

@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="auth-card">
      @if (createdUser(); as user) {
        <h1>Welcome, {{ user.full_name }}!</h1>
        <p class="success">Your account ({{ user.email }}) was created and you are now logged in.</p>
        <a routerLink="/" class="auth-btn">Go to the map</a>
      } @else {
        <h1>Create an account</h1>
        <p class="hint">Save your EV profiles and your planned trips.</p>

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <label>
            Full name
            <input formControlName="fullName" autocomplete="name" />
          </label>
          @if (showError('fullName')) {
            <span class="field-error">Please enter your full name.</span>
          }

          <label>
            Email
            <input formControlName="email" type="email" autocomplete="email" />
          </label>
          @if (showError('email')) {
            <span class="field-error">Please enter a valid email address.</span>
          }

          <label>
            Password
            <input formControlName="password" type="password" autocomplete="new-password" />
          </label>
          @if (showError('password')) {
            <span class="field-error">The password must have at least 8 characters.</span>
          }

          <label>
            Confirm password
            <input formControlName="confirm" type="password" autocomplete="new-password" />
          </label>
          @if (form.hasError('mismatch') && form.controls.confirm.touched) {
            <span class="field-error">The passwords do not match.</span>
          }

          @if (serverError()) {
            <p class="form-error">{{ serverError() }}</p>
          }

          <button type="submit" class="auth-btn" [disabled]="loading()">
            {{ loading() ? 'Creating account…' : 'Sign up' }}
          </button>
        </form>

        <p class="switch">Already have an account? <a routerLink="/login">Log in</a></p>
      }
    </section>
  `,
})
export class RegisterPageComponent {
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group(
    {
      fullName: ['', [Validators.required, Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      confirm: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  readonly loading = signal(false);
  readonly serverError = signal('');
  readonly createdUser = signal<User | null>(null);

  showError(name: 'fullName' | 'email' | 'password'): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const { fullName, email, password } = this.form.getRawValue();
    this.loading.set(true);
    this.serverError.set('');
    this.auth.register(fullName.trim(), email.trim(), password).subscribe({
      next: ({ user }) => {
        this.loading.set(false);
        this.createdUser.set(user);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.serverError.set(err.error?.error ?? 'Could not reach the server. Is the backend running?');
      },
    });
  }
}
