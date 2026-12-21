BEGIN;
CREATE SCHEMA IF NOT EXISTS communication;
CREATE TABLE IF NOT EXISTS communication.channels (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
 description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
 scope TEXT NOT NULL CHECK (scope IN ('team','organization')),
 owner_id BIGINT NOT NULL REFERENCES auth.users(id),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS communication.channel_members (
 channel_id BIGINT NOT NULL REFERENCES communication.channels(id) ON DELETE CASCADE,
 user_id BIGINT NOT NULL REFERENCES auth.users(id),
 PRIMARY KEY (channel_id,user_id)
);
CREATE INDEX IF NOT EXISTS channel_members_user_idx ON communication.channel_members(user_id,channel_id);
CREATE TABLE IF NOT EXISTS communication.channel_messages (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 channel_id BIGINT NOT NULL REFERENCES communication.channels(id) ON DELETE CASCADE,
 sender_id BIGINT NOT NULL REFERENCES auth.users(id),
 client_id UUID NOT NULL,
 body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 UNIQUE(channel_id,sender_id,client_id)
);
CREATE INDEX IF NOT EXISTS channel_messages_feed_idx ON communication.channel_messages(channel_id,id DESC);
COMMIT;
