-- Figma plugin sign-in (worker/plugin.ts). A short-lived pairing code the signed-in site approves,
-- then a long-lived token per plugin install. Only SHA-256 hashes of secrets and tokens are kept.
create table "plugin_link" (
  "code" text not null primary key,
  "secret_hash" text not null,
  "user_id" text references "user" ("id") on delete cascade,
  "created_at" integer not null
);
create table "plugin_token" (
  "token_hash" text not null primary key,
  "user_id" text not null references "user" ("id") on delete cascade,
  "created_at" integer not null
);
create index "plugin_token_user_idx" on "plugin_token" ("user_id");
