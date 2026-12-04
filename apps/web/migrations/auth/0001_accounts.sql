-- ollo accounts (D1 "ollo-auth", binding OLLO_AUTH_DB). Better Auth tables + ollo profile data.
-- Applied with `wrangler d1 migrations apply ollo-auth --remote`, never at request time.

create table "user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" integer not null, "image" text, "createdAt" date not null, "updatedAt" date not null);
create table "session" ("id" text not null primary key, "expiresAt" date not null, "token" text not null unique, "createdAt" date not null, "updatedAt" date not null, "ipAddress" text, "userAgent" text, "userId" text not null references "user" ("id") on delete cascade);
create table "account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" date, "refreshTokenExpiresAt" date, "scope" text, "password" text, "createdAt" date not null, "updatedAt" date not null);
create table "verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" date not null, "createdAt" date not null, "updatedAt" date not null);
create table "rateLimit" ("id" text not null primary key, "key" text not null unique, "count" integer not null, "lastRequest" bigint not null);
create index "session_userId_idx" on "session" ("userId");
create index "account_userId_idx" on "account" ("userId");
create index "verification_identifier_idx" on "verification" ("identifier");

-- Profile fields the site edits (role, uses, onboarded, figma_connected) and plan/billing fields
-- that only the server (future payment webhook) writes.
create table "profile" (
  "user_id" text not null primary key references "user" ("id") on delete cascade,
  "role" text check ("role" in ('designer','developer','marketing','founder','student')),
  "uses" text not null default '[]',
  "onboarded" integer not null default 0,
  "figma_connected" text,
  "news" integer not null default 0,
  "plan" text not null default 'free' check ("plan" in ('free','pro','lifetime')),
  "purchased" text,
  "batches_until" text,
  "updated_at" integer not null
);
create table "invoice" (
  "id" integer primary key autoincrement,
  "user_id" text not null references "user" ("id") on delete cascade,
  "date" text not null,
  "label" text not null,
  "amount" real not null
);
create index "invoice_user_idx" on "invoice" ("user_id", "date");
create table "favourite" (
  "user_id" text not null references "user" ("id") on delete cascade,
  "name" text not null,
  "created_at" integer not null,
  primary key ("user_id", "name")
);
