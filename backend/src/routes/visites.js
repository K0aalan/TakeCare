const express = require('express');
const { lireId, entier } = require('../validation');
const { calculerVerdict } = require('../verdict');

const ETATS = ['ok', 'defaut'];

function texte(v, max) {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

/**
 * Visites enregistrées : chaque utilisateur ne voit et ne modifie que les siennes.
 * Toutes les routes exigent d'être connecté (vérifié dans app.js).
 */
function visitesRouter(db) {
  const router = express.Router();

  const vehicule = db.prepare('SELECT * FROM vehicules WHERE id = ?');
  const maVisite = db.prepare('SELECT * FROM visites WHERE id = ? AND utilisateur_id = ?');

  function pointsChecklist() {
    const lignes = db.prepare('SELECT id, eliminatoire FROM checklist_points').all();
    return new Map(lignes.map((p) => [p.id, p.eliminatoire === 1]));
  }

  /** Vérifie l'objet des états : {"12": "ok", "15": "defaut"} avec des points existants. */
  function validerEtats(etats, points) {
    if (etats === undefined) return { valeur: undefined };
    if (!etats || typeof etats !== 'object' || Array.isArray(etats)) {
      return { erreur: 'Les états de la check-list sont invalides.' };
    }
    const propre = {};
    for (const [cle, etat] of Object.entries(etats)) {
      const id = Number(cle);
      if (!points.has(id)) return { erreur: `Le point ${cle} n'existe pas dans la check-list.` };
      if (!ETATS.includes(etat)) return { erreur: 'Chaque point doit valoir « ok » ou « defaut ».' };
      propre[id] = etat;
    }
    return { valeur: propre };
  }

  /** Lit et vérifie les champs envoyés. "partiel" : seuls les champs présents sont pris. */
  function valider(corps, points, partiel) {
    const d = {};
    const present = (cle) => !partiel || Object.prototype.hasOwnProperty.call(corps, cle);

    if (present('titre')) {
      d.titre = texte(corps.titre, 120);
      if (!d.titre) return { erreur: 'Donne un nom à cette visite (ex. « Clio bleue, Lyon »).' };
    }
    if (present('vehicule_id')) {
      const id = corps.vehicule_id === null || corps.vehicule_id === '' ? null : lireId(corps.vehicule_id);
      if (corps.vehicule_id !== null && corps.vehicule_id !== '' && corps.vehicule_id !== undefined && !id) {
        return { erreur: 'Véhicule invalide.' };
      }
      const v = id ? vehicule.get(id) : null;
      if (id && !v) return { erreur: 'Véhicule introuvable.' };
      d.vehicule_id = id;
      d.vehicule_nom = v ? `${v.marque} ${v.modele} ${v.motorisation}` : '';
    }
    for (const champ of ['km', 'prix']) {
      if (present(champ)) {
        d[champ] = entier(corps[champ]);
        if (Number.isNaN(d[champ]) || (d[champ] !== null && (d[champ] < 0 || d[champ] > 10000000))) {
          return { erreur: champ === 'km' ? 'Le kilométrage est invalide.' : 'Le prix est invalide.' };
        }
      }
    }
    if (present('annonce_url')) {
      d.annonce_url = texte(corps.annonce_url, 500);
      if (d.annonce_url && !/^https?:\/\/\S+$/i.test(d.annonce_url)) {
        return { erreur: 'Le lien de l\'annonce doit commencer par http:// ou https://.' };
      }
    }
    if (present('lieu')) d.lieu = texte(corps.lieu, 120);
    if (present('notes')) d.notes = texte(corps.notes, 5000);
    if (present('etats')) {
      const r = validerEtats(corps.etats, points);
      if (r.erreur) return { erreur: r.erreur };
      d.etats = JSON.stringify(r.valeur || {});
    }
    return { donnees: d };
  }

  /** Ajoute le verdict et le résumé de la check-list à une visite. */
  function enrichir(ligne, points) {
    const etats = JSON.parse(ligne.etats || '{}');
    const v = ligne.vehicule_id ? vehicule.get(ligne.vehicule_id) : null;
    let ok = 0;
    let defauts = 0;
    let eliminatoires = 0;
    for (const [id, etat] of Object.entries(etats)) {
      if (etat === 'ok') ok += 1;
      else if (etat === 'defaut') {
        defauts += 1;
        if (points.get(Number(id))) eliminatoires += 1;
      }
    }
    return {
      ...ligne,
      etats,
      vehicule: v ? { ...v } : null,
      verdict: v && Number.isInteger(ligne.km) ? calculerVerdict(v, ligne.km) : null,
      resume: { ok, defauts, eliminatoires, evalues: ok + defauts }
    };
  }

  router.get('/', (req, res) => {
    const points = pointsChecklist();
    const lignes = db.prepare('SELECT * FROM visites WHERE utilisateur_id = ? ORDER BY updated_at DESC, id DESC')
      .all(req.utilisateur.id);
    res.json(lignes.map((l) => enrichir(l, points)));
  });

  // Comparer plusieurs visites : /api/visites/comparer?ids=3,5,8
  router.get('/comparer', (req, res) => {
    const ids = String(req.query.ids || '').split(',').map(lireId).filter(Boolean);
    const uniques = [...new Set(ids)];
    if (uniques.length < 2 || uniques.length > 4) {
      return res.status(400).json({ erreur: 'Choisis entre 2 et 4 visites à comparer.' });
    }
    const points = pointsChecklist();
    const visites = [];
    for (const id of uniques) {
      const l = maVisite.get(id, req.utilisateur.id);
      if (!l) return res.status(404).json({ erreur: 'Une des visites est introuvable.' });
      visites.push(enrichir(l, points));
    }
    res.json(visites);
  });

  router.get('/:id', (req, res) => {
    const id = lireId(req.params.id);
    const l = id && maVisite.get(id, req.utilisateur.id);
    if (!l) return res.status(404).json({ erreur: 'Visite introuvable' });
    res.json(enrichir(l, pointsChecklist()));
  });

  router.post('/', (req, res) => {
    const points = pointsChecklist();
    const { donnees, erreur } = valider(req.body || {}, points, false);
    if (erreur) return res.status(400).json({ erreur });
    const { lastInsertRowid } = db.prepare(`
      INSERT INTO visites (utilisateur_id, vehicule_id, vehicule_nom, titre, km, prix, annonce_url, lieu, notes, etats)
      VALUES (@utilisateur_id, @vehicule_id, @vehicule_nom, @titre, @km, @prix, @annonce_url, @lieu, @notes, @etats)
    `).run({ ...donnees, utilisateur_id: req.utilisateur.id });
    res.status(201).json(enrichir(maVisite.get(lastInsertRowid, req.utilisateur.id), points));
  });

  // Modification partielle : seuls les champs envoyés changent (pratique pour
  // enregistrer la check-list à chaque case cochée).
  router.put('/:id', (req, res) => {
    const id = lireId(req.params.id);
    if (!id || !maVisite.get(id, req.utilisateur.id)) return res.status(404).json({ erreur: 'Visite introuvable' });
    const points = pointsChecklist();
    const { donnees, erreur } = valider(req.body || {}, points, true);
    if (erreur) return res.status(400).json({ erreur });
    const champs = Object.keys(donnees);
    if (champs.length) {
      db.prepare(`
        UPDATE visites SET ${champs.map((c) => `${c} = @${c}`).join(', ')}, updated_at = datetime('now')
        WHERE id = @id AND utilisateur_id = @utilisateur_id
      `).run({ ...donnees, id, utilisateur_id: req.utilisateur.id });
    }
    res.json(enrichir(maVisite.get(id, req.utilisateur.id), points));
  });

  router.delete('/:id', (req, res) => {
    const id = lireId(req.params.id);
    const { changes } = id
      ? db.prepare('DELETE FROM visites WHERE id = ? AND utilisateur_id = ?').run(id, req.utilisateur.id)
      : { changes: 0 };
    if (!changes) return res.status(404).json({ erreur: 'Visite introuvable' });
    res.status(204).end();
  });

  return router;
}

module.exports = { visitesRouter };
