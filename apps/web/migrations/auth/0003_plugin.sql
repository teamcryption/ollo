-- Figma plugin sign-in (worker/plugin.ts).
-- plugin_pair: a 10-minute pairing. The plugin starts it (code + secret), the signed-in site approves
-- the code, then the plugin claims a token with its secret. Only the secret's SHA-256 is stored.
create table if not exists "plugin_pair" (
  "code" text not null primary key,
  "secret_hash" text not null,
  "user_id" text,
  "created_at" integer not null
);
-- plugin_token: one per signed-in plugin install. Only the token's SHA-256 is stored.
create table if not exists "plugin_token" (
  "hash" text not null primary key,
  "user_id" text not null,
  "created_at" integer not null,
  "last_used" integer not null
);
create index if not exists "plugin_token_user" on "plugin_token" ("user_id");
