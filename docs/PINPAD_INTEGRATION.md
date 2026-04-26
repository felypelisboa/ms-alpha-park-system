# Integração do Totem com a Maquininha de Cartão

O app `payment-totem` é uma SPA Angular rodando em Chrome modo kiosk. Por segurança, navegadores **não conseguem falar direto com USB/serial** sem permissão explícita — e mesmo com WebUSB/WebSerial, a maioria dos SDKs de adquirentes não suporta esse caminho. A solução padrão é uma **ponte local** (bridge service) que roda no mesmo computador do totem.

```
┌─────────────────────────┐   HTTP/WebSocket    ┌──────────────────────┐   USB/Serial   ┌──────────┐
│  Angular Kiosk          │ ◄─── localhost ───► │  Bridge local        │ ◄────────────► │  Pinpad  │
│  (payment-totem)        │     (porta 9100)    │  (TEF / SDK)         │                │          │
└─────────────────────────┘                     └──────────────────────┘                └──────────┘
            │                                              │
            │ HTTPS                                        │ rede (autorização)
            ▼                                              ▼
┌─────────────────────────┐                     ┌──────────────────────┐
│  Backend Spring Boot     │                     │  Adquirente / Banco  │
│  (alpha-park-system)     │                     │  (Stone, Cielo, ...) │
└─────────────────────────┘                     └──────────────────────┘
```

A ponte local resolve três problemas de uma vez: dá ao app web acesso ao hardware, isola dados sensíveis de cartão do navegador (PCI), e mantém o resto do app totalmente plataforma-neutro.

---

## 1. Os três caminhos de integração

### Caminho A — TEF (Transferência Eletrônica de Fundos)

É o modelo brasileiro clássico, multibandeira, multiadquirente.

**Quem fornece**: SiTef (Software Express), Auttar, PayGo, Bematef, etc.

