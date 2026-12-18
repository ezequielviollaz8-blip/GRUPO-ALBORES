// Nube del grupo y grabaciones: dos celulares contra un Firebase simulado con las mismas reglas de seguridad.
const fs = require('fs');
const { SHOTS, sleep, ok, iniciar, celular, click, texto, hasta, cargarDatos, abrirCancion, terminar, path } = require('./comun');
const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8');
const DUENO = 'dueno@albores.test';

// ---- "servidor" simulado: guarda documentos y aplica las reglas ----
const DB = new Map(); let ultimo = 0; const SUBS = []; const stats = { bajados: 0 };
const integrante = u => !!u && (u.email === DUENO || DB.has('members/' + u.email));
const padre = p => p.split('/').slice(0, -1).join('/');
const puede = (u, p) => { const s = p.split('/'); if (s[0] === 'members') return integrante(u); if (s[0] === 'users') return integrante(u) && s[1] === u.uid; return ['songs', 'events', 'contacts', 'audio'].includes(s[0]) && integrante(u); };
async function atender(page, op, a) {
  const u = a.user; if (!u) return { err: 'permission-denied' };
  if (op === 'get') { if (a.path !== 'members/' + u.email && !puede(u, a.path)) return { err: 'permission-denied' }; return { res: DB.get(a.path) || null }; }
  if (op === 'list') { if (!puede(u, a.path + '/x')) return { err: 'permission-denied' }; return { res: [...DB].filter(([k, v]) => padre(k) === a.path && (!a.w || a.w.op !== '==' || v[a.w.f] === a.w.v)).map(([k, v]) => [k.split('/').pop(), v]) }; }
  if (op === 'del') { if (!puede(u, a.path)) return { err: 'permission-denied' }; DB.delete(a.path); return { res: true }; }
  if (op === 'set') {
    for (const [p] of a.writes) if (!puede(u, p)) return { err: 'permission-denied' };
    const avisar = [];
    for (const [p, d] of a.writes) { ultimo = Math.max(Date.now(), ultimo + 1); for (const k in d) if (d[k] && d[k].__server) d[k] = { __ts: ultimo }; DB.set(p, d); avisar.push(p); }
    setTimeout(() => avisar.forEach(p => SUBS.filter(s => s.path === padre(p)).forEach(s => s.page.evaluate((id, ch) => window.__fbDeliver(id, ch), s.id, [{ type: 'modified', id: p.split('/').pop(), data: DB.get(p) }]).catch(() => {}))), 30);
    return { res: true };
  }
  if (op === 'sub') {
    if (!puede(u, a.path + '/x')) return { err: 'permission-denied' };
    SUBS.push({ page, id: a.id, path: a.path });
    const docs = [...DB].filter(([k, v]) => padre(k) === a.path && v.ts && v.ts.__ts > a.min).map(([k, v]) => ({ type: 'added', id: k.split('/').pop(), data: v }));
    stats.bajados += docs.length;
    setTimeout(() => page.evaluate((id, ch) => window.__fbDeliver(id, ch), a.id, docs).catch(() => {}), 30);
    return { res: true };
  }
  if (op === 'unsub') { const i = SUBS.findIndex(s => s.page === page && s.id === a.id); if (i >= 0) SUBS.splice(i, 1); return { res: true }; }
}
const cuantos = p => [...DB.keys()].filter(k => padre(k) === p).length;

