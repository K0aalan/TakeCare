// Tests des comptes, des droits et des visites : npm test
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { openDatabase } = require('../src/db');
const { seedIfEmpty } = require('../src/seed');
const { createApp } = require('../src/app');
const { hacherMotDePasse } = require('../src/auth');

let serveur;
let db;
let base;
let dossier;

before(async () => {
  dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'takecare-comptes-'));
  db = openDatabase(path.join(dossier, 'test.db'));
  seedIfEmpty(db);
  db.prepare("INSERT INTO utilisateurs (email, mot_de_passe_hash, role) VALUES ('chef@test.fr', ?, 'admin')")
    .run(await hacherMotDePasse('motdepasse-chef'));
  await new Promise((r) => { serveur = createApp(db).listen(0, r); });
  base = `http://localhost:${serveur.address().port}/api`;
});

after(() => {
  serveur.close();
  db.close();
  fs.rmSync(dossier, { recursive: true, force: true });
});

/** Petit client qui garde son cookie de session, comme un navigateur. */
function client() {
  let cookie = '';
  return async (methode, url, corps, entetes = {}) => {
    const res = await fetch(base + url, {
      method: methode,
      headers: {
        ...(corps ? { 'Content-Type': 'application/json' } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
        ...entetes
      },
      body: corps ? JSON.stringify(corps) : undefined
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    const texte = await res.text();
    return { status: res.status, body: texte ? JSON.parse(texte) : null, setCookie };
  };
}

test('le mot de passe est haché (scrypt) et jamais stocké en clair', async () => {
  const api = client();
  const r = await api('POST', '/auth/inscription', { email: 'Alice@Test.fr', mot_de_passe: 'secret-alice-1', nom: 'Alice' });
  assert.equal(r.status, 201);
  assert.equal(r.body.utilisateur.role, 'utilisateur');
  assert.match(r.setCookie, /HttpOnly/);
  assert.match(r.setCookie, /SameSite=Lax/);

  const ligne = db.prepare("SELECT mot_de_passe_hash FROM utilisateurs WHERE email = 'alice@test.fr'").get();
  assert.ok(!ligne.mot_de_passe_hash.includes('secret-alice-1'));
  assert.match(ligne.mot_de_passe_hash, /^scrypt\$/);

  // Deux comptes avec le même mot de passe n'ont pas la même empreinte (sel aléatoire).
  await client()('POST', '/auth/inscription', { email: 'alice2@test.fr', mot_de_passe: 'secret-alice-1' });
  const autre = db.prepare("SELECT mot_de_passe_hash FROM utilisateurs WHERE email = 'alice2@test.fr'").get();
  assert.notEqual(autre.mot_de_passe_hash, ligne.mot_de_passe_hash);
});

test('inscription : e-mail déjà pris et mot de passe trop court refusés', async () => {
  const api = client();
  assert.equal((await api('POST', '/auth/inscription', { email: 'alice@test.fr', mot_de_passe: 'autre-secret' })).status, 409);
  assert.equal((await api('POST', '/auth/inscription', { email: 'bob@test.fr', mot_de_passe: 'court' })).status, 400);
});

test('connexion, session et déconnexion', async () => {
  const api = client();
  assert.equal((await api('POST', '/auth/connexion', { email: 'alice@test.fr', mot_de_passe: 'mauvais' })).status, 401);
  const ok = await api('POST', '/auth/connexion', { email: 'ALICE@test.fr', mot_de_passe: 'secret-alice-1' });
  assert.equal(ok.status, 200);
  assert.equal((await api('GET', '/auth/moi')).body.utilisateur.email, 'alice@test.fr');
  assert.equal((await api('POST', '/auth/deconnexion')).status, 204);
  assert.equal((await api('GET', '/auth/moi')).body.utilisateur, null);
});

test('le jeton de session n\'est pas stocké en clair', async () => {
  const api = client();
  const r = await api('POST', '/auth/connexion', { email: 'alice@test.fr', mot_de_passe: 'secret-alice-1' });
  const jeton = r.setCookie.split(';')[0].split('=')[1];
  const trouve = db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE jeton_hash = ?').get(jeton).n;
  assert.equal(trouve, 0);
});

test('blocage après 5 mauvais mots de passe', async () => {
  const api = client();
  await client()('POST', '/auth/inscription', { email: 'carla@test.fr', mot_de_passe: 'secret-carla-1' });
  for (let i = 0; i < 5; i += 1) {
    assert.equal((await api('POST', '/auth/connexion', { email: 'carla@test.fr', mot_de_passe: 'faux' })).status, 401);
  }
  // Même le bon mot de passe est refusé pendant le blocage.
  assert.equal((await api('POST', '/auth/connexion', { email: 'carla@test.fr', mot_de_passe: 'secret-carla-1' })).status, 429);
});

test('seul un admin peut modifier les véhicules', async () => {
  const vehicule = {
    marque: 'Test', modele: 'X', motorisation: '1.0', carburant: 'essence',
    annee_debut: 2020, km_bonne_idee: 50000, km_ok: 100000
  };
  assert.equal((await client()('POST', '/vehicules', vehicule)).status, 401);

  const alice = client();
  await alice('POST', '/auth/connexion', { email: 'alice@test.fr', mot_de_passe: 'secret-alice-1' });
  assert.equal((await alice('POST', '/vehicules', vehicule)).status, 403);
  assert.equal((await alice('DELETE', '/vehicules/1')).status, 403);
  assert.equal((await alice('GET', '/vehicules/1')).status, 200, 'la lecture reste ouverte');

  const chef = client();
  await chef('POST', '/auth/connexion', { email: 'chef@test.fr', mot_de_passe: 'motdepasse-chef' });
  assert.equal((await chef('POST', '/vehicules', vehicule)).status, 201);
});

test('une requête venant d\'un autre site est refusée', async () => {
  const chef = client();
  await chef('POST', '/auth/connexion', { email: 'chef@test.fr', mot_de_passe: 'motdepasse-chef' });
  const r = await chef('DELETE', '/vehicules/1', undefined, { Origin: 'https://site-malveillant.example' });
  assert.equal(r.status, 403);
});

test('visites : enregistrer, cocher, comparer, et rester privées', async () => {
  const alice = client();
  await alice('POST', '/auth/connexion', { email: 'alice@test.fr', mot_de_passe: 'secret-alice-1' });
  assert.equal((await client()('GET', '/visites')).status, 401, 'il faut être connecté');

  const clio = db.prepare("SELECT id FROM vehicules WHERE modele = 'Clio IV' LIMIT 1").get();
  const points = db.prepare('SELECT id, eliminatoire FROM checklist_points ORDER BY ordre LIMIT 10').all();
  const elim = db.prepare('SELECT id FROM checklist_points WHERE eliminatoire = 1 LIMIT 1').get();

  const v1 = await alice('POST', '/visites', { titre: 'Clio grise, Lyon', vehicule_id: clio.id, km: 90000, prix: 8500 });
  assert.equal(v1.status, 201);
  const v2 = await alice('POST', '/visites', { titre: 'Clio rouge, Villeurbanne', vehicule_id: clio.id, km: 150000, prix: 6900 });

  // Cocher la check-list (enregistrement partiel).
  const etats = { [points[0].id]: 'ok', [points[1].id]: 'ok', [elim.id]: 'defaut' };
  const maj = await alice('PUT', `/visites/${v1.body.id}`, { etats });
  assert.equal(maj.status, 200);
  assert.equal(maj.body.titre, 'Clio grise, Lyon', 'les autres champs ne changent pas');
  assert.deepEqual(maj.body.resume, { ok: 2, defauts: 1, eliminatoires: 1, evalues: 3 });
  assert.equal((await alice('PUT', `/visites/${v1.body.id}`, { etats: { 999999: 'ok' } })).status, 400);

  const comparaison = await alice('GET', `/visites/comparer?ids=${v1.body.id},${v2.body.id}`);
  assert.equal(comparaison.status, 200);
  assert.equal(comparaison.body.length, 2);
  assert.ok(comparaison.body[0].verdict && comparaison.body[1].verdict);

  // Un autre utilisateur ne voit pas les visites d'Alice.
  const bob = client();
  await bob('POST', '/auth/inscription', { email: 'bob@test.fr', mot_de_passe: 'secret-bob-123' });
  assert.equal((await bob('GET', `/visites/${v1.body.id}`)).status, 404);
  assert.equal((await bob('DELETE', `/visites/${v1.body.id}`)).status, 404);
  assert.equal((await bob('GET', `/visites/comparer?ids=${v1.body.id},${v2.body.id}`)).status, 404);
  assert.deepEqual((await bob('GET', '/visites')).body, []);

  assert.equal((await alice('DELETE', `/visites/${v2.body.id}`)).status, 204);
});
