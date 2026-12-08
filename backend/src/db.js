const fs = require('node:fs');
const path = require('node:path');
// Module SQLite intégré à Node.js (22.13 et plus) : rien à compiler ni à installer.
const { DatabaseSync } = require('node:sqlite');

/**
 * Ouvre (ou crée) le fichier SQLite et applique le schéma.
 * Le fichier reste sur le disque : les données survivent à un redémarrage.
 */
function openDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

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
