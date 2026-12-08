// Tests des données véhicules et de la mise à jour des anciennes bases : npm test
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const { openDatabase } = require('../src/db');
const { seedIfEmpty } = require('../src/seed');
const { validerVehicule, validerProbleme } = require('../src/validation');
const DONNEES = require('../src/donnees/vehicules.json');

test('le fichier de données est cohérent', () => {
  assert.ok(Number.isInteger(DONNEES.version) && DONNEES.version >= 2);
  const cles = new Set();
  for (const v of DONNEES.vehicules) {
    const nom = `${v.marque} ${v.modele} ${v.motorisation}`;
    const { erreur } = validerVehicule(v);
    assert.equal(erreur, undefined, `${nom} : ${erreur}`);
    const cle = nom.toLowerCase();
    assert.ok(!cles.has(cle), `${nom} est en double`);
    cles.add(cle);
    for (const p of v.problemes || []) {
      const r = validerProbleme(p);
      assert.equal(r.erreur, undefined, `${nom} / ${p.titre} : ${r.erreur}`);
      assert.match(p.source || '', /^https?:\/\//, `${nom} / ${p.titre} : source manquante`);
    }
  }
});

test('une ancienne base reçoit les nouvelles colonnes et les véhicules, sans perdre ses données', () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'takecare-migration-'));
  const fichier = path.join(dossier, 'ancienne.db');

  // Base au format de la première version, avec un véhicule ajouté à la main.
  const ancienne = new DatabaseSync(fichier);
  ancienne.exec(`
    CREATE TABLE vehicules (
      id INTEGER PRIMARY KEY AUTOINCREMENT, marque TEXT NOT NULL, modele TEXT NOT NULL, motorisation TEXT NOT NULL,
      carburant TEXT NOT NULL, annee_debut INTEGER NOT NULL, annee_fin INTEGER, km_bonne_idee INTEGER NOT NULL,
      km_ok INTEGER NOT NULL, description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')));
    CREATE TABLE problemes (
      id INTEGER PRIMARY KEY AUTOINCREMENT, vehicule_id INTEGER NOT NULL REFERENCES vehicules(id) ON DELETE CASCADE,
      titre TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', gravite TEXT NOT NULL, km_apparition INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')));
    INSERT INTO vehicules (marque, modele, motorisation, carburant, annee_debut, km_bonne_idee, km_ok)
    VALUES ('Maison', 'Prototype', '1.0', 'essence', 2020, 50000, 100000);
  `);
  ancienne.close();

  const db = openDatabase(fichier);
  const resultat = seedIfEmpty(db);
  assert.equal(resultat.importe, true);

  const colonnes = db.prepare('PRAGMA table_info(vehicules)').all().map((c) => c.name);
  assert.ok(colonnes.includes('sources') && colonnes.includes('puissance_ch'));
  assert.ok(db.prepare("SELECT id FROM vehicules WHERE marque = 'Maison'").get(), 'le véhicule ajouté à la main est conservé');
  const total = db.prepare('SELECT COUNT(*) AS n FROM vehicules').get().n;
  assert.equal(total, DONNEES.vehicules.length + 1);

  // Un second démarrage ne réimporte rien.
  assert.equal(seedIfEmpty(db).importe, false);
  db.close();
  fs.rmSync(dossier, { recursive: true, force: true });
});

test('les sources doivent être des adresses web', () => {
  assert.match(validerProbleme({ titre: 'X', gravite: 'faible', source: 'javascript:alert(1)' }).erreur, /adresse web/);
  assert.equal(validerProbleme({ titre: 'X', gravite: 'faible', source: 'https://exemple.fr' }).erreur, undefined);
});
