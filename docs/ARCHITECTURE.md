# parking-system — Arquitetura

Sistema de gestão de estacionamento composto por backend Java (Spring Boot) e dois frontends Angular: um para os terminais físicos (cancelas e totem) e outro para o painel administrativo.

O backend é um **monolito simples** (sem Maven multi-módulo) organizado em **pacotes por feature**. Cada feature tem seus próprios `controller`, `service`, `repository`, `dto` e `entity`. Comunicação entre features acontece via interface pública de cada pacote — nunca acessando entidade ou repositório de outra feature direto. Essa fronteira interna preserva a opção de extrair em microserviços no futuro, sem complicar o presente.

> **Nota sobre o nome**: `parking-system` é placeholder. Trocar para a marca do produto é find-and-replace em poucos arquivos (este documento, `api/pom.xml`, READMEs, e `package.json` dos frontends).

---

## 1. Visão geral

```
                ┌──────────────────────────────────────────────────┐
                │                  Backend Spring Boot              │
                │  (monolito modular, exposto via REST + WebSocket) │
                └──────────────────────────────────────────────────┘
                       ▲              ▲              ▲          ▲
                       │              │              │          │
                       │              │              │          │
   ┌───────────────────┴───┐  ┌───────┴─────────┐  ┌─┴──────────┴───┐
   │  Cancela de Entrada    │  │ Totem de         │  │ Cancela de    │
   │  (Angular kiosk)       │  │ Pagamento        │  │ Saída         │
   │                        │  │ (Angular kiosk)  │  │ (Angular)     │
   └────────────────────────┘  └──────────────────┘  └───────────────┘
                                                              ▲
                                                              │
                                              ┌───────────────┴────────────┐
                                              │  Painel Administrativo      │
                                              │  (Angular SPA — operador,   │
                                              │   gerente, super-admin)     │
                                              └─────────────────────────────┘
                       │
                       ▼
                ┌─────────────┐
                │ PostgreSQL  │
                └─────────────┘
```

Cada cancela/totem é um terminal físico que roda um navegador em modo kiosk apontando para uma das aplicações Angular. O backend é o cérebro: valida tickets, calcula tarifa, registra pagamentos e comanda a abertura das cancelas via mensagens em tempo real (WebSocket / STOMP).

---

## 2. Stack tecnológica

**Backend**
- Java 21 (LTS)
- Spring Boot 3.x (Web, Data JPA, Validation, Security, WebSocket, Actuator)
- Spring Security + JWT para autenticação de operadores e dispositivos
- PostgreSQL 16
- Flyway para migrações de banco
- MapStruct para mapeamento DTO ↔ entidade
- Lombok para reduzir boilerplate
- ZXing para geração de QR Code
- Maven multi-módulo (um pom raiz, módulos por bounded context)
- Testes: JUnit 5, Mockito, Testcontainers (Postgres real nos testes de integração)

**Frontend**
- Angular 17+ (standalone components, signals)
- Angular Material para o painel administrativo
- Tailwind CSS para os terminais (kiosk) — UI grande, alto contraste
- NgRx Signal Store para estado
- @stomp/stompjs para WebSocket
- Workspace único Nx (monorepo) com 4 aplicações: `gate-entry`, `payment-totem`, `gate-exit`, `admin-panel`, e libs compartilhadas

**Infra/dev**
- Docker Compose para subir Postgres + backend + frontends localmente
- GitHub Actions para CI (build + testes)

---

## 3. Domínio (bounded contexts)

O sistema é fatiado por contextos de negócio, e cada contexto vira um módulo Maven do backend. Essa fronteira é o que permite extrair em microserviços depois.

