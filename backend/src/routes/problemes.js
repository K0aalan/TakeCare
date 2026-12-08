const express = require('express');
const { validerProbleme, lireId } = require('../validation');

// Modifier ou supprimer un problème connu (l'ajout se fait via /api/vehicules/:id/problemes).
function problemesRouter(db) {
  const router = express.Router();
  const trouver = db.prepare('SELECT * FROM problemes WHERE id = ?');

  router.get('/:id', (req, res) => {
    const id = lireId(req.params.id);
    const probleme = id && trouver.get(id);
    if (!probleme) return res.status(404).json({ erreur: 'Problème introuvable' });
    res.json(probleme);
  });

  router.put('/:id', (req, res) => {
    const id = lireId(req.params.id);
    if (!id || !trouver.get(id)) return res.status(404).json({ erreur: 'Problème introuvable' });
    const { donnees, erreur } = validerProbleme(req.body || {});
    if (erreur) return res.status(400).json({ erreur });
    db.prepare(`
      UPDATE problemes SET titre = @titre, description = @description,
        gravite = @gravite, km_apparition = @km_apparition,
        annees_concernees = @annees_concernees, source = @source
      WHERE id = @id
    `).run({ ...donnees, id });
    res.json(trouver.get(id));
  });

  router.delete('/:id', (req, res) => {
    const id = lireId(req.params.id);
    const { changes } = id ? db.prepare('DELETE FROM problemes WHERE id = ?').run(id) : { changes: 0 };
    if (!changes) return res.status(404).json({ erreur: 'Problème introuvable' });
    res.status(204).end();
  });

  return router;
}

module.exports = { problemesRouter };
