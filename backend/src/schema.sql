-- Schéma de la base Take Care.
-- "IF NOT EXISTS" : le script peut être relancé à chaque démarrage sans effacer les données.

-- Un véhicule = une marque, un modèle et une motorisation sur une période.
-- Les deux seuils de kilométrage donnent le verdict :
--   km < km_bonne_idee            -> bonne idée
--   km_bonne_idee <= km <= km_ok  -> OK
--   km > km_ok                    -> mauvaise idée
CREATE TABLE IF NOT EXISTS vehicules (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  marque        TEXT    NOT NULL,
  modele        TEXT    NOT NULL,
  motorisation  TEXT    NOT NULL,
  carburant     TEXT    NOT NULL CHECK (carburant IN ('essence', 'diesel', 'hybride', 'electrique', 'gpl')),
  annee_debut   INTEGER NOT NULL,
  annee_fin     INTEGER,
  km_bonne_idee INTEGER NOT NULL CHECK (km_bonne_idee > 0),
  km_ok         INTEGER NOT NULL CHECK (km_ok > km_bonne_idee),
  description   TEXT    NOT NULL DEFAULT '',
  -- Informations techniques et sources (ajoutées en version 2 des données)
  puissance_ch         INTEGER,
  boite                TEXT NOT NULL DEFAULT '',
  distribution         TEXT NOT NULL DEFAULT '',
  points_forts         TEXT NOT NULL DEFAULT '',  -- un point par ligne
  justification_seuils TEXT NOT NULL DEFAULT '',
  sources              TEXT NOT NULL DEFAULT '',  -- une adresse web par ligne
  created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Problèmes connus d'un véhicule. Supprimer le véhicule supprime ses problèmes.
CREATE TABLE IF NOT EXISTS problemes (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  vehicule_id    INTEGER NOT NULL REFERENCES vehicules(id) ON DELETE CASCADE,
  titre          TEXT    NOT NULL,
  description    TEXT    NOT NULL DEFAULT '',
  gravite        TEXT    NOT NULL CHECK (gravite IN ('haute', 'moyenne', 'faible')),
  km_apparition  INTEGER,
  annees_concernees TEXT NOT NULL DEFAULT '',
  source         TEXT    NOT NULL DEFAULT '',     -- adresse web de la source
  created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Informations internes, par exemple la version des données importées.
CREATE TABLE IF NOT EXISTS meta (
  cle    TEXT PRIMARY KEY,
  valeur TEXT NOT NULL
);

-- Points de la check-list de visite.
-- "concerne" vaut NULL pour tous les véhicules, ou un carburant pour un point spécifique.
CREATE TABLE IF NOT EXISTS checklist_points (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  categorie    TEXT    NOT NULL,
  ordre        INTEGER NOT NULL,
  libelle      TEXT    NOT NULL,
  conseil      TEXT    NOT NULL DEFAULT '',
  eliminatoire INTEGER NOT NULL DEFAULT 0 CHECK (eliminatoire IN (0, 1)),
  concerne     TEXT    CHECK (concerne IS NULL OR concerne IN ('essence', 'diesel', 'hybride', 'electrique', 'gpl'))
);

CREATE INDEX IF NOT EXISTS idx_problemes_vehicule ON problemes(vehicule_id);
CREATE INDEX IF NOT EXISTS idx_vehicules_marque ON vehicules(marque);

-- ---------- Comptes ----------

-- Le mot de passe n'est jamais stocké : seulement son empreinte scrypt
-- (hachage lent et salé, irréversible). Voir src/auth.js.
CREATE TABLE IF NOT EXISTS utilisateurs (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  email             TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  nom               TEXT    NOT NULL DEFAULT '',
  mot_de_passe_hash TEXT    NOT NULL,
  role              TEXT    NOT NULL DEFAULT 'utilisateur' CHECK (role IN ('utilisateur', 'admin')),
  created_at        TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Sessions de connexion. Le jeton du cookie n'est pas stocké en clair :
-- seulement son empreinte SHA-256, pour qu'une fuite de la base ne permette pas de se connecter.
CREATE TABLE IF NOT EXISTS sessions (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  utilisateur_id INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  jeton_hash     TEXT    NOT NULL UNIQUE,
  expire_le      TEXT    NOT NULL,
  created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- ---------- Visites enregistrées ----------

-- Une visite = une voiture vue par un utilisateur, avec l'état de chaque point
-- de la check-list : etats = {"12": "ok", "15": "defaut"} (JSON).
-- Si un admin supprime le véhicule, la visite reste (vehicule_id devient NULL,
-- le nom est gardé dans vehicule_nom).
CREATE TABLE IF NOT EXISTS visites (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  utilisateur_id INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  vehicule_id    INTEGER REFERENCES vehicules(id) ON DELETE SET NULL,
  vehicule_nom   TEXT    NOT NULL DEFAULT '',
  titre          TEXT    NOT NULL,
  km             INTEGER,
  prix           INTEGER,
  annonce_url    TEXT    NOT NULL DEFAULT '',
  lieu           TEXT    NOT NULL DEFAULT '',
  notes          TEXT    NOT NULL DEFAULT '',
  etats          TEXT    NOT NULL DEFAULT '{}',
  created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sessions_utilisateur ON sessions(utilisateur_id);
CREATE INDEX IF NOT EXISTS idx_visites_utilisateur ON visites(utilisateur_id);