| Módulo                | Responsabilidade                                                                 |
|-----------------------|----------------------------------------------------------------------------------|
| `establishment`       | Estabelecimentos (cada estacionamento) e suas vagas. Multi-tenant.              |
| `tariff`              | Tabelas de preço por estabelecimento: valor da hora, fração, tolerância, diária |
| `ticket`              | Ciclo de vida do ticket: emissão na entrada, consulta, cálculo de valor         |
| `payment`             | Cobrança e registro de pagamento (mock agora, gateway real depois)              |
| `gate`                | Comandos para abertura de cancelas (entrada/saída) e estado dos dispositivos    |
| `device`              | Cadastro e autenticação dos terminais físicos (cancelas, totens)                |
| `user`                | Usuários do sistema: super-admin, gerente do estacionamento, operador           |
| `audit`               | Trilha de auditoria de eventos críticos (movimentação financeira, abertura manual de cancela) |

Cada módulo expõe uma API pública (Java interface) que outros módulos consomem. Nada de acessar repositório de outro módulo direto — sempre via interface.

---

## 4. Modelo de dados

```
┌───────────────────┐       ┌────────────────────┐
│  establishment    │1 ────*│  tariff_table      │
│  id               │       │  id                │
│  name             │       │  establishment_id  │
│  document (CNPJ)  │       │  name              │
│  address          │       │  active            │
│  timezone         │       │  effective_from    │
└───────────────────┘       └────────────────────┘
       │1                              │1
       │                               │
       │*                              │*
┌───────────────────┐       ┌────────────────────┐
│  device           │       │  tariff_rule       │
│  id               │       │  id                │
│  establishment_id │       │  tariff_table_id   │
│  type (GATE_IN /  │       │  vehicle_type      │
│   GATE_OUT/TOTEM) │       │  free_minutes      │
│  identifier       │       │  first_hour_price  │
│  api_key_hash     │       │  next_hour_price   │
│  status           │       │  daily_max_price   │
└───────────────────┘       │  fraction_minutes  │
                            └────────────────────┘

┌───────────────────────────┐
│  ticket                    │
│  id (UUID)                 │
│  establishment_id          │
│  code (legível: AP-XXXXX)  │
│  qr_payload (assinado)     │
│  vehicle_plate (opcional)  │
│  vehicle_type              │
│  entry_at                  │
│  entry_device_id           │
│  exit_at (nullable)        │
│  exit_device_id (nullable) │
│  status (OPEN, PAID,       │
│   EXITED, LOST, CANCELED)  │
│  amount_due (cache)        │
│  paid_at (nullable)        │
└───────────────────────────┘
       │1
       │
       │*
┌───────────────────────────┐
│  payment                  │
│  id                        │
│  ticket_id                 │
│  amount                    │
│  method (PIX, CARD, CASH,  │
│   MOCK)                    │
│  status (PENDING, APPROVED │
│   FAILED, REFUNDED)        │
│  external_id (gateway)     │
│  paid_at                   │
└───────────────────────────┘

┌───────────────────────────┐    ┌─────────────────────┐
│  app_user                 │    │  audit_event        │
│  id                       │    │  id                 │
│  email                    │    │  user_id (nullable) │
│  password_hash            │    │  device_id (null.)  │
│  full_name                │    │  ticket_id (null.)  │
│  role (SUPER_ADMIN,       │    │  type               │
│   MANAGER, OPERATOR)      │    │  payload (jsonb)    │
│  establishment_id (null   │    │  occurred_at        │
│   se SUPER_ADMIN)         │    └─────────────────────┘
└───────────────────────────┘
```

Notas importantes:

- **`qr_payload` é assinado** (HMAC-SHA256 com secret por estabelecimento). Assim, o totem valida o QR sem precisar bater no banco a cada leitura, e impede QR forjado.
- **`amount_due` é cache**, recalculado em todo `GET /tickets/{id}` baseado em `entry_at` + tarifa vigente.
- Tickets têm status `LOST` para o caso clássico de "perdi meu ticket", com fluxo separado (cobrança fixa + validação de placa).
- `establishment_id` aparece em quase tudo: a multi-tenancy é por linha (row-level) com filtros automáticos via Hibernate filter ativado pelo contexto do usuário/dispositivo logado.

---

## 5. Estrutura do repositório

Três projetos independentes, cada um destinado a virar seu próprio repositório git:

