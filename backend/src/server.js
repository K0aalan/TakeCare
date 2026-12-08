const path = require('node:path');

// Charge le fichier .env s'il existe (fonction intégrée à Node.js 20.12+).
try {
  process.loadEnvFile(path.join(__dirname, '..', '.env'));
} catch {
  // Pas de .env : on garde les valeurs par défaut.
}

const { openDatabase } = require('./db');
const { seedIfEmpty } = require('./seed');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 3000;
const DB_PATH = path.resolve(__dirname, '..', process.env.DB_PATH || './data/takecare.db');

const db = openDatabase(DB_PATH);
seedIfEmpty(db);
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
