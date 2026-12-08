const express = require('express');
const auth = require('../auth');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function texte(v) {
  return typeof v === 'string' ? v.trim() : '';
}

function profil(u) {
  return { id: u.id, email: u.email, nom: u.nom, role: u.role };
}

function authRouter(db) {
  const router = express.Router();
  const parEmail = db.prepare('SELECT * FROM utilisateurs WHERE email = ?');

  // Inscription : crée un compte « utilisateur » (jamais admin) et connecte.
  router.post('/inscription', async (req, res, next) => {
    try {
      const email = texte(req.body?.email).toLowerCase();
      const nom = texte(req.body?.nom);
      const motDePasse = typeof req.body?.mot_de_passe === 'string' ? req.body.mot_de_passe : '';

      if (!EMAIL.test(email) || email.length > 200) {
        return res.status(400).json({ erreur: 'Indique une adresse e-mail valide.' });
      }
      if (motDePasse.length < 8 || motDePasse.length > 200) {
        return res.status(400).json({ erreur: 'Le mot de passe doit contenir au moins 8 caractères.' });
      }
      if (nom.length > 60) return res.status(400).json({ erreur: 'Le nom est trop long (60 caractères maximum).' });
      if (parEmail.get(email)) return res.status(409).json({ erreur: 'Un compte existe déjà avec cet e-mail.' });

      const empreinte = await auth.hacherMotDePasse(motDePasse);
      const { lastInsertRowid } = db.prepare(`
        INSERT INTO utilisateurs (email, nom, mot_de_passe_hash) VALUES (?, ?, ?)
      `).run(email, nom, empreinte);

      auth.poserCookie(req, res, auth.creerSession(db, lastInsertRowid));
      res.status(201).json({ utilisateur: profil(parEmail.get(email)) });
    } catch (e) {
      next(e);
    }
  });

  router.post('/connexion', async (req, res, next) => {
    try {
      const email = texte(req.body?.email).toLowerCase();
      const motDePasse = typeof req.body?.mot_de_passe === 'string' ? req.body.mot_de_passe : '';
      if (!email || !motDePasse) return res.status(400).json({ erreur: 'Indique ton e-mail et ton mot de passe.' });

      if (auth.estBloque(req, email)) {
        return res.status(429).json({ erreur: 'Trop de tentatives. Réessaie dans 15 minutes.' });
      }

      const u = parEmail.get(email);
      const valide = u
        ? await auth.verifierMotDePasse(motDePasse, u.mot_de_passe_hash)
        : await auth.verifierFactice(motDePasse);

      if (!valide) {
        auth.noterEchec(req, email);
        // Même message que l'e-mail existe ou non.
        return res.status(401).json({ erreur: 'E-mail ou mot de passe incorrect.' });
      }

      auth.oublierEchecs(req, email);
      auth.poserCookie(req, res, auth.creerSession(db, u.id));
      res.json({ utilisateur: profil(u) });
    } catch (e) {
      next(e);
    }
  });

  router.post('/deconnexion', (req, res) => {
    auth.supprimerSession(db, req.jetonSession);
    auth.effacerCookie(res);
    res.status(204).end();
  });

  // Qui est connecté ? (null si personne)
  router.get('/moi', (req, res) => {
    res.json({ utilisateur: req.utilisateur ? profil(req.utilisateur) : null });
  });

  return router;
}

module.exports = { authRouter };
