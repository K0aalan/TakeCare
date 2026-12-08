const fs = require('node:fs');
const path = require('node:path');
// Module SQLite intégré à Node.js (22.13 et plus) : rien à compiler ni à installer.
const { DatabaseSync } = require('node:sqlite');

// Colonnes ajoutées après la première version. Les bases déjà créées
// les reçoivent au démarrage, sans perdre leurs données.
const MIGRATIONS = [
  ['vehicules', 'puissance_ch', 'INTEGER'],
  ['vehicules', 'boite', "TEXT NOT NULL DEFAULT ''"],
  ['vehicules', 'distribution', "TEXT NOT NULL DEFAULT ''"],
  ['vehicules', 'points_forts', "TEXT NOT NULL DEFAULT ''"],
  ['vehicules', 'justification_seuils', "TEXT NOT NULL DEFAULT ''"],
  ['vehicules', 'sources', "TEXT NOT NULL DEFAULT ''"],
  ['problemes', 'annees_concernees', "TEXT NOT NULL DEFAULT ''"],
  ['problemes', 'source', "TEXT NOT NULL DEFAULT ''"]
];

function migrer(db) {
  for (const [table, colonne, definition] of MIGRATIONS) {
    const existantes = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    if (!existantes.includes(colonne)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${colonne} ${definition}`);
    }
  }
}

/**
 * Ouvre (ou crée) le fichier SQLite, applique le schéma et les migrations.
 * Le fichier reste sur le disque : les données survivent à un redémarrage.
 */
function openDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  // Les anciennes bases n'ont pas encore les nouvelles colonnes : on les ajoute
  // avant d'exécuter le schéma (qui crée aussi les index et la table meta).
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((t) => t.name);
  if (tables.includes('vehicules')) migrer(db);

  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  db.exec(schema);

  return db;
}

/** Exécute une fonction dans une transaction : tout est enregistré, ou rien. */
function transaction(db, fn) {
  db.exec('BEGIN');
  try {
    fn();
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

module.exports = { openDatabase, transaction };
