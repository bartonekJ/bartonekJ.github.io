CREATE TABLE IF NOT EXISTS traffic_counts (
  day TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('demand_gen', 'other')),
  event TEXT NOT NULL CHECK (event IN ('overview', 'features', 'download', 'app_store', 'google_play', 'microsoft_store')),
  count INTEGER NOT NULL,
  PRIMARY KEY (day, source, event)
) WITHOUT ROWID;
