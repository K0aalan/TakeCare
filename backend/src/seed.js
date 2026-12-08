/**
 * Données d'exemple insérées au premier lancement (quand les tables sont vides).
 *
 * ATTENTION : les seuils de kilométrage et les problèmes ci-dessous servent à
 * démontrer l'application. Ils ne constituent pas un avis d'expert et doivent
 * être vérifiés avant tout usage réel.
 */

const { transaction } = require('./db');

const VEHICULES = [
  {
    marque: 'Renault', modele: 'Clio IV', motorisation: '1.5 dCi 90', carburant: 'diesel',
    annee_debut: 2012, annee_fin: 2019, km_bonne_idee: 100000, km_ok: 180000,
    description: 'Citadine diesel très répandue sur le marché de l\'occasion.',
    problemes: [
      { titre: 'Vanne EGR et filtre à particules encrassés', gravite: 'moyenne', km_apparition: 100000, description: 'Surtout après beaucoup de trajets courts en ville. Voyant moteur ou perte de puissance.' },
      { titre: 'Embrayage fatigué', gravite: 'moyenne', km_apparition: 120000, description: 'Patinage ou point dur. À tester en côte pendant l\'essai.' },
      { titre: 'Écran multimédia lent', gravite: 'faible', km_apparition: null, description: 'Lenteurs ou redémarrages de l\'écran. Teste toutes les fonctions.' }
    ]
  },
  {
    marque: 'Renault', modele: 'Mégane III', motorisation: '1.5 dCi 110', carburant: 'diesel',
    annee_debut: 2008, annee_fin: 2016, km_bonne_idee: 100000, km_ok: 170000,
    description: 'Compacte diesel, souvent utilisée pour de longs trajets.',
    problemes: [
      { titre: 'Volant moteur bimasse', gravite: 'moyenne', km_apparition: 130000, description: 'Claquements au ralenti ou vibrations à l\'arrêt du moteur.' },
      { titre: 'Vanne EGR encrassée', gravite: 'moyenne', km_apparition: 100000, description: 'Trous à l\'accélération et voyant moteur.' }
    ]
  },
  {
    marque: 'Renault', modele: 'Captur', motorisation: '0.9 TCe 90', carburant: 'essence',
    annee_debut: 2013, annee_fin: 2019, km_bonne_idee: 90000, km_ok: 150000,
    description: 'Petit SUV essence turbo.',
    problemes: [
      { titre: 'Consommation d\'huile à surveiller', gravite: 'moyenne', km_apparition: 80000, description: 'Demande si le vendeur rajoute de l\'huile entre deux vidanges.' }
    ]
  },
  {
    marque: 'Peugeot', modele: '208', motorisation: '1.2 PureTech 82', carburant: 'essence',
    annee_debut: 2012, annee_fin: 2019, km_bonne_idee: 80000, km_ok: 140000,
    description: 'Citadine essence trois cylindres.',
    problemes: [
      { titre: 'Courroie de distribution qui se dégrade', gravite: 'haute', km_apparition: 60000, description: 'La courroie baigne dans l\'huile et peut se désagréger. Exige la preuve de son remplacement.' },
      { titre: 'Consommation d\'huile', gravite: 'haute', km_apparition: 60000, description: 'Contrôle le niveau d\'huile et demande l\'historique des appoints.' }
    ]
  },
  {
    marque: 'Peugeot', modele: '308 II', motorisation: '1.6 BlueHDi 120', carburant: 'diesel',
    annee_debut: 2013, annee_fin: 2021, km_bonne_idee: 110000, km_ok: 190000,
    description: 'Compacte diesel avec système AdBlue.',
    problemes: [
      { titre: 'Système AdBlue défaillant', gravite: 'haute', km_apparition: 80000, description: 'Message d\'alerte AdBlue ou compte à rebours avant non-démarrage. Réparation coûteuse.' },
      { titre: 'Filtre à particules', gravite: 'moyenne', km_apparition: 120000, description: 'À surveiller si la voiture a surtout roulé en ville.' }
    ]
  },
  {
    marque: 'Volkswagen', modele: 'Golf VII', motorisation: '1.6 TDI 110', carburant: 'diesel',
    annee_debut: 2012, annee_fin: 2019, km_bonne_idee: 130000, km_ok: 230000,
    description: 'Compacte diesel réputée endurante.',
    problemes: [
      { titre: 'Boîte DSG à 7 rapports (si équipée)', gravite: 'haute', km_apparition: 100000, description: 'À-coups à basse vitesse. Demande les factures d\'entretien de la boîte.' },
      { titre: 'Vanne EGR', gravite: 'moyenne', km_apparition: 150000, description: 'Perte de puissance et voyant moteur.' }
    ]
  },
  {
    marque: 'Volkswagen', modele: 'Polo VI', motorisation: '1.0 TSI 95', carburant: 'essence',
    annee_debut: 2017, annee_fin: 2024, km_bonne_idee: 110000, km_ok: 200000,
    description: 'Citadine essence turbo.',
    problemes: [
      { titre: 'Fuite de pompe à eau', gravite: 'moyenne', km_apparition: 80000, description: 'Traces de liquide de refroidissement côté moteur et niveau qui baisse.' },
      { titre: 'Boîte DSG à 7 rapports (si équipée)', gravite: 'moyenne', km_apparition: 100000, description: 'Teste en circulation lente et en côte.' }
    ]
  },
  {
    marque: 'Volkswagen', modele: 'Passat B8', motorisation: '2.0 TDI 150', carburant: 'diesel',
    annee_debut: 2014, annee_fin: 2023, km_bonne_idee: 150000, km_ok: 250000,
    description: 'Grande routière diesel, souvent à fort kilométrage.',
    problemes: [
      { titre: 'Filtre à particules et AdBlue', gravite: 'moyenne', km_apparition: 150000, description: 'Vérifie les voyants et l\'historique d\'entretien.' }
    ]
  },
  {
    marque: 'Citroën', modele: 'C3 III', motorisation: '1.2 PureTech 82', carburant: 'essence',
    annee_debut: 2016, annee_fin: 2024, km_bonne_idee: 80000, km_ok: 140000,
    description: 'Citadine essence trois cylindres.',
    problemes: [
      { titre: 'Courroie de distribution qui se dégrade', gravite: 'haute', km_apparition: 60000, description: 'Même moteur que la Peugeot 208 1.2 PureTech. Exige la preuve du remplacement.' }
    ]
  },
  {
    marque: 'Toyota', modele: 'Yaris III', motorisation: '1.5 Hybride 100', carburant: 'hybride',
    annee_debut: 2012, annee_fin: 2020, km_bonne_idee: 150000, km_ok: 250000,
    description: 'Citadine hybride non rechargeable.',
    problemes: [
      { titre: 'Batterie 12 V qui se décharge', gravite: 'faible', km_apparition: null, description: 'Après une longue immobilisation, la petite batterie peut empêcher le démarrage.' }
    ]
  }
];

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

/** Insère les données d'exemple uniquement dans les tables vides. */
function seedIfEmpty(db) {
  const nbVehicules = db.prepare('SELECT COUNT(*) AS n FROM vehicules').get().n;
  if (nbVehicules === 0) {
    const insVehicule = db.prepare(`
      INSERT INTO vehicules (marque, modele, motorisation, carburant, annee_debut, annee_fin, km_bonne_idee, km_ok, description)
      VALUES (@marque, @modele, @motorisation, @carburant, @annee_debut, @annee_fin, @km_bonne_idee, @km_ok, @description)
    `);
    const insProbleme = db.prepare(`
      INSERT INTO problemes (vehicule_id, titre, description, gravite, km_apparition)
      VALUES (@vehicule_id, @titre, @description, @gravite, @km_apparition)
    `);
    transaction(db, () => {
      for (const { problemes, ...v } of VEHICULES) {
        const { lastInsertRowid } = insVehicule.run(v);
        for (const p of problemes) insProbleme.run({ ...p, vehicule_id: lastInsertRowid });
      }
    });
  }

  const nbPoints = db.prepare('SELECT COUNT(*) AS n FROM checklist_points').get().n;
  if (nbPoints === 0) {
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
}

module.exports = { seedIfEmpty };
