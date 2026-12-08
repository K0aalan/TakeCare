/**
 * Données insérées ou mises à jour au démarrage.
 *
 * - La check-list est insérée quand sa table est vide.
 * - Les véhicules viennent de donnees/vehicules.json. Ce fichier a un numéro de
 *   version : quand il augmente, les véhicules du fichier sont ajoutés à la base,
 *   ou mis à jour s'ils existent déjà (même marque, modèle et motorisation).
 *   Les véhicules ajoutés à la main dans l'application ne sont jamais supprimés.
 *
 * Les seuils de kilométrage sont une estimation Take Care, justifiée pour chaque
 * véhicule ; les problèmes connus citent leur source.
 */

const { transaction } = require('./db');
const DONNEES = require('./donnees/vehicules.json');

// [libellé, conseil, éliminatoire, concerne]
const P = (libelle, conseil, eliminatoire = false, concerne = null) => ({ libelle, conseil, eliminatoire, concerne });

const CHECKLIST = [
  { categorie: 'Avant la visite', points: [
    P('Annonce complète et cohérente', 'Photos nettes de tous les côtés, description précise, année et kilométrage qui concordent.'),
    P('Prix cohérent avec le marché', 'Compare avec des annonces similaires. Un prix très bas cache souvent un problème.'),
    P('Historique consulté (HistoVec)', 'Demande la plaque et utilise le service officiel gratuit HistoVec.'),
    P('Questions posées au vendeur', 'Pourquoi il vend, depuis quand il l\'a, combien de propriétaires, quel usage (ville, autoroute, remorque).'),
    P('Rendez-vous de jour, voiture sèche et à froid', 'La pluie et la nuit masquent les défauts. Demande de ne pas démarrer le moteur avant ton arrivée.'),
    P('Matériel apporté', 'Lampe, chiffon, gants, lecteur OBD2 si possible, et idéalement une personne qui s\'y connaît.'),
    P('Adresse et sécurité', 'L\'adresse du rendez-vous doit être cohérente avec la carte grise. Préviens un proche du lieu et de l\'heure.')
  ] },
  { categorie: 'Documents', points: [
    P('Carte grise au nom du vendeur', 'Nom, adresse et date de première immatriculation. Méfie-toi d\'une mention « duplicata » inexpliquée.', true),
    P('Numéro de série (VIN) identique partout', 'Carte grise, bas du pare-brise et plaque constructeur doivent porter le même numéro.', true),
    P('Pièce d\'identité du vendeur', 'Le nom doit correspondre à celui de la carte grise.'),
    P('Certificat de situation administrative', 'Gratuit en ligne. Il indique s\'il y a un gage ou une opposition sur le véhicule.', true),
    P('Contrôle technique de moins de 6 mois', 'Obligatoire pour vendre un véhicule de plus de 4 ans. Lis chaque défaut signalé.'),
    P('Kilométrage cohérent avec les anciens contrôles', 'Il ne doit jamais baisser d\'un contrôle à l\'autre.', true),
    P('Carnet d\'entretien tamponné', 'Les révisions doivent suivre le kilométrage et les intervalles du constructeur.'),
    P('Factures d\'entretien et de réparation', 'Elles prouvent les gros postes : distribution, embrayage, freins, pneus, batterie.'),
    P('Dernier remplacement de la distribution', 'Date et kilométrage. Un oubli peut détruire le moteur : compare avec l\'intervalle du constructeur.'),
    P('Deux clés et clé de secours', 'Une seule clé peut cacher un remplacement coûteux ou une clé perdue.'),
    P('Notice, codes radio, accessoires', 'Carte de garantie, notice, écrou antivol, carte de l\'autoradio.'),
    P('Garantie par écrit', 'Chez un professionnel, la garantie légale s\'applique. Entre particuliers, seule celle des vices cachés.'),
    P('Certificat de cession prêt', 'Formulaire cerfa 15776, à remplir en deux exemplaires, au moment de la vente.')
  ] },
  { categorie: 'Carrosserie', points: [
    P('Jeux réguliers entre les panneaux', 'Compare les écarts gauche et droite : portes, capot, hayon, ailes.'),
    P('Teinte identique sur toute la voiture', 'Regarde sous différents angles à la lumière du jour. Une teinte différente trahit une réparation.'),
    P('Peinture sans coulures ni surpulvérisation', 'Cherche de la peinture sur les joints, les caoutchoucs et les optiques.'),
    P('Rouille : bas de caisse, passages de roue, bas de portes', 'Appuie légèrement : une cloque de peinture cache souvent de la rouille. Regarde aussi le coffre.', true),
    P('Bosses, rayures, impacts de gravillons', 'Photographie chaque défaut pour négocier le prix.'),
    P('Boulons de capot et d\'ailes sans trace d\'outil', 'De la peinture écaillée autour des boulons indique un démontage.'),
    P('Pare-chocs bien fixés', 'Pas de jeu, pas de fissure, pas de bricolage.'),
    P('Pare-brise et vitres sans impact', 'Regarde la marque et la date gravées sur chaque vitre : elles doivent être identiques.'),
    P('Phares et feux sans humidité', 'De la buée ou des fissures dans un optique est un défaut à signaler.'),
    P('Joints de portes et de coffre', 'Ils doivent être souples, sans déchirure, sans moisissure.'),
    P('Portes, capot et hayon se ferment bien', 'Un bruit sourd ou un point dur peut indiquer un choc.'),
    P('Dessous du véhicule', 'Si possible sur un pont : longerons, plancher, échappement, protection moteur.')
  ] },
  { categorie: 'Pneus et freins', points: [
    P('Mêmes pneus sur un même essieu', 'Marques et modèles identiques sur l\'avant ou l\'arrière, usure identique.'),
    P('Profondeur de gomme suffisante', 'Le minimum légal est 1,6 mm. Sous 3 mm, il faudra changer rapidement.'),
    P('Âge des pneus', 'Le code DOT donne la semaine et l\'année de fabrication. Au-delà de 6 à 8 ans, remplace-les.'),
    P('Usure régulière sur toute la bande', 'Une usure d\'un seul côté signale un problème de géométrie ou de suspension.'),
    P('Jantes sans voile ni fissure', 'Regarde l\'intérieur et fais tourner la roue si possible.'),
    P('Roue de secours, cric et clé', 'Ou le kit anti-crevaison, dans sa date de validité.'),
    P('Disques de frein sans gros rebord', 'Un rebord marqué ou des rainures profondes indique une usure avancée.'),
    P('Épaisseur des plaquettes', 'Regarde à travers la jante. Une plaquette très fine est un remplacement à prévoir.'),
    P('Flexibles et étriers en bon état', 'Pas de craquelure, pas de fuite, pas de corrosion importante.')
  ] },
  { categorie: 'Sous le capot', points: [
    P('Moteur à froid à ton arrivée', 'Pose la main sur le capot et le bloc : un moteur déjà chaud peut cacher un problème de démarrage.'),
    P('Moteur propre, mais pas lavé à neuf', 'Un lavage très récent peut masquer des fuites. Cherche aussi la poussière ou l\'huile dans les recoins.'),
    P('Fuites d\'huile ou de liquide', 'Regarde le carter, les joints, le dessous. Pose un carton sous le moteur pendant la visite.'),
    P('Niveau d\'huile à la jauge', 'Entre le minimum et le maximum. Une huile très noire ou à peine présente est un signal d\'alerte.'),
    P('Pas de mayonnaise sous le bouchon d\'huile', 'Un dépôt blanc ou crème peut indiquer un joint de culasse défaillant.', true),
    P('Liquide de refroidissement propre', 'Niveau correct, couleur franche, sans trace d\'huile ni de rouille.'),
    P('Liquide de frein', 'Niveau correct et couleur claire. Un liquide très foncé n\'a pas été changé depuis longtemps.'),
    P('Direction assistée et lave-glace', 'Niveaux corrects, pas de fuite.'),
    P('Courroies et durites', 'Sans craquelure, sans effilochage, colliers présents.'),
    P('Batterie et bornes', 'Pas d\'oxydation. Note la date de fabrication inscrite sur la batterie.'),
    P('Câblage sans trace de rongeurs', 'Gaines rongées ou fils à nu : réparation parfois coûteuse.'),
    P('Traverse et longerons sans trace de soudure', 'Une soudure ou un redressage récent trahit un choc important.', true),
    P('Étiquettes et autocollants d\'origine', 'Les étiquettes du constructeur doivent être présentes et lisibles.')
  ] },
  { categorie: 'Intérieur', points: [
    P('Odeur normale', 'Humidité, moisi ou fort parfum de désodorisant peuvent masquer une infiltration ou une fumée de cigarette.'),
    P('Tapis et moquettes secs', 'Soulève les tapis, y compris dans le coffre sous le plancher : eau et rouille y laissent des traces.', true),
    P('Usure cohérente avec le kilométrage', 'Volant, levier de vitesse, pédales, sièges : un compteur bas avec un intérieur très usé est suspect.', true),
    P('Sièges et réglages', 'Déchirures, affaissement, rails, chauffage de siège, mémoire.'),
    P('Ceintures de sécurité', 'Sangle intacte, enrouleur efficace, boucle qui verrouille bien.'),
    P('Airbags : voyant et couvercles', 'Le voyant doit s\'allumer puis s\'éteindre. Un couvercle d\'airbag différent du reste est suspect.', true),
    P('Ciel de toit et montants', 'Taches d\'eau, affaissement, décollements.'),
    P('Voyants du tableau de bord', 'Tous s\'allument à la mise du contact, puis s\'éteignent : moteur, ABS, ESP, airbag, pression des pneus.', true),
    P('Compteur et kilométrage', 'Affichage lisible, pas de pixels manquants, pas de trace de démontage du tableau de bord.'),
    P('Climatisation et chauffage', 'Froid rapide, chaud rapide, tous les débits, pas d\'odeur de moisi.'),
    P('Vitres, rétroviseurs et verrouillage', 'Teste chaque porte, côté conducteur et passager, avec la clé et la télécommande.'),
    P('Écran, radio, Bluetooth, prises', 'Teste l\'écran, le son, le Bluetooth, l\'USB, la caméra de recul et les radars.'),
    P('Essuie-glaces, lave-glace, klaxon', 'Balais en bon état, jets de lave-glace bien orientés.'),
    P('Coffre, banquette, Isofix', 'Banquette rabattable, fixations Isofix présentes, ouverture du coffre à distance.'),
    P('Frein à main', 'Il doit tenir la voiture en côte sans aller en butée.')
  ] },
  { categorie: 'Éclairage et électricité', points: [
    P('Feux de croisement et de route', 'Les deux côtés s\'allument avec la même intensité.'),
    P('Antibrouillards et feux de jour', 'Teste-les avant de partir.'),
    P('Clignotants et warnings', 'Pas de clignotement rapide, qui signale une ampoule grillée.'),
    P('Feux stop et de recul', 'Demande à quelqu\'un de regarder à l\'arrière pendant que tu freines et passes la marche arrière.'),
    P('Prise 12 V et chargeurs', 'Branche un chargeur pour vérifier qu\'il fonctionne.'),
    P('Démarreur franc', 'Le moteur doit démarrer d\'un coup, sans hésitation.'),
    P('Pas de voyant de charge batterie', 'Il doit s\'éteindre dès que le moteur tourne.')
  ] },
  { categorie: 'Démarrage à froid', points: [
    P('Démarrage immédiat', 'Plus de 3 secondes ou plusieurs tentatives : à noter.'),
    P('Fumée à l\'échappement', 'Bleue : huile brûlée. Blanche et épaisse : liquide de refroidissement. Noire : mélange trop riche.', true),
    P('Ralenti stable', 'Le régime ne doit ni osciller ni s\'arrêter.'),
    P('Bruits au démarrage', 'Claquements, cliquetis, sifflements ou grincements.'),
    P('Pas de voyant allumé après le démarrage', 'Un voyant moteur, ABS ou airbag allumé doit être expliqué.'),
    P('Régime stable à l\'accélération à vide', 'Quelques coups d\'accélérateur à l\'arrêt, sans toux ni à-coup.')
  ] },
  { categorie: 'Essai routier', points: [
    P('Au moins 20 à 30 minutes', 'Fais un parcours varié : ville, route, voie rapide et si possible une côte.', true),
    P('Ligne droite sans que la voiture tire', 'Lâche le volant brièvement sur une route plate et sûre.'),
    P('Volant centré, sans vibration', 'Des vibrations à certaines vitesses indiquent un équilibrage ou une transmission à vérifier.'),
    P('Direction sans jeu ni bruit', 'Pas de point dur, pas de claquement à fond de braquage.'),
    P('Embrayage sans patinage', 'Teste-le en côte et en accélérant à bas régime : le régime ne doit pas monter sans que la vitesse suive.'),
    P('Pédale d\'embrayage régulière', 'Pas de bruit, pas de pédale molle, point de patinage ni trop haut ni trop bas.'),
    P('Boîte de vitesses : passages doux', 'Pas de craquement, pas de point dur, marche arrière silencieuse.'),
    P('Boîte automatique : passages fluides', 'Pas d\'à-coup à basse vitesse, pas de patinage, pas de retard à l\'enclenchement.'),
    P('Accélération franche', 'Aucun trou, aucun à-coup, aucune perte de puissance.'),
    P('Freinage en ligne droite', 'La voiture ne tire pas, la pédale reste ferme, pas de vibration dans le volant ou la pédale.'),
    P('Frein à main en côte', 'Il doit tenir sans que la voiture recule.'),
    P('Suspension sur dos d\'âne et chemin abîmé', 'Pas de claquement ni de tangage excessif.'),
    P('Rotules et cardans à fond de braquage', 'Un « toc-toc » ou un claquement en tournant indique une usure.'),
    P('Roulements de roue', 'Un ronflement qui augmente avec la vitesse peut signaler un roulement fatigué.'),
    P('Température moteur stable', 'L\'aiguille doit se stabiliser au milieu et rester fixe.'),
    P('Bruits d\'air et de caisse', 'Sifflements aux joints, bruits de plastique ou de pièces qui vibrent.'),
    P('Vitesse de croisière entre 110 et 130 km/h', 'Pas de vibration, pas de bruit anormal, régulateur et limiteur fonctionnels.')
  ] },
  { categorie: 'Après l\'essai', points: [
    P('Capot ouvert, moteur chaud', 'Regarde les fuites, sens les odeurs d\'huile ou de liquide brûlé, vérifie que le ventilateur se déclenche.'),
    P('Sol sous le véhicule', 'Regarde le carton ou le sol : huile, liquide de refroidissement, carburant.'),
    P('Redémarrage à chaud', 'Le moteur doit repartir aussi facilement qu\'à froid.'),
    P('Voyants après l\'essai', 'Aucun voyant ne doit être apparu pendant la conduite.'),
    P('Fumée et odeur à l\'arrêt', 'Pas de fumée sous le capot, pas d\'odeur de brûlé.'),
    P('Lecture OBD2', 'Un lecteur à une vingtaine d\'euros affiche les codes défaut mémorisés, même si le voyant est éteint.')
  ] },
  { categorie: 'Selon la motorisation', points: [
    P('Filtre à particules et vanne EGR', 'Souvent encrassés par de nombreux trajets courts. Demande l\'usage et regarde les voyants.', false, 'diesel'),
    P('Injecteurs et fumée', 'Ralenti irrégulier, claquements ou fumée noire à l\'accélération.', false, 'diesel'),
    P('Système AdBlue', 'Aucun message d\'alerte AdBlue au tableau de bord, réservoir rempli.', false, 'diesel'),
    P('Consommation d\'huile (moteur turbo)', 'Demande si le vendeur rajoute de l\'huile entre deux vidanges.', false, 'essence'),
    P('Distribution par chaîne : bruit', 'Un bruit de cliquetis au démarrage peut indiquer une chaîne fatiguée.'),
    P('Boîte à double embrayage : à-coups', 'Teste en circulation lente et en côte. Demande si la boîte a été vidangée.'),
    P('État de la batterie hybride', 'Demande un diagnostic de la batterie haute tension et la garantie restante.', false, 'hybride'),
    P('Santé de la batterie de traction', 'Demande le rapport d\'état de la batterie, le câble de charge et l\'autonomie réelle.', false, 'electrique'),
    P('Installation GPL homologuée', 'Le montage doit être homologué, inscrit sur la carte grise, avec un réservoir dans sa date de validité.', false, 'gpl')
  ] },
  { categorie: 'Négociation et finalisation', points: [
    P('Défauts notés pour négocier', 'Chiffre chaque réparation avec un devis ou un prix moyen avant d\'en discuter avec le vendeur.'),
    P('Contre-expertise par un garagiste', 'Quelques dizaines à une centaine d\'euros peuvent éviter des milliers d\'euros de réparations.'),
    P('Aucune pression pour décider', 'Un vendeur qui presse ou refuse l\'essai ou l\'expertise : passe ton chemin.', true),
    P('Contrat de vente écrit', 'Date, prix, kilométrage, état du contrôle technique, défauts connus et signature des deux parties.'),
    P('Paiement sécurisé', 'Évite les grosses sommes en espèces. Préfère un virement ou un chèque de banque, remis contre les documents.'),
    P('Certificat de cession signé', 'En deux exemplaires, avec la date et l\'heure de vente.'),
    P('Assurance souscrite avant de partir', 'Tu dois être assuré dès que tu prends le volant.'),
    P('Demande de carte grise à ton nom', 'À faire en ligne sur le site officiel, dans le mois suivant l\'achat.'),
    P('Preuves conservées', 'Capture d\'écran de l\'annonce, échanges de messages, photos, factures.')
  ] }
];

