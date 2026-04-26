# parking-system-api

Backend REST do parking-system. Spring Boot 3, Java 21, PostgreSQL, Flyway.

## Organização do código

Pacotes por feature (não por camada). Cada feature tem seus próprios `controller`, `service`, `repository`, `dto`, `entity`. Comunicação entre features acontece via interface pública de cada pacote, nunca acessando entidade ou repositório de outro direto.

```
src/main/java/com/parkingsystem/api/
├── Application.java
├── core/                 # config, exceções, utils, base entities
├── health/               # health check (Fase 0)
├── establishment/        # estacionamentos (Fase 0)
├── user/                 # usuários e auth (Fase 0)
├── device/               # cancelas e totens (Fase 1)
├── tariff/               # tabelas de preço (Fase 1)
├── ticket/               # tickets (Fase 1)
├── payment/              # pagamentos (Fase 2)
├── gate/                 # comando de cancelas (Fase 1)
└── audit/                # trilha de auditoria (Fase 3)
```

## Como rodar

### Modo desenvolvimento (Postgres em docker, app rodando local)

```bash
# sobe só o banco
docker compose -f ../infra/docker-compose.yml up -d postgres

# roda o backend com perfil dev
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

### Modo full docker

```bash
docker compose -f ../infra/docker-compose.yml --profile full up --build
```

### Testes

```bash
./mvnw test
```

## Verificar que está rodando

```bash
curl http://localhost:8080/api/v1/health
# {"status":"UP","service":"parking-system-api","version":"0.0.1"}
```

## Configuração

Variáveis de ambiente (todas com defaults para dev):

| Variável        | Default                                       |
|-----------------|-----------------------------------------------|
| `DB_URL`        | `jdbc:postgresql://localhost:5432/parking`    |
| `DB_USER`       | `parking`                                     |
| `DB_PASSWORD`   | `parking`                                     |
| `SERVER_PORT`   | `8080`                                        |

Em produção, defina `SPRING_PROFILES_ACTIVE=prod` e configure as variáveis acima via secret manager.

## Migrations

Toda mudança de schema entra como uma nova migration Flyway em `src/main/resources/db/migration/V{N}__descricao.sql`. **Nunca** edite uma migration já aplicada — crie uma nova.
