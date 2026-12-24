BEGIN;

CREATE SCHEMA IF NOT EXISTS mail;

CREATE TABLE IF NOT EXISTS mail.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    owner_id BIGINT NOT NULL
        REFERENCES auth.users(id),

    sender TEXT NOT NULL DEFAULT '',
    recipients TEXT[] NOT NULL DEFAULT '{}',
    cc TEXT[] NOT NULL DEFAULT '{}',
    bcc TEXT[] NOT NULL DEFAULT '{}',

    subject TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',

    folder TEXT NOT NULL DEFAULT 'drafts'
        CHECK (folder IN (
            'inbox',
            'sent',
            'drafts',
            'outbox',
            'archive',
            'trash',
            'spam'
        )),

    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN (
            'draft',
            'queued',
            'sending',
            'sent',
            'received',
            'failed'
        )),

    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    is_starred BOOLEAN NOT NULL DEFAULT FALSE,
    is_important BOOLEAN NOT NULL DEFAULT FALSE,

    provider_message_id TEXT,
    error_message TEXT,

    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mail.attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    message_id UUID NOT NULL
        REFERENCES mail.messages(id)
        ON DELETE CASCADE,

    file_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes BIGINT NOT NULL
        CHECK (size_bytes > 0),

    file_data BYTEA NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (octet_length(file_data) = size_bytes)
);

CREATE INDEX IF NOT EXISTS mail_messages_owner_folder_idx
ON mail.messages(owner_id, folder, created_at DESC);

CREATE INDEX IF NOT EXISTS mail_attachments_message_idx
ON mail.attachments(message_id);

GRANT USAGE ON SCHEMA mail TO safety_backend;

GRANT SELECT, INSERT, UPDATE, DELETE
ON ALL TABLES IN SCHEMA mail
TO safety_backend;

COMMIT;