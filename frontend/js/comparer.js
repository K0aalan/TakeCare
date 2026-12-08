// Comparaison de 2 à 4 visites : résumé, puis point par point.

const $ = (id) => document.getElementById(id);
const zoneMessage = $('message');

const NOMS_VERDICT = { bonne_idee: 'Bonne idée', ok: 'OK', mauvaise_idee: 'Mauvaise idée' };
const RANG_VERDICT = { bonne_idee: 0, ok: 1, mauvaise_idee: 2 };

let visites = [];
let points = []; // tous les points de la check-list, dans l'ordre

function enTete() {
  return el('thead', {}, el('tr', {},
    el('th', { scope: 'col' }, 'Visite'),
    visites.map((v) => el('th', { scope: 'col' }, v.titre))
  ));
}

function ligne(titre, cellules) {
  return el('tr', {}, el('th', { scope: 'row' }, titre), cellules);
}

/**
 * Visite la plus rassurante : le moins de défauts éliminatoires, puis le meilleur
 * verdict, puis le moins de défauts. C'est une aide à la lecture, pas une décision.
 */
function plusRassurante() {
  const classees = [...visites].sort((a, b) =>
    a.resume.eliminatoires - b.resume.eliminatoires
    || (a.verdict ? RANG_VERDICT[a.verdict.code] : 3) - (b.verdict ? RANG_VERDICT[b.verdict.code] : 3)
    || a.resume.defauts - b.resume.defauts);
  const [premiere, seconde] = classees;
  const egal = seconde
    && premiere.resume.eliminatoires === seconde.resume.eliminatoires
    && premiere.resume.defauts === seconde.resume.defauts
    && (premiere.verdict && premiere.verdict.code) === (seconde.verdict && seconde.verdict.code);
  return egal ? null : premiere;
}

function afficherResume() {
  const meilleure = plusRassurante();
  const peuEvaluees = visites.filter((v) => v.resume.evalues < 20);
  $('lecture').replaceChildren(
    meilleure
      ? el('div', { class: 'carte ombre-rouge pile' },
        el('span', { class: 'etiquette-noire' }, 'Notre lecture'),
        el('p', { style: 'margin:0;font-size:19px' }, el('strong', {}, meilleure.titre),
          ' est la plus rassurante : moins de défauts éliminatoires, meilleur verdict ou moins de défauts.'),
        el('p', { style: 'margin:0;font-size:15px' }, 'Compare aussi le prix, et fais confirmer par un professionnel avant d\'acheter.'))
      : el('p', { class: 'message' }, 'Les visites sont à égalité sur les défauts et le verdict : compare le prix et tes notes.'),
    peuEvaluees.length
      ? el('p', { class: 'message', style: 'margin-top:12px' },
        `Attention : ${peuEvaluees.map((v) => `« ${v.titre} »`).join(', ')} ${peuEvaluees.length > 1 ? 'ont' : 'a'} moins de 20 points évalués, la comparaison est donc partielle.`)
      : null
  );

  const cellule = (contenu, classe) => el('td', { class: classe || null }, contenu);
  $('resume').replaceChildren(enTete(), el('tbody', {},
    ligne('Véhicule', visites.map((v) => cellule(v.vehicule_nom || '—'))),
    ligne('Prix', visites.map((v) => cellule(v.prix !== null ? `${formaterKm(v.prix)} €` : '—'))),
    ligne('Kilométrage', visites.map((v) => cellule(v.km !== null ? `${formaterKm(v.km)} km` : '—'))),
    ligne('Verdict', visites.map((v) => cellule(v.verdict ? NOMS_VERDICT[v.verdict.code] : '—',
      v.verdict && v.verdict.code === 'mauvaise_idee' ? 'etat-defaut' : v.verdict && v.verdict.code === 'bonne_idee' ? 'etat-ok' : null))),
    ligne('Points évalués', visites.map((v) => cellule(String(v.resume.evalues)))),
    ligne('Défauts', visites.map((v) => cellule(String(v.resume.defauts), v.resume.defauts ? 'etat-defaut' : 'etat-ok'))),
    ligne('Défauts éliminatoires', visites.map((v) => cellule(String(v.resume.eliminatoires), v.resume.eliminatoires ? 'etat-defaut' : 'etat-ok'))),
    ligne('Lieu', visites.map((v) => cellule(v.lieu || '—'))),
    ligne('Annonce', visites.map((v) => cellule(/^https?:\/\//i.test(v.annonce_url)
      ? el('a', { href: v.annonce_url, target: '_blank', rel: 'noopener noreferrer' }, 'Voir l\'annonce')
      : '—'))),
    ligne('Notes', visites.map((v) => cellule(v.notes ? el('span', { style: 'white-space:pre-line' }, v.notes) : '—'))),
    ligne('', visites.map((v) => cellule(el('a', { href: `checklist.html?visite=${v.id}`, style: 'font-weight:700' }, 'Ouvrir la check-list'))))
  ));
}

function afficherDetails() {
  const seulementDiff = $('seulement-differences').checked;
  const libelle = { ok: '✓ OK', defaut: '✕ Défaut' };
  const lignes = [];
  let categorie = null;
  for (const p of points) {
    const valeurs = visites.map((v) => v.etats[p.id] || null);
    if (valeurs.every((x) => x === null)) continue;
    if (seulementDiff && valeurs.every((x) => x === valeurs[0])) continue;
    if (p.categorie !== categorie) {
      categorie = p.categorie;
      lignes.push(el('tr', {}, el('th', { scope: 'rowgroup', colspan: visites.length + 1, style: 'background:var(--creme);font-family:var(--titre);text-transform:uppercase;font-weight:400' }, categorie)));
    }
    lignes.push(ligne(
      [p.libelle, p.eliminatoire ? el('span', { class: 'pastille rouge', style: 'margin-left:8px' }, 'Élim.') : null],
      valeurs.map((x) => el('td', { class: x ? `etat-${x}` : null }, x ? libelle[x] : 'Non vérifié'))
    ));
  }
  $('details').replaceChildren(enTete(), el('tbody', {}, lignes.length
    ? lignes
    : [el('tr', {}, el('td', { colspan: visites.length + 1 }, seulementDiff
      ? 'Aucune différence entre les points évalués.'
      : 'Aucun point évalué pour le moment.'))]));
}

async function demarrer() {
  const moi = await utilisateurCourant;
  if (!moi) {
    window.location.href = `connexion.html?retour=${adresseRetour()}`;
    return;
  }
  try {
    visites = await api('GET', `/visites/comparer?ids=${encodeURIComponent(parametre('ids') || '')}`);
    const checklist = await api('GET', '/checklist');
    points = checklist.categories.flatMap((c) => c.points.map((p) => ({ ...p, categorie: c.categorie })));
    afficherResume();
    afficherDetails();
  } catch (e) {
    afficherMessage(zoneMessage, e.message);
  }
}

$('seulement-differences').addEventListener('change', afficherDetails);
demarrer();
