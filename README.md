<p align="center">
  <img src="assets/logo.png" alt="Logo Take Care" width="340">
</p>

# Take Care

**Vérifie avant d'acheter.** Take Care accompagne les personnes qui achètent une voiture d'occasion (Leboncoin, La Centrale ou autre) au moment de la visite.

L'utilisateur choisit la marque, le modèle, la motorisation et le kilométrage de l'annonce. L'application lui donne :

- **un verdict** : *bonne idée*, *OK* ou *mauvaise idée*. Les seuils de kilométrage sont **propres à chaque modèle** : une motorisation endurante reste une bonne affaire plus longtemps qu'une autre ;
- **les problèmes connus** du modèle, classés par gravité ;
- **une check-list de visite** de plus de 110 points, en 12 catégories, adaptée au carburant. Les points *éliminatoires* y sont signalés et l'avancement est suivi.

**Avec un compte**, l'utilisateur enregistre chacune de ses visites : pour chaque point de la check-list, *OK* ou *Défaut*, plus le prix, le kilométrage, le lien de l'annonce et ses notes. Il peut ensuite **comparer 2 à 4 visites** côte à côte, par exemple deux Clio IV, pour choisir la bonne.

Une page **Gestion**, réservée aux **administrateurs**, permet d'ajouter, modifier et supprimer les véhicules et leurs problèmes connus (CRUD). Tout est enregistré dans une base SQLite.

### Les données

La base contient **144 véhicules** : 75 modèles parmi les plus courants en occasion en France, avec en général deux motorisations chacun. Elle recense **437 problèmes connus**.

