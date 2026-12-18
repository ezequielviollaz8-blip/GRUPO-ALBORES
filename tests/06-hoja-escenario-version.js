// Dibujar en toda la hoja, pantalla completa con las marcas y aviso de versión nueva.
const { SHOTS, ROOT, sleep, ok, iniciar, celular, click, texto, cargarDatos, abrirCancion, terminar, path } = require('./comun');
const fs = require('fs');
(async () => {
  console.log('06 · Hoja entera, pantalla completa y versión nueva');
  const leer = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const V = +/albores-v(\d+)/.exec(leer('sw.js'))[1], N = +/const NOVE=\[\s*\{v:'v(\d+)/.exec(leer('index.html'))[1];
  ok('sw.js y Novedades tienen el mismo número', V === N, V + ' / ' + N);
  const { srv, b } = await iniciar(); const pags = [];
  const cuantos = pg => pg.$$eval('#wrap .dov > g > *', a => a.length);
  for (const [nombre, ancho, alto, movil] of [['computadora', 1280, 800, false], ['celular', 412, 915, true]]) {
    const pg = await celular(b, srv.url, { ancho, alto }); pg.nombre = nombre; pags.push(pg);
    if (!movil) await pg.setViewport({ width: ancho, height: alto });
    await cargarDatos(pg); await abrirCancion(pg, 's02');
    await click(pg, '[data-a="align"]'); await click(pg, '[data-a="ver"][data-v="mine"]');
    for (const t of ['rect', 'fill', 'pen', 'hl', 'tag']) {
      await click(pg, `[data-a="tool"][data-v="${t}"]`);
      const w = await (await pg.$('#wrap')).boundingBox(), y0 = Math.max(w.y, 250); let bien = 0, n = 0; const mal = [];
      // márgenes, centro y debajo de la letra
      for (const [fx, y] of [[.02, y0 + 20], [.9, y0 + 20], [.45, y0 + 120], [.02, y0 + 300], [.9, y0 + 400], [.5, alto - 110]]) {
        const a = await cuantos(pg), x = w.x + w.width * fx; n++;
        await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + 30, y + 30, { steps: 4 }); await pg.mouse.up();
        // espera el dibujo (hasta 2 s), no un tiempo fijo: la computadora puede estar lenta
        const t0 = Date.now(); while (await cuantos(pg) !== a + 1 && Date.now() - t0 < 2000) await sleep(30);
        if (await cuantos(pg) === a + 1) { bien++; if (Date.now() - t0 > 300) mal.push(`punto ${n} tardó ${Date.now() - t0} ms`); } else mal.push(`punto ${n} no dibujó (${a} → ${await cuantos(pg)})`);
      }
      ok(`${nombre}: "${t}" funciona en toda la hoja`, bien === n, bien + ' de ' + n + (mal.length ? ': ' + mal.join(', ') : ''));
    }
    ok(nombre + ': las pegatinas no se cortan contra el borde', await pg.evaluate(() => { const R = document.querySelector('#wrap').getBoundingClientRect().right; return [...document.querySelectorAll('#wrap .dov > g > g')].every(g => g.getBoundingClientRect().right <= R); }));
    await pg.screenshot({ path: path.join(SHOTS, `06-hoja-${nombre}.png`) });
    // el dibujo queda donde se hizo
    await click(pg, '[data-a="clear"]'); await click(pg, '.ov [data-x="yes"]'); await click(pg, '[data-a="tool"][data-v="fill"]');
    const w = await (await pg.$('#wrap')).boundingBox(), x = w.x + 8, y = 300;
    await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + 120, y + 60, { steps: 4 }); await pg.mouse.up();
    const q = await (await pg.$('#wrap .dov rect')).boundingBox();
    ok(nombre + ': el cuadro queda donde se hizo', Math.abs(q.x - x) < 2 && Math.abs(q.y - y) < 2 && Math.abs(q.width - 120) < 2, q);
    await click(pg, '[data-a="tool"][data-v="erase"]'); await pg.mouse.click(x + 5, y + 10); await sleep(60);
    ok(nombre + ': la goma borra en el margen', (await cuantos(pg)) === 0);
  }
  // dedo desde el borde (evento táctil de verdad)
  const pg = pags[1]; await click(pg, '[data-a="tool"][data-v="pen"]');
  await pg.touchscreen.touchStart(6, 350); await pg.touchscreen.touchMove(60, 420); await pg.touchscreen.touchMove(120, 450); await pg.touchscreen.touchEnd(); await sleep(100);
  ok('con el dedo, desde el borde, también dibuja', (await cuantos(pg)) === 1);

  // ---- pantalla completa ----
  await click(pg, '.top [data-a="back"]');
  await click(pg, '.nav [data-v="events"]'); await click(pg, '[data-a="open-ev"][data-id="e02"]');
  await pg.evaluate(() => { window.__fs = 0; Element.prototype.requestFullscreen = function () { window.__fs++; return Promise.resolve(); }; });
  await click(pg, '[data-a="ev-stage"]'); await sleep(400);
  ok('no dispara el cartel del navegador', (await pg.evaluate(() => window.__fs)) === 0);
  ok('la letra ocupa toda la ventana', await pg.evaluate(() => { const r = document.querySelector('#st').getBoundingClientRect(); return r.top <= 0 && r.left <= 0 && r.right >= innerWidth && r.bottom >= innerHeight; }));
  ok('desde el evento se ve la letra con marcas', (await pg.$$('#st .dov path')).length === 1);
  ok('la marca del margen se ve entera', await pg.evaluate(() => { const r = document.querySelector('#st .dov path').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }));
  ok('no hay leyenda que moleste', !(await pg.$('.hint')));
  await pg.screenshot({ path: path.join(SHOTS, '06-escenario.png') });
  await pg.mouse.click(206, 450); await sleep(300);
  await click(pg, '#fm.show [data-a="st-ver"][data-v="clean"]');
  ok('el menú permite pasar a la limpia', !(await pg.$('#st .dov')));
  const cx = await (await pg.$('.stx')).boundingBox(); await pg.mouse.click(cx.x + 22, cx.y + 22); await sleep(400);
  ok('la ✕ sale con un toque', !(await pg.$('#st')));
  await abrirCancion(pg, 's03'); await click(pg, '[data-a="stage"]'); await sleep(300);
  ok('sin marcas muestra la limpia', !!(await pg.$('#st pre.cl')));
  await click(pg, '.stx'); await sleep(300);

  // ---- versión nueva ----
  await click(pg, '.top [data-a="back"]'); await click(pg, '.nav [data-v="settings"]');
  ok('Ajustes muestra la versión', (await texto(pg, '#app')).includes('versión ' + V));
  ok('sin versión nueva no hay aviso', !(await pg.$('#upd')));
  srv.cambios['/sw.js'] = t => t.replace('albores-v' + V, 'albores-v' + (V + 1));
  srv.cambios['/index.html'] = t => t.replace(/(const NOVE=\[\s*\{v:')v\d+/, '$1v' + (V + 1));
  await pg.reload({ waitUntil: 'networkidle0' });
  const aviso = await pg.waitForSelector('#upd', { timeout: 10000 }).then(() => true, () => false);
  ok('aparece "Hay una versión nueva · Actualizar"', aviso);
  if (aviso) {
    await pg.screenshot({ path: path.join(SHOTS, '06-aviso-version.png') });
    await Promise.all([pg.waitForNavigation({ waitUntil: 'networkidle0' }), pg.$eval('#upd', e => e.click())]);
    if (await pg.$('.nov')) await click(pg, '.nov [data-close]');
    await click(pg, '.nav [data-v="settings"]');
    ok('con un toque queda actualizada', (await texto(pg, '#app')).includes('versión ' + (V + 1)) && !(await pg.$('#upd')));
    ok('no se pierde nada al actualizar', (await texto(pg, '#app')).includes('10 canciones'));
  }
  await terminar(b, srv, pags);
})().catch(e => { console.error(e); process.exit(1); });
