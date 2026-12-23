BEGIN;
CREATE TABLE IF NOT EXISTS communication.direct_calls (
 id UUID PRIMARY KEY,
 caller_id BIGINT NOT NULL REFERENCES auth.users(id),
 callee_id BIGINT NOT NULL REFERENCES auth.users(id),
 caller_device UUID NOT NULL,
 callee_device UUID,
 kind TEXT NOT NULL CHECK (kind IN ('voice','video')),
 status TEXT NOT NULL DEFAULT 'ringing' CHECK (status IN ('ringing','accepted','ended','declined','missed')),
 offer TEXT CHECK (octet_length(offer)<=65536),
 answer TEXT CHECK (octet_length(answer)<=65536),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 accepted_at TIMESTAMPTZ,
 ended_at TIMESTAMPTZ,
 caller_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 callee_seen TIMESTAMPTZ,
 CHECK (caller_id<>callee_id)
);
CREATE INDEX IF NOT EXISTS direct_calls_caller_idx ON communication.direct_calls(caller_id,created_at DESC);
CREATE INDEX IF NOT EXISTS direct_calls_callee_idx ON communication.direct_calls(callee_id,created_at DESC);
COMMIT;
