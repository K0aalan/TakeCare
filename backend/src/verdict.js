/**
 * Calcule le verdict d'achat selon le kilométrage et les seuils propres au véhicule.
 * Chaque modèle a ses propres seuils : une motorisation endurante peut rester
 * une « bonne idée » plus longtemps qu'une autre.
 */
function calculerVerdict(vehicule, km) {
  let code;
  if (km < vehicule.km_bonne_idee) code = 'bonne_idee';
  else if (km <= vehicule.km_ok) code = 'ok';
  else code = 'mauvaise_idee';

  const libelles = {
    bonne_idee: 'Bonne idée',
    ok: 'OK',
    mauvaise_idee: 'Mauvaise idée'
  };
  const messages = {
    bonne_idee: 'Kilométrage raisonnable pour ce modèle. Vérifie surtout l\'historique et l\'entretien.',
    ok: 'Achat possible si l\'entretien est prouvé par des factures.',
    mauvaise_idee: 'Kilométrage élevé pour ce modèle : réparations probables. Négocie fort ou passe ton chemin.'
  };

  return {
    code,
    libelle: libelles[code],
    message: messages[code],
    km,
    seuils: { km_bonne_idee: vehicule.km_bonne_idee, km_ok: vehicule.km_ok }
  };
}

module.exports = { calculerVerdict };
