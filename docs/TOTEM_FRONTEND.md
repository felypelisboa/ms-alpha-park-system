# Frontend do Totem de Pagamento

App Angular (`payment-totem`) que roda em modo kiosk em um terminal físico no estacionamento. Sem teclado, sem mouse — só toque, leitor de QR e (opcionalmente) leitor de cartão. A interface é grande, com poucas opções por tela, alto contraste e textos curtos.

---

## 1. Princípios de UX

- **Uma decisão por tela.** Nunca duas perguntas na mesma tela.
- **Botões enormes.** Mínimo de 96px de altura, 24px de fonte. Toque com luva e dedo molhado precisa funcionar.
- **Sem rolagem.** Tudo o que importa cabe na primeira dobra.
- **Timeout de inatividade.** Após 60s sem interação, volta para a tela inicial sozinho (cancela o pagamento em andamento se houver).
- **Voltar sempre disponível.** Botão "Cancelar" no canto, exceto durante a confirmação de pagamento.
- **Áudio opcional.** Bipes em scan reconhecido / pagamento aprovado / erro. Configurável pelo gerente (algumas operações silenciam à noite).
- **Acessibilidade.** Toda tela tem versão com fonte ainda maior + alto contraste, ativada por um botão de acessibilidade fixo no rodapé.
- **Resiliente a rede.** Se o backend cair durante o pagamento, a tela mostra "Aguardando confirmação" com retry automático e expõe um QR de contato para o operador.

---

## 2. Telas (passo a passo)

### Tela 1 — Atração (idle)

Estado de descanso. Animação suave (vídeo curto em loop ou gradiente animado leve) e um chamado de ação claro.

- **Headline**: "Aproxime seu ticket"
- **Visual**: ilustração grande de um ticket sendo aproximado de um leitor.
- **Subtexto**: "Pagamento por Pix ou cartão"
- **Rodapé**: logo do estacionamento + relógio + botão "acessibilidade".

**Comportamento**: o leitor de QR (USB HID, aparece como teclado) está sempre escutando. Qualquer leitura válida pula para a Tela 3. Tocar a tela vai para a Tela 2 (input manual).

### Tela 2 — Entrada manual (fallback)

Se o ticket está rasgado / o QR não lê, motorista digita o código.

- Teclado numérico/alfanumérico grande na tela.
- Campo mostrando o código sendo digitado: `AP-_____`.
- Botão "Buscar" (desabilitado até preencher 6 caracteres).
- Botão "Cancelar" (volta para Tela 1).

**Erros**: ticket não encontrado → toast vermelho "Código inválido. Tente novamente ou chame o atendente". Após 3 tentativas falhas em 1 minuto, sugere chamar atendente (botão grande aparece).

### Tela 3 — Detalhes do ticket e valor

Coração do totem. Mostra o que o cliente precisa saber antes de pagar.

- **Topo**: "Ticket AP-A7K2P9"
- **3 blocos grandes lado a lado**:
  - Entrada: `14:32` (com ícone de carro)
  - Permanência: `2h 47min` (com ícone de relógio)
  - **Valor a pagar: R$ 23,00** (em destaque, fonte ainda maior)
- **Botão primário**: "Pagar R$ 23,00" (verde, ocupa largura total no rodapé).
- **Botão secundário**: "Cancelar".
- **Rodapé pequeno**: "Após o pagamento, você tem 15 minutos para sair."

**Estados especiais**:
- Ticket dentro da tolerância grátis → não mostra valor, mostra "Estacionamento gratuito" e botão "Liberar saída" (gera um ticket pago de R$ 0).
- Ticket já pago dentro da janela de tolerância → mostra "Já pago — dirija-se à cancela". Tela bonita verde, sem botão de pagar.
- Ticket pago mas fora da janela → mostra valor adicional e o cliente paga só a diferença.

### Tela 4 — Escolha do método de pagamento

Só aparece se o estabelecimento tem mais de um método ativo. Senão, pula direto.

- Cartões grandes lado a lado:
  - **Pix** (ícone Pix + "Aprovação imediata")
  - **Cartão de crédito/débito** (ícone + "Insira no leitor")
  - **Dinheiro** (ícone + "Receba o troco no caixa") — se habilitado.
- Botão "Voltar" no canto.

### Tela 5a — Pagamento via Pix

