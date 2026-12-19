// Las marcas siguen a su renglón: tamaño de letra, acordes, alineación, pantalla completa, collage y marcas viejas.
const { SHOTS, ok, sleep, iniciar, celular, click, cargarDatos, abrirCancion, terminar, path } = require('./comun');
const R1 = 'se enciende el patio en la peña', R2 = 'una vidala perdida', R0 = 'Cuando la tarde se apaga';

// rectángulo del renglón que contiene t, en la pantalla (si se repite, el primero; en un collage, el de la última canción)
const renglon = (pg, t, raiz = '#wrap') => pg.evaluate((t, raiz) => {
  const w = document.createTreeWalker(document.querySelector(raiz + ' .dw'), NodeFilter.SHOW_TEXT); let n; const trozos = []; let todo = '';
  while ((n = w.nextNode())) { if (n.parentElement.closest('.ca,svg')) continue; trozos.push([n, todo.length]); todo += n.textContent; }
  const i = document.querySelector(raiz + ' .combo') ? todo.lastIndexOf(t) : todo.indexOf(t); if (i < 0) return null;
  // trozo por trozo, para no contar el acorde de arriba como parte del renglón
  const c = trozos.flatMap(([nodo, ini]) => {
    const a = Math.max(0, i - ini), b = Math.min(nodo.length, i + t.length - ini); if (a >= b) return [];
    const r = document.createRange(); r.setStart(nodo, a); r.setEnd(nodo, b); return [...r.getClientRects()];
  }).filter(q => q.width > 0 && q.height > 0);
  return { x: Math.min(...c.map(q => q.left)), y: Math.min(...c.map(q => q.top)), x2: Math.max(...c.map(q => q.right)), y2: Math.max(...c.map(q => q.bottom)) };
}, t, raiz);
const marcas = (pg, raiz = '#wrap') => pg.$$eval(raiz + ' .dov > g > *', a => a.map(e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, x2: r.right, y2: r.bottom }; }));
const letra = (pg, raiz = '#wrap') => pg.$eval(raiz + ' .dw', e => parseFloat(getComputedStyle(e).fontSize));
const r2 = v => +v.toFixed(2);

async function marcar(pg, t) {
  await click(pg, '[data-a="tool"][data-v="fill"]'); const r = await renglon(pg, t);
  await pg.mouse.move(r.x - 4, r.y + 1); await pg.mouse.down(); await pg.mouse.move(r.x2 + 4, r.y2 - 1, { steps: 3 }); await pg.mouse.up(); await sleep(40);
  await click(pg, '[data-a="tool"][data-v="move"]');
}
// el cuadro n tiene que cubrir el renglón t sin llegar a los vecinos (distancias en "em")
async function sigue(pg, nombre, n, t, raiz) {
  const r = await renglon(pg, t, raiz), m = (await marcas(pg, raiz))[n], f = await letra(pg, raiz);
  if (!r || !m) return ok(nombre, false, 'falta el renglón o la marca');
  const dy = ((m.y + m.y2) - (r.y + r.y2)) / 2 / f, izq = (r.x - m.x) / f, der = (m.x2 - r.x2) / f;
  ok(nombre, Math.abs(dy) < 0.12 && m.y <= r.y + 0.2 * f && m.y2 >= r.y2 - 0.2 * f && izq > -0.1 && izq < 0.6 && der > -0.1 && der < 0.6, { dy: r2(dy), izq: r2(izq), der: r2(der) });
}
const tocarSilaba = async (pg, t) => { const r = await renglon(pg, t); await pg.mouse.click(r.x + 12, (r.y + r.y2) / 2); await sleep(150); };