**Como funciona**:
- O fornecedor instala um software TEF no computador do totem (o "Cliente TEF"). Esse software já sabe falar com qualquer pinpad homologado, com qualquer adquirente que o cliente contratar.
- A nossa aplicação (a ponte local) conversa com o Cliente TEF via:
  - **Arquivos compartilhados** numa pasta tipo `C:\TEF\` (`intxxx.000` para enviar requisição, `resxxx.000` para ler resposta) — é o protocolo antigo, super estável, ainda muito usado.
  - **Socket TCP local** (TEF dial / TEF IP) — protocolo binário ou texto sobre uma porta local.
  - **DLL/JNI** — biblioteca nativa que a ponte chama; mais moderno, melhor que arquivos.

**Vantagens**:
- Aceita qualquer cartão, qualquer bandeira, qualquer adquirente. Você troca de Cielo para Stone só mudando a configuração do TEF, sem tocar no nosso código.
- Suporta tudo que existe: crédito, débito, parcelado, voucher (Sodexo, Alelo), Pix via pinpad.
- Fluxo de cancelamento e conciliação já está pronto.
- O motorista digita a senha no pinpad — **o totem nunca toca no número do cartão nem na senha**, o que mantém a gente fora do escopo PCI-DSS pesado.

**Desvantagens**:
- Depende de instalar e manter o software TEF em cada totem.
- Custo mensal por terminal (depende do fornecedor).
- Documentação às vezes datada; protocolo de arquivos é arcaico.
- Suporte é "via TEF": se o pinpad para, abre chamado com eles.

**Quando escolher**: quando você quer flexibilidade de adquirente/bandeira, ou quando os estabelecimentos onde o sistema vai ser instalado já têm contrato TEF.

### Caminho B — SDK direto do adquirente

A adquirente fornece uma biblioteca que fala direto com o pinpad dela.

**Exemplos**:
- **Stone Pagar.me Integrado** — SDK Java/.NET para PC + pinpad Stone (Verifone, PAX).
- **GetNet PayGo Web** — modelo TEF mais moderno, REST local.
- **Cielo LIO** — SDK Android (mais usado no caminho C, ver abaixo).
- **Rede integrado** — TEF próprio.

**Como funciona**:
- A ponte local importa o JAR/DLL do SDK e chama métodos como `pay(amount)`, `cancel(id)`, etc.
- O SDK gerencia o pinpad e a comunicação com o adquirente.

**Vantagens**:
- Integração mais limpa (REST ou método de objeto, sem arquivos).
- Documentação melhor, mais moderna.
- Suporte direto da adquirente (se vende muito, atendimento prioritário).
- Custo da maquininha pode ser embutido na taxa por transação.

**Desvantagens**:
- **Lock-in**: trocar de Stone para Cielo significa reescrever a integração.
- Cada adquirente tem seu modelo de pinpad homologado.

**Quando escolher**: quando o sistema vai operar como SaaS com um único parceiro de pagamento, ou quando o cliente já tem contrato fechado com uma adquirente específica.

### Caminho C — Smart POS (Android no próprio terminal)

Aqui a "maquininha" **é** o totem. Equipamentos como Cielo LIO, Stone Ton/Stonex, GetNet POS Android rodam Android e têm tela touch. Você publica seu app Angular dentro desse terminal (via WebView Android ou app nativo que abre o WebView).

**Como funciona**:
- O totem é o próprio pinpad — tudo num equipamento só.
- O app fala com o SDK Android local (ex.: Cielo LIO Order Manager, Stone Posh) para iniciar transação.
- O cliente passa/insere/aproxima o cartão no mesmo equipamento que mostra a tela.

**Vantagens**:
- Hardware único, instalação simples (literalmente parafusa na parede).
- Custo de aquisição baixo (R$ 1k–3k por terminal).
- Já vem certificado PCI/EMV.

**Desvantagens**:
- Tela pequena (5–7"). Não cabe a UX do nosso totem grande.
- Performance limitada para WebView pesado.
- Lock-in de adquirente.
- Não tem leitor de QR físico embutido para o ticket de papel — daria para usar a câmera frontal, mas é mais lento.

**Quando escolher**: para estabelecimentos pequenos (1–2 vagas), pop-up parking, ou MVP com baixíssimo custo.

### Recomendação

Para o **MVP** e os primeiros estabelecimentos cliente: **Caminho A (TEF)**, porque dá o maior leque de adquirentes sem amarrar o sistema. Plugar SiTef ou similar é uma decisão reversível.

Quando o sistema crescer e fizer parceria estratégica com um adquirente: dá para **adicionar** o Caminho B em paralelo (provider plugável — ver §4) sem remover o A.

---

## 2. A ponte local (bridge service)

É um pequeno processo nativo que roda no PC do totem e expõe uma API HTTP em `localhost`.

**Stack sugerida**: Java + Spring Boot (mesma stack do backend principal — você reusa libs e pessoal). Empacotado como executável nativo via `jpackage` ou `GraalVM native-image` para subir como serviço Windows.

**Endpoints**:

```
POST  /pinpad/transaction
      body: { amount, ticketId, method: "credit" | "debit" }
      retorna: { transactionId } imediatamente

GET   /pinpad/transaction/{id}
      retorna: { status, message, nsu?, authCode?, brand?, lastDigits? }
      (status: pending | waiting_card | waiting_pin | processing | approved | denied | error)

POST  /pinpad/transaction/{id}/cancel
      cancela uma transação em andamento (antes do cliente passar o cartão)

POST  /pinpad/refund
      body: { transactionId, amount }
      estorno (chamado pelo painel admin, não pelo totem)

GET   /pinpad/health
      retorna: { connected: bool, model, serial, lastTxAt }
```

**Comunicação com o app Angular**: o app abre WebSocket em `ws://localhost:9100/pinpad/events` e recebe eventos em tempo real (`waiting_card`, `processing`, etc.) para atualizar a UI. Polling no `GET` é fallback.

**Comunicação com o backend principal**: a ponte **não fala** direto com o backend. Quem fala é o Angular. A ponte é puramente local. Isso simplifica muito (a ponte não precisa de auth, JWT, refresh token, nada).

**Por que não fazer dentro do backend principal?** Porque o backend pode estar em outro datacenter, e o pinpad precisa de baixa latência local. A ponte tem que estar no mesmo PC do totem.

---

## 3. Fluxo passo a passo de um pagamento com cartão

