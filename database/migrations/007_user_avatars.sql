BEGIN;

CREATE TABLE IF NOT EXISTS auth.user_avatars (
    user_id BIGINT PRIMARY KEY
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    image BYTEA,

    version BIGINT NOT NULL DEFAULT 1,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (
        image IS NULL
        OR OCTET_LENGTH(image) <= 262144
    )
);

COMMIT;