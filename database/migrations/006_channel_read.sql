BEGIN;

CREATE TABLE IF NOT EXISTS communication.channel_reads (
    channel_id BIGINT NOT NULL
        REFERENCES communication.channels(id)
        ON DELETE CASCADE,

    user_id BIGINT NOT NULL
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    last_read_message_id BIGINT NOT NULL DEFAULT 0,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (channel_id, user_id),

    CHECK (last_read_message_id >= 0)
);

CREATE INDEX IF NOT EXISTS channel_reads_user_idx
    ON communication.channel_reads(user_id, channel_id);

COMMIT;