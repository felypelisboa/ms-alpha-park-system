import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      h1 {
        font-size: 22px;
        font-weight: 600;
        margin: 0 0 6px;
      }
      .lead {
        color: var(--c-muted);
        margin: 0 0 28px;
        font-size: 14px;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 16px;
      }
      .stat {
        background: var(--c-surface);
        border: 1px solid var(--c-border);
        border-radius: var(--radius-lg);
        padding: 18px 20px;
      }
      .stat__label {
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--c-muted);
        margin: 0 0 6px;
      }
      .stat__value {
        font-size: 26px;
        font-weight: 600;
        margin: 0;
      }
      .stat__hint {
        font-size: 12px;
        color: var(--c-muted);
        margin: 4px 0 0;
      }
      .info {
        margin-top: 32px;
        padding: 18px 20px;
        background: #eef6ff;
        border: 1px solid #cfe1fb;
        border-radius: var(--radius-lg);
        font-size: 13px;
        color: #244b8c;
      }
    `
  ],
  template: `
    <h1>Olá, {{ user()?.fullName }}</h1>
    <p class="lead">Visão geral do parking-system.</p>

    <div class="grid">
      <div class="stat">
        <p class="stat__label">Tickets abertos</p>
        <p class="stat__value">—</p>
        <p class="stat__hint">disponível na Fase 1</p>
      </div>
      <div class="stat">
        <p class="stat__label">Faturamento hoje</p>
        <p class="stat__value">—</p>
        <p class="stat__hint">disponível na Fase 2</p>
      </div>
      <div class="stat">
        <p class="stat__label">Ocupação</p>
        <p class="stat__value">—</p>
        <p class="stat__hint">disponível na Fase 1</p>
      </div>
    </div>

    <div class="info">
      Estamos na <strong>Fase 0 — Fundação</strong>: autenticação e cadastro de
      estabelecimentos. Tickets, tarifas e pagamentos chegam nas próximas fases.
    </div>
  `
})
export class DashboardComponent {
  private auth = inject(AuthService);
  readonly user = this.auth.user;
}
