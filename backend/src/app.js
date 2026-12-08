const path = require('node:path');
const express = require('express');
const { vehiculesRouter } = require('./routes/vehicules');
const { problemesRouter } = require('./routes/problemes');
const { checklistRouter } = require('./routes/checklist');
const { authRouter } = require('./routes/auth');
const { visitesRouter } = require('./routes/visites');
const { chargerUtilisateur, exigerConnexion, exigerAdmin, verifierOrigine } = require('./auth');

/**
 * Construit l'application Express à partir d'une connexion à la base.
 * Séparer l'app du démarrage du serveur permet de la tester sans ouvrir de port fixe.
 */
function createApp(db) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', verifierOrigine);
  app.use(chargerUtilisateur(db));

  // Petite route pour vérifier que le serveur répond.
  app.get('/api/health', (req, res) => {
    res.json({ statut: 'ok' });
  });

  // Lecture des véhicules ouverte à tous ; ajout, modification et suppression
  // réservés aux administrateurs.
  const ecritureAdmin = (req, res, next) => (req.method === 'GET' ? next() : exigerAdmin(req, res, next));

  // Routes de l'API
  app.use('/api/auth', authRouter(db));
  app.use('/api/vehicules', ecritureAdmin, vehiculesRouter(db));
  app.use('/api/problemes', ecritureAdmin, problemesRouter(db));
  app.use('/api/checklist', checklistRouter(db));
  app.use('/api/visites', exigerConnexion, visitesRouter(db));

  // Fichiers statiques : l'interface (frontend) et le logo (assets).
  const racine = path.join(__dirname, '..', '..');
  app.use('/assets', express.static(path.join(racine, 'assets')));
  app.use(express.static(path.join(racine, 'frontend')));

  // Route API inconnue : réponse JSON plutôt qu'une page HTML.
  app.use('/api', (req, res) => {
    res.status(404).json({ erreur: 'Route introuvable' });
  });

  // Erreurs imprévues : on les journalise et on renvoie un message générique.
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ erreur: 'Le corps de la requête n\'est pas un JSON valide' });
    }
    console.error(err);
    res.status(500).json({ erreur: 'Erreur interne du serveur' });
  });

  return app;
}

module.exports = { createApp };
