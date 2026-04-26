# parking-system

Sistema de gestão de estacionamento. Backend em Java/Spring Boot e dois frontends Angular (terminais de cancela/totem e painel administrativo).

> **Nota sobre o nome**: `parking-system` é um placeholder genérico. Quando a marca/produto for definida, troque o nome rodando `find-and-replace` em três lugares: este README, `api/pom.xml` (`<artifactId>` e `groupId`), e `package.json` de cada frontend.

---

## Estrutura do projeto

Este repositório agrupa três projetos independentes, cada um destinado a virar seu próprio repositório git:

```
parking-system/
├── api/                  → parking-system-api    (Spring Boot 3, Java 21)
├── kiosk/                → parking-system-kiosk  (Angular - cancela entrada/saída + totem)
├── admin/                → parking-system-admin  (Angular - painel administrativo)
├── infra/                → docker-compose, scripts de banco, configs
└── docs/                 → arquitetura, fluxos, especificações
```

### Como cada projeto será separado em repositório próprio

Quando estiver pronto, em cada pasta:

```bash
cd api          # ou kiosk, ou admin
git init
git add .
git commit -m "initial commit"
git remote add origin git@github.com:seu-usuario/parking-system-api.git
git push -u origin main
```

Cada projeto tem seu próprio `.gitignore` e README.

---

## Documentação

- [Arquitetura geral](docs/ARCHITECTURE.md)
- [Frontend do totem de pagamento](docs/TOTEM_FRONTEND.md)
- [Integração com pinpad / maquininha de cartão](docs/PINPAD_INTEGRATION.md)

---

## Como rodar localmente

Pré-requisitos: Docker, Docker Compose, JDK 21, Node 20, Angular CLI.

```bash
# 1. Sobe Postgres
docker compose -f infra/docker-compose.yml up -d postgres

# 2. Roda o backend
cd api
./mvnw spring-boot:run

# 3. Em outro terminal, roda o admin
cd admin
npm install
npm start

# 4. Em outro terminal, roda os apps de kiosk
cd kiosk
npm install
npm start gate-entry      # ou payment-totem, gate-exit
```

O backend sobe em `http://localhost:8080`. Health check: `GET http://localhost:8080/api/v1/health`.

---

## Roadmap

Veja [docs/ARCHITECTURE.md §11](docs/ARCHITECTURE.md) para o roadmap por fases. Estamos na **Fase 0** — fundação.
