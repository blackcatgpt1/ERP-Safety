BEGIN;
CREATE TABLE IF NOT EXISTS communication.direct_attachments (
    message_id BIGINT PRIMARY KEY REFERENCES communication.direct_messages(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL CHECK (char_length(file_name) BETWEEN 1 AND 200),
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL CHECK (size_bytes BETWEEN 1 AND 4194304),
    file_data BYTEA NOT NULL CHECK (octet_length(file_data) BETWEEN 1 AND 4194304),
    CHECK (size_bytes = octet_length(file_data))
);
COMMIT;
