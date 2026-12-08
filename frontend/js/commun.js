// Fonctions partagées par toutes les pages de Take Care.

/** Appelle l'API du backend et renvoie la réponse JSON (ou lève une erreur lisible). */
async function api(methode, url, corps) {
  const options = { method: methode, headers: {} };
  if (corps !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(corps);
  }
  let reponse;
  try {
    reponse = await fetch('/api' + url, options);
  } catch {
    throw new Error('Impossible de joindre le serveur. Vérifie qu\'il est bien lancé.');
  }
  if (reponse.status === 204) return null;
  const donnees = await reponse.json().catch(() => null);
  if (!reponse.ok) {
    throw new Error((donnees && donnees.erreur) || `Erreur ${reponse.status}`);
  }
  return donnees;
}

/**
 * Crée un élément HTML. Le texte passe par textContent : aucune donnée
 * saisie par un utilisateur n'est interprétée comme du HTML.
 */
function el(tag, attributs = {}, ...enfants) {
  const e = document.createElement(tag);
  for (const [cle, valeur] of Object.entries(attributs)) {
    if (valeur === null || valeur === undefined || valeur === false) continue;
    if (cle === 'class') e.className = valeur;
    else if (cle.startsWith('on')) e.addEventListener(cle.slice(2).toLowerCase(), valeur);
    else e.setAttribute(cle, valeur === true ? '' : valeur);
  }
  for (const enfant of enfants.flat()) {
    if (enfant === null || enfant === undefined || enfant === false) continue;
    e.append(enfant instanceof Node ? enfant : document.createTextNode(String(enfant)));
  }
  return e;
}

/** 120000 -> « 120 000 » */
function formaterKm(n) {
  return Number(n).toLocaleString('fr-FR');
}

/** Lit un nombre de kilomètres saisi librement (« 120 000 km » -> 120000). */
function lireKm(texte) {
  const chiffres = String(texte || '').replace(/\D/g, '');
  return chiffres ? Number(chiffres) : null;
}

function nomVehicule(v) {
  return `${v.marque} ${v.modele}`;
}

function periode(v) {
  return v.annee_fin ? `${v.annee_debut} – ${v.annee_fin}` : `depuis ${v.annee_debut}`;
}

const NOMS_CARBURANT = {
  essence: 'Essence', diesel: 'Diesel', hybride: 'Hybride', electrique: 'Électrique', gpl: 'GPL'
};

/** Pictogrammes des trois verdicts : la forme change, pas seulement la couleur. */
function iconeVerdict(code, taille = 40) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 48 48');
  svg.setAttribute('width', taille);
  svg.setAttribute('height', taille);
  svg.setAttribute('aria-hidden', 'true');
  const formes = {
    bonne_idee: '<rect width="48" height="48" fill="#F1E7D0" stroke="#0D0D0D" stroke-width="4"/><polyline points="10,25 20,35 38,12" fill="none" stroke="#0D0D0D" stroke-width="6"/>',
    ok: '<rect width="48" height="48" fill="#0D0D0D" stroke="#F1E7D0" stroke-width="3"/><line x1="10" y1="24" x2="38" y2="24" stroke="#F1E7D0" stroke-width="6"/>',
    mauvaise_idee: '<rect width="48" height="48" fill="#E10600"/><line x1="12" y1="12" x2="36" y2="36" stroke="#F1E7D0" stroke-width="6"/><line x1="36" y1="12" x2="12" y2="36" stroke="#F1E7D0" stroke-width="6"/>'
  };
  svg.innerHTML = formes[code]; // contenu fixe défini ci-dessus, aucune donnée utilisateur
  return svg;
}

/** Échelle des trois verdicts avec les seuils du véhicule, la ligne active mise en avant. */
function echelleVerdict(seuils, codeActif) {
  const lignes = [
    { code: 'bonne_idee', nom: 'Bonne idée', plage: `moins de ${formaterKm(seuils.km_bonne_idee)} km` },
    { code: 'ok', nom: 'OK', plage: `${formaterKm(seuils.km_bonne_idee)} à ${formaterKm(seuils.km_ok)} km` },
    { code: 'mauvaise_idee', nom: 'Mauvaise idée', plage: `plus de ${formaterKm(seuils.km_ok)} km` }
  ];
  return el('div', { class: 'echelle' }, lignes.map((l) =>
    el('div', { class: 'ligne' + (l.code === codeActif ? ' actif' : '') },
      iconeVerdict(l.code, 32),
      el('span', { class: 'nom' }, l.nom, l.code === codeActif ? ' · ton véhicule' : ''),
      el('span', { class: 'plage' }, l.plage)
    )
  ));
}

/** Carte complète du verdict. */
function carteVerdict(verdict) {
  return el('section', { class: 'carte ombre', style: 'padding:0', 'aria-labelledby': 'titre-verdict' },
    el('div', { class: 'verdict-tete' },
      iconeVerdict(verdict.code, 64),
      el('div', {},
        el('div', { class: 'sur' }, `Verdict à ${formaterKm(verdict.km)} km`),
        el('h2', { id: 'titre-verdict', class: 'grand' }, verdict.libelle)
      )
    ),
    el('div', { class: 'verdict-corps' },
      el('p', { style: 'margin:0' }, verdict.message),
      echelleVerdict(verdict.seuils, verdict.code)
    )
  );
}

function afficherMessage(zone, texte, type = 'erreur') {
  zone.textContent = texte;
  zone.className = 'message ' + type;
  zone.hidden = !texte;
}

/** Lit un paramètre de l'adresse (?id=3). */
function parametre(nom) {
  return new URLSearchParams(window.location.search).get(nom);
}