function lignes(valeur) {
  return Array.isArray(valeur) ? valeur.filter(Boolean).join('\n') : (valeur || '');
}

/** Importe les véhicules du fichier si sa version est plus récente que celle de la base. */
function importerVehicules(db) {
  const ligne = db.prepare("SELECT valeur FROM meta WHERE cle = 'version_vehicules'").get();
  const versionBase = ligne ? Number(ligne.valeur) : 0;
  if (versionBase >= DONNEES.version) return { importe: false };

  const trouver = db.prepare(`
    SELECT id FROM vehicules
    WHERE lower(marque) = lower(@marque) AND lower(modele) = lower(@modele) AND lower(motorisation) = lower(@motorisation)
  `);
  const inserer = db.prepare(`
    INSERT INTO vehicules (marque, modele, motorisation, carburant, annee_debut, annee_fin, km_bonne_idee, km_ok,
      description, puissance_ch, boite, distribution, points_forts, justification_seuils, sources)
    VALUES (@marque, @modele, @motorisation, @carburant, @annee_debut, @annee_fin, @km_bonne_idee, @km_ok,
      @description, @puissance_ch, @boite, @distribution, @points_forts, @justification_seuils, @sources)
  `);
  const mettreAJour = db.prepare(`
    UPDATE vehicules SET carburant = @carburant, annee_debut = @annee_debut, annee_fin = @annee_fin,
      km_bonne_idee = @km_bonne_idee, km_ok = @km_ok, description = @description, puissance_ch = @puissance_ch,
      boite = @boite, distribution = @distribution, points_forts = @points_forts,
      justification_seuils = @justification_seuils, sources = @sources, updated_at = datetime('now')
    WHERE id = @id
  `);
  const viderProblemes = db.prepare('DELETE FROM problemes WHERE vehicule_id = ?');
  const insererProbleme = db.prepare(`
    INSERT INTO problemes (vehicule_id, titre, description, gravite, km_apparition, annees_concernees, source)
    VALUES (@vehicule_id, @titre, @description, @gravite, @km_apparition, @annees_concernees, @source)
  `);

  let ajoutes = 0;
  let misAJour = 0;
  transaction(db, () => {
    // Les exemples de la première version, remplacés par des fiches sourcées sous
    // un autre nom, sont retirés… seulement s'ils n'ont jamais été modifiés à la main.
    if (versionBase < 2) {
      const retirer = db.prepare(`
        DELETE FROM vehicules
        WHERE marque = ? AND modele = ? AND motorisation = ? AND updated_at = created_at
      `);
      for (const [marque, modele, motorisation] of DONNEES.anciens_exemples || []) {
        retirer.run(marque, modele, motorisation);
      }
    }

    for (const v of DONNEES.vehicules) {
      const valeurs = {
        marque: v.marque, modele: v.modele, motorisation: v.motorisation, carburant: v.carburant,
        annee_debut: v.annee_debut, annee_fin: v.annee_fin ?? null,
        km_bonne_idee: v.km_bonne_idee, km_ok: v.km_ok,
        description: v.description || '', puissance_ch: v.puissance_ch ?? null,
        boite: v.boite || '', distribution: v.distribution || '',
        points_forts: lignes(v.points_forts), justification_seuils: v.justification_seuils || '',
        sources: lignes(v.sources)
      };
      const existant = trouver.get({ marque: v.marque, modele: v.modele, motorisation: v.motorisation });
      let id;
      if (existant) {
        id = existant.id;
        const { marque, modele, motorisation, ...champs } = valeurs;
        mettreAJour.run({ ...champs, id });
        viderProblemes.run(id);
        misAJour += 1;
      } else {
        id = inserer.run(valeurs).lastInsertRowid;
        ajoutes += 1;
      }
      for (const p of v.problemes || []) {
        insererProbleme.run({
          vehicule_id: id, titre: p.titre, description: p.description || '', gravite: p.gravite,
          km_apparition: p.km_apparition ?? null, annees_concernees: p.annees_concernees || '', source: p.source || ''
        });
      }
    }
    db.prepare("INSERT INTO meta (cle, valeur) VALUES ('version_vehicules', ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur")
      .run(String(DONNEES.version));
  });
  return { importe: true, ajoutes, misAJour };
}

function importerChecklist(db) {
  const nbPoints = db.prepare('SELECT COUNT(*) AS n FROM checklist_points').get().n;
  if (nbPoints > 0) return;
  const insPoint = db.prepare(`
    INSERT INTO checklist_points (categorie, ordre, libelle, conseil, eliminatoire, concerne)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  transaction(db, () => {
    let ordre = 0;
    for (const { categorie, points } of CHECKLIST) {
      for (const p of points) {
        ordre += 1;
        insPoint.run(categorie, ordre, p.libelle, p.conseil, p.eliminatoire ? 1 : 0, p.concerne);
      }
    }
  });
}

/** Prépare les données au démarrage (nom conservé pour compatibilité). */
function seedIfEmpty(db) {
  importerChecklist(db);
  return importerVehicules(db);
}

module.exports = { seedIfEmpty, importerVehicules };
