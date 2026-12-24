BEGIN;
CREATE TABLE IF NOT EXISTS communication.chat_reminders (
 id UUID PRIMARY KEY,
 owner_id BIGINT NOT NULL REFERENCES auth.users(id),
 peer_id BIGINT NOT NULL REFERENCES auth.users(id),
 title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
 note TEXT NOT NULL DEFAULT '' CHECK (char_length(note)<=2000),
 due_at TIMESTAMPTZ NOT NULL,
 repeat_rule TEXT NOT NULL CHECK (repeat_rule IN ('none','daily','weekly','monthly')),
 completed_at TIMESTAMPTZ,
 CHECK(owner_id<>peer_id)
);
CREATE INDEX IF NOT EXISTS chat_reminders_owner_due_idx ON communication.chat_reminders(owner_id,due_at) WHERE completed_at IS NULL;
COMMIT;