```
  Angular (totem)              Bridge (localhost)            Pinpad
       │                              │                         │
       │ 1) usuário tocou "Cartão"    │                         │
       │ POST /pinpad/transaction     │                         │
       │ ───────────────────────────► │                         │
       │ 202 { transactionId }        │                         │
       │ ◄─────────────────────────── │                         │
       │                              │ 2) inicia TEF/SDK       │
       │                              │ ──────────────────────► │
       │                              │                         │
       │   WebSocket events           │ 3) "waiting_card"       │
       │ ◄═══════════════════════════ │ ◄────────────────────── │
       │ tela: "Insira ou aproxime"   │                         │
       │                              │                         │
       │                              │ 4) cliente insere cartão│
       │                              │ ──────────────────────► │
       │   "waiting_pin"              │                         │
       │ ◄═══════════════════════════ │                         │
       │ tela: "Digite a senha no     │                         │
       │   leitor"                    │                         │
       │                              │                         │
       │                              │ 5) autorização online   │
       │                              │  com a adquirente       │
       │   "processing"               │                         │
       │ ◄═══════════════════════════ │                         │
       │ tela: "Processando..."       │                         │
       │                              │                         │
       │                              │ 6) resposta             │
       │                              │ ◄────────────────────── │
       │   "approved" {nsu, ...}      │                         │
       │ ◄═══════════════════════════ │                         │
       │                              │                         │
       │ 7) POST /payments/confirm    │                         │
       │ ───►  backend                │                         │
       │ 8) ticket vira PAID          │                         │
       │ tela: success                │                         │
```

**Detalhe importante do passo 7**: o cartão foi aprovado *antes* de o backend saber. A confirmação no backend acontece imediatamente depois. Se essa confirmação falhar (rede caiu nesse exato segundo), temos um cartão cobrado e ticket aberto — exatamente o tipo de inconsistência que precisa ser resolvida.

**Como resolver**:
- A ponte guarda toda transação aprovada num log local com `ticketId` + `nsu` + `authCode`.
- Em todo boot, a ponte chama `POST /payments/reconcile` no backend mandando todas as transações dos últimos 7 dias. O backend casa as que ainda não foram confirmadas e marca os tickets correspondentes como pagos.
- Se mesmo assim ficar pendurado, o painel admin tem uma tela "transações em conflito" para resolução manual.

---

## 4. Provider de pagamento plugável no backend

No backend Spring Boot, definimos uma interface:

```java
public interface PaymentProvider {
    PaymentIntent createIntent(Ticket ticket, BigDecimal amount, PaymentMethod method);
    PaymentStatus query(String externalId);
    Refund refund(String externalId, BigDecimal amount);
    boolean supports(PaymentMethod method);
}
```

Implementações:

- `MockPaymentProvider` (Fase 0–3): aprova tudo na hora, usado em dev e teste.
- `PixGatewayPaymentProvider` (Fase 4): integra com Mercado Pago / Asaas / Stone Pix para Pix online.
- `LocalPinpadPaymentProvider` (Fase 5): para pagamento com cartão presencial. **Não conversa com pinpad nenhum** — apenas reconhece os pagamentos que o totem confirma via `POST /payments/confirm` com `nsu` e `authCode` da ponte local.

A escolha do provider é por método de pagamento e estabelecimento, configurada em banco. Trocar de Stone para Cielo é mudar configuração, não código.

---

## 5. Telas do totem durante o pagamento com cartão

(complementam as 8 telas do `TOTEM_FRONTEND.md`)

### Tela 5b.1 — Aguardando cartão
- Headline: "Insira, passe ou aproxime o cartão no leitor"
- Ilustração apontando para a posição física do pinpad.
- Status pequeno: "Aguardando cartão..."
- Cronômetro regressivo de 60s. Se expirar, cancela e volta para escolha de método.

### Tela 5b.2 — Cartão lido / digite a senha
- Headline: "Digite a senha no leitor"
- Mostra os 4 últimos dígitos e a bandeira reconhecidos.
- Lock visual (cadeado) reforçando que a senha vai no pinpad.

### Tela 5b.3 — Processando
- Spinner grande, "Processando pagamento..."
- Sem botão. Sem timeout visual (a adquirente pode demorar 30s em horário ruim).

