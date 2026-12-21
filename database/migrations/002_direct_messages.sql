BEGIN;
CREATE SCHEMA IF NOT EXISTS communication;
CREATE TABLE IF NOT EXISTS communication.direct_messages (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sender_id BIGINT NOT NULL REFERENCES auth.users(id),
    recipient_id BIGINT NOT NULL REFERENCES auth.users(id),
    client_id UUID NOT NULL,
    body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (sender_id <> recipient_id),
    UNIQUE (sender_id, client_id)
);
CREATE INDEX IF NOT EXISTS dm_participants_idx
    ON communication.direct_messages(sender_id, recipient_id, id DESC);
CREATE INDEX IF NOT EXISTS dm_recipient_idx
    ON communication.direct_messages(recipient_id, sender_id, id DESC);
COMMIT;