- **Problèmes connus** : chacun cite sa source, une page web consultée en décembre 2026 (fiches-auto.fr, Caradisiac, L'argus…). Beaucoup viennent d'avis de propriétaires : ils sont indicatifs, pas statistiques.
- **Seuils de kilométrage** : c'est une **estimation Take Care**, justifiée pour chaque véhicule (« Pourquoi ces seuils ? »). Ils dépendent du moteur, pas de la marque.
- **Fiche technique** : puissance, boîte, distribution et années de production. Certaines valeurs n'étaient pas dans les sources consultées : elles sont à vérifier.

Take Care aide à préparer une visite. Il ne remplace pas l'avis d'un professionnel.

| Accueil | Fiche véhicule |
|---|---|
| ![Accueil](assets/capture-accueil.png) | ![Fiche véhicule](assets/capture-fiche.png) |

| Gestion (CRUD) | Check-list sur mobile |
|---|---|
| ![Gestion](assets/capture-gestion.png) | <img src="assets/capture-checklist-mobile.png" alt="Check-list sur mobile" width="300"> |

---

## 1. Installation et lancement

### Prérequis

- [Node.js](https://nodejs.org/) **version 22.13 ou plus** (vérifier avec `node -v`). npm est installé avec Node.js.
- Git.

Aucune base de données à installer : le projet utilise le module SQLite intégré à Node.js (`node:sqlite`), et la base est un simple fichier créé automatiquement. La seule dépendance installée par npm est Express.

### Lancer le projet

Toutes les commandes se tapent **à la racine du projet** (le dossier `TakeCare`).

```bash
# 1. Cloner le dépôt
git clone https://github.com/K0aalan/TakeCare.git
cd TakeCare

# 2. Installer les dépendances (installe aussi celles du dossier backend)
npm install

# 3. Démarrer le serveur
npm start
```

Ouvrir ensuite **http://localhost:3000** dans le navigateur.

> **L'étape `npm install` est obligatoire.** Sans elle, le serveur s'arrête avec le message « les dépendances ne sont pas installées ». Après chaque `git pull` qui modifie `package.json`, relancez `npm install`.

Configuration facultative : pour changer le port ou l'emplacement de la base, copier `backend/.env.example` en `backend/.env` et modifier les valeurs (`copy backend\.env.example backend\.env` sous Windows).

Au premier lancement, le fichier `backend/data/takecare.db` est créé et rempli avec les véhicules et la check-list.

**Mise à jour des données.** Les véhicules viennent du fichier `backend/src/donnees/vehicules.json`, qui porte un numéro de version. Au démarrage, si ce numéro est plus récent que celui de la base, les véhicules du fichier sont ajoutés ou mis à jour (même marque, modèle et motorisation). Les véhicules ajoutés à la main dans Gestion sont conservés. Une base créée avec une ancienne version reçoit les nouvelles colonnes automatiquement, sans perte de données.

### Créer un compte administrateur

1. Démarrer le site et créer un compte depuis **Connexion › Créer un compte**. Tout nouveau compte est un compte utilisateur.
2. Dans un second terminal, à la racine du projet :

```bash
npm run admin -- votre.email@exemple.fr
```

3. Se reconnecter : le menu **Gestion** apparaît. Pour retirer les droits : `npm run admin -- votre.email@exemple.fr --retirer`.

### Vérifier la persistance des données

1. Connecté en administrateur, ajouter un véhicule dans **Gestion** (ou enregistrer une visite avec un compte utilisateur).
2. Arrêter le serveur (`Ctrl + C`), puis le relancer avec `npm start`.
3. Le véhicule est toujours là : il est enregistré dans le fichier `backend/data/takecare.db`.

Pour repartir de zéro, arrêter le serveur et supprimer ce fichier : il sera recréé au prochain démarrage.

### Lancer les tests

```bash
npm test
```

Les tests vérifient le CRUD, la validation, le calcul du verdict, la check-list, la persistance après un redémarrage, les comptes (hachage des mots de passe, sessions, blocage après 5 échecs), les droits administrateur et la confidentialité des visites.

---

## 2. Architecture

```
TakeCare/
├── assets/              Logo (logo.png) et captures d'écran
├── backend/             Serveur Node.js + Express, API et base SQLite (Membre A)
│   ├── src/
│   │   ├── server.js    Démarrage : lit .env, ouvre la base, lance le serveur
│   │   ├── app.js       Application Express : routes /api + fichiers du frontend
│   │   ├── auth.js      Hachage des mots de passe, sessions, droits
│   │   ├── db.js        Ouverture du fichier SQLite et création des tables
│   │   ├── schema.sql   Structure de la base
│   │   ├── seed.js      Check-list et import versionné des véhicules
│   │   ├── donnees/     vehicules.json : 144 véhicules et leurs problèmes sourcés
│   │   ├── validation.js Contrôle des données reçues
│   │   ├── verdict.js   Calcul du verdict selon les seuils du véhicule
│   │   └── routes/      vehicules, problemes, checklist, auth, visites
│   ├── scripts/admin.js Donner ou retirer le rôle administrateur
│   ├── test/            Tests de l'API (node:test)
│   ├── data/            Fichier de base de données (ignoré par Git)
│   └── .env.example     Modèle de configuration, sans secret
├── frontend/            Interface web en HTML, CSS et JavaScript (Membre B)
│   ├── index.html       Recherche et verdict
│   ├── vehicule.html    Fiche d'un véhicule et problèmes connus
│   ├── checklist.html   Check-list de visite (OK / Défaut), enregistrable
│   ├── connexion.html   Connexion et création de compte
│   ├── mes-visites.html Visites enregistrées, choix pour comparer
│   ├── comparer.html    Comparaison de 2 à 4 visites
│   ├── gestion.html     Ajout, modification, suppression (admin)
│   ├── css/style.css    Styles, repris de la maquette
│   ├── js/              Un script par page + commun.js (appels à l'API)
│   └── fonts/           Polices Russo One et Archivo (licence SIL OFL)
├── package.json       Scripts pour tout installer et lancer depuis la racine
├── .gitignore
└── README.md
```

### Base de données

| Table | Rôle | Champs principaux |
|---|---|---|
| `vehicules` | Un modèle et une motorisation sur une période | `marque`, `modele`, `motorisation`, `carburant`, `annee_debut`, `annee_fin`, `km_bonne_idee`, `km_ok`, `description`, `puissance_ch`, `boite`, `distribution`, `points_forts`, `justification_seuils`, `sources` |
| `problemes` | Problèmes connus d'un véhicule | `vehicule_id` (clé étrangère), `titre`, `description`, `gravite` (haute, moyenne, faible), `km_apparition`, `annees_concernees`, `source` |
| `meta` | Informations internes | `cle`, `valeur` (par exemple la version des données importées) |
| `utilisateurs` | Comptes | `email` (unique), `nom`, `mot_de_passe_hash` (empreinte scrypt), `role` (utilisateur ou admin) |
| `sessions` | Connexions en cours | `utilisateur_id`, `jeton_hash` (empreinte SHA-256 du jeton), `expire_le` |
| `visites` | Visites enregistrées | `utilisateur_id`, `vehicule_id`, `titre`, `km`, `prix`, `annonce_url`, `lieu`, `notes`, `etats` (JSON : point → ok ou defaut) |
| `checklist_points` | Points de la check-list | `categorie`, `ordre`, `libelle`, `conseil`, `eliminatoire`, `concerne` (vide = tous, sinon un carburant) |

Supprimer un véhicule supprime ses problèmes connus (`ON DELETE CASCADE`). Les visites qui le concernent sont conservées : elles gardent le nom du véhicule.

**Règle du verdict**, avec les deux seuils du véhicule :

| Kilométrage | Verdict |
|---|---|
| inférieur à `km_bonne_idee` | Bonne idée |
| de `km_bonne_idee` à `km_ok` | OK |
| supérieur à `km_ok` | Mauvaise idée |

### Communication entre le frontend et le backend

Le serveur Express sert à la fois l'interface (dossier `frontend`) et l'API (adresses commençant par `/api`), sur le même port. Les pages appellent l'API avec `fetch` (fonction `api()` dans `frontend/js/commun.js`) et échangent du JSON.

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/api/vehicules` | Liste des véhicules (filtres `?marque=` et `?q=`) |
| GET | `/api/vehicules/marques` | Liste des marques |
| GET | `/api/vehicules/:id` | Un véhicule et ses problèmes connus |
| GET | `/api/vehicules/:id/verdict?km=120000` | Verdict pour un kilométrage |
| POST | `/api/vehicules` | Ajouter un véhicule |
| PUT | `/api/vehicules/:id` | Modifier un véhicule |
| DELETE | `/api/vehicules/:id` | Supprimer un véhicule |
| POST | `/api/vehicules/:id/problemes` | Ajouter un problème connu |
| GET, PUT, DELETE | `/api/problemes/:id` | Lire, modifier, supprimer un problème |
| GET | `/api/checklist?carburant=diesel` | Check-list (points communs et points du carburant) |
| GET | `/api/health` | Vérifier que le serveur répond |
| POST | `/api/auth/inscription` | Créer un compte (rôle utilisateur) et se connecter |
| POST | `/api/auth/connexion` | Se connecter |
| POST | `/api/auth/deconnexion` | Se déconnecter |
| GET | `/api/auth/moi` | Compte connecté (ou `null`) |
| GET, POST | `/api/visites` | Mes visites / enregistrer une visite *(connecté)* |
| GET, PUT, DELETE | `/api/visites/:id` | Lire, modifier (même partiellement), supprimer une de mes visites *(connecté)* |
| GET | `/api/visites/comparer?ids=1,2` | Comparer 2 à 4 de mes visites *(connecté)* |

Les routes POST, PUT et DELETE des véhicules et des problèmes sont **réservées aux administrateurs** (401 si non connecté, 403 si pas admin). La lecture reste ouverte à tous.

En cas d'erreur, l'API répond avec un code HTTP adapté (400, 401, 403, 404, 409, 429) et un message en français : `{ "erreur": "…" }`.

### Sécurité des comptes

- **Mots de passe** : ils ne sont ni stockés en clair ni chiffrés, car un chiffrement se déchiffre avec une clé. Ils sont **hachés avec scrypt** (module `node:crypto` intégré à Node.js), avec un sel aléatoire propre à chaque compte. scrypt est volontairement lent et gourmand en mémoire, ce qui rend les attaques par force brute coûteuses. Même avec la base de données, on ne peut pas retrouver un mot de passe. La vérification compare les empreintes à temps constant.
- **Sessions** : un jeton aléatoire de 256 bits est placé dans un cookie `HttpOnly`, inaccessible au JavaScript de la page, et `SameSite=Lax`. Il expire après 7 jours. La base ne garde que l'empreinte SHA-256 du jeton.
- **Force brute** : après 5 mauvais mots de passe, la connexion est bloquée 15 minutes pour ce compte et cette adresse IP. Le message d'erreur est le même, que l'e-mail existe ou non.
- **Requêtes d'autres sites (CSRF)** : en plus du cookie `SameSite`, toute requête qui modifie des données venant d'une autre origine est refusée.
- **Droits** : chaque utilisateur ne voit que ses propres visites. Seuls les administrateurs modifient les véhicules, et le serveur le vérifie à chaque requête, pas seulement l'interface.

Les cases cochées de la check-list sont gardées dans le navigateur (`localStorage`). C'est une préférence propre à chaque visiteur, pas une donnée métier.

---

## 3. Organisation sur GitHub

| Rôle | Branche | Dossiers | Missions |
|---|---|---|---|
| Membre A (Back et données) : *[prénom]* | `back` | `backend/`, `.gitignore`, `.env.example` | Base de données, API CRUD, tests |
| Membre B (Front, visuel et doc) : *[prénom]* | `front` | `frontend/`, `assets/`, `README.md` | Logo, maquette, interface, documentation |

- **`main`** contient la version officielle. Personne ne code directement dessus.
- Chacun travaille sur sa branche et fait des commits courts, avec des messages qui disent ce qui a été fait.
- Quand une fonctionnalité marche, on ouvre une **Pull Request** vers `main`. Le binôme la relit, puis la fusionne.
- Les **Issues** découpent le travail (base de données, API, interface, documentation). Chaque Pull Request ferme ses Issues avec « Closes #… ».
- Les deux branches ne touchent jamais les mêmes dossiers, ce qui évite les conflits.

---

## 4. Retour d'expérience sur l'utilisation de Claude

> À relire et compléter avec vos propres mots : vous devez pouvoir expliquer chaque fichier.

**Comment nous l'avons utilisé.** Claude nous a aidés à choisir le sujet, à créer le logo et une maquette (web puis mobile), puis à écrire l'API, l'interface et ce README. Nous lui avons toujours donné l'arborescence imposée (`/backend`, `/frontend`, `/assets`) et la liste des routes, pour que le frontend et le backend parlent le même langage.

**Deux exemples de prompts utiles**

1. « Dans la version finale, il faudrait que les trois verdicts s'adaptent selon le véhicule, car certains véhicules tiennent plus longtemps que d'autres. Essaie aussi de trouver le plus de points à mettre dans la check-list. »
   Résultat : deux seuils par véhicule dans la base (`km_bonne_idee`, `km_ok`) et une check-list de plus de 110 points.
2. « Adapte cette maquette pour une application mobile. »
   Résultat : une interface pensée pour le téléphone pendant la visite, avec le suivi de la check-list toujours visible en haut de l'écran.

**Erreurs de Claude que nous avons dû corriger**

- **Script de test incorrect** : Claude avait écrit `"test": "node --test test/"`. Avec Node.js 22, passer un dossier à `--test` le fait échouer. Corrigé en `"test": "node --test"`, qui trouve seul les fichiers `*.test.js`.
- **Dépendance difficile à installer** : Claude avait choisi `better-sqlite3`, en indiquant d'abord Node.js 20 minimum alors que cette version exige Node.js 22. Surtout, c'est un module natif : sur une machine sans outils de compilation, ou derrière un réseau filtré, `npm install` échoue. En testant une installation propre (`npm ci`), nous avons eu cette erreur. Nous l'avons remplacé par le module `node:sqlite` intégré à Node.js : plus rien à compiler.
- **Installation en boucle sous Windows** : pour tout installer depuis la racine, Claude avait écrit `"postinstall": "npm install --prefix backend"`. Sous Linux, cela fonctionnait. Sous Windows, cette commande relançait l'installation de la racine, qui la relançait à son tour, en boucle, jusqu'à l'erreur « 'npm' n'est pas reconnu ». Corrigé par un petit script (`backend/scripts/installer.js`) qui lance npm directement dans le dossier `backend`, avec une protection contre toute relance.
- **Informations à vérifier** : Claude peut présenter des seuils de kilométrage ou des pannes comme des faits. Nous les avons signalés comme *données d'exemple*, dans l'application et ici.

---

## Crédits

- Polices [Russo One](https://fonts.google.com/specimen/Russo+One) et [Archivo](https://fonts.google.com/specimen/Archivo), sous licence SIL Open Font License (voir `frontend/fonts/`).
- Logo et interface : projet Take Care.