(async () => {
  console.log('02 · Nube del grupo y grabaciones');
  const { srv, b } = await iniciar();
  const tel = async (nombre, user) => {
    const pg = await celular(b, srv.url, { antes: async pg => { await pg.exposeFunction('__srv', async (op, a) => JSON.stringify(await atender(pg, op, JSON.parse(a)))); await pg.evaluateOnNewDocument(FAKE + ';window.__fbNextUser=' + JSON.stringify(user)); } });
    pg.nombre = nombre; return pg;
  };
  const A = await tel('celular A', { uid: 'uA', email: DUENO, displayName: 'Dueño' });
  const B = await tel('celular B', { uid: 'uB', email: 'b@albores.test', displayName: 'Bombo' });
  const S = (pg, f, x) => pg.evaluate(f, x);

  // A entra y sube todo
  await cargarDatos(A);
  await click(A, '[data-a="cl-in"]'); await sleep(2500);
  ok('A queda sincronizado', (await texto(A, '.card')).includes('Sincronizado'));
  ok('se subieron las canciones y eventos', cuantos('songs') === 10 && cuantos('events') === 2, cuantos('songs') + ' / ' + cuantos('events'));
  await click(A, '.nav [data-v="home"]');
  ok('el Inicio muestra "Nube conectada"', (await texto(A, '#cpill')).includes('Nube conectada'));
  await click(A, '.nav [data-v="settings"]');

  // B no habilitado → A lo suma → B baja todo
  await click(B, '.nav [data-v="settings"]'); await click(B, '[data-a="cl-in"]'); await sleep(800);
  ok('B sin habilitar no entra', (await texto(B, '.card')).includes('todavía no está habilitada'));
  await click(A, '[data-a="cl-members"]'); await sleep(300); await A.type('#mb-e', 'b@albores.test'); await click(A, '#mb-add'); await sleep(400);
  ok('A suma a B como integrante', (await texto(A, '#mb-l')).includes('b@albores.test'));
  await click(A, '.ov [data-close]');
  await click(B, '[data-a="cl-retry"]'); await sleep(2500);
  ok('B recibe todas las canciones', (await S(B, () => Object.values(window.__S().songs).filter(s => !s.deleted).length)) === 10);

  // A corrige una letra → le llega a B
  await abrirCancion(A, 's01'); await click(A, '[data-a="edit-song"]');
  await A.$eval('#d-text', t => { t.value = 'LETRA CORREGIDA\n' + t.value; t.dispatchEvent(new Event('input', { bubbles: true })); });
  await click(A, '[data-a="save-song"]'); await sleep(2500);
  ok('B ve la corrección de A', (await S(B, () => window.__S().songs.s01.text.split('\n')[0])) === 'LETRA CORREGIDA');

  // ensayo del grupo vs mío
  await abrirCancion(B, 's01');
  const dibujar = async () => { await click(B, '[data-a="tool"][data-v="pen"]'); const bx = await (await B.$('#wrap .dw')).boundingBox(); await B.mouse.move(bx.x + 20, bx.y + 20); await B.mouse.down(); await B.mouse.move(bx.x + 150, bx.y + 30, { steps: 5 }); await B.mouse.up(); await sleep(200); };
  await click(B, '[data-a="ver"][data-v="grp"]'); await dibujar();
  await B.$eval('#r-notes', t => { t.value = 'Corte en el 2° estribillo'; t.dispatchEvent(new Event('input', { bubbles: true })); });
  await click(B, '[data-a="ver"][data-v="mine"]'); await dibujar();
  await sleep(2500);
  ok('A ve el ensayo del grupo', await S(A, () => { const s = window.__S().songs.s01; return s.grp.draw.length === 1 && s.grp.notes === 'Corte en el 2° estribillo'; }));
  ok('A no ve el ensayo personal de B', await S(A, () => window.__S().songs.s01.reh.draw.length === 0));
  ok('la canción compartida no lleva lo personal', !('reh' in DB.get('songs/s01')) && !('fav' in DB.get('songs/s01')));

  // favoritas personales, evento nuevo
  await click(A, '[data-a="back"]'); await click(A, '#res [data-a="fav"][data-id="s01"]'); await sleep(2500);
  ok('la favorita de A no se le marca a B', (await S(A, () => window.__S().songs.s01.fav)) && !(await S(B, () => window.__S().songs.s01.fav)));
  await click(B, '[data-a="back"]'); await click(B, '.nav [data-v="events"]'); await click(B, '[data-a="new-ev"]');
  await B.type('#e-name', 'Ensayo general'); await sleep(2500);
  ok('A recibe el evento que creó B', await S(A, () => Object.values(window.__S().events).some(e => e.name === 'Ensayo general')));

  // grabaciones
  await abrirCancion(B, 's01'); await click(B, '[data-a="ver"][data-v="grp"]');
  await click(B, '.recs [data-a="rec"]');
  ok('graba y muestra el reloj', await B.waitForFunction(() => /0:0[2-9]/.test((document.querySelector('#rt') || {}).textContent), { timeout: 15000 }).then(() => true, () => false));
  await B.$eval('.ov', o => o.click()); await sleep(200);
  ok('un toque afuera no corta la grabación', !!(await B.$('#rt')));
  await click(B, '#rs'); await hasta(B, () => document.querySelector('.recs [data-rid]'));
  ok('la grabación aparece en la lista', (await texto(B, '.recs')).includes('Grabación 1'));
  await click(B, '.recs [data-a="rec-play"]'); await sleep(800);
  ok('B la escucha', await B.$eval('#player audio', a => !a.paused).catch(() => false));
  await sleep(2500);
  ok('el audio se subió a la nube', [...DB.keys()].some(k => k.startsWith('audio/')));
  await abrirCancion(A, 's01'); await click(A, '[data-a="ver"][data-v="grp"]');
  await hasta(A, () => document.querySelector('.recs [data-a="rec-play"]')); await click(A, '.recs [data-a="rec-play"]'); await hasta(A, () => (document.querySelector('#player audio') || {}).duration > 1);
  ok('A la baja y la escucha', await A.$eval('#player audio', a => a.duration > 1).catch(() => false));
  await click(A, '#player button');
  await click(B, '.recs [data-a="rec-name"]'); await B.$eval('#rn', i => { i.value = 'Arreglo intro guitarra'; }); await click(B, '#rok'); await sleep(2500);
  ok('A ve el nombre nuevo', (await S(A, () => window.__S().songs.s01.grp.rec[0].name)) === 'Arreglo intro guitarra');
  await click(B, '.recs [data-a="rec-del"]'); await click(B, '[data-x="yes"]'); await sleep(2500);
  ok('borrada para todos y fuera de la nube', (await S(A, () => window.__S().songs.s01.grp.rec.length)) === 0 && ![...DB.keys()].some(k => k.startsWith('audio/')));

  // reabrir: no vuelve a bajar todo
  const antes = stats.bajados; await B.reload({ waitUntil: 'networkidle0' }); await sleep(2000);
  ok('al reabrir no baja todo de nuevo', stats.bajados - antes === 0, (stats.bajados - antes) + ' documentos');
  await click(B, '.nav [data-v="settings"]');
  ok('al reabrir sigue conectado', (await texto(B, '.card')).includes('Sincronizado'));
  await B.screenshot({ path: path.join(SHOTS, '02-ajustes-nube.png') });
  ok('no quedan cambios sin subir', (await S(A, () => window.__S())).meta && (await S(A, () => Object.values(window.__S().meta.pend).reduce((n, o) => n + Object.keys(o).length, 0))) === 0);

  // se corta la señal con la app abierta y vuelve
  const espera = (pg, t) => pg.waitForFunction(t => document.querySelector('.card').innerText.includes(t), { timeout: 8000 }, t).then(() => true, () => false);
  await B.setOfflineMode(true);
  ok('sin señal lo avisa', await espera(B, 'Sin señal'));
  await B.setOfflineMode(false);
  ok('al volver la señal se reconecta solo', await espera(B, 'Sincronizado'));
  await abrirCancion(A, 's02'); await click(A, '[data-a="ver"][data-v="grp"]');
  await A.$eval('#r-notes', t => { t.value = 'Después del corte'; t.dispatchEvent(new Event('input', { bubbles: true })); });
  ok('después del corte siguen llegando los cambios', await B.waitForFunction(() => window.__S().songs.s02.grp.notes === 'Después del corte', { timeout: 10000 }).then(() => true, () => false));
  ok('el corte queda anotado en Ajustes', (await B.$eval('.card details', d => d.textContent)).includes('Sin señal'));
  // el celular pierde la cuenta de Google
  await B.evaluate(() => localStorage.setItem('__fbUser', 'null')); await B.reload({ waitUntil: 'networkidle0' }); await sleep(500);
  await click(B, '.nav [data-v="settings"]');
  ok('si se pierde la cuenta, explica por qué y ofrece entrar', (await texto(B, '.card')).includes('perdió la cuenta') && !!(await B.$('[data-a="cl-in"]')));

  await terminar(b, srv, [A, B]);
})().catch(e => { console.error(e); process.exit(1); });
