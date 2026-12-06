-- Pro / Lifetime waitlist while checkout is closed (POST /api/waitlist, worker/account.ts).
create table if not exists "waitlist" (
  "email" text not null,
  "plan" text not null check ("plan" in ('pro','lifetime')),
  "user_id" text,
  "created_at" integer not null,
  primary key ("email", "plan")
);
