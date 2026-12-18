CREATE TABLE IF NOT EXISTS story_art (
  story_id TEXT NOT NULL REFERENCES stories(id),
  slot INTEGER NOT NULL CHECK(slot BETWEEN 0 AND 3),
  state TEXT NOT NULL CHECK(state IN ('draft','live')),
  version TEXT NOT NULL,
  image TEXT NOT NULL,
  PRIMARY KEY(story_id,slot,state)
);
