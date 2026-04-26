-- ============================================================================
-- Parking System — baseline schema (Fase 0)
--
-- Cria as tabelas mais fundamentais: estabelecimento e usuário do sistema.
-- Demais entidades (device, ticket, payment, tariff, audit) entram em
-- migrations seguintes nas próximas fases.
-- ============================================================================

CREATE TABLE establishment (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(120)  NOT NULL,
    document        VARCHAR(20)   NOT NULL UNIQUE,            -- CNPJ
    address         VARCHAR(255),
    timezone        VARCHAR(64)   NOT NULL DEFAULT 'America/Sao_Paulo',
    active          BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX idx_establishment_active ON establishment(active);

CREATE TABLE app_user (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email             VARCHAR(180) NOT NULL UNIQUE,
    password_hash     VARCHAR(255) NOT NULL,
    full_name         VARCHAR(180) NOT NULL,
    role              VARCHAR(32)  NOT NULL,                  -- SUPER_ADMIN | MANAGER | OPERATOR
    establishment_id  UUID         REFERENCES establishment(id) ON DELETE RESTRICT,
    active            BOOLEAN      NOT NULL DEFAULT TRUE,
    last_login_at     TIMESTAMPTZ,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT chk_user_role CHECK (role IN ('SUPER_ADMIN', 'MANAGER', 'OPERATOR')),
    CONSTRAINT chk_user_establishment_required
        CHECK (
            (role = 'SUPER_ADMIN' AND establishment_id IS NULL) OR
            (role IN ('MANAGER', 'OPERATOR') AND establishment_id IS NOT NULL)
        )
);

CREATE INDEX idx_app_user_establishment ON app_user(establishment_id);
CREATE INDEX idx_app_user_active        ON app_user(active);
