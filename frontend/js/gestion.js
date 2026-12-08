// Gestion des véhicules et de leurs problèmes connus : le CRUD complet.

const $ = (id) => document.getElementById(id);

const zoneListe = $('liste');
const zoneMessage = $('message');
const formVehicule = $('form-vehicule');
const formProbleme = $('form-probleme');
const blocProblemes = $('bloc-problemes');

let vehicules = [];
let selection = null; // véhicule en cours de modification

function confirmer(texte) {
  afficherMessage(zoneMessage, texte, 'info');
  setTimeout(() => { if (zoneMessage.textContent === texte) afficherMessage(zoneMessage, ''); }, 4000);
}

// ---------- READ : liste des véhicules ----------

async function chargerVehicules() {
  vehicules = await api('GET', '/vehicules');
  afficherListe();
}

function afficherListe() {
  const filtre = $('filtre').value.trim().toLowerCase();
  const liste = vehicules.filter((v) =>
    !filtre || `${v.marque} ${v.modele} ${v.motorisation} ${v.carburant}`.toLowerCase().includes(filtre)
  );
  $('nb').textContent = vehicules.length;

  if (liste.length === 0) {
    zoneListe.replaceChildren(el('p', { class: 'vide' }, filtre ? 'Aucun véhicule ne correspond.' : 'Aucun véhicule. Ajoute le premier !'));
    return;
  }
  zoneListe.replaceChildren(...liste.map((v) =>
    el('div', { class: 'ligne-vehicule' + (selection && selection.id === v.id ? ' selection' : '') },
      el('div', { class: 'infos' },
        el('strong', {}, `${nomVehicule(v)} · ${v.motorisation}`),
        el('span', {}, `${NOMS_CARBURANT[v.carburant]} · ${periode(v)} · ${v.nb_problemes} problème${v.nb_problemes > 1 ? 's' : ''} connu${v.nb_problemes > 1 ? 's' : ''}`),
        el('span', {}, `Bonne idée < ${formaterKm(v.km_bonne_idee)} km · OK ≤ ${formaterKm(v.km_ok)} km`)
      ),
      el('div', { class: 'actions' },
        el('a', { class: 'bouton secondaire petit', href: `vehicule.html?id=${v.id}` }, 'Voir', el('span', { class: 'cache-visuel' }, ` ${nomVehicule(v)}`)),
        el('button', { class: 'bouton noir petit', type: 'button', onclick: () => editer(v.id) }, 'Modifier', el('span', { class: 'cache-visuel' }, ` ${nomVehicule(v)}`)),
        el('button', { class: 'bouton petit', type: 'button', onclick: () => supprimer(v) }, 'Supprimer', el('span', { class: 'cache-visuel' }, ` ${nomVehicule(v)}`))
      )
    )
  ));
}

// ---------- CREATE / UPDATE : formulaire véhicule ----------

function viderFormulaire() {
  selection = null;
  formVehicule.reset();
  $('v-id').value = '';
  $('titre-form').textContent = 'Ajouter un véhicule';
  $('enregistrer').textContent = 'Ajouter';
  afficherMessage($('erreur-vehicule'), '');
  blocProblemes.hidden = true;
  afficherListe();
}

async function editer(id) {
  try {
    selection = await api('GET', `/vehicules/${id}`);
  } catch (e) {
    return afficherMessage(zoneMessage, e.message, 'erreur');
  }
  const v = selection;
  $('v-id').value = v.id;
  $('v-marque').value = v.marque;
  $('v-modele').value = v.modele;
  $('v-motorisation').value = v.motorisation;
  $('v-carburant').value = v.carburant;
  $('v-debut').value = v.annee_debut;
  $('v-fin').value = v.annee_fin ?? '';
  $('v-km1').value = v.km_bonne_idee;
  $('v-km2').value = v.km_ok;
  $('v-description').value = v.description;
  $('v-justification').value = v.justification_seuils || '';
  $('v-puissance').value = v.puissance_ch ?? '';
  $('v-boite').value = v.boite || '';
  $('v-distribution').value = v.distribution || '';
  $('v-forts').value = v.points_forts || '';
  $('v-sources').value = v.sources || '';
  $('titre-form').textContent = `Modifier ${nomVehicule(v)}`;
  $('enregistrer').textContent = 'Enregistrer';
  afficherMessage($('erreur-vehicule'), '');
  afficherProblemes();
  blocProblemes.hidden = false;
  afficherListe();
  $('v-marque').focus();
}

async function enregistrerVehicule(evenement) {
  evenement.preventDefault();
  const donnees = {
    marque: $('v-marque').value,
    modele: $('v-modele').value,
    motorisation: $('v-motorisation').value,
    carburant: $('v-carburant').value,
    annee_debut: lireKm($('v-debut').value),
    annee_fin: lireKm($('v-fin').value),
    km_bonne_idee: lireKm($('v-km1').value),
    km_ok: lireKm($('v-km2').value),
    description: $('v-description').value,
    justification_seuils: $('v-justification').value,
    puissance_ch: lireKm($('v-puissance').value),
    boite: $('v-boite').value,
    distribution: $('v-distribution').value,
    points_forts: $('v-forts').value,
    sources: $('v-sources').value
  };
  const id = $('v-id').value;
  try {
    if (id) {
      selection = await api('PUT', `/vehicules/${id}`, donnees);
      confirmer(`${nomVehicule(selection)} a été modifié.`);
    } else {
      const cree = await api('POST', '/vehicules', donnees);
      confirmer(`${nomVehicule(cree)} a été ajouté. Tu peux maintenant lui ajouter des problèmes connus.`);
      await chargerVehicules();
      return editer(cree.id);
    }
    await chargerVehicules();
  } catch (e) {
    afficherMessage($('erreur-vehicule'), e.message);
  }
}