```
parking-system/
├── api/                              → parking-system-api (Spring Boot)
│   ├── pom.xml
│   ├── Dockerfile
│   └── src/main/java/com/parkingsystem/api/
│       ├── Application.java
│       ├── core/                     # config, exceções, utils, base
│       ├── health/                   # health check
│       ├── establishment/            # estacionamentos
│       ├── user/                     # usuários e auth
│       ├── device/                   # cancelas e totens
│       ├── tariff/                   # tabelas de preço
│       ├── ticket/                   # tickets
│       ├── payment/                  # pagamentos
│       ├── gate/                     # comandos de cancela
│       └── audit/                    # auditoria
│
├── kiosk/                            → parking-system-kiosk (Angular)
│   └── projects/
│       ├── gate-entry/               # app cancela de entrada
│       ├── payment-totem/            # app totem
│       ├── gate-exit/                # app cancela de saída
│       ├── api-client/               # lib: cliente HTTP gerado
│       ├── ui-kiosk/                 # lib: componentes grandes
│       └── shared/                   # lib: tipos e utils
│
├── admin/                            → parking-system-admin (Angular)
│   └── src/app/
│       ├── core/                     # auth, interceptors, guards
│       ├── features/                 # establishments, users, tickets, ...
│       └── shared/
│
├── infra/
│   ├── docker-compose.yml
│   └── postgres/
│
├── docs/
│   ├── ARCHITECTURE.md               # este documento
│   ├── TOTEM_FRONTEND.md             # detalhes do app totem
│   └── PINPAD_INTEGRATION.md         # integração com maquininha
│
└── README.md
```

Cada projeto (`api/`, `kiosk/`, `admin/`) tem seu próprio `.gitignore` e README e pode ser inicializado como repositório git independente quando você quiser separar.

---

## 6. APIs principais (REST)

Todas as rotas do backend ficam sob `/api/v1`. Autenticação por JWT — usuários humanos via login, terminais via API key trocada por JWT no boot.

### Tickets
- `POST /tickets` — emite ticket de entrada. Body: `{ vehiclePlate?, vehicleType }`. Auth: device GATE_IN. Retorna o ticket com `qrPayload`.
- `GET /tickets/{code}` — consulta ticket pelo código ou QR. Recalcula `amountDue`. Auth: TOTEM ou GATE_OUT.
- `POST /tickets/{code}/charge` — solicita cobrança (gera intent de pagamento).
- `POST /tickets/{code}/exit` — registra saída e abre cancela, exige status `PAID`. Auth: GATE_OUT.
- `POST /tickets/lost` — fluxo de ticket perdido (placa + tarifa fixa).

### Pagamentos
- `POST /payments` — cria pagamento para um ticket. No mock, retorna aprovado direto. Quando integrar Pix, retorna QR Code copia-e-cola.
- `GET /payments/{id}` — consulta status (polling do totem).
- `POST /payments/{id}/webhook` — endpoint para o gateway notificar (fase 2).

### Tarifas (admin)
- `GET /tariff-tables`, `POST /tariff-tables`, `PUT /tariff-tables/{id}` — CRUD.
- `POST /tariff-tables/{id}/activate` — ativa uma tabela (desativa as anteriores).

### Estabelecimentos e dispositivos (admin)
- `GET/POST/PUT /establishments`
- `GET/POST/PUT /devices` — gera API key na criação (mostrada uma única vez).

### Operação (admin)
- `GET /tickets?status=OPEN&from=...&to=...` — listagem com filtros.
- `GET /reports/occupancy` — ocupação atual.
- `GET /reports/revenue?from=...&to=...` — faturamento.

### WebSocket / STOMP
- `/topic/establishment/{id}/gate-in` — eventos de entrada (admin observa em tempo real).
- `/topic/establishment/{id}/gate-out` — eventos de saída.
- `/topic/device/{id}/commands` — comandos enviados ao dispositivo (ex.: `OPEN_GATE`).

---

## 7. Fluxos principais

### Fluxo 1 — Entrada do veículo

