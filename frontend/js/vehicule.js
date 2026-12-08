// Fiche d'un véhicule : verdict (si un kilométrage est donné) et problèmes connus.

const zoneFiche = document.getElementById('fiche');
const zoneMessage = document.getElementById('message');

const GRAVITE = {
  haute: { texte: 'Gravité haute', classe: 'pastille rouge' },
  moyenne: { texte: 'Gravité moyenne', classe: 'pastille' },
  faible: { texte: 'Gravité faible', classe: 'pastille contour' }
};

function carteProbleme(p) {
  const g = GRAVITE[p.gravite];
  return el('article', { class: 'carte probleme' },
    el('span', { class: g.classe }, g.texte),
    el('h3', {}, p.titre),
    p.description ? el('p', {}, p.description) : null,
    p.km_apparition ? el('p', { style: 'font-size:15px' }, `Apparaît souvent vers ${formaterKm(p.km_apparition)} km.`) : null
  );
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
          el('section', { class: 'pile', 'aria-labelledby': 'titre-problemes' },
            el('h2', { id: 'titre-problemes', style: 'font-size:clamp(26px,3.5vw,38px)' }, 'Problèmes connus'),
            v.problemes.length
              ? v.problemes.map(carteProbleme)
              : el('p', { class: 'vide' }, 'Aucun problème connu enregistré pour ce véhicule.')
          )
        ),
        el('aside', { class: 'cote', 'aria-label': 'Ta visite' },
          el('div', { class: 'encart-noir' },
            el('h2', { style: 'font-size:24px' }, 'Ta visite'),
            el('p', { style: 'margin:0' }, `La check-list est adaptée à un véhicule ${NOMS_CARBURANT[v.carburant].toLowerCase()}.`),
            el('a', { class: 'bouton', href: `checklist.html?id=${v.id}` }, 'Ouvrir la check-list ', el('span', { 'aria-hidden': 'true' }, '→'))
          ),
          el('div', { class: 'carte pile' },
            el('h2', { style: 'font-size:20px' }, 'Avant d\'y aller'),
            el('p', { style: 'margin:0' }, 'Demande au vendeur le carnet d\'entretien, les factures et le dernier contrôle technique.'),
            el('a', { href: `gestion.html?id=${v.id}`, style: 'font-weight:700' }, 'Modifier cette fiche')
          )
        )
      )
    );
  } catch (e) {
    afficherMessage(zoneMessage, e.message);
  }
}

demarrer();
