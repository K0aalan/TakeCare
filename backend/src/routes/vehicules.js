const express = require('express');
const { validerVehicule, validerProbleme, lireId, entier } = require('../validation');
const { calculerVerdict } = require('../verdict');

function vehiculesRouter(db) {
  const router = express.Router();

  const trouver = db.prepare('SELECT * FROM vehicules WHERE id = ?');
  const problemesDe = db.prepare(`
    SELECT * FROM problemes WHERE vehicule_id = ?
    ORDER BY CASE gravite WHEN 'haute' THEN 1 WHEN 'moyenne' THEN 2 ELSE 3 END, id
  `);

  // READ : liste, avec filtres facultatifs ?marque=… et ?q=… (recherche libre)
  router.get('/', (req, res) => {
    const conditions = [];
    const params = {};
    if (req.query.marque) {
      conditions.push('marque = @marque');
      params.marque = String(req.query.marque);
    }
    if (req.query.q) {
      conditions.push('(marque || \' \' || modele || \' \' || motorisation) LIKE @q');
      params.q = `%${String(req.query.q)}%`;
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const lignes = db.prepare(`
      SELECT v.*, (SELECT COUNT(*) FROM problemes p WHERE p.vehicule_id = v.id) AS nb_problemes
      FROM vehicules v ${where}
      ORDER BY marque, modele, motorisation
    `).all(params);
    res.json(lignes);
  });

  // READ : liste des marques (pour le menu déroulant)
  router.get('/marques', (req, res) => {
    const lignes = db.prepare('SELECT DISTINCT marque FROM vehicules ORDER BY marque').all();
    res.json(lignes.map((l) => l.marque));
  });

  // READ : un véhicule avec ses problèmes connus
  router.get('/:id', (req, res) => {
    const id = lireId(req.params.id);
    const vehicule = id && trouver.get(id);
    if (!vehicule) return res.status(404).json({ erreur: 'Véhicule introuvable' });
    res.json({ ...vehicule, problemes: problemesDe.all(id) });
  });

  // Verdict pour un kilométrage donné : /api/vehicules/1/verdict?km=120000
  router.get('/:id/verdict', (req, res) => {
    const id = lireId(req.params.id);
    const vehicule = id && trouver.get(id);
    if (!vehicule) return res.status(404).json({ erreur: 'Véhicule introuvable' });
    const km = entier(req.query.km);
    if (!Number.isInteger(km) || km < 0) {
      return res.status(400).json({ erreur: 'Indique un kilométrage valide, par exemple ?km=120000.' });
    }
    res.json(calculerVerdict(vehicule, km));
  });

  // CREATE
  router.post('/', (req, res) => {
    const { donnees, erreur } = validerVehicule(req.body || {});
    if (erreur) return res.status(400).json({ erreur });
    const { lastInsertRowid } = db.prepare(`
      INSERT INTO vehicules (marque, modele, motorisation, carburant, annee_debut, annee_fin, km_bonne_idee, km_ok,
        description, puissance_ch, boite, distribution, points_forts, justification_seuils, sources)
      VALUES (@marque, @modele, @motorisation, @carburant, @annee_debut, @annee_fin, @km_bonne_idee, @km_ok,
        @description, @puissance_ch, @boite, @distribution, @points_forts, @justification_seuils, @sources)
    `).run(donnees);
    res.status(201).json({ ...trouver.get(lastInsertRowid), problemes: [] });
  });

  // UPDATE
  router.put('/:id', (req, res) => {
    const id = lireId(req.params.id);
    if (!id || !trouver.get(id)) return res.status(404).json({ erreur: 'Véhicule introuvable' });
    const { donnees, erreur } = validerVehicule(req.body || {});
    if (erreur) return res.status(400).json({ erreur });
    db.prepare(`
      UPDATE vehicules SET marque = @marque, modele = @modele, motorisation = @motorisation,
        carburant = @carburant, annee_debut = @annee_debut, annee_fin = @annee_fin,
        km_bonne_idee = @km_bonne_idee, km_ok = @km_ok, description = @description,
        puissance_ch = @puissance_ch, boite = @boite, distribution = @distribution, points_forts = @points_forts,
        justification_seuils = @justification_seuils, sources = @sources,
        updated_at = datetime('now')
      WHERE id = @id
    `).run({ ...donnees, id });
    res.json({ ...trouver.get(id), problemes: problemesDe.all(id) });
  });

  // DELETE (les problèmes liés sont supprimés en cascade)
  router.delete('/:id', (req, res) => {
    const id = lireId(req.params.id);
    const { changes } = id ? db.prepare('DELETE FROM vehicules WHERE id = ?').run(id) : { changes: 0 };
    if (!changes) return res.status(404).json({ erreur: 'Véhicule introuvable' });
    res.status(204).end();
  });

  // CREATE : ajouter un problème connu à un véhicule
  router.post('/:id/problemes', (req, res) => {
    const id = lireId(req.params.id);
    if (!id || !trouver.get(id)) return res.status(404).json({ erreur: 'Véhicule introuvable' });
    const { donnees, erreur } = validerProbleme(req.body || {});
    if (erreur) return res.status(400).json({ erreur });
    const { lastInsertRowid } = db.prepare(`
      INSERT INTO problemes (vehicule_id, titre, description, gravite, km_apparition, annees_concernees, source)
      VALUES (@vehicule_id, @titre, @description, @gravite, @km_apparition, @annees_concernees, @source)
    `).run({ ...donnees, vehicule_id: id });
    res.status(201).json(db.prepare('SELECT * FROM problemes WHERE id = ?').get(lastInsertRowid));
  });

  return router;
}

module.exports = { vehiculesRouter };
