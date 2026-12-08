// Donne (ou retire) le rôle administrateur à un compte existant.
// Usage, depuis la racine du projet :
//   npm run admin -- email@exemple.fr           -> devient administrateur
//   npm run admin -- email@exemple.fr --retirer -> redevient utilisateur
const path = require('node:path');

try {
  process.loadEnvFile(path.join(__dirname, '..', '.env'));
} catch {
  // Pas de .env : valeurs par défaut.
}

const { openDatabase } = require('../src/db');

const email = (process.argv[2] || '').trim().toLowerCase();
const retirer = process.argv.includes('--retirer');
if (!email || email.startsWith('--')) {
  console.error('Usage : npm run admin -- email@exemple.fr [--retirer]');
  process.exit(1);
}

const db = openDatabase(path.resolve(__dirname, '..', process.env.DB_PATH || './data/takecare.db'));
const { changes } = db.prepare('UPDATE utilisateurs SET role = ? WHERE email = ?')
  .run(retirer ? 'utilisateur' : 'admin', email);
db.close();

if (!changes) {
  console.error(`Aucun compte avec l'e-mail ${email}. Crée-le d'abord depuis la page Connexion.`);
  process.exit(1);
}
console.log(retirer ? `${email} n'est plus administrateur.` : `${email} est maintenant administrateur.`);
