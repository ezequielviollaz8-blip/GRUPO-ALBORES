// Corre todas las pruebas, una detrás de otra. Uso (desde la carpeta tests):  node correr.js
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const pruebas = fs.readdirSync(__dirname).filter(f => /^\d\d-.*\.js$/.test(f)).sort();
let mal = [];
for (const p of pruebas) {
  const r = spawnSync(process.execPath, [path.join(__dirname, p)], { stdio: 'inherit', timeout: 300000 });
  if (r.status !== 0) mal.push(p);
  console.log('');
}
console.log(mal.length ? '✘ Fallaron: ' + mal.join(', ') : '✔ Pasaron las ' + pruebas.length + ' pruebas');
process.exit(mal.length ? 1 : 0);
