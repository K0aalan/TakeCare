// Connexion et création de compte.

const $ = (id) => document.getElementById(id);

/** Page où revenir après connexion : uniquement une page de ce site (pas de redirection externe). */
function pageRetour() {
  const retour = parametre('retour') || '';
  return /^[a-z-]+\.html(\?[\w=&%.,-]*)?$/i.test(retour) && !retour.startsWith('connexion.html')
    ? retour
    : 'mes-visites.html';
}

function afficherOnglet(nom) {
  const connexion = nom === 'connexion';
  $('onglet-connexion').setAttribute('aria-selected', String(connexion));
  $('onglet-inscription').setAttribute('aria-selected', String(!connexion));
  $('form-connexion').hidden = !connexion;
  $('form-inscription').hidden = connexion;
  (connexion ? $('c-email') : $('i-nom')).focus();
}

$('onglet-connexion').addEventListener('click', () => afficherOnglet('connexion'));
$('onglet-inscription').addEventListener('click', () => afficherOnglet('inscription'));

$('form-connexion').addEventListener('submit', async (e) => {
  e.preventDefault();
  afficherMessage($('erreur-connexion'), '');
  try {
    await api('POST', '/auth/connexion', { email: $('c-email').value, mot_de_passe: $('c-mdp').value });
    window.location.href = pageRetour();
  } catch (err) {
    afficherMessage($('erreur-connexion'), err.message);
  }
});

$('form-inscription').addEventListener('submit', async (e) => {
  e.preventDefault();
  afficherMessage($('erreur-inscription'), '');
  if ($('i-mdp').value !== $('i-mdp2').value) {
    return afficherMessage($('erreur-inscription'), 'Les deux mots de passe ne sont pas identiques.');
  }
  try {
    await api('POST', '/auth/inscription', {
      nom: $('i-nom').value, email: $('i-email').value, mot_de_passe: $('i-mdp').value
    });
    window.location.href = pageRetour();
  } catch (err) {
    afficherMessage($('erreur-inscription'), err.message);
  }
});

// Déjà connecté : inutile de rester ici.
utilisateurCourant.then((moi) => { if (moi) window.location.href = pageRetour(); });
if (parametre('mode') === 'inscription') afficherOnglet('inscription');
