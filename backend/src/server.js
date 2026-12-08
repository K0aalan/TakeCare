const path = require('node:path');

// Vérifie que les dépendances sont installées avant de démarrer,
// pour afficher un message clair plutôt qu'une longue erreur technique.
try {
  require.resolve('express');
} catch {
  console.error('\nTake Care ne peut pas démarrer : les dépendances ne sont pas installées.');
  console.error('Lance « npm install » dans le dossier du projet, puis « npm start ».\n');
  process.exit(1);
}

// Charge le fichier .env s'il existe (fonction intégrée à Node.js).
try {
  process.loadEnvFile(path.join(__dirname, '..', '.env'));
} catch {
  // Pas de .env : on garde les valeurs par défaut.
}

const { openDatabase } = require('./db');
const { seedIfEmpty } = require('./seed');
const { createApp } = require('./app');
const { nettoyerSessions } = require('./auth');

const PORT = Number(process.env.PORT) || 3000;
const DB_PATH = path.resolve(__dirname, '..', process.env.DB_PATH || './data/takecare.db');

const db = openDatabase(DB_PATH);
const importDonnees = seedIfEmpty(db);
if (importDonnees.importe) {
  console.log(`Données véhicules importées : ${importDonnees.ajoutes} ajoutés, ${importDonnees.misAJour} mis à jour.`);
}
nettoyerSessions(db);
const app = createApp(db);

const server = app.listen(PORT, () => {
  console.log(`Take Care est lancé sur http://localhost:${PORT}`);
  console.log(`Base de données : ${DB_PATH}`);
});

// Arrêt propre : on ferme la base pour que tout soit bien écrit sur le disque.
function arreter() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}
process.on('SIGINT', arreter);
process.on('SIGTERM', arreter);
