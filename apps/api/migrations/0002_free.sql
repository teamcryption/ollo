-- Which illustrations are free (Stroke, still and live). Written by tools/backend/sync.mjs from
-- packages/assets/access.json; everything else is Pro. Icons need no column: Light and Regular
-- are free for every icon (apps/api/src/access.ts).
ALTER TABLE illustrations ADD COLUMN free INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS illustrations_free ON illustrations (free);