- **Headline**: "Escaneie o QR Pix com o app do seu banco"
- **QR Pix grande no centro** (ocupa ~50% da altura).
- Abaixo do QR: valor `R$ 23,00` e cronômetro regressivo `04:32` (5 min até expirar).
- **Botão "Copiar código"** (copia o EMV copia-e-cola para casos onde o motorista prefere colar no app).
- **Status em tempo real**: "Aguardando pagamento..." (com spinner). Quando aprovado vira "Pagamento aprovado!" e avança para Tela 6.
- **Botão "Cancelar"**.

**Polling vs WebSocket**: o totem abre um WebSocket no `/topic/payment/{id}` para receber notificação imediata quando o webhook do gateway chegar no backend. Faz polling em `GET /payments/{id}` a cada 3s como fallback.

### Tela 5b — Pagamento via cartão

- **Headline**: "Insira ou aproxime o cartão no leitor"
- Ilustração apontando para o leitor físico (à direita do totem, por exemplo).
- Status: "Aguardando cartão..." → "Processando..." → resultado.
- O totem fala com o pinpad por SDK/serial (libs do adquirente — Stone, Cielo, GetNet). A interação acontece no pinpad físico (senha, etc.). O totem só mostra o status.

### Tela 5c — Pagamento em dinheiro

- **Headline**: "Vá ao caixa e mostre este código ao operador"
- Mostra um código curto (ex.: `4821`) que o operador digita no painel admin para confirmar recebimento.
- Após confirmação, totem avança para Tela 6.

### Tela 6 — Pagamento confirmado

- **Visual grande de check verde** (animação rápida — escala de 0 a 1 com easing).
- **Headline**: "Pagamento confirmado!"
- **Instrução**: "Dirija-se à saída em até 15 minutos"
- Mostra o tempo restante: `15:00` regressivo.
- Botão "Imprimir comprovante" (opcional — imprime se o cliente quiser).
- Após 8s, volta sozinho para Tela 1.

### Tela 7 — Erro de pagamento

- **Visual grande de X vermelho.**
- **Headline**: "Pagamento não concluído"
- Mensagem específica: "Cartão recusado", "QR Pix expirou", "Sem comunicação com o banco".
- Botão "Tentar novamente" (volta para Tela 4) e botão "Cancelar" (volta para Tela 1, ticket continua aberto).

### Tela 8 — Modo offline

Aparece se o backend está inacessível na hora que o motorista escaneia o ticket.

- **Headline**: "Sistema temporariamente indisponível"
- Mostra QR de contato do operador / telefone.
- Botão "Chamar atendente" — manda push pro painel admin (ou aciona campainha física).
- Cancela permanece no estado anterior; ninguém perde dinheiro.

---

## 3. Estrutura técnica do app Angular

```
apps/payment-totem/
├── src/
│   ├── main.ts
│   ├── app/
│   │   ├── app.config.ts            # bootstrap standalone, providers, interceptors
│   │   ├── app.routes.ts            # roteamento entre as telas
│   │   ├── core/
│   │   │   ├── kiosk.service.ts     # modo fullscreen, bloqueio de saída do kiosk
│   │   │   ├── idle.service.ts      # timer de inatividade global
│   │   │   ├── scanner.service.ts   # captura entradas do leitor USB HID
│   │   │   ├── audio.service.ts     # bipes (success / error / scan)
│   │   │   └── pinpad.service.ts    # bridge serial com a maquininha (fase 5)
│   │   ├── state/
│   │   │   └── totem-store.ts       # NgRx Signal Store: ticket atual, payment intent, status
│   │   ├── features/
│   │   │   ├── idle/                # Tela 1
│   │   │   ├── manual-input/        # Tela 2
│   │   │   ├── ticket-summary/      # Tela 3
│   │   │   ├── method-picker/       # Tela 4
│   │   │   ├── pix-payment/         # Tela 5a
│   │   │   ├── card-payment/        # Tela 5b
│   │   │   ├── cash-payment/        # Tela 5c
│   │   │   ├── success/             # Tela 6
│   │   │   ├── error/               # Tela 7
│   │   │   └── offline/             # Tela 8
│   │   └── shared/                  # componentes ui-kiosk reutilizados
│   └── styles.css                   # tailwind + tema escuro/claro de kiosk
└── project.json                     # config Nx
```

### State (Signal Store)

```ts
type TotemState = {
  status: 'idle' | 'loading' | 'awaiting_payment' | 'paid' | 'error' | 'offline';
  ticket: TicketView | null;       // dados retornados de GET /tickets/{code}
  paymentIntent: PaymentIntent | null;
  selectedMethod: 'PIX' | 'CARD' | 'CASH' | null;
  errorMessage: string | null;
  remainingExitSeconds: number | null;
};
```

