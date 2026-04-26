# parking-system-admin

Painel administrativo do parking-system. Aplicação Angular 18 standalone, sem framework de UI (CSS próprio enxuto).

## Como rodar

Pré-requisitos: Node 20+ e Angular CLI (`npm i -g @angular/cli`).

```bash
# 1. Instalar dependências
npm install

# 2. Garantir que o backend está rodando em http://localhost:8080
#    (cd ../api && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev)

# 3. Subir o admin em http://localhost:4200
npm start
```

Login default em desenvolvimento (criado pelo `DevDataSeeder` do backend):

- **email**: `admin@parking.local`
- **senha**: `admin123`

## Build de produção

```bash
npm run build
# saída em dist/admin/
```

A URL da API é configurada em `src/environments/environment.ts`. Para ambientes diferentes, copie para `environment.prod.ts` e ajuste `apiBaseUrl`.

## Estrutura

```
admin/
├── src/
│   ├── app/
│   │   ├── app.component.ts          # raiz <router-outlet/>
│   │   ├── app.config.ts             # providers (router, http, interceptor)
│   │   ├── app.routes.ts             # rotas (lazy-loaded standalone)
│   │   ├── core/
│   │   │   ├── auth/                 # AuthService, guards, interceptor
│   │   │   └── models/               # User, Establishment, ApiError
│   │   └── features/
│   │       ├── auth/login.component.ts
│   │       ├── shell/shell.component.ts        # layout com sidebar
│   │       ├── dashboard/dashboard.component.ts
│   │       └── establishments/
│   │           ├── establishment.service.ts
│   │           ├── establishment-list.component.ts
│   │           └── establishment-form.component.ts
│   ├── environments/environment.ts
│   ├── index.html
│   ├── main.ts
│   └── styles.scss
├── angular.json
├── package.json
└── tsconfig*.json
```

## Funcionalidades implementadas (Fase 0)

- [x] Login (JWT) + persistência em `localStorage`
- [x] Guard de autenticação + redirect com `returnUrl`
- [x] Guard por papel (`SUPER_ADMIN`, `MANAGER`, `OPERATOR`)
- [x] Layout shell com sidebar e logout
- [x] Dashboard com placeholders para Fases 1-3
- [x] Listagem de estabelecimentos
- [x] Criação de estabelecimento (apenas SUPER_ADMIN)
- [x] Edição de estabelecimento (apenas SUPER_ADMIN)
- [x] Tratamento global de 401 (logout automático)

## Próximas fases

- **Fase 1**: CRUD de usuários, dispositivos, tabelas de tarifa
- **Fase 2**: gestão de tickets em tempo real (WebSocket)
- **Fase 3**: relatórios de faturamento e ocupação, ticket perdido
