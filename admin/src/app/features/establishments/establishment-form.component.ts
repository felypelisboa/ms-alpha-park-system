import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiError } from '../../core/models/establishment.model';
import { EstablishmentService } from './establishment.service';

@Component({
  selector: 'app-establishment-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      .header {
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
      form {
        max-width: 640px;
      }
      .grid-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px;
      }
      .row-actions {
        display: flex;
        gap: 10px;
        justify-content: flex-end;
        margin-top: 8px;
      }
      .toggle {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-weight: 500;
        font-size: 14px;
        color: var(--c-text);
      }
    `
  ],
  template: `
    <div class="header">
      <h1>{{ isEdit() ? 'Editar estabelecimento' : 'Novo estabelecimento' }}</h1>
      <p class="lead">
        {{ isEdit() ? 'Atualize os dados do estacionamento.' : 'Cadastre um novo estacionamento no sistema.' }}
      </p>
    </div>

    <div class="card">
      <form [formGroup]="form" (ngSubmit)="submit()">
        @if (error()) {
          <div class="alert alert--danger">{{ error() }}</div>
        }

        <div class="field">
          <label for="name">Nome</label>
          <input id="name" class="input" type="text" formControlName="name"
                 placeholder="Ex.: Estacionamento Centro" />
        </div>

        <div class="grid-2">
          <div class="field">
            <label for="document">CNPJ</label>
            <input id="document" class="input" type="text" formControlName="document"
                   placeholder="00.000.000/0000-00"
                   [readonly]="isEdit()" />
          </div>
          <div class="field">
            <label for="timezone">Fuso horário</label>
            <input id="timezone" class="input" type="text" formControlName="timezone"
                   placeholder="America/Sao_Paulo" />
          </div>
        </div>

        <div class="field">
          <label for="address">Endereço</label>
          <input id="address" class="input" type="text" formControlName="address"
                 placeholder="Rua, número, bairro, cidade — UF" />
        </div>

        @if (isEdit()) {
          <div class="field">
            <label class="toggle">
              <input type="checkbox" formControlName="active" />
              Estabelecimento ativo
            </label>
          </div>
        }

        <div class="row-actions">
          <a class="btn btn--ghost" routerLink="/establishments">Cancelar</a>
          <button type="submit" class="btn btn--primary"
                  [disabled]="form.invalid || saving()">
            {{ saving() ? 'Salvando...' : (isEdit() ? 'Salvar alterações' : 'Criar') }}
          </button>
        </div>
      </form>
    </div>
  `
})
export class EstablishmentFormComponent {
  private fb = inject(FormBuilder);
  private service = inject(EstablishmentService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly id = signal<string | null>(this.route.snapshot.paramMap.get('id'));
  readonly isEdit = computed(() => this.id() !== null);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    document: ['', [Validators.required, Validators.minLength(11), Validators.maxLength(20)]],
    address: [''],
    timezone: ['America/Sao_Paulo'],
    active: [true]
  });

  constructor() {
    if (this.isEdit()) {
      this.service.getById(this.id()!).subscribe({
        next: (e) => {
          this.form.patchValue({
            name: e.name,
            document: e.document,
            address: e.address ?? '',
            timezone: e.timezone,
            active: e.active
          });
        },
        error: () => this.error.set('Não foi possível carregar o estabelecimento.')
      });
    }
  }

  submit(): void {
    if (this.form.invalid || this.saving()) return;
    this.saving.set(true);
    this.error.set(null);

    const value = this.form.getRawValue();
    const action$ = this.isEdit()
      ? this.service.update(this.id()!, {
          name: value.name,
          address: value.address,
          timezone: value.timezone,
          active: value.active
        })
      : this.service.create({
          name: value.name,
          document: value.document,
          address: value.address,
          timezone: value.timezone
        });

    action$.subscribe({
      next: () => this.router.navigate(['/establishments']),
      error: (err) => {
        this.saving.set(false);
        const apiErr = err?.error as ApiError | undefined;
        this.error.set(apiErr?.message ?? 'Erro ao salvar. Tente novamente.');
      }
    });
  }
}