A loja é a única fonte da verdade. Componentes de tela leem signals derivados (`ticket()`, `amount()`, `pixQrCode()`).

### Roteamento

Cada tela é uma rota standalone. Guards forçam a sequência:
- Não dá para entrar em `/summary` sem ticket carregado → redireciona para `/idle`.
- Não dá para entrar em `/payment/pix` sem método selecionado.

### Comunicação com o backend

- `api-client/` (lib compartilhada) — gerada do OpenAPI do backend, fornece `TicketsApi`, `PaymentsApi` tipados.
- Interceptor adiciona o JWT do dispositivo (recebido no boot, refrescado automaticamente).
- WebSocket inicia ao escolher Pix, ouve `/topic/payment/{id}`.

### Leitor de QR físico (USB HID)

Leitores USB de QR aparecem para o sistema como teclado: ao ler um QR, "digitam" o conteúdo seguido de Enter. O `ScannerService` instala um listener global em `keydown` que junta caracteres em buffer e dispara um evento ao receber Enter — mas só se a sequência veio rápido (típico de scanner, não digitação humana).

```ts
// pseudocódigo
let buffer = '';
let lastKeyTime = 0;
window.addEventListener('keydown', (e) => {
  const now = performance.now();
  if (now - lastKeyTime > 50) buffer = '';   // gap > 50ms = não é scanner
  lastKeyTime = now;
  if (e.key === 'Enter' && buffer.length > 4) {
    this.scanned$.next(buffer);
    buffer = '';
  } else if (e.key.length === 1) {
    buffer += e.key;
  }
});
```

### Modo kiosk

- Chrome em `--kiosk` apontando para o app, sem barra de URL nem atalhos.
- `KioskService` entra em fullscreen no startup, intercepta `Esc` e tentativas de sair, e usa Wake Lock API para a tela não dormir.
- Atualizações OTA: o totem busca a versão atual do app a cada 5 minutos. Se mudou, recarrega de madrugada (janela configurável) para não interromper cliente.

### Tema visual

- Paleta escura (preto + cinza escuro) com destaque verde para ações primárias e vermelho para erro.
- Fontes: sistema ou Inter, com peso forte para títulos (semi-bold) e regular para corpo.
- Animações **rápidas** (200-300ms). Nada lento — quem está no totem quer sair logo.
- Sem decoração supérflua. Cada elemento na tela tem função.

---

## 4. Edge cases e tratamento

| Caso                                                  | Comportamento                                                              |
|-------------------------------------------------------|----------------------------------------------------------------------------|
| Mesmo ticket escaneado 2x em pouco tempo              | Detectado por idempotency key — segundo scan abre a Tela 3 com o estado atual. |
| Pix expira antes de pagar                             | Tela 7 com "QR Pix expirou. Tentar novamente?". Backend invalida o intent. |
| Cliente paga e a rede cai antes do success            | Backend tem o pagamento aprovado; ticket está PAID. Cliente passa direto na cancela de saída (gate-exit reconsulta). |
| Cliente fecha o totem com pagamento aprovado mas sem ver a tela 6 | Tudo bem — ticket está PAID no backend. Comprovante por email/SMS opcional (fase futura). |
| Operador precisa cancelar um ticket que está sendo pago | Painel admin tem ação "anular". WebSocket avisa o totem, que pula para Tela 7 com mensagem específica. |
| Hardware do leitor de QR falha                        | Tela 1 ainda funciona (motorista toca → Tela 2 manual). |

---

## 5. Métricas instrumentadas

Cada totem manda eventos para o backend (`POST /telemetry`):

- `screen_viewed { screen, ticketId? }`
- `scan_succeeded { duration_ms }`
- `scan_failed { reason }`
- `payment_started { method }`
- `payment_succeeded { method, duration_ms }`
- `payment_failed { method, reason }`
- `idle_timeout`

Painel admin agrega: tempo médio de pagamento, taxa de sucesso por método, percentual de input manual (indicador de leitor com problema).

---

## 6. Resumo do ciclo (caminho feliz)

```
idle → (scan) → ticket-summary → method-picker → pix-payment → success → idle
  ~0s        ~1s            ~3s              ~10-30s        ~3s        ~8s
                                                                       ↑
                                                          comprovante opcional
```

Tempo total esperado no caminho feliz: **15 a 45 segundos**. Esse é o KPI principal do totem.
