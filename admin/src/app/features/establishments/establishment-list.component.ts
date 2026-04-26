import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Establishment, PageResponse } from '../../core/models/establishment.model';
import { EstablishmentService } from './establishment.service';

@Component({
  selector: 'app-establishment-list',
  standalone: true,
  imports: [RouterLink, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      .header {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        margin-bottom: 22px;
      }
      h1 {
        margin: 0;
        font-size: 22px;
        font-weight: 600;
      }
      .lead {
        color: var(--c-muted);
        margin: 4px 0 0;
        font-size: 14px;
      }
      .doc {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 13px;
      }
    `
  ],
  template: `
    <div class="header">
      <div>
        <h1>Estabelecimentos</h1>
        <p class="lead">Cadastre e gerencie os estacionamentos do sistema.</p>
      </div>
      @if (canCreate()) {
        <a class="btn btn--primary" routerLink="/establishments/new">+ Novo</a>
      }
    </div>

    <div class="card" style="padding: 0; overflow: hidden;">
      @if (loading()) {
        <div class="empty">Carregando…</div>
      } @else if (page() === null) {
        <div class="empty">Não foi possível carregar a listagem.</div>
      } @else if (page()!.content.length === 0) {
        <div class="empty">
          Nenhum estabelecimento cadastrado ainda.
          @if (canCreate()) {
            <div style="margin-top: 12px;">
              <a class="btn btn--primary" routerLink="/establishments/new">Cadastrar o primeiro</a>
            </div>
          }
        </div>
      } @else {
        <table class="table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>CNPJ</th>
              <th>Status</th>
              <th>Criado em</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (e of page()!.content; track e.id) {
              <tr>
                <td>{{ e.name }}</td>
                <td class="doc">{{ formatDocument(e.document) }}</td>
                <td>
                  @if (e.active) {
                    <span class="badge badge--success">Ativo</span>
                  } @else {
                    <span class="badge badge--danger">Inativo</span>
                  }
                </td>
                <td>{{ e.createdAt | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td style="text-align: right;">
                  @if (canCreate()) {
                    <a class="btn btn--ghost" [routerLink]="['/establishments', e.id]">Editar</a>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `
})
export class EstablishmentListComponent {
  private service = inject(EstablishmentService);
  private auth = inject(AuthService);

  readonly loading = signal(true);
  readonly page = signal<PageResponse<Establishment> | null>(null);
  readonly canCreate = computed(() => this.auth.hasRole('SUPER_ADMIN'));

  constructor() {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.service.list().subscribe({
      next: (p) => {
        this.page.set(p);
        this.loading.set(false);
      },
      error: () => {
        this.page.set(null);
        this.loading.set(false);
      }
    });
  }

  formatDocument(raw: string): string {
    const d = (raw ?? '').replace(/\D/g, '');
    if (d.length !== 14) return raw;
    return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
  }
}
