import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/models/establishment.model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      :host {
        display: flex;
        min-height: 100vh;
        align-items: center;
        justify-content: center;
        background: var(--c-bg);
        padding: 24px;
      }
      .login {
        width: 100%;
        max-width: 380px;
      }
      .brand {
        text-align: center;
        margin-bottom: 28px;
      }
      .brand__title {
        font-size: 22px;
        font-weight: 600;
        margin: 0;
        color: var(--c-text);
      }
      .brand__subtitle {
        font-size: 13px;
        color: var(--c-muted);
        margin: 4px 0 0;
      }
      form {
        background: var(--c-surface);
        border: 1px solid var(--c-border);
        border-radius: var(--radius-lg);
        padding: 28px;
        box-shadow: var(--shadow);
      }
      .actions {
        display: flex;
        justify-content: flex-end;
        margin-top: 8px;
      }
      .hint {
        margin-top: 18px;
        text-align: center;
        font-size: 12px;
        color: var(--c-muted);
      }
    `
  ],
  template: `
    <div class="login">
      <div class="brand">
        <h1 class="brand__title">parking-system</h1>
        <p class="brand__subtitle">Painel administrativo</p>
      </div>

      <form [formGroup]="form" (ngSubmit)="submit()">
        @if (error()) {
          <div class="alert alert--danger">{{ error() }}</div>
        }

        <div class="field">
          <label for="email">E-mail</label>
          <input
            id="email"
            class="input"
            type="email"
            autocomplete="username"
            formControlName="email"
            placeholder="voce@exemplo.com" />
        </div>

        <div class="field">
          <label for="password">Senha</label>
          <input
            id="password"
            class="input"
            type="password"
            autocomplete="current-password"
            formControlName="password"
            placeholder="••••••••" />
        </div>

        <div class="actions">
          <button
            type="submit"
            class="btn btn--primary"
            [disabled]="form.invalid || loading()">
            {{ loading() ? 'Entrando...' : 'Entrar' }}
          </button>
        </div>
      </form>

      <p class="hint">
        Em desenvolvimento: <code>admin&#64;parking.local</code> / <code>admin123</code>
      </p>
    </div>
  `
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  submit(): void {
    if (this.form.invalid || this.loading()) return;
    this.loading.set(true);
    this.error.set(null);

    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') ?? '/dashboard';
        this.router.navigateByUrl(returnUrl);
      },
      error: (err) => {
        this.loading.set(false);
        const apiErr = err?.error as ApiError | undefined;
        this.error.set(apiErr?.message ?? 'Não foi possível fazer login. Tente novamente.');
      }
    });
  }
}
