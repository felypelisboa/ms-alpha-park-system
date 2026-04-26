# parking-system-kiosk

Workspace Angular contendo as três aplicações de terminal físico do estacionamento:

- **`gate-entry`** — tela da cancela de entrada (gera ticket).
- **`payment-totem`** — totem de pagamento (lê QR, calcula valor, processa pagamento).
- **`gate-exit`** — tela da cancela de saída (valida ticket pago e libera).

Todas rodam em modo kiosk (Chrome `--kiosk`) em terminais físicos.

## Por que três apps em um workspace?

Compartilham UI kit (botões grandes, leitor de QR, layout de kiosk), cliente HTTP gerado do OpenAPI do backend, modelos e utilitários — mas cada uma é construída e implantada separadamente, no terminal físico correspondente.

## Bootstrap inicial

Esta pasta ainda não tem o workspace Angular criado. Para inicializar:

```bash
# 1. Cria o workspace sem app default
npx -p @angular/cli@latest ng new parking-system-kiosk \
  --create-application=false \
  --strict \
  --style=css \
  --package-manager=npm \
  --directory=.

# 2. Cria os três apps
ng generate application gate-entry    --routing --style=css
ng generate application payment-totem --routing --style=css
ng generate application gate-exit     --routing --style=css

# 3. Cria as libs compartilhadas
ng generate library api-client
ng generate library ui-kiosk
ng generate library shared

# 4. Tailwind para o tema kiosk
npm install -D tailwindcss@latest postcss autoprefixer
npx tailwindcss init
```

## Estrutura final esperada

```
kiosk/
├── projects/
│   ├── gate-entry/           # app cancela de entrada
│   ├── payment-totem/        # app totem
│   ├── gate-exit/            # app cancela de saída
│   ├── api-client/           # cliente HTTP gerado do OpenAPI
│   ├── ui-kiosk/             # componentes grandes (botões 96px, QR, etc.)
│   └── shared/               # tipos, utils, services
├── angular.json
├── package.json
└── tsconfig.json
```

## Como rodar (após bootstrap)

```bash
npm install
ng serve gate-entry      # porta 4200
ng serve payment-totem   # porta 4201
ng serve gate-exit       # porta 4202
```

## Modo kiosk em produção

Em produção, cada app é compilado (`ng build payment-totem --configuration production`), os arquivos são servidos por nginx no terminal físico, e Chrome roda em modo kiosk apontando para o app local:

```bash
chromium-browser --kiosk --noerrdialogs --disable-pinch \
  --kiosk-printing http://localhost/
```

Veja [docs/TOTEM_FRONTEND.md](../docs/TOTEM_FRONTEND.md) para detalhes do app `payment-totem`.
