// Check-list de visite : pour chaque point, « OK » ou « Défaut ».
//
// Trois situations :
//  - pas connecté : les réponses sont gardées dans ce navigateur (localStorage) ;
//  - connecté, visite pas encore enregistrée : un formulaire permet de l'enregistrer ;
//  - visite enregistrée (?visite=12) : chaque réponse est sauvegardée sur le serveur.

const $ = (id) => document.getElementById(id);
const zoneListe = $('liste');
const zoneMessage = $('message');
const barre = $('barre');

const idVisite = parametre('visite');
let idVehicule = parametre('id');
let etats = {};          // { idPoint: 'ok' | 'defaut' }
let categories = [];
let visite = null;
let minuterie = null;

// ---------- Stockage local (sans compte) ----------

function cleStockage() {
  return `takecare-checklist-${idVehicule || 'general'}`;
}

function lireLocal() {
  try {
    const brut = JSON.parse(localStorage.getItem(cleStockage()));
    // Ancien format : liste des points cochés -> considérés « OK ».
    if (Array.isArray(brut)) return Object.fromEntries(brut.map((id) => [id, 'ok']));
    return brut && typeof brut === 'object' ? brut : {};
  } catch {
    return {};
  }
}

function enregistrerLocal() {
  try {
    localStorage.setItem(cleStockage(), JSON.stringify(etats));
  } catch {
    // Stockage indisponible (navigation privée) : la check-list marche quand même.
  }
}

// ---------- Sauvegarde sur le serveur (visite enregistrée) ----------

function statut(texte) {
  $('statut').textContent = texte;
}

function sauvegarderEtats() {
  if (!visite) return enregistrerLocal();
  statut('Enregistrement…');
  clearTimeout(minuterie);
  minuterie = setTimeout(async () => {
    try {
      await api('PUT', `/visites/${visite.id}`, { etats });
      statut('Enregistré ✓');
    } catch (e) {
      statut(`Non enregistré : ${e.message}`);
    }
  }, 500);
}

// ---------- Affichage ----------

function compter(points) {
  let ok = 0;
  let defauts = 0;
  let eliminatoires = 0;
  for (const p of points) {
    if (etats[p.id] === 'ok') ok += 1;
    if (etats[p.id] === 'defaut') {
      defauts += 1;
      if (p.eliminatoire) eliminatoires += 1;
    }
  }
  return { ok, defauts, eliminatoires, evalues: ok + defauts };
}

function majAvancement() {
  const tous = categories.flatMap((c) => c.points);
  const c = compter(tous);
  $('faits').textContent = c.evalues;
  $('total').textContent = tous.length;
  barre.setAttribute('aria-valuemax', tous.length);
  barre.setAttribute('aria-valuenow', c.evalues);
  barre.firstElementChild.style.width = tous.length ? `${Math.round((c.evalues / tous.length) * 100)}%` : '0';

  const morceaux = [];
  const reste = tous.length - c.evalues;
  morceaux.push(reste === 0 ? 'Tout est évalué.' : `Il reste ${reste} point${reste > 1 ? 's' : ''}.`);
  if (c.defauts) morceaux.push(`${c.defauts} défaut${c.defauts > 1 ? 's' : ''}`
    + (c.eliminatoires ? `, dont ${c.eliminatoires} éliminatoire${c.eliminatoires > 1 ? 's' : ''} !` : '.'));
  $('reste').textContent = morceaux.join(' ');

  for (const section of zoneListe.querySelectorAll('[data-categorie]')) {
    const cat = categories[Number(section.dataset.categorie)];
    section.querySelector('.sous-total').textContent = `${compter(cat.points).evalues} / ${cat.points.length}`;
  }
}

function choisir(point, valeur, ligne) {
  if (etats[point.id] === valeur) delete etats[point.id]; // second appui : on annule
  else etats[point.id] = valeur;
  dessinerPoint(point, ligne);
  majAvancement();
  sauvegarderEtats();
}

function dessinerPoint(point, ligne) {
  const etat = etats[point.id];
  ligne.className = 'point-ligne' + (etat ? ` ${etat}` : '');
  ligne.querySelector('.choix-ok').setAttribute('aria-pressed', String(etat === 'ok'));
  ligne.querySelector('.choix-defaut').setAttribute('aria-pressed', String(etat === 'defaut'));
}

function lignePoint(point) {
  const ligne = el('div', { class: 'point-ligne' },
    point.eliminatoire ? el('span', { class: 'pastille rouge' }, 'Éliminatoire') : null,
    el('span', { class: 'libelle', id: `point-${point.id}` }, point.libelle),
    el('span', { class: 'conseil' }, point.conseil),
    el('div', { class: 'choix', role: 'group', 'aria-labelledby': `point-${point.id}` },
      el('button', { type: 'button', class: 'choix-ok' }, '✓ OK'),
      el('button', { type: 'button', class: 'choix-defaut' }, '✕ Défaut')
    )
  );
  ligne.querySelector('.choix-ok').addEventListener('click', () => choisir(point, 'ok', ligne));
  ligne.querySelector('.choix-defaut').addEventListener('click', () => choisir(point, 'defaut', ligne));
  dessinerPoint(point, ligne);
  return ligne;
}

