// Herramientas compartidas por las pruebas: servidor local, Chrome simulando un celular, chequeos.
const http = require('http'), fs = require('fs'), path = require('path');
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(path.join(__dirname, '..'));          // la carpeta de la app
const DATOS = path.join(__dirname, 'datos-prueba.json');         // canciones inventadas
const SHOTS = path.join(__dirname, 'shots');                     // capturas (no se suben)
fs.mkdirSync(SHOTS, { recursive: true });
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };

const sleep = ms => new Promise(r => setTimeout(r, ms));

// cambios: { '/sw.js': texto => texto } permite simular que se publicó otra versión
function servidor() {
  const cambios = {};
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
      fs.readFile(path.join(ROOT, p), (e, d) => {
        if (e) { r.writeHead(404); return r.end(); }
        r.writeHead(200, { 'Content-Type': TIPOS[path.extname(p)] || 'application/octet-stream' }); r.end(cambios[p] ? cambios[p](d.toString('utf8')) : d);
      });
    }).listen(0, () => res({ url: 'http://localhost:' + s.address().port + '/', cambios, cerrar: () => s.close() }));
  });
}

let fallas = 0;
function ok(nombre, cond, detalle) {
  console.log((cond ? '  ✔ ' : '  ✘ ') + nombre + (detalle !== undefined ? '  (' + (typeof detalle === 'string' ? detalle : JSON.stringify(detalle)) + ')' : ''));
  if (!cond) fallas++;
}

async function iniciar() {
  const srv = await servidor();
  const b = await puppeteer.launch({
    executablePath: CHROME, headless: 'new',
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required']
  });
  return { srv, b };
}

// Cada "celular" es un contexto separado: no comparte datos con los otros
async function celular(b, url, { ancho = 412, alto = 915, antes } = {}) {
  const ctx = await b.createBrowserContext(); const pg = await ctx.newPage();
  pg.errores = []; pg.on('pageerror', e => pg.errores.push(e.message));
  await pg.setViewport({ width: ancho, height: alto, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  if (antes) await antes(pg);
  await pg.goto(url, { waitUntil: 'networkidle0' });
  return pg;
}

const click = async (pg, sel) => { await pg.$eval(sel, e => e.click()); await sleep(250); };
const texto = (pg, sel) => pg.$eval(sel, e => e.innerText.replace(/\s+/g, ' ').trim());

// espera a que algo pase en la pantalla (en vez de contar segundos); devuelve si pasó
const hasta = (pg, fn, ...a) => pg.waitForFunction(fn, { timeout: 20000 }, ...a).then(() => true, () => false);

async function cargarDatos(pg) {
  await click(pg, '.nav [data-v="settings"]'); await click(pg, '[data-a="backup"]');
  await (await pg.$('#bk-file')).uploadFile(DATOS); await sleep(600);
  await click(pg, '#bk-go'); await sleep(400);
}

async function abrirCancion(pg, id) {
  for (let i = 0; i < 5 && !(await pg.$('.nav')); i++) await click(pg, '[data-a="back"]');
  await click(pg, '.nav [data-v="songs"]');
  await click(pg, `#res [data-a="open"][data-id="${id}"]`);
}

// arrastra la fila 'de' hasta el lugar 'a' tomándola del ⠿
async function arrastrar(pg, de, a, lista = '.sortl') {
  await pg.evaluate(s => { const l = document.querySelector(s); if (l) l.scrollIntoView({ block: 'center' }); }, lista); await sleep(150);
  const filas = await pg.$$(lista + ' > .item'); const g = await (await filas[de].$('.grip')).boundingBox();
  const d = await filas[a].boundingBox(), y = d.y + d.height / 2 + (a > de ? 8 : -8);
  await pg.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await pg.mouse.down();
  await pg.mouse.move(g.x + g.width / 2, y, { steps: 10 }); await pg.mouse.up(); await sleep(300);
}

async function terminar(b, srv, pags) {
  for (const pg of pags) ok('sin errores de la app en ' + (pg.nombre || 'el celular'), !pg.errores.length, pg.errores.join(' | ') || undefined);
  await b.close(); srv.cerrar();
  console.log(fallas ? '\n✘ ' + fallas + ' chequeo(s) fallaron' : '\n✔ Todo bien');
  process.exit(fallas ? 1 : 0);
}

module.exports = { ROOT, DATOS, SHOTS, sleep, ok, iniciar, celular, click, texto, hasta, cargarDatos, abrirCancion, arrastrar, terminar, path };
