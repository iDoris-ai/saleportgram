ALTER TABLE orders ADD COLUMN confirmation TEXT;
ALTER TABLE orders ADD COLUMN confirm_until INTEGER;
ALTER TABLE events ADD COLUMN origin TEXT;
CREATE INDEX pending_events ON events(state,created);
CREATE INDEX due_mail ON mailjobs(state,due);
CREATE INDEX setup_sessions ON sessions(shop,kind);
CREATE TABLE blocked_email (address_hash TEXT PRIMARY KEY);
