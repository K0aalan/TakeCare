const CARBURANTS = ['essence', 'diesel', 'hybride', 'electrique', 'gpl'];
const GRAVITES = ['haute', 'moyenne', 'faible'];

function texte(valeur) {
  return typeof valeur === 'string' ? valeur.trim() : '';
}

/** Texte sur plusieurs lignes : lignes vides retirées. */
function multiligne(valeur) {
  const brut = Array.isArray(valeur) ? valeur.join('\n') : texte(valeur);
  return brut.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).join('\n');
}

/** Une adresse web doit commencer par http:// ou https:// (pas de lien javascript:). */
function estUrl(valeur) {
  return /^https?:\/\/\S+$/i.test(valeur);
}

function entier(valeur) {
  if (valeur === null || valeur === undefined || valeur === '') return null;
  const n = Number(valeur);
  return Number.isInteger(n) ? n : NaN;
}

/** Vérifie et nettoie les données d'un véhicule. Renvoie { donnees } ou { erreur }. */
function validerVehicule(corps) {
  const d = {
    marque: texte(corps.marque),
    modele: texte(corps.modele),
    motorisation: texte(corps.motorisation),
    carburant: texte(corps.carburant).toLowerCase(),
    annee_debut: entier(corps.annee_debut),
    annee_fin: entier(corps.annee_fin),
    km_bonne_idee: entier(corps.km_bonne_idee),
    km_ok: entier(corps.km_ok),
    description: texte(corps.description),
    puissance_ch: entier(corps.puissance_ch),
    boite: texte(corps.boite),
    distribution: texte(corps.distribution),
    points_forts: multiligne(corps.points_forts),
    justification_seuils: texte(corps.justification_seuils),
    sources: multiligne(corps.sources)
  };

  if (!d.marque || !d.modele || !d.motorisation) {
    return { erreur: 'La marque, le modèle et la motorisation sont obligatoires.' };
  }
  if (!CARBURANTS.includes(d.carburant)) {
    return { erreur: `Le carburant doit être l'un de : ${CARBURANTS.join(', ')}.` };
  }
  if (!Number.isInteger(d.annee_debut) || d.annee_debut < 1950 || d.annee_debut > 2100) {
    return { erreur: 'L\'année de début est obligatoire et doit être une année valide.' };
  }
  if (Number.isNaN(d.annee_fin) || (d.annee_fin !== null && d.annee_fin < d.annee_debut)) {
    return { erreur: 'L\'année de fin doit être vide ou postérieure à l\'année de début.' };
  }
  if (!Number.isInteger(d.km_bonne_idee) || d.km_bonne_idee <= 0) {
    return { erreur: 'Le seuil « bonne idée » doit être un nombre de kilomètres positif.' };
  }
  if (!Number.isInteger(d.km_ok) || d.km_ok <= d.km_bonne_idee) {
    return { erreur: 'Le seuil « OK » doit être supérieur au seuil « bonne idée ».' };
  }
  if (Number.isNaN(d.puissance_ch) || (d.puissance_ch !== null && (d.puissance_ch <= 0 || d.puissance_ch > 2000))) {
    return { erreur: 'La puissance doit être vide ou un nombre de chevaux valide.' };
  }
  if (d.sources && !d.sources.split('\n').every(estUrl)) {
    return { erreur: 'Chaque source doit être une adresse web commençant par http:// ou https://, une par ligne.' };
  }
  return { donnees: d };
}

/** Vérifie et nettoie les données d'un problème connu. */
function validerProbleme(corps) {
  const d = {
    titre: texte(corps.titre),
    description: texte(corps.description),
    gravite: texte(corps.gravite).toLowerCase(),
    km_apparition: entier(corps.km_apparition),
    annees_concernees: texte(corps.annees_concernees),
    source: texte(corps.source)
  };
  if (!d.titre) return { erreur: 'Le titre du problème est obligatoire.' };
  if (!GRAVITES.includes(d.gravite)) {
    return { erreur: `La gravité doit être l'une de : ${GRAVITES.join(', ')}.` };
  }
  if (Number.isNaN(d.km_apparition) || (d.km_apparition !== null && d.km_apparition < 0)) {
    return { erreur: 'Le kilométrage d\'apparition doit être vide ou un nombre positif.' };
  }
  if (d.source && !estUrl(d.source)) {
    return { erreur: 'La source doit être une adresse web commençant par http:// ou https://.' };
  }
  return { donnees: d };
}

/** Lit un identifiant numérique dans l'URL. Renvoie null s'il est invalide. */
function lireId(valeur) {
  const n = Number(valeur);
  return Number.isInteger(n) && n > 0 ? n : null;
}

module.exports = { CARBURANTS, GRAVITES, validerVehicule, validerProbleme, lireId, entier };
