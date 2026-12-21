BEGIN;
DO $migration$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema='communication' AND table_name='direct_messages' AND column_name='read_at'
    ) THEN
        ALTER TABLE communication.direct_messages ADD COLUMN read_at TIMESTAMPTZ;
        UPDATE communication.direct_messages SET read_at=NOW();
    END IF;
END;
$migration$;
CREATE INDEX IF NOT EXISTS dm_unread_by_recipient_idx
    ON communication.direct_messages(recipient_id, sender_id, id)
    WHERE read_at IS NULL;
COMMIT;
