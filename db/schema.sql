-- Uygulamanın kendi tablosu. Kullanıcı/oturum tabloları Better Auth tarafından (npx auth@latest migrate) oluşturulur.
CREATE TABLE IF NOT EXISTS progress (
  user_id    text        NOT NULL,
  key        text        NOT NULL,
  data       jsonb       NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);
CREATE INDEX IF NOT EXISTS progress_user_idx ON progress (user_id);