// cambia lo guardado en el aparato (corre dentro de la página, donde está la base de datos)
const guardado = (pg, fn) => pg.evaluate(src => new Promise((res, rej) => {
  const q = indexedDB.open('letras', 2); q.onerror = () => rej(q.error);
  q.onsuccess = () => {
    const tx = q.result.transaction('kv', 'readwrite'), o = tx.objectStore('kv'), g = o.get('state');
    g.onsuccess = () => { const S = g.result; new Function('S', '(' + src + ')(S)')(S); o.put(S, 'state'); };
    tx.oncomplete = () => { q.result.close(); res(); };
  };
}), fn.toString());
const reabrir = async (pg, id) => { await pg.reload({ waitUntil: 'networkidle0' }); await abrirCancion(pg, id); await click(pg, '[data-a="ver"][data-v="mine"]'); };

(async () => {
  console.log('07 · Marcas enganchadas al renglón');
  const { srv, b } = await iniciar(); const pags = [];
  for (const [nombre, ancho, alto] of [['celular', 412, 915], ['computadora', 1280, 900]]) {
    const pg = await celular(b, srv.url, { ancho, alto }); pg.nombre = nombre; pags.push(pg);
    if (nombre === 'computadora') await pg.setViewport({ width: ancho, height: alto });
    const los2 = async (q, raiz) => { await sigue(pg, `${nombre}: ${q} (arriba)`, 0, R1, raiz); await sigue(pg, `${nombre}: ${q} (abajo)`, 1, R2, raiz); };
    const tam = async (v, n) => { for (let i = 0; i < n; i++) await click(pg, `[data-a="fs"][data-v="${v}"]`); };
    await cargarDatos(pg); await abrirCancion(pg, 's02'); await click(pg, '[data-a="align"]'); await click(pg, '[data-a="ver"][data-v="mine"]');
    await marcar(pg, R1); await marcar(pg, R2);
    // etiqueta al principio del segundo renglón
    await click(pg, '[data-a="tool"][data-v="tag"]'); let r = await renglon(pg, R2);
    await pg.mouse.click(r.x + 6, (r.y + r.y2) / 2); await click(pg, '[data-a="tool"][data-v="move"]');
    const etiqueta = async q => {
      const a = await renglon(pg, R2), m = (await marcas(pg))[2], f = await letra(pg), alto = (m.y2 - m.y) / f;
      ok(`${nombre}: la etiqueta ${q}`, Math.abs((m.y + m.y2 - a.y - a.y2) / 2 / f) < 0.15 && Math.abs((m.x - a.x) / f) < 0.6 && Math.abs(alto - 1.1) < 0.2, { alto: r2(alto), dx: r2((m.x - a.x) / f), dy: r2((m.y + m.y2 - a.y - a.y2) / 2 / f) });
    };
    await los2('recién marcado'); await etiqueta('queda en su renglón');

    await tam(-2, 5); await los2('letra chica'); await etiqueta('se achica con la letra');
    await tam(2, 10); await los2('letra grande'); await etiqueta('se agranda con la letra');
    await tam(-2, 6);

    await click(pg, '[data-a="tool"][data-v="chord"]'); await los2('con 🎸 abierto'); await etiqueta('sigue con 🎸 abierto');
    await tam(-2, 1); await los2('con 🎸 abierto y letra más chica');
    await pg.screenshot({ path: path.join(SHOTS, `07-acordes-${nombre}.png`) });
    await click(pg, '[data-a="ch-pick"]'); await tocarSilaba(pg, R0); await tocarSilaba(pg, R2);
    ok(nombre + ': quedaron puestos 2 acordes', (await pg.$$('#wrap .ca')).length === 2, await pg.$$eval('#wrap .ca', a => a.map(e => +e.closest('.ln').dataset.l)));
    await click(pg, '[data-a="ch-done"]'); await los2('con acordes puestos'); await etiqueta('sigue con acordes');
    await pg.screenshot({ path: path.join(SHOTS, `07-con-acordes-${nombre}.png`) });

    await click(pg, '[data-a="align"]'); await los2('pasada a la izquierda'); await etiqueta('acompaña a la izquierda');
    // borrar y volver a marcar con acordes y a la izquierda: se toca donde se ve
    await click(pg, '[data-a="tool"][data-v="erase"]'); r = await renglon(pg, R1);
    await pg.mouse.click(r.x2 - 4, (r.y + r.y2) / 2); await sleep(60);
    ok(nombre + ': la goma borra donde se ve la marca', (await marcas(pg)).length === 2);
    await click(pg, '[data-a="undo"]'); await click(pg, '[data-a="undo"]');
    ok(nombre + ': deshacer sigue andando', (await marcas(pg)).length === 0);
    await marcar(pg, R1); await marcar(pg, R2); await los2('marcado con acordes puestos');
    await click(pg, '[data-a="align"]'); await los2('de vuelta al centro');

    await click(pg, '[data-a="stage"]'); await sleep(300); await los2('en pantalla completa', '#st');
    await pg.screenshot({ path: path.join(SHOTS, `07-escenario-${nombre}.png`) });
    await click(pg, '.stx'); await sleep(300);
    await click(pg, '[data-a="tool"][data-v="chord"]'); await click(pg, '[data-a="ch-del"]');
    await tocarSilaba(pg, R0); await tocarSilaba(pg, R2); await click(pg, '[data-a="ch-done"]');
    ok(nombre + ': se sacaron los acordes', (await pg.$$('#wrap .ca')).length === 0); await los2('sin acordes otra vez');

    await sleep(500); await reabrir(pg, 's02'); await los2('al cerrar y volver a abrir');
  }

  // ---- marcas de una versión anterior (sin "m"), hechas con un acorde puesto ----
  const pg = pags[0];
  await guardado(pg, S => {
    const s = S.songs.s02; s.ch = [{ l: 1, c: 0, r: 0, q: '' }]; s.align = 'left';
    s.reh.draw = [[2, 13.6], [8, 8.4]].map(([i, w]) => ({ k: 'rect', f: 1, c: '#4fd36b', p: [-0.2, 1.45 * i + 1.15, w, 1.45 * i + 2.4] }));
  });
  await reabrir(pg, 's02');
  const dys = async () => {
    const f = await letra(pg), m = await marcas(pg), o = [];
    for (const [i, t] of [[0, R1], [1, R2]]) { const a = await renglon(pg, t); o.push(r2((m[i].y + m[i].y2 - a.y - a.y2) / 2 / f)); }
    return o;
  };
  let d = await dys(); ok('las marcas viejas se ven donde estaban', d.every(v => Math.abs(v) < 0.12), d);
  await click(pg, '[data-a="tool"][data-v="chord"]'); d = await dys();
  ok('y con 🎸 abierto también siguen al renglón', d.every(v => Math.abs(v) < 0.12), d);
  await click(pg, '[data-a="ch-done"]');

  // ---- collage: un acorde en una de las canciones no corre las marcas ----
  await sleep(500);
  await guardado(pg, S => {
    S.songs.s02.ch = [];
    S.songs.cx = { type: 'song', id: 'cx', title: 'Collage de prueba', text: '', combo: ['s01', 's02'], align: 'left', upd: 1, mupd: 1 };
  });
  await reabrir(pg, 'cx'); await marcar(pg, R2); await sigue(pg, 'collage: marcado', 0, R2);
  await sleep(500);
  await guardado(pg, S => { ['s01', 's02'].forEach(i => { S.songs[i].ch = [{ l: 1, c: 0, r: 0, q: '' }, { l: 2, c: 0, r: 7, q: '' }]; }); });
  await reabrir(pg, 'cx'); await sigue(pg, 'collage: con acordes nuevos', 0, R2);
  await click(pg, '[data-a="align"]'); await sigue(pg, 'collage: centrado', 0, R2);
  await terminar(b, srv, pags);
})().catch(e => { console.error(e); process.exit(1); });
