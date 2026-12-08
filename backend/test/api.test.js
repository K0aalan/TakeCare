// Tests de l'API avec le lanceur de tests intégré à Node.js : npm test
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { openDatabase } = require('../src/db');
const { seedIfEmpty } = require('../src/seed');
const { createApp } = require('../src/app');
const { hacherMotDePasse } = require('../src/auth');

let server;
let base;
let dossier;
let dbPath;
let cookie = '';

function demarrer() {
  const db = openDatabase(dbPath);
  seedIfEmpty(db);
  return new Promise((resolve) => {
    const s = createApp(db).listen(0, () => resolve({ s, db }));
  });
}

async function api(methode, url, corps) {
  const res = await fetch(base + url, {
    method: methode,
    headers: { ...(corps ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) },
    body: corps ? JSON.stringify(corps) : undefined
  });
  const texte = await res.text();
  return { status: res.status, body: texte ? JSON.parse(texte) : null };
}

const nouveau = {
  marque: 'Skoda', modele: 'Octavia III', motorisation: '2.0 TDI 150', carburant: 'diesel',
  annee_debut: 2013, annee_fin: 2020, km_bonne_idee: 140000, km_ok: 240000, description: 'Test'
};

before(async () => {
  dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'takecare-test-'));
  dbPath = path.join(dossier, 'test.db');
  const { s, db } = await demarrer();
  server = { s, db };
  base = `http://localhost:${s.address().port}/api`;

  // Les modifications de véhicules sont réservées aux admins : on se connecte en admin.
  db.prepare("INSERT INTO utilisateurs (email, mot_de_passe_hash, role) VALUES ('admin@test.fr', ?, 'admin')")
    .run(await hacherMotDePasse('motdepasse-admin'));
  const res = await fetch(`${base}/auth/connexion`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@test.fr', mot_de_passe: 'motdepasse-admin' })
  });
  cookie = res.headers.get('set-cookie').split(';')[0];
});

after(() => {
  server.s.close();
  server.db.close();
  fs.rmSync(dossier, { recursive: true, force: true });
});

test('la liste des véhicules contient les données d\'exemple', async () => {
  const { status, body } = await api('GET', '/vehicules');
  assert.equal(status, 200);
  assert.ok(body.length >= 10);
});

test('CRUD complet sur un véhicule', async () => {
  const cree = await api('POST', '/vehicules', nouveau);
  assert.equal(cree.status, 201);
  const id = cree.body.id;

  const lu = await api('GET', `/vehicules/${id}`);
  assert.equal(lu.body.modele, 'Octavia III');

  const modifie = await api('PUT', `/vehicules/${id}`, { ...nouveau, km_ok: 250000 });
  assert.equal(modifie.status, 200);
  assert.equal(modifie.body.km_ok, 250000);

  const supprime = await api('DELETE', `/vehicules/${id}`);
  assert.equal(supprime.status, 204);
  assert.equal((await api('GET', `/vehicules/${id}`)).status, 404);
});

test('les seuils incohérents sont refusés', async () => {
  const { status, body } = await api('POST', '/vehicules', { ...nouveau, km_ok: 1000 });
  assert.equal(status, 400);
  assert.match(body.erreur, /seuil/);
});

test('le verdict dépend des seuils du véhicule', async () => {
  const { body: v } = await api('POST', '/vehicules', nouveau);
  assert.equal((await api('GET', `/vehicules/${v.id}/verdict?km=100000`)).body.code, 'bonne_idee');
  assert.equal((await api('GET', `/vehicules/${v.id}/verdict?km=200000`)).body.code, 'ok');
  assert.equal((await api('GET', `/vehicules/${v.id}/verdict?km=260000`)).body.code, 'mauvaise_idee');
  assert.equal((await api('GET', `/vehicules/${v.id}/verdict?km=abc`)).status, 400);
});

test('CRUD sur les problèmes et suppression en cascade', async () => {
  const { body: v } = await api('POST', '/vehicules', nouveau);
  const cree = await api('POST', `/vehicules/${v.id}/problemes`, { titre: 'Turbo', gravite: 'haute', km_apparition: 150000 });
  assert.equal(cree.status, 201);

  const modifie = await api('PUT', `/problemes/${cree.body.id}`, { titre: 'Turbo fatigué', gravite: 'moyenne' });
  assert.equal(modifie.body.titre, 'Turbo fatigué');

  await api('DELETE', `/vehicules/${v.id}`);
  assert.equal((await api('GET', `/problemes/${cree.body.id}`)).status, 404);
});

test('la check-list ajoute les points du carburant choisi', async () => {
  const tous = await api('GET', '/checklist');
  const diesel = await api('GET', '/checklist?carburant=diesel');
  const essence = await api('GET', '/checklist?carburant=essence');
  assert.ok(tous.body.total > 100);
  assert.ok(diesel.body.total < tous.body.total);
  const libellesDiesel = diesel.body.categories.flatMap((c) => c.points.map((p) => p.libelle));
  const libellesEssence = essence.body.categories.flatMap((c) => c.points.map((p) => p.libelle));
  assert.ok(libellesDiesel.includes('Système AdBlue'));
  assert.ok(!libellesEssence.includes('Système AdBlue'));
});

test('les données persistent après un redémarrage', async () => {
  const { body: v } = await api('POST', '/vehicules', { ...nouveau, modele: 'Persistance' });

  // On arrête complètement le serveur et on ferme la base…
  await new Promise((r) => server.s.close(r));
  server.db.close();

  // …puis on relance sur le même fichier.
  server = await demarrer();
  base = `http://localhost:${server.s.address().port}/api`;
  const relu = await api('GET', `/vehicules/${v.id}`);
  assert.equal(relu.status, 200);
  assert.equal(relu.body.modele, 'Persistance');
});
