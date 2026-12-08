// Check-list de visite : points communs + points propres au carburant du véhicule.
// Les cases cochées sont gardées dans le navigateur (localStorage), par véhicule.

const zoneListe = document.getElementById('liste');
const zoneMessage = document.getElementById('message');
const sousTitre = document.getElementById('sous-titre');
const barre = document.getElementById('barre');

const idVehicule = parametre('id');
const cleStockage = `takecare-checklist-${idVehicule || 'general'}`;

let coches = lireCoches();
let categories = [];

function lireCoches() {
  try {
    return new Set(JSON.parse(localStorage.getItem(cleStockage)) || []);
  } catch {
    return new Set();
  }
}

function enregistrerCoches() {
  try {
    localStorage.setItem(cleStockage, JSON.stringify([...coches]));
  } catch {
    // Stockage indisponible (navigation privée) : la check-list marche quand même.
  }
}

function majAvancement() {
  const total = categories.reduce((n, c) => n + c.points.length, 0);
  const faits = categories.reduce((n, c) => n + c.points.filter((p) => coches.has(p.id)).length, 0);
  const reste = total - faits;
  document.getElementById('faits').textContent = faits;
  document.getElementById('total').textContent = total;
  barre.setAttribute('aria-valuemax', total);
  barre.setAttribute('aria-valuenow', faits);
  barre.firstElementChild.style.width = total ? `${Math.round((faits / total) * 100)}%` : '0';
  document.getElementById('reste').textContent = reste === 0
    ? 'Tout est vérifié. Tu peux négocier en confiance.'
    : `Il reste ${reste} point${reste > 1 ? 's' : ''} à vérifier.`;
  for (const section of zoneListe.querySelectorAll('[data-categorie]')) {
    const cat = categories[Number(section.dataset.categorie)];
    const n = cat.points.filter((p) => coches.has(p.id)).length;
    section.querySelector('.sous-total').textContent = `${n} / ${cat.points.length}`;
  }
}

function basculer(bouton, point) {
  if (coches.has(point.id)) coches.delete(point.id);
  else coches.add(point.id);
  const coche = coches.has(point.id);
  bouton.setAttribute('aria-pressed', String(coche));
  bouton.querySelector('.case').textContent = coche ? '✓' : '';
  enregistrerCoches();
  majAvancement();
}

function boutonPoint(point) {
  const coche = coches.has(point.id);
  const bouton = el('button', { type: 'button', class: 'point', 'aria-pressed': String(coche) },
    el('span', { class: 'case', 'aria-hidden': 'true' }, coche ? '✓' : ''),
    el('span', { class: 'textes' },
      point.eliminatoire ? el('span', { class: 'pastille rouge' }, 'Éliminatoire') : null,
      el('span', { class: 'libelle' }, point.libelle),
      el('span', { class: 'conseil' }, point.conseil)
    )
  );
  bouton.addEventListener('click', () => basculer(bouton, point));
  return bouton;
}

function afficher() {
  zoneListe.replaceChildren(...categories.map((cat, i) =>
    el('section', { class: 'categorie pile', 'data-categorie': i },
      el('h2', {},
        el('span', { class: 'num' }, String(i + 1).padStart(2, '0')),
        cat.categorie,
        el('span', { class: 'sous-total' })
      ),
      el('div', { class: 'grille-large' }, cat.points.map(boutonPoint))
    )
  ));
  majAvancement();
}

async function demarrer() {
  try {
    let carburant = '';
    if (idVehicule) {
      const v = await api('GET', `/vehicules/${idVehicule}`);
      carburant = v.carburant;
      sousTitre.textContent = `${nomVehicule(v)} · ${v.motorisation} · ${NOMS_CARBURANT[v.carburant]}`;
      document.getElementById('retour').href = `vehicule.html?id=${v.id}`;
      document.getElementById('retour').textContent = `← Retour à la fiche ${nomVehicule(v)}`;
    } else {
      sousTitre.textContent = 'Check-list complète, tous carburants confondus.';
    }
    const donnees = await api('GET', `/checklist${carburant ? `?carburant=${carburant}` : ''}`);
    categories = donnees.categories;
    afficher();
  } catch (e) {
    afficherMessage(zoneMessage, e.message);
  }
}

for (const bouton of document.querySelectorAll('.reinitialiser')) {
  bouton.addEventListener('click', () => {
    if (!window.confirm('Décocher tous les points de cette check-list ?')) return;
    coches = new Set();
    enregistrerCoches();
    afficher();
  });
}

demarrer();
