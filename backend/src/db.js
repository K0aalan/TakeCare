const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

/**
 * Ouvre (ou crée) le fichier SQLite, applique le schéma.
 * Le fichier reste sur le disque : les données survivent à un redémarrage.
 */
function openDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  db.exec(schema);

  return db;
}

module.exports = { openDatabase };
