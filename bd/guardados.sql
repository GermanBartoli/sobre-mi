CREATE TABLE IF NOT EXISTS guardados (
  id INTEGER PRIMARY KEY,
  seccion TEXT NOT NULL,
  referencia TEXT NOT NULL,
  titulo TEXT NOT NULL,
  enlace TEXT NOT NULL,
  imagen TEXT,
  creado_en TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (seccion, referencia)
);
