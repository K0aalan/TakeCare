// Installe les dépendances du dossier backend. Lancé automatiquement par
// « npm install » à la racine du projet (script postinstall).
//
// On n'utilise pas « npm install --prefix backend » : sous Windows, cette commande
// peut relancer l'installation de la racine, qui relance celle-ci… en boucle.
// Ici, npm est lancé directement dans le dossier backend, et une variable
// d'environnement empêche toute relance.
const path = require('node:path');
const { spawnSync } = require('node:child_process');

if (process.env.TAKECARE_INSTALLATION_BACKEND === '1') process.exit(0);

const dossierBackend = path.join(__dirname, '..');
const env = { ...process.env, TAKECARE_INSTALLATION_BACKEND: '1' };
// Ne pas transmettre au npm du backend les réglages de l'installation de la racine.
for (const cle of Object.keys(env)) {
  if (/^npm_config_(prefix|global|location)$/i.test(cle)) delete env[cle];
}

// npm_execpath : chemin du npm qui a lancé ce script. On le réutilise avec Node,
// sans passer par le PATH ni par un shell.
const npmCli = process.env.npm_execpath;
const resultat = npmCli
  ? spawnSync(process.execPath, [npmCli, 'install'], { cwd: dossierBackend, env, stdio: 'inherit' })
  : spawnSync('npm', ['install'], { cwd: dossierBackend, env, stdio: 'inherit', shell: true });

if (resultat.error) {
  console.error('Installation du backend impossible :', resultat.error.message);
  process.exit(1);
}
process.exit(resultat.status ?? 1);
