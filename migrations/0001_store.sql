CREATE TABLE shops (
 id TEXT PRIMARY KEY, bot TEXT NOT NULL UNIQUE, username TEXT NOT NULL,
 secret TEXT NOT NULL, hook TEXT NOT NULL, name TEXT NOT NULL,
 owner TEXT, candidate TEXT, code TEXT, link TEXT, expires INTEGER,
 ready INTEGER DEFAULT 0, paused INTEGER DEFAULT 0, created INTEGER DEFAULT (unixepoch())
);
CREATE TABLE sessions (
 hash TEXT PRIMARY KEY, shop TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
 kind TEXT NOT NULL, expires INTEGER NOT NULL
);
CREATE TABLE products (
 id TEXT PRIMARY KEY, shop TEXT NOT NULL REFERENCES shops(id), draft TEXT NOT NULL,
 live TEXT, revision INTEGER DEFAULT 0, updated INTEGER DEFAULT (unixepoch()),
 qr TEXT, method TEXT, auto INTEGER DEFAULT 0
);
CREATE INDEX catalog ON products(shop,updated);
CREATE TABLE chats (
 shop TEXT, person TEXT, state TEXT, email TEXT, PRIMARY KEY(shop,person)
);
CREATE TABLE orders (
 id TEXT PRIMARY KEY, shop TEXT NOT NULL REFERENCES shops(id), person TEXT NOT NULL,
 product TEXT NOT NULL, revision INTEGER, snapshot TEXT NOT NULL, quantity INTEGER,
 detail TEXT, amount INTEGER, status TEXT NOT NULL, version INTEGER DEFAULT 0,
 quote TEXT, qr TEXT, method TEXT, email TEXT, mail TEXT, reply TEXT UNIQUE,
 created INTEGER DEFAULT (unixepoch()), paid INTEGER, finished INTEGER
);
CREATE INDEX customer_orders ON orders(shop,person,created);
CREATE INDEX store_orders ON orders(shop,status,created);
CREATE TABLE messages (
 shop TEXT, person TEXT, message INTEGER, ticket TEXT, channel TEXT DEFAULT 'tg',
 PRIMARY KEY(shop,person,message)
);
CREATE TABLE events (
 shop TEXT, event TEXT, payload TEXT, state TEXT, created INTEGER DEFAULT (unixepoch()),
 PRIMARY KEY(shop,event)
);
CREATE TABLE actions (
 shop TEXT, ticket TEXT, version INTEGER, action TEXT, actor TEXT, created INTEGER DEFAULT (unixepoch()),
 PRIMARY KEY(shop,ticket,version)
);
CREATE TABLE limits (id TEXT PRIMARY KEY, count INTEGER, expires INTEGER);
CREATE TABLE mailjobs (
 id TEXT PRIMARY KEY, shop TEXT, ticket TEXT, version INTEGER, payload TEXT,
 state TEXT DEFAULT 'queued', provider TEXT UNIQUE, attempts INTEGER DEFAULT 0, due INTEGER DEFAULT (unixepoch())
);
