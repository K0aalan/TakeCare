// Fiche d'un véhicule : verdict (si un kilométrage est donné) et problèmes connus.

const zoneFiche = document.getElementById('fiche');
const zoneMessage = document.getElementById('message');

const GRAVITE = {
  haute: { texte: 'Gravité haute', classe: 'pastille rouge' },
  moyenne: { texte: 'Gravité moyenne', classe: 'pastille' },
  faible: { texte: 'Gravité faible', classe: 'pastille contour' }
};

/** Lien vers une source externe, seulement pour les adresses http(s). */
function lienSource(url, texte) {
  if (!/^https?:\/\//i.test(url || '')) return null;
  let site = url;
  try { site = new URL(url).hostname.replace(/^www\./, ''); } catch { /* adresse affichée telle quelle */ }
  return el('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, texte || site);
}

function carteProbleme(p) {
  const g = GRAVITE[p.gravite];
  const details = [
    p.km_apparition ? `Apparaît souvent vers ${formaterKm(p.km_apparition)} km` : null,
    p.annees_concernees ? `Années concernées : ${p.annees_concernees}` : null
  ].filter(Boolean);
  return el('article', { class: 'carte probleme' },
    el('span', { class: g.classe }, g.texte),
    el('h3', {}, p.titre),
    p.description ? el('p', {}, p.description) : null,
    details.length ? el('p', { style: 'font-size:15px' }, details.join(' · ') + '.') : null,
    p.source ? el('p', { style: 'font-size:15px' }, 'Source : ', lienSource(p.source)) : null
  );
}

function ficheTechnique(v) {
  const lignes = [
    ['Motorisation', v.motorisation],
    ['Puissance', v.puissance_ch ? `${v.puissance_ch} ch` : null],
    ['Carburant', NOMS_CARBURANT[v.carburant]],
    ['Boîte', v.boite],
    ['Distribution', v.distribution],
    ['Production', periode(v)]
  ].filter(([, valeur]) => valeur);
  return el('section', { class: 'carte pile', 'aria-labelledby': 'titre-technique' },
    el('h2', { id: 'titre-technique', style: 'font-size:20px' }, 'Fiche technique'),
    el('dl', { class: 'fiche-technique' }, lignes.flatMap(([nom, valeur]) => [el('dt', {}, nom), el('dd', {}, valeur)]))
  );
}

function enListe(texte) {
  return (texte || '').split('\n').map((l) => l.trim()).filter(Boolean);
}

async function demarrer() {
  const id = parametre('id');
  const km = lireKm(parametre('km'));
  if (!id) return afficherMessage(zoneMessage, 'Aucun véhicule choisi. Retourne à la recherche.');

  try {
    const v = await api('GET', `/vehicules/${id}`);
    const verdict = km !== null ? await api('GET', `/vehicules/${id}/verdict?km=${km}`) : null;
    document.title = `Take Care · ${nomVehicule(v)}`;

    zoneFiche.replaceChildren(
      el('div', { class: 'pile' },
        el('h1', { style: 'font-size:clamp(38px,7vw,80px);line-height:0.95' }, v.marque, el('br'), v.modele),
        el('div', { class: 'chips' },
          el('span', { class: 'pastille' }, v.motorisation),
          el('span', { class: 'pastille' }, NOMS_CARBURANT[v.carburant]),
          el('span', { class: 'pastille' }, periode(v)),
          km !== null ? el('span', { class: 'pastille rouge' }, `${formaterKm(km)} km`) : null
        ),
        v.description ? el('p', { style: 'margin:0;max-width:720px' }, v.description) : null
      ),
      el('div', { class: 'colonnes', style: 'margin-top:32px' },
        el('div', { class: 'principal' },
          verdict
            ? carteVerdict(verdict)
            : el('section', { class: 'pile' },
              el('h2', { style: 'font-size:26px' }, 'Seuils de ce modèle'),
              echelleVerdict(v, null)
            ),
          v.justification_seuils
            ? el('p', { style: 'margin:0' }, el('strong', {}, 'Pourquoi ces seuils ? '), v.justification_seuils)
            : null,
          enListe(v.points_forts).length
            ? el('section', { class: 'pile', 'aria-labelledby': 'titre-forts' },
              el('h2', { id: 'titre-forts', style: 'font-size:clamp(26px,3.5vw,38px)' }, 'Points forts'),
              el('ul', { class: 'liste-points' }, enListe(v.points_forts).map((f) => el('li', {}, f)))
            )
            : null,
          el('section', { class: 'pile', 'aria-labelledby': 'titre-problemes' },
            el('h2', { id: 'titre-problemes', style: 'font-size:clamp(26px,3.5vw,38px)' }, 'Problèmes connus'),
            v.problemes.length
              ? v.problemes.map(carteProbleme)
              : el('p', { class: 'vide' }, 'Aucun problème connu enregistré pour ce véhicule.')
          ),
          enListe(v.sources).length
            ? el('section', { class: 'pile', 'aria-labelledby': 'titre-sources' },
              el('h2', { id: 'titre-sources', style: 'font-size:22px' }, 'Sources consultées'),
              el('ul', { class: 'liste-sources' }, enListe(v.sources).map((u) => el('li', {}, lienSource(u, u))))
            )
            : null
        ),
        el('aside', { class: 'cote', 'aria-label': 'Ta visite' },
          ficheTechnique(v),
          el('div', { class: 'encart-noir' },
            el('h2', { style: 'font-size:24px' }, 'Ta visite'),
            el('p', { style: 'margin:0' }, `La check-list est adaptée à un véhicule ${NOMS_CARBURANT[v.carburant].toLowerCase()}.`),
            el('a', { class: 'bouton', href: `checklist.html?id=${v.id}` }, 'Ouvrir la check-list ', el('span', { 'aria-hidden': 'true' }, '→'))
          ),
          el('div', { class: 'carte pile' },
            el('h2', { style: 'font-size:20px' }, 'Avant d\'y aller'),
            el('p', { style: 'margin:0' }, 'Demande au vendeur le carnet d\'entretien, les factures et le dernier contrôle technique.'),
            el('a', { href: `gestion.html?id=${v.id}`, style: 'font-weight:700', 'data-admin': true }, 'Modifier cette fiche')
          )
        )
      )
    );
  } catch (e) {
    afficherMessage(zoneMessage, e.message);
  }
}

demarrer();
