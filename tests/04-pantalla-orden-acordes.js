// Pantalla siempre prendida + Salir, ordenar arrastrando, cuadro resaltador y acordes (Do, Re, Mi…).
const { SHOTS, sleep, ok, iniciar, celular, click, texto, cargarDatos, abrirCancion, arrastrar, terminar, path } = require('./comun');
(async () => {
  console.log('04 · Pantalla, orden, resaltador y acordes');
  const { srv, b } = await iniciar();
  // wakeLock simulado: anota cuándo se pide y cuándo se suelta
  const pg = await celular(b, srv.url, {
    antes: p => p.evaluateOnNewDocument(() => {
      window.__wl = { pedidos: 0, activos: 0 };
      Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => {
        __wl.pedidos++; __wl.activos++; const h = {}; const ls = [];
        h.addEventListener = (n, f) => ls.push(f);
        h.release = async () => { __wl.activos--; ls.forEach(f => f()); };
        return h; } } });
    })
  });
  await sleep(400);
  const wl = () => pg.evaluate(() => ({ ...__wl }));
  ok('al abrir la app la pantalla queda prendida', (await wl()).activos === 1, await wl());
  await cargarDatos(pg);

  // ---- Salir ----
  await click(pg, '.nav [data-v="settings"]');
  ok('Ajustes tiene el botón Salir', !!(await pg.$('[data-a="quit"]')));
  await click(pg, '[data-a="quit"]'); await sleep(600);
  ok('al salir se suelta la pantalla', (await wl()).activos === 0, await wl());
  ok('si no se puede cerrar sola, muestra "en pausa"', (await texto(pg, '#pausa')).includes('en pausa'));
  await click(pg, '#volver');
  ok('al volver la pantalla queda prendida otra vez', (await wl()).activos === 1 && !(await pg.$('#pausa')), await wl());

  // ---- ordenar arrastrando ----
  await click(pg, '.nav [data-v="events"]'); await click(pg, '[data-a="open-ev"][data-id="e01"]');
  ok('el evento ya no tiene flechitas', !(await pg.$('[data-a="up"],[data-a="down"]')));
  ok('cada canción tiene su ⠿ para arrastrar', (await pg.$$('.sortl .grip')).length === 4);
  await arrastrar(pg, 0, 2);
  let orden = await pg.$$eval('.sortl .item [data-a="open"]', a => a.map(x => x.dataset.id).join(','));
  ok('arrastrar la 1ª al 3er lugar cambia el orden', orden === 's10,s04,s09,s01', orden);
  await arrastrar(pg, 3, 0);
  orden = await pg.$$eval('.sortl .item [data-a="open"]', a => a.map(x => x.dataset.id).join(','));
  ok('arrastrar la última al principio', orden === 's01,s10,s04,s09', orden);
  await pg.screenshot({ path: path.join(SHOTS, '04-evento-arrastre.png') });
  await click(pg, '[data-a="back"]');
  await click(pg, '.nav [data-v="setlist"]');
  const enSetlist = await pg.$$('.sortl .grip');
  ok('la pestaña Setlist también se ordena arrastrando', enSetlist.length > 0);
  await arrastrar(pg, 1, 0);
  const ev = await pg.evaluate(() => document.querySelector('.sortl').dataset.ev);
  const o2 = (await pg.$$eval('.sortl .item [data-a="open"]', a => a.map(x => x.dataset.id).join(','))).split(',').slice(0, 2).join(',');
  ok('el cambio del Setlist queda guardado', ev !== 'e01' || o2 === 's10,s01', ev + ': ' + o2);

  // ---- cuadro resaltador y que no se seleccione la letra ----
  await abrirCancion(pg, 's02'); await click(pg, '[data-a="ver"][data-v="mine"]');
  ok('la barra de herramientas ocupa una sola fila', await pg.evaluate(() => { const b = document.querySelector('.tools .bar'); return b && getComputedStyle(b).flexWrap === 'nowrap'; }));
  await click(pg, '[data-a="tool"][data-v="fill"]');
  ok('con una herramienta, la letra no se puede seleccionar', await pg.evaluate(() => getComputedStyle(document.querySelector('#wrap pre')).userSelect === 'none'));
  const bx = await (await pg.$('#wrap .dw')).boundingBox();
  await pg.mouse.move(bx.x + 10, bx.y + 40); await pg.mouse.down(); await pg.mouse.move(bx.x + 220, bx.y + 110, { steps: 6 }); await pg.mouse.up(); await sleep(250);
  const rr = await pg.evaluate(() => { const r = document.querySelector('#wrap .dw svg rect'); return r && { f: r.getAttribute('fill'), o: r.getAttribute('fill-opacity') }; });
  ok('el cuadro resaltador queda pintado y transparente', rr && rr.f !== 'none' && +rr.o < .5, rr);
  ok('queda guardado en Mía', (await click(pg, '[data-a="ver"][data-v="grp"]'), await click(pg, '[data-a="ver"][data-v="mine"]'), await pg.$$eval('#wrap .dw svg rect', a => a.some(r => r.getAttribute('fill-opacity')))));
  await click(pg, '[data-a="tool"][data-v="fill"]'); await click(pg, '[data-a="pal"]');
  ok('los colores se abren con un toque', (await pg.$$('.tools .sub .cdot')).length === 5);
  await pg.screenshot({ path: path.join(SHOTS, '04-resaltador.png') });

  // ---- acordes ----
  await abrirCancion(pg, 's03'); await click(pg, '[data-a="ver"][data-v="clean"]');
  await click(pg, '[data-a="tool"][data-v="chord"]');
  const paleta = await pg.$$eval('[data-a="ch-pick"]', a => a.map(x => x.textContent));
  ok('la paleta usa Do, Re, Mi… (no letras)', paleta.includes('Do') && paleta.includes('Sol7') && paleta.includes('Lam') && !paleta.some(x => /^[A-G](#|b|m|7|$)/.test(x)), paleta.join(' '));
  // tocar una sílaba: en el renglón 1, en la 4ª letra
  const tocar = async (ln, ch) => {
    const p = await pg.evaluate((ln, ch) => {
      const l = document.querySelector('#wrap .ln[data-l="' + ln + '"]'); const w = document.createTreeWalker(l, NodeFilter.SHOW_TEXT); let t, n = ch;
      while ((t = w.nextNode())) { if (t.parentElement.closest('.ca')) continue; if (n < t.length) break; n -= t.length; }
      const r = document.createRange(); r.setStart(t, n); r.setEnd(t, n + 1); const q = r.getBoundingClientRect(); return { x: q.left + 2, y: q.top + q.height / 2 };
    }, ln, ch);
    await pg.mouse.click(p.x, p.y); await sleep(250);
  };
  await click(pg, '[data-a="ch-pick"][data-r="0"][data-q=""]');
  await tocar(1, 4);
  await click(pg, '[data-a="ch-pick"][data-r="9"][data-q="m"]');
  await tocar(2, 0);
  let ch = await pg.$$eval('#wrap .ca', a => a.map(x => ({ l: +x.closest('.ln').dataset.l, c: +x.dataset.c })));
  ok('se ponen acordes tocando la letra', ch.length === 2 && ch[0].l === 1 && ch[0].c === 4 && ch[1].l === 2 && ch[1].c === 0, ch);
  ok('se ven arriba de la sílaba', (await pg.$$eval('#wrap .ca b', a => a.map(x => x.textContent))).join(' ') === 'Do Lam');
  await click(pg, '[data-a="ch-tr"][data-v="1"]');
  ok('+½ tono: Do → Do#, Lam → Sibm', (await pg.$$eval('#wrap .ca b', a => a.map(x => x.textContent))).join(' ') === 'Do# Sibm');
  await click(pg, '[data-a="ch-tr"][data-v="-1"]'); await click(pg, '[data-a="ch-tr"][data-v="-1"]');
  ok('−½ tono dos veces: Si y Sol#m', (await pg.$$eval('#wrap .ca b', a => a.map(x => x.textContent))).join(' ') === 'Si Sol#m');
  await click(pg, '[data-a="ch-tr"][data-v="1"]');
  await click(pg, '[data-a="ch-del"]'); await tocar(2, 0);
  ok('se puede quitar un acorde', (await pg.$$('#wrap .ca')).length === 1);
  await click(pg, '[data-a="ch-key"]'); await click(pg, '.sheet [data-m="1"]'); await click(pg, '.sheet [data-r="9"]');
  const p2 = await pg.$$eval('[data-a="ch-pick"]', a => a.map(x => x.textContent));
  ok('en La menor la paleta arranca en Lam', p2[0] === 'Lam' && p2.includes('Mi7'), p2.join(' '));
  await pg.screenshot({ path: path.join(SHOTS, '04-acordes.png') });
  await click(pg, '[data-a="ch-done"]');
  ok('al terminar se siguen viendo', (await pg.$$('#wrap .ca b')).length === 1);
  // mostrar / ocultar (es personal) y escenario
  await click(pg, '[data-a="stage"]'); await sleep(500);
  ok('en pantalla completa se ven los acordes', (await pg.$$('#st .ca b')).length === 1);
  await pg.goBack(); await sleep(400);
  await click(pg, '[data-a="tool"][data-v="chord"]'); await click(pg, '[data-a="ch-vis"]'); await click(pg, '[data-a="ch-done"]');
  ok('se pueden ocultar', (await pg.$$('#wrap .ca')).length === 0);
  // en Mía/Grupo quedan en su lugar (ocultos) para que los dibujos no se corran
  await click(pg, '[data-a="ver"][data-v="grp"]');
  ok('en Grupo ocultos guardan el lugar', (await pg.$$('#wrap .ca b.hid')).length === 1);
  await click(pg, '[data-a="tool"][data-v="chord"]'); await click(pg, '[data-a="ch-vis"]'); await click(pg, '[data-a="ch-done"]');
  ok('al mostrarlos de nuevo siguen ahí (ocultar no los borra)', (await pg.$$('#wrap .ca b:not(.hid)')).length === 1);

  pg.nombre = 'el celular';
  await terminar(b, srv, [pg]);
})().catch(e => { console.error(e); process.exit(1); });
