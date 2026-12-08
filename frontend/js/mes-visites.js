// Liste des visites de l'utilisateur, sélection pour comparaison, suppression.

const $ = (id) => document.getElementById(id);
const zoneListe = $('liste');
const zoneMessage = $('message');

let visites = [];
const choisies = new Set();

const NOMS_VERDICT = { bonne_idee: 'Bonne idée', ok: 'OK', mauvaise_idee: 'Mauvaise idée' };

function dateCourte(texte) {
  const d = new Date(texte.replace(' ', 'T') + 'Z');
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function majBarreComparer() {
  const n = choisies.size;
  $('barre-comparer').hidden = n === 0;
  $('texte-comparer').textContent = n < 2
    ? 'Choisis au moins 2 visites à comparer.'
    : `${n} visites choisies${n === 4 ? ' (maximum)' : ''}.`;
  const bouton = $('bouton-comparer');
  bouton.href = `comparer.html?ids=${[...choisies].join(',')}`;
  bouton.setAttribute('aria-disabled', String(n < 2));
  bouton.style.pointerEvents = n < 2 ? 'none' : '';
  bouton.style.opacity = n < 2 ? '0.5' : '';
}

function carteVisite(v) {
  const coche = el('input', { type: 'checkbox', checked: choisies.has(v.id) });
  coche.addEventListener('change', () => {
    if (coche.checked) {
      if (choisies.size >= 4) {
        coche.checked = false;
        return afficherMessage(zoneMessage, 'Tu peux comparer 4 visites au maximum.');
      }
      choisies.add(v.id);
    } else {
      choisies.delete(v.id);
    }
    afficherMessage(zoneMessage, '');
    carte.classList.toggle('choisie', coche.checked);
    majBarreComparer();
  });

  const r = v.resume;
  const carte = el('article', { class: 'carte carte-visite' + (choisies.has(v.id) ? ' choisie' : '') },
    v.verdict
      ? el('span', { class: v.verdict.code === 'mauvaise_idee' ? 'pastille rouge' : v.verdict.code === 'ok' ? 'pastille' : 'pastille contour' },
        NOMS_VERDICT[v.verdict.code])
      : null,
    el('h3', {}, v.titre),
    el('p', { style: 'margin:0;font-weight:700' }, v.vehicule_nom || 'Véhicule non précisé'),
    el('div', { class: 'chiffres' },
      v.km !== null ? el('span', {}, el('strong', {}, formaterKm(v.km)), ' km') : null,
      v.prix !== null ? el('span', {}, el('strong', {}, formaterKm(v.prix)), ' €') : null,
      v.lieu ? el('span', {}, v.lieu) : null
    ),
    el('p', { style: 'margin:0' },
      `${r.evalues} point${r.evalues > 1 ? 's' : ''} évalué${r.evalues > 1 ? 's' : ''} · ${r.defauts} défaut${r.defauts > 1 ? 's' : ''}`),
    r.eliminatoires
      ? el('p', { class: 'message erreur', style: 'margin:0' }, `${r.eliminatoires} défaut${r.eliminatoires > 1 ? 's' : ''} éliminatoire${r.eliminatoires > 1 ? 's' : ''}`)
      : null,
    el('p', { style: 'margin:0;font-size:14px' }, `Modifiée le ${dateCourte(v.updated_at)}`),
    el('label', { class: 'case-comparer' }, coche, 'Comparer'),
    el('div', { class: 'actions' },
      el('a', { class: 'bouton noir petit', href: `checklist.html?visite=${v.id}` }, 'Ouvrir', el('span', { class: 'cache-visuel' }, ` ${v.titre}`)),
      el('button', { class: 'bouton petit', type: 'button', onclick: () => supprimer(v) }, 'Supprimer', el('span', { class: 'cache-visuel' }, ` ${v.titre}`))
    )
  );
  return carte;
}

function afficher() {
  const filtre = $('filtre').value;
  const liste = visites.filter((v) => !filtre || String(v.vehicule_id) === filtre);
  if (visites.length === 0) {
    zoneListe.replaceChildren(el('p', { class: 'vide' },
      'Aucune visite enregistrée. Cherche une voiture, ouvre sa check-list et enregistre ta visite.'));
    return;
  }
  zoneListe.replaceChildren(...liste.map(carteVisite));
}

function remplirFiltre() {
  const vus = new Map();
  for (const v of visites) if (v.vehicule_id && !vus.has(v.vehicule_id)) vus.set(v.vehicule_id, v.vehicule_nom);
  $('filtre').replaceChildren(
    el('option', { value: '' }, 'Tous les véhicules'),
    ...[...vus].map(([id, nom]) => el('option', { value: id }, nom))
  );
}

async function supprimer(v) {
  if (!window.confirm(`Supprimer la visite « ${v.titre} » ?`)) return;
  try {
    await api('DELETE', `/visites/${v.id}`);
    choisies.delete(v.id);
    await charger();
  } catch (e) {
    afficherMessage(zoneMessage, e.message);
  }
}

async function charger() {
  visites = await api('GET', '/visites');
  remplirFiltre();
  afficher();
  majBarreComparer();
}

$('filtre').addEventListener('change', afficher);

utilisateurCourant.then((moi) => {
  if (!moi) {
    window.location.href = `connexion.html?retour=${adresseRetour()}`;
    return;
  }
  charger().catch((e) => afficherMessage(zoneMessage, e.message));
});