// ---------- DELETE : véhicule ----------

async function supprimer(v) {
  if (!window.confirm(`Supprimer ${nomVehicule(v)} ${v.motorisation} et ses problèmes connus ?`)) return;
  try {
    await api('DELETE', `/vehicules/${v.id}`);
    if (selection && selection.id === v.id) viderFormulaire();
    await chargerVehicules();
    confirmer(`${nomVehicule(v)} a été supprimé.`);
  } catch (e) {
    afficherMessage(zoneMessage, e.message, 'erreur');
  }
}

// ---------- CRUD des problèmes connus ----------

function afficherProblemes() {
  const liste = selection.problemes;
  $('liste-problemes').replaceChildren(...(liste.length ? liste.map((p) =>
    el('div', { style: 'border:3px solid var(--noir);padding:12px;display:flex;flex-direction:column;gap:8px' },
      el('span', { class: p.gravite === 'haute' ? 'pastille rouge' : p.gravite === 'moyenne' ? 'pastille' : 'pastille contour' }, `Gravité ${p.gravite}`),
      el('strong', {}, p.titre),
      el('div', { class: 'actions' },
        el('button', { class: 'bouton secondaire petit', type: 'button', onclick: () => editerProbleme(p) }, 'Modifier', el('span', { class: 'cache-visuel' }, ` ${p.titre}`)),
        el('button', { class: 'bouton petit', type: 'button', onclick: () => supprimerProbleme(p) }, 'Supprimer', el('span', { class: 'cache-visuel' }, ` ${p.titre}`))
      )
    )
  ) : [el('p', { class: 'vide', style: 'margin:0' }, 'Aucun problème connu pour ce véhicule.')]));
}

function viderProbleme() {
  formProbleme.reset();
  $('p-id').value = '';
  $('titre-form-probleme').textContent = 'Ajouter un problème';
  $('enregistrer-probleme').textContent = 'Ajouter le problème';
  $('annuler-probleme').hidden = true;
  afficherMessage($('erreur-probleme'), '');
}

function editerProbleme(p) {
  $('p-id').value = p.id;
  $('p-titre').value = p.titre;
  $('p-gravite').value = p.gravite;
  $('p-km').value = p.km_apparition ?? '';
  $('p-description').value = p.description;
  $('p-annees').value = p.annees_concernees || '';
  $('p-source').value = p.source || '';
  $('titre-form-probleme').textContent = 'Modifier le problème';
  $('enregistrer-probleme').textContent = 'Enregistrer';
  $('annuler-probleme').hidden = false;
  $('p-titre').focus();
}

async function recharger() {
  selection = await api('GET', `/vehicules/${selection.id}`);
  afficherProblemes();
  await chargerVehicules();
}

async function enregistrerProbleme(evenement) {
  evenement.preventDefault();
  const donnees = {
    titre: $('p-titre').value,
    gravite: $('p-gravite').value,
    km_apparition: lireKm($('p-km').value),
    description: $('p-description').value,
    annees_concernees: $('p-annees').value,
    source: $('p-source').value
  };
  const id = $('p-id').value;
  try {
    if (id) await api('PUT', `/problemes/${id}`, donnees);
    else await api('POST', `/vehicules/${selection.id}/problemes`, donnees);
    viderProbleme();
    await recharger();
    confirmer(id ? 'Le problème a été modifié.' : 'Le problème a été ajouté.');
  } catch (e) {
    afficherMessage($('erreur-probleme'), e.message);
  }
}

async function supprimerProbleme(p) {
  if (!window.confirm(`Supprimer le problème « ${p.titre} » ?`)) return;
  try {
    await api('DELETE', `/problemes/${p.id}`);
    await recharger();
    confirmer('Le problème a été supprimé.');
  } catch (e) {
    afficherMessage($('erreur-probleme'), e.message);
  }
}

// ---------- Démarrage ----------

$('nouveau').addEventListener('click', () => { viderFormulaire(); $('v-marque').focus(); });
$('annuler').addEventListener('click', viderFormulaire);
$('annuler-probleme').addEventListener('click', viderProbleme);
$('filtre').addEventListener('input', afficherListe);
formVehicule.addEventListener('submit', enregistrerVehicule);
formProbleme.addEventListener('submit', enregistrerProbleme);

// La page est réservée aux administrateurs (le serveur refuse de toute façon
// les modifications venant d'un autre compte).
utilisateurCourant.then((moi) => {
  if (!moi) {
    zoneMessage.replaceChildren('Cette page est réservée aux administrateurs. ',
      el('a', { href: `connexion.html?retour=${adresseRetour()}` }, 'Se connecter'));
    zoneMessage.className = 'message';
    zoneMessage.hidden = false;
    return;
  }
  if (moi.role !== 'admin') {
    afficherMessage(zoneMessage, 'Ton compte n\'a pas les droits d\'administrateur : tu peux consulter les véhicules, pas les modifier.', 'erreur');
    return;
  }
  $('espace-gestion').hidden = false;
  chargerVehicules()
    .then(() => { if (parametre('id')) editer(Number(parametre('id'))); })
    .catch((e) => afficherMessage(zoneMessage, e.message, 'erreur'));
});
