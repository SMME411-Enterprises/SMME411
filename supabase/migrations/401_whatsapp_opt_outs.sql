-- supabase/migrations/401_whatsapp_opt_outs.sql
--
-- WhatsApp STOP/START opt-out registry. Previously this lived only in
-- browser localStorage (src/lib/whatsapp/whatchimp-client.ts), which meant
-- every server-initiated check -- including the real incoming-webhook
-- handler that processes a user's actual "STOP" reply
-- (src/lib/whatsapp/message-processor.ts, invoked from
-- backend/routes/whatsapp.js) -- silently no-opped, since `window` doesn't
-- exist in Node. A user who replied STOP was told they'd been unsubscribed
-- but nothing was ever persisted anywhere the server could see, so
-- automated/broadcast sends kept going out to them regardless: a real
-- POPIA/Meta compliance gap, not just a demo quirk.
--
-- Opt-out/opt-in is keyed by phone number, not a Supabase Auth identity --
-- a STOP reply can arrive before any account exists for that number, and
-- the WhatChimp API key that gates real sends is itself the thing that
-- makes this table matter, so it is intentionally open to anon/
-- authenticated read and write (worst case someone opts out a number
-- that isn't theirs, which blocks *their own* delivery risk, not funds
-- or account integrity).
CREATE TABLE IF NOT EXISTS whatsapp_opt_outs (
    phone_number TEXT PRIMARY KEY,
    opted_out_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE whatsapp_opt_outs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "whatsapp_opt_outs_read" ON whatsapp_opt_outs;
CREATE POLICY "whatsapp_opt_outs_read" ON whatsapp_opt_outs
    FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "whatsapp_opt_outs_write" ON whatsapp_opt_outs;
CREATE POLICY "whatsapp_opt_outs_write" ON whatsapp_opt_outs
    FOR INSERT
    WITH CHECK (true);

DROP POLICY IF EXISTS "whatsapp_opt_outs_delete" ON whatsapp_opt_outs;
CREATE POLICY "whatsapp_opt_outs_delete" ON whatsapp_opt_outs
    FOR DELETE
    USING (true);