1. Motorista chega na cancela. Sensor de presença dispara (na fase de hardware real). Por enquanto: botão na tela.
2. App `gate-entry` chama `POST /tickets` (autenticado como GATE_IN).
3. Backend cria o ticket, gera `code` legível (`AP-` + 6 caracteres), gera `qrPayload` assinado e devolve.
4. App imprime ticket físico (impressora térmica via API local) **e** mostra QR na tela como fallback.
5. Backend publica evento em `/topic/establishment/{id}/gate-in`.
6. App envia comando `OPEN_GATE` para o relé (fase de hardware) — por enquanto, animação na tela.

### Fluxo 2 — Pagamento no totem

1. Usuário aproxima o ticket do leitor de QR no totem.
2. App `payment-totem` chama `GET /tickets/{code}`. Backend devolve ticket com `amountDue` recalculado (tempo decorrido × tarifa vigente, considerando tolerância e diária máxima).
3. Tela exibe: tempo de permanência, valor a pagar, botão "Pagar".
4. Ao confirmar, app chama `POST /payments`. Na fase mock: backend marca como `APPROVED` imediatamente, ticket vira `PAID`. Na fase Pix real: backend devolve QR Pix; totem faz polling em `GET /payments/{id}` até `APPROVED` (ou recebe via WebSocket).
5. Recibo é impresso e o app volta para tela inicial.
6. **Tolerância de saída**: o ticket fica `PAID` por X minutos (configurável, ex.: 15) para o motorista chegar na cancela. Se passar, recalcula e cobra a diferença na saída.

### Fluxo 3 — Saída do veículo

1. Motorista chega na cancela de saída e aproxima o ticket do leitor.
2. App `gate-exit` chama `GET /tickets/{code}`.
3. Se `status = PAID` e dentro da tolerância: chama `POST /tickets/{code}/exit`, backend abre a cancela, ticket vira `EXITED`.
4. Se passou da tolerância: app mostra valor adicional, motorista volta ao totem.
5. Se ticket inválido / não encontrado: app aciona o operador (botão de chamar atendente, evento no painel admin).

### Fluxo 4 — Ticket perdido

1. Motorista informa ao operador que perdeu o ticket.
2. Operador, no painel admin, busca por placa ou registra um novo ticket "perdido" (`POST /tickets/lost`).
3. Tarifa fixa de ticket perdido (configurável por estabelecimento) é cobrada.
4. Após pagamento, cancela é liberada manualmente pelo operador.

---

## 8. Segurança

- **Usuários**: senha com BCrypt, JWT curto (15 min) + refresh token (7 dias).
- **Dispositivos**: cada terminal tem uma API key gerada uma vez (mostrada e nunca mais). No boot, troca a API key por um JWT específico de dispositivo, com `establishmentId` e `deviceType` nos claims.
- **Multi-tenant**: filtro Hibernate aplica automaticamente `establishment_id = ?` em queries de entidades multi-tenant. Super-admin tem flag para desativar.
- **QR assinado**: payload `{ ticketId, establishmentId, exp }` assinado com HMAC. Totem só aceita QR cuja assinatura bate com o secret do estabelecimento ao qual ele pertence.
- **Rate limiting** nas rotas públicas (sem JWT) e nos endpoints que recebem QR.
- **Auditoria**: todo evento crítico (abertura manual de cancela, cancelamento de ticket, alteração de tarifa, refund) grava em `audit_event` com payload completo.
- **HTTPS obrigatório** em produção (TLS terminando no nginx).

---

## 9. Cálculo de tarifa — regras

A regra base por veículo (tabela `tariff_rule`):

```
free_minutes:        minutos de tolerância grátis (ex.: 15)
first_hour_price:    valor da primeira hora (ex.: R$ 8,00)
next_hour_price:     valor das demais horas (ex.: R$ 5,00)
fraction_minutes:    granularidade da fração após a 1ª hora (ex.: 30 min = meia hora)
daily_max_price:     teto diário (ex.: R$ 40,00)
```

Algoritmo (pseudocódigo):