function afficher() {
  zoneListe.replaceChildren(...categories.map((cat, i) =>
    el('section', { class: 'categorie pile', 'data-categorie': i },
      el('h2', {},
        el('span', { class: 'num' }, String(i + 1).padStart(2, '0')),
        cat.categorie,
        el('span', { class: 'sous-total' })
      ),
      el('div', { class: 'grille-large' }, cat.points.map(lignePoint))
    )
  ));
  majAvancement();
}

// ---------- Formulaires ----------

function remplirFormulaireVisite() {
  $('v-titre').value = visite.titre;
  $('v-km').value = visite.km ?? '';
  $('v-prix').value = visite.prix ?? '';
  $('v-lieu').value = visite.lieu;
  $('v-lien').value = visite.annonce_url;
  $('v-notes').value = visite.notes;
}

$('form-nouvelle').addEventListener('submit', async (e) => {
  e.preventDefault();
  afficherMessage($('erreur-nouvelle'), '');
  try {
    const creee = await api('POST', '/visites', {
      titre: $('n-titre').value,
      vehicule_id: idVehicule ? Number(idVehicule) : null,
      km: lireKm($('n-km').value),
      prix: lireKm($('n-prix').value),
      annonce_url: $('n-lien').value,
      etats
    });
    // La visite est sur le serveur : on vide la copie locale pour la prochaine voiture.
    try { localStorage.removeItem(cleStockage()); } catch { /* rien à faire */ }
    window.location.replace(`checklist.html?visite=${creee.id}`);
  } catch (err) {
    afficherMessage($('erreur-nouvelle'), err.message);
  }
});

$('form-visite').addEventListener('submit', async (e) => {
  e.preventDefault();
  afficherMessage($('erreur-visite'), '');
  try {
    visite = await api('PUT', `/visites/${visite.id}`, {
      titre: $('v-titre').value,
      km: lireKm($('v-km').value),
      prix: lireKm($('v-prix').value),
      lieu: $('v-lieu').value,
      annonce_url: $('v-lien').value,
      notes: $('v-notes').value
    });
    $('sous-titre').textContent = descriptionVisite();
    statut('Infos enregistrées ✓');
  } catch (err) {
    afficherMessage($('erreur-visite'), err.message);
  }
});

$('reinitialiser').addEventListener('click', () => {
  if (!window.confirm('Effacer toutes les réponses de cette check-list ?')) return;
  etats = {};
  afficher();
  sauvegarderEtats();
});

function descriptionVisite() {
  const morceaux = [visite.titre];
  if (visite.vehicule_nom) morceaux.push(visite.vehicule_nom);
  if (visite.km !== null) morceaux.push(`${formaterKm(visite.km)} km`);
  if (visite.prix !== null) morceaux.push(`${formaterKm(visite.prix)} €`);
  return morceaux.join(' · ');
}

// ---------- Démarrage ----------

async function demarrer() {
  try {
    const moi = await utilisateurCourant;
    let carburant = '';

    if (idVisite) {
      if (!moi) {
        window.location.href = `connexion.html?retour=${adresseRetour()}`;
        return;
      }
      visite = await api('GET', `/visites/${idVisite}`);
      etats = visite.etats || {};
      idVehicule = visite.vehicule_id;
      carburant = visite.vehicule ? visite.vehicule.carburant : '';
      document.title = `Take Care · ${visite.titre}`;
      $('titre-page').replaceChildren('Visite :', el('br'), visite.titre);
      $('sous-titre').textContent = descriptionVisite();
      $('retour').href = 'mes-visites.html';
      $('retour').textContent = '← Mes visites';
      remplirFormulaireVisite();
      $('bloc-visite').hidden = false;
      statut('Chaque réponse est enregistrée automatiquement.');
    } else {
      etats = lireLocal();
      if (idVehicule) {
        const v = await api('GET', `/vehicules/${idVehicule}`);
        carburant = v.carburant;
        $('sous-titre').textContent = `${nomVehicule(v)} · ${v.motorisation} · ${NOMS_CARBURANT[v.carburant]}`;
        $('retour').href = `vehicule.html?id=${v.id}`;
        $('retour').textContent = `← Retour à la fiche ${nomVehicule(v)}`;
        $('n-titre').placeholder = `Ex. ${nomVehicule(v)} grise, Lyon`;
      } else {
        $('sous-titre').textContent = 'Check-list complète, tous carburants confondus.';
      }
      if (moi) {
        $('form-nouvelle').hidden = false;
      } else {
        $('bloc-anonyme').hidden = false;
        $('lien-connexion').href = `connexion.html?retour=${adresseRetour()}`;
      }
    }

    const donnees = await api('GET', `/checklist${carburant ? `?carburant=${carburant}` : ''}`);
    categories = donnees.categories;
    afficher();
  } catch (e) {
    afficherMessage(zoneMessage, e.message);
  }
}

demarrer();
