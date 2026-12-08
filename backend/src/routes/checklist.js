const express = require('express');
const { CARBURANTS } = require('../validation');

// Check-list de visite, regroupée par catégorie.
// ?carburant=diesel ajoute les points propres au diesel aux points communs.
function checklistRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const carburant = String(req.query.carburant || '').toLowerCase();
    if (carburant && !CARBURANTS.includes(carburant)) {
      return res.status(400).json({ erreur: `Le carburant doit être l'un de : ${CARBURANTS.join(', ')}.` });
    }
    const points = carburant
      ? db.prepare('SELECT * FROM checklist_points WHERE concerne IS NULL OR concerne = ? ORDER BY ordre').all(carburant)
      : db.prepare('SELECT * FROM checklist_points ORDER BY ordre').all();

    // Regroupe les points par catégorie en gardant l'ordre d'origine.
    const categories = [];
    for (const p of points) {
      let cat = categories[categories.length - 1];
      if (!cat || cat.categorie !== p.categorie) {
        cat = { categorie: p.categorie, points: [] };
        categories.push(cat);
      }
      cat.points.push({
        id: p.id,
        libelle: p.libelle,
        conseil: p.conseil,
        eliminatoire: p.eliminatoire === 1,
        concerne: p.concerne
      });
    }
    res.json({ total: points.length, categories });
  });

  return router;
}

module.exports = { checklistRouter };