```
duration = exit - entry
if duration <= free_minutes: return 0
hours = duration em horas (float)
if hours <= 1: return first_hour_price
remaining = duration - 60 min
fractions = ceil(remaining / fraction_minutes)
fraction_price = next_hour_price * (fraction_minutes / 60)
total = first_hour_price + fractions * fraction_price
days = floor(duration / 24h)
total = min(total, days * daily_max_price + first_hour_price)  // teto por diária
return total
```

A tabela ativa é a com maior `effective_from` <= agora. Tabelas novas não retroagem para tickets já abertos: o ticket "congela" a regra que estava ativa na entrada (gravamos a referência `tariff_rule_id` no próprio ticket).

---

## 10. Multi-estabelecimento

- Super-admin cadastra estabelecimentos.
- Cada estabelecimento tem seus próprios usuários, dispositivos, tarifas e tickets.
- Operador só vê dados do seu estabelecimento (forçado pelo filtro multi-tenant).
- Painel admin do super-admin mostra visão consolidada (faturamento por estabelecimento, etc.).

---

## 11. Roadmap de implementação (por fases)

### Fase 0 — Fundação (1ª entrega)
- Backend: setup Maven multi-módulo, módulo `core`, módulo `establishment`, módulo `user`, autenticação JWT, Flyway com primeira migration.
- Frontend: workspace Nx, app `admin-panel` com login e CRUD de estabelecimento e usuários.
- Docker Compose com Postgres + backend + admin.

### Fase 1 — Entrada e ticket
- Módulos `device`, `tariff`, `ticket`.
- Geração de QR assinado.
- App `gate-entry` funcional (sem hardware real, com botão "simular chegada").
- Endpoint `POST /tickets` e `GET /tickets/{code}`.

### Fase 2 — Pagamento (mock) e saída
- Módulo `payment` com provider mock.
- App `payment-totem` lendo QR (via webcam ou input numérico no kiosk).
- App `gate-exit` validando ticket pago.
- Cálculo de tarifa completo.

### Fase 3 — Operação
- Painel admin: tickets em tempo real, ocupação, faturamento.
- WebSocket de eventos.
- Auditoria.
- Ticket perdido.

### Fase 4 — Pagamento real (Pix)
- Integração com PSP (ex.: Mercado Pago / Asaas). Provider de pagamento plugável: troca o bean `PaymentProvider` de `MockPaymentProvider` para `PixPaymentProvider`.
- Webhook + reconciliação.

### Fase 5 — Hardware
- Driver para impressora térmica (USB/serial) consumindo um service local.
- Driver para relé da cancela (GPIO em Raspberry Pi ou TCP em controlador industrial).
- Leitor de QR físico (USB HID — aparece como teclado).

### Fase 6 — Extras
- App mobile do motorista (consulta histórico, paga antes de chegar).
- Mensalistas (assinatura).
- Reservas.

---

## 12. Decisões arquiteturais (ADRs em uma frase)

- **Monolito modular antes de microserviços**: até termos receita e tráfego, microserviços agregam custo operacional sem benefício; a fronteira de módulos preserva a opção de extrair depois.
- **PostgreSQL único** com schema por contexto: simples de operar, transacional, suficiente para o volume previsto.
- **QR assinado em vez de QR aleatório consultado no banco**: totem valida offline (resiliente a queda de rede entre totem e backend) e dificulta QR falso.
- **Provider de pagamento plugável**: `PaymentProvider` é uma interface; mock hoje, Pix amanhã, sem mexer no resto.
- **Frontend em monorepo Nx**: 4 apps compartilham o cliente HTTP gerado, modelos e UI kit. Build e versionamento unificados.
- **WebSocket para eventos em tempo real**: painel admin precisa ver entradas/saídas conforme acontecem; STOMP sobre WebSocket é o padrão Spring.

---

## Próximos passos

Com esta arquitetura aprovada, o próximo passo é a **Fase 0**: criar a estrutura Maven multi-módulo do backend, o workspace Nx do frontend, o `docker-compose` e a primeira migration do banco. Em seguida, autenticação e CRUD de estabelecimento — para já termos algo rodando ponta-a-ponta antes de partir para o domínio de tickets.
