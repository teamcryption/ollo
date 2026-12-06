-- Locked (Pro) illustration previews: raster templates rendered once by the API, read back in one
-- query per request (R2 needed one read per item and type). `hash` is the source drawing's hash,
-- so a preview is redrawn only when its illustration changes.
CREATE TABLE IF NOT EXISTS ill_previews (
  n TEXT NOT NULL,
  type TEXT NOT NULL,
  hash TEXT NOT NULL,
  svg TEXT NOT NULL,
  PRIMARY KEY (n, type)
);
