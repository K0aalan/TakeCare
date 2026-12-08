// Page d'accueil : recherche du véhicule et verdict adapté à ses seuils.

const champMarque = document.getElementById('marque');
const champVehicule = document.getElementById('vehicule');
const champKm = document.getElementById('km');
const zoneMessage = document.getElementById('message');
const zoneResultat = document.getElementById('resultat');
const zoneSeuils = document.getElementById('seuils');
const nomSeuils = document.getElementById('nom-seuils');

let vehicules = [];

function vehiculeChoisi() {
  return vehicules.find((v) => String(v.id) === champVehicule.value);
}

function remplirMarques() {
  const marques = [...new Set(vehicules.map((v) => v.marque))];
  champMarque.replaceChildren(...marques.map((m) => el('option', { value: m }, m)));
}

function remplirModeles() {
  const liste = vehicules.filter((v) => v.marque === champMarque.value);
  champVehicule.replaceChildren(...liste.map((v) =>
    el('option', { value: v.id }, `${v.modele} · ${v.motorisation} (${periode(v)})`)
  ));
  majSeuils();
}

// Met à jour l'échelle des verdicts dès qu'on change de véhicule ou de kilométrage.
function majSeuils() {
  const v = vehiculeChoisi();
  if (!v) {
    zoneSeuils.replaceChildren();
    nomSeuils.textContent = '';
    return;
  }
  const km = lireKm(champKm.value);
  let actif = null;
  if (km !== null) {
    if (km < v.km_bonne_idee) actif = 'bonne_idee';
    else if (km <= v.km_ok) actif = 'ok';
    else actif = 'mauvaise_idee';
  }
  nomSeuils.textContent = `${nomVehicule(v)} ${v.motorisation}` + (km !== null ? ` à ${formaterKm(km)} km` : '');
  zoneSeuils.replaceChildren(echelleVerdict(v, actif));
}

async function afficherVerdict(evenement) {
  evenement.preventDefault();
  afficherMessage(zoneMessage, '');
  const v = vehiculeChoisi();
  const km = lireKm(champKm.value);
  if (!v) return afficherMessage(zoneMessage, 'Choisis un véhicule dans la liste.');
  if (km === null) {
    champKm.focus();
    return afficherMessage(zoneMessage, 'Indique le kilométrage affiché dans l\'annonce.');
  }
  try {
    const verdict = await api('GET', `/vehicules/${v.id}/verdict?km=${km}`);
    zoneResultat.replaceChildren(
      el('h2', {}, `${nomVehicule(v)} · ${v.motorisation}`),
      carteVerdict(verdict),
      el('div', { class: 'actions' },
        el('a', { class: 'bouton noir', href: `vehicule.html?id=${v.id}&km=${km}` }, 'Voir les problèmes connus'),
        el('a', { class: 'bouton', href: `checklist.html?id=${v.id}` }, 'Ouvrir la check-list ', el('span', { 'aria-hidden': 'true' }, '→'))
      )
    );
    zoneResultat.hidden = false;
    zoneResultat.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (e) {
    afficherMessage(zoneMessage, e.message);
  }
}

async function demarrer() {
  try {
    vehicules = await api('GET', '/vehicules');
  } catch (e) {
    return afficherMessage(zoneMessage, e.message);
  }
  if (vehicules.length === 0) {
    return afficherMessage(zoneMessage, 'Aucun véhicule enregistré. Ajoute-en un depuis « Gérer les véhicules ».', 'info');
  }
  remplirMarques();
  remplirModeles();
}

champMarque.addEventListener('change', remplirModeles);
champVehicule.addEventListener('change', majSeuils);
champKm.addEventListener('input', majSeuils);
document.getElementById('recherche').addEventListener('submit', afficherVerdict);
demarrer();