### Tela 5b.4 — Aprovado
- Mesmo "success" do Pix (Tela 6 original).
- Mostra também: NSU, código de autorização, bandeira, últimos 4 dígitos. Esses dados aparecem no comprovante impresso.

### Tela 5b.5 — Negado
- Tela de erro com a mensagem da adquirente ("Saldo insuficiente", "Cartão recusado").
- Botão "Tentar outro cartão" (volta para 5b.1) e "Trocar método" (volta para escolha).

---

## 6. Hardware recomendado

**PC do totem**:
- Mini-PC industrial (Intel NUC ou similar) com Windows 10/11 IoT ou Ubuntu LTS.
- 8GB RAM, SSD 128GB.
- 4+ portas USB (leitor QR, pinpad, impressora, sobra).
- Watchdog de hardware (reset automático em travamento).

**Pinpad**:
- Modelos PAX D200/D210, Verifone VX 820, Gertec PPC920, Ingenico iPP320 — todos USB, todos homologados pelo TEF. A escolha exata depende do fornecedor TEF e da adquirente.

**Impressora térmica** (para comprovante):
- Bematech MP-4200, Elgin i9, Epson TM-T20. USB. Comando ESC/POS.

**Leitor de QR**:
- Honeywell Voyager 1450g, Zebra DS2208, ou genérico chinês USB. Aparece como teclado, não precisa de driver.

---

## 7. Segurança e PCI

Como o totem **nunca toca em dados de cartão** (toda interação com o cartão acontece dentro do pinpad e do TEF/SDK certificado), a aplicação fica fora do escopo PCI-DSS pesado. Ainda assim:

- A ponte local não loga dados de cartão. Loga só `nsu`, `authCode`, bandeira e 4 últimos dígitos (pode).
- Comunicação entre Angular e ponte é em `localhost` — não trafega na rede.
- Comunicação entre ponte e adquirente é HTTPS, gerenciada pelo SDK/TEF.
- O totem fica fisicamente trancado, com acesso à USB protegido.
- Os logs são rotacionados e enviados ao backend (sem dado sensível).

---

## 8. Custo aproximado por totem (referência Brasil 2026)

| Item                            | Custo único       | Custo mensal          |
|---------------------------------|-------------------|-----------------------|
| Mini-PC industrial              | R$ 2.500 – 4.000  | —                     |
| Tela touch 21" industrial       | R$ 1.800 – 3.500  | —                     |
| Pinpad                          | R$ 800 – 1.500    | (ou aluguel R$ 50–80) |
| Impressora térmica              | R$ 600 – 1.000    | —                     |
| Leitor QR USB                   | R$ 200 – 500      | —                     |
| Gabinete metálico do totem      | R$ 2.000 – 5.000  | —                     |
| Software TEF (SiTef e similares)| —                 | R$ 50 – 150 por terminal |
| Taxa por transação              | —                 | 1,5% – 3,5% no crédito |

Total de hardware por totem: **~R$ 8.000 – 15.000**. Smart POS Android (Caminho C) cai para **R$ 3.000 – 5.000** mas com as limitações descritas.

---

## 9. Fases de implementação

1. **Fases 0–4** (sistema base + pagamento via Pix): **não toca** em pinpad. Tudo funciona com o mock e com Pix online.
2. **Fase 5a — Ponte local com mock de pinpad**: cria o serviço local com endpoints, mas o "pinpad" é um simulador (responde aprovado em 3s). Permite desenvolver o fluxo do totem sem hardware.
3. **Fase 5b — Integração TEF real**: substitui o mock pela integração com SiTef (ou similar). Homologação com a adquirente.
4. **Fase 5c — Reconciliação e estorno**: tela admin de estornos, job de reconciliação noturno.
5. **Fase 6** (opcional): adicionar Caminho B (SDK direto) como segundo provider.

---

## Resumo em uma linha

O totem (Angular) **não fala com o pinpad**. Fala com uma **ponte local em Java rodando no mesmo PC**, que abstrai o TEF (caminho recomendado) ou o SDK direto da adquirente. Isso mantém o app web limpo, fora do escopo PCI, e neutro em relação a qual adquirente o estabelecimento usa.
