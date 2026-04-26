import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

interface NavItem {
  label: string;
  path: string;
  icon: string;
  roles?: Array<'SUPER_ADMIN' | 'MANAGER' | 'OPERATOR'>;
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      :host {
        display: grid;
        grid-template-columns: 240px 1fr;
        min-height: 100vh;
      }
      aside {
        background: #ffffff;
        border-right: 1px solid var(--c-border);
        display: flex;
        flex-direction: column;
        padding: 22px 16px;
      }
      .brand {
        font-size: 16px;
        font-weight: 600;
        margin: 0 0 28px 4px;
      }
      .brand small {
        display: block;
        font-size: 11px;
        font-weight: 400;
        color: var(--c-muted);
        text-transform: uppercase;
        letter-spacing: 0.08em;
      }
      nav {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      a.nav-link {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 9px 12px;
        border-radius: var(--radius);
        color: var(--c-text);
        font-size: 14px;
        text-decoration: none;
      }
      a.nav-link:hover { background: var(--c-bg); }
      a.nav-link.active {
        background: #e1f5ee;
        color: var(--c-primary-d);
        font-weight: 500;
      }
      .nav-icon {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: var(--c-border);
      }
      a.nav-link.active .nav-icon { background: var(--c-primary); }

      .user {
        border-top: 1px solid var(--c-border);
        padding-top: 14px;
        margin-top: 14px;
      }
      .user__name {
        font-size: 14px;
        font-weight: 500;
        margin: 0;
      }
      .user__role {
        font-size: 11px;
        color: var(--c-muted);
        text-transform: uppercase;
        letter-spacing: 0.06em;
        margin: 2px 0 10px;
      }

      main {
        padding: 28px 32px;
        overflow-x: auto;
      }
    `
  ],
  template: `
    <aside>
      <h1 class="brand">parking-system <small>admin</small></h1>

      <nav>
        @for (item of visibleNav(); track item.path) {
          <a class="nav-link" [routerLink]="item.path" routerLinkActive="active">
            <span class="nav-icon"></span>
            <span>{{ item.label }}</span>
          </a>
        }
      </nav>

      <div class="user">
        <p class="user__name">{{ user()?.fullName }}</p>
        <p class="user__role">{{ user()?.role }}</p>
        <button class="btn btn--ghost" type="button" (click)="logout()">Sair</button>
      </div>
    </aside>

    <main>
      <router-outlet />
    </main>
  `
})
export class ShellComponent {
  private auth = inject(AuthService);

  readonly user = this.auth.user;

  private readonly nav: NavItem[] = [
    { label: 'Dashboard', path: '/dashboard', icon: '' },
    { label: 'Estabelecimentos', path: '/establishments', icon: '', roles: ['SUPER_ADMIN', 'MANAGER'] }
  ];

  readonly visibleNav = computed(() => {
    const u = this.user();
    if (!u) return [];
    return this.nav.filter((n) => !n.roles || n.roles.includes(u.role));
  });

  logout(): void {
    this.auth.logout();
  }
}
