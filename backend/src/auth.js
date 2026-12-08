/**
 * Comptes et sessions.
 *
 * Mots de passe : jamais stockés ni chiffrés de façon réversible. On stocke une
 * empreinte scrypt (fonction de hachage volontairement lente et gourmande en
 * mémoire) calculée avec un sel aléatoire propre à chaque compte. Même avec la
 * base de données, on ne peut pas retrouver le mot de passe ; on peut seulement
 * vérifier qu'un mot de passe saisi produit la même empreinte.
 *
 * Sessions : un jeton aléatoire de 256 bits est placé dans un cookie HttpOnly
 * (inaccessible au JavaScript de la page). La base ne garde que son empreinte SHA-256.
 */
const crypto = require('node:crypto');
const { promisify } = require('node:util');

const scrypt = promisify(crypto.scrypt);

const SCRYPT = { N: 16384, r: 8, p: 1, longueur: 64 };
const NOM_COOKIE = 'takecare_session';
const DUREE_SESSION_JOURS = 7;

// ---------- Mots de passe ----------

async function hacherMotDePasse(motDePasse) {
  const sel = crypto.randomBytes(16);
  const cle = await scrypt(motDePasse, sel, SCRYPT.longueur, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, sel.toString('base64'), cle.toString('base64')].join('$');
}

async function verifierMotDePasse(motDePasse, stocke) {
  const [algo, N, r, p, selB64, cleB64] = String(stocke).split('$');
  if (algo !== 'scrypt') return false;
  const attendue = Buffer.from(cleB64, 'base64');
  const calculee = await scrypt(motDePasse, Buffer.from(selB64, 'base64'), attendue.length, {
    N: Number(N), r: Number(r), p: Number(p)
  });
  // Comparaison à temps constant : ne révèle pas combien de caractères correspondent.
  return crypto.timingSafeEqual(attendue, calculee);
}

// Empreinte factice, utilisée quand l'e-mail n'existe pas : la réponse prend
// alors le même temps, ce qui évite de deviner quels e-mails ont un compte.
let empreinteFactice = null;
async function verifierFactice(motDePasse) {
  if (!empreinteFactice) empreinteFactice = await hacherMotDePasse('mot-de-passe-factice');
  await verifierMotDePasse(motDePasse, empreinteFactice);
  return false;
}

// ---------- Sessions ----------

function empreinteJeton(jeton) {
  return crypto.createHash('sha256').update(jeton).digest('hex');
}

function creerSession(db, utilisateurId) {
  const jeton = crypto.randomBytes(32).toString('base64url');
  db.prepare(`
    INSERT INTO sessions (utilisateur_id, jeton_hash, expire_le)
    VALUES (?, ?, datetime('now', '+${DUREE_SESSION_JOURS} days'))
  `).run(utilisateurId, empreinteJeton(jeton));
  return jeton;
}

function supprimerSession(db, jeton) {
  if (jeton) db.prepare('DELETE FROM sessions WHERE jeton_hash = ?').run(empreinteJeton(jeton));
}

function nettoyerSessions(db) {
  db.prepare("DELETE FROM sessions WHERE expire_le <= datetime('now')").run();
}

function lireCookie(req, nom) {
  const entete = req.headers.cookie || '';
  for (const morceau of entete.split(';')) {
    const [cle, ...reste] = morceau.trim().split('=');
    if (cle === nom) return decodeURIComponent(reste.join('='));
  }
  return null;
}

function poserCookie(req, res, jeton) {
  const options = [
    `${NOM_COOKIE}=${jeton}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${DUREE_SESSION_JOURS * 24 * 3600}`
  ];
  if (req.secure) options.push('Secure');
  res.setHeader('Set-Cookie', options.join('; '));
}

function effacerCookie(res) {
  res.setHeader('Set-Cookie', `${NOM_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

// ---------- Middlewares ----------

/** Lit le cookie et place l'utilisateur connecté dans req.utilisateur (ou null). */
function chargerUtilisateur(db) {
  const requete = db.prepare(`
    SELECT u.id, u.email, u.nom, u.role
    FROM sessions s JOIN utilisateurs u ON u.id = s.utilisateur_id
    WHERE s.jeton_hash = ? AND s.expire_le > datetime('now')
  `);
  return (req, res, next) => {
    const jeton = lireCookie(req, NOM_COOKIE);
    const ligne = jeton ? requete.get(empreinteJeton(jeton)) : null;
    req.utilisateur = ligne ? { ...ligne } : null;
    req.jetonSession = ligne ? jeton : null;
    next();
  };
}

function exigerConnexion(req, res, next) {
  if (!req.utilisateur) return res.status(401).json({ erreur: 'Connecte-toi pour accéder à cette fonction.' });
  next();
}

function exigerAdmin(req, res, next) {
  if (!req.utilisateur) return res.status(401).json({ erreur: 'Connecte-toi avec un compte administrateur.' });
  if (req.utilisateur.role !== 'admin') {
    return res.status(403).json({ erreur: 'Seuls les administrateurs peuvent modifier les véhicules.' });
  }
  next();
}

/**
 * Protection contre les requêtes envoyées depuis un autre site (CSRF) :
 * une requête qui modifie des données doit venir de la même origine.
 * (Le cookie SameSite=Lax bloque déjà la plupart des cas ; ceci complète.)
 */
function verifierOrigine(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origine = req.headers.origin;
  if (origine) {
    let hote = null;
    try { hote = new URL(origine).host; } catch { /* origine invalide */ }
    if (hote !== req.headers.host) return res.status(403).json({ erreur: 'Requête refusée : origine non autorisée.' });
  }
  next();
}

// ---------- Limitation des tentatives de connexion ----------

const MAX_ECHECS = 5;
const BLOCAGE_MS = 15 * 60 * 1000;
const tentatives = new Map();

function cleTentative(req, email) {
  return `${req.ip}|${String(email).toLowerCase()}`;
}

function estBloque(req, email) {
  const t = tentatives.get(cleTentative(req, email));
  return Boolean(t && t.bloqueJusqua && t.bloqueJusqua > Date.now());
}

function noterEchec(req, email) {
  const cle = cleTentative(req, email);
  const t = tentatives.get(cle) || { echecs: 0, bloqueJusqua: 0 };
  t.echecs += 1;
  if (t.echecs >= MAX_ECHECS) {
    t.bloqueJusqua = Date.now() + BLOCAGE_MS;
    t.echecs = 0;
  }
  tentatives.set(cle, t);
}

function oublierEchecs(req, email) {
  tentatives.delete(cleTentative(req, email));
}

module.exports = {
  hacherMotDePasse, verifierMotDePasse, verifierFactice,
  creerSession, supprimerSession, nettoyerSessions,
  poserCookie, effacerCookie, chargerUtilisateur,
  exigerConnexion, exigerAdmin, verifierOrigine,
  estBloque, noterEchec, oublierEchecs, NOM_COOKIE
};
