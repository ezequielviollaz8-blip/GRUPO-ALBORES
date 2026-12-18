// Collage de canciones y marcas de ensayo (recuadro, separador, pegatinas, audio en un punto de la letra).
const { SHOTS, sleep, ok, iniciar, celular, click, texto, hasta, cargarDatos, abrirCancion, arrastrar, terminar, path } = require('./comun');
(async () => {
  console.log('03 · Collage y marcas de ensayo');
  const { srv, b } = await iniciar();
  const pg = await celular(b, srv.url);
  await cargarDatos(pg);

  // ---- collage ----
  await click(pg, '.nav [data-v="songs"]'); await click(pg, '.fab');
  ok('el + ofrece canción o collage', (await texto(pg, '.sheet')).includes('Collage'));
  await click(pg, '[data-x="combo"]'); await click(pg, '[data-a="cb-pick"]');
  for (const id of ['s01', 's02', 's04']) { await pg.$eval(`#pl [data-pk="${id}"]`, e => e.click()); await sleep(80); }
  await click(pg, '#pa');
  const orden = () => pg.$$eval('.item .t b', a => a.map(x => x.textContent));
  ok('elige 3 canciones en orden', (await orden()).join('|') === 'Chacarera del Monte|Chacarera del Río|Zamba del Alba');
  await arrastrar(pg, 0, 1);
  ok('se puede cambiar el orden', (await orden())[1] === 'Chacarera del Monte');
  await click(pg, '[data-a="save-song"]'); await sleep(300);
  const cid = await pg.$$eval('#res [data-a="open"]', a => (a.find(x => x.innerText.includes('Collage')) || {}).dataset?.id);
  ok('aparece en el repertorio como collage', !!cid);
  await click(pg, `#res [data-a="open"][data-id="${cid}"]`); await sleep(300);
  const lector = await pg.evaluate(() => { const w = document.querySelector('#wrap'), c = w.querySelector('.combo'); return { cols: c.children.length, fs: parseFloat(w.style.fontSize) }; });
  ok('el lector muestra 3 columnas ajustadas al ancho', lector.cols === 3 && lector.fs < 40, lector);
  await pg.screenshot({ path: path.join(SHOTS, '03-collage-celular.png') });
  await click(pg, '[data-a="ver"][data-v="mine"]');
  ok('en un collage no aparece "editar letra de ensayo"', !(await pg.$('[data-a="edit-reh"]')));
  // se actualiza solo al corregir una letra
  await abrirCancion(pg, 's04'); await click(pg, '[data-a="edit-song"]');
  await pg.$eval('#d-text', t => { t.value = 'ZAMBA CORREGIDA\n' + t.value; t.dispatchEvent(new Event('input', { bubbles: true })); });
  await click(pg, '[data-a="save-song"]'); await sleep(300);
  await abrirCancion(pg, cid);
  ok('el collage toma la letra corregida', (await texto(pg, '.combo')).includes('ZAMBA CORREGIDA'));
  // tablet: pantalla completa
  await click(pg, '[data-a="ver"][data-v="clean"]');
  await pg.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await click(pg, '[data-a="stage"]'); await sleep(700);
  ok('tablet: el collage entra a lo ancho en pantalla completa', await pg.evaluate(() => { const st = document.querySelector('#st'), c = st.querySelector('.combo'); return c.scrollWidth <= st.clientWidth + 1; }));
  await pg.screenshot({ path: path.join(SHOTS, '03-collage-tablet.png') });
  await pg.goBack(); await sleep(400);
  await pg.setViewport({ width: 412, height: 915, deviceScaleFactor: 1, isMobile: true, hasTouch: true });

  // ---- marcas ----
  await abrirCancion(pg, 's01'); await click(pg, '[data-a="ver"][data-v="mine"]');
  const caja = async () => (await pg.$('#wrap .dw')).boundingBox();
  const marcas = () => pg.$$eval('#wrap .dw svg > g > *', a => a.map(x => x.tagName + (x.classList.contains('mk') ? '.mk' : '')));
  await click(pg, '[data-a="tool"][data-v="rect"]'); let bx = await caja();
  await pg.mouse.move(bx.x + 5, bx.y + 60); await pg.mouse.down(); await pg.mouse.move(bx.x + 200, bx.y + 175, { steps: 6 }); await pg.mouse.up(); await sleep(200);
  await click(pg, '[data-a="tool"][data-v="line"]'); bx = await caja(); await pg.mouse.click(bx.x + 50, bx.y + 185); await sleep(200);
  await click(pg, '[data-a="tool"][data-v="tag"]');
  ok('hay pegatinas listas', (await texto(pg, '.tools .sub')).includes('ESTRIBILLO'));
  bx = await caja(); await pg.mouse.click(bx.x + 230, bx.y + 80); await sleep(200);
  await click(pg, '[data-a="tagnew"]'); await pg.type('#tg', 'entra el bombo'); await click(pg, '#tok');
  bx = await caja(); await pg.mouse.click(bx.x + 200, bx.y + 215); await sleep(200);
  ok('recuadro, separador y 2 pegatinas', (await marcas()).join(',') === 'rect,path,g,g', (await marcas()).join(','));
  // audio en un punto
  await click(pg, '[data-a="rec-at"]'); bx = await caja(); await pg.mouse.click(bx.x + 330, bx.y + 120); await hasta(pg, () => /0:0[2-9]/.test((document.querySelector('#rt') || {}).textContent));
  await click(pg, '#rs'); await hasta(pg, () => document.querySelector('#wrap .mk'));
  ok('grabar en un punto deja la marca 🎤', (await marcas()).includes('g.mk'));
  const t0 = await pg.$eval('.top h1', h => h.textContent);
  const mk = await (await pg.$('#wrap .mk circle')).boundingBox(); await pg.touchscreen.tap(mk.x + mk.width / 2, mk.y + mk.height / 2); await hasta(pg, () => { const a = document.querySelector('#player audio'); return a && !a.paused; });
  ok('tocar la marca la hace sonar', await pg.$eval('#player audio', a => !a.paused).catch(() => false));
  ok('tocar la marca no pasa de canción', (await pg.$eval('.top h1', h => h.textContent)) === t0);
  await pg.screenshot({ path: path.join(SHOTS, '03-marcas.png') });
  await click(pg, '#player button');
  // goma
  await click(pg, '[data-a="tool"][data-v="erase"]'); bx = await caja();
  await pg.mouse.move(bx.x + 235, bx.y + 80); await pg.mouse.down(); await pg.mouse.move(bx.x + 240, bx.y + 82, { steps: 2 }); await pg.mouse.up(); await sleep(200);
  ok('la goma borra una pegatina', (await marcas()).filter(x => x === 'g').length === 1);
  const mk2 = await (await pg.$('#wrap .mk circle')).boundingBox();
  await pg.mouse.move(mk2.x + mk2.width / 2, mk2.y + mk2.height / 2); await pg.mouse.down(); await pg.mouse.up(); await sleep(400);
  ok('la goma sobre la marca pregunta antes de borrar el audio', (await texto(pg, '.ov p').catch(() => '')).includes('Se borran la marca y el audio'));
  await click(pg, '[data-x="yes"]'); await sleep(400);
  ok('se borran marca y grabación', !(await marcas()).includes('g.mk') && (await pg.$$('.recs [data-rid]')).length === 0);
  // marcar después con 📍
  await click(pg, '.recs [data-a="rec"]'); await hasta(pg, () => /0:0[2-9]/.test((document.querySelector('#rt') || {}).textContent)); await click(pg, '#rs'); await hasta(pg, () => document.querySelector('.recs [data-a="rec-place"]'));
  await click(pg, '.recs [data-a="rec-place"]'); bx = await caja(); await pg.mouse.click(bx.x + 300, bx.y + 300); await sleep(300);
  ok('📍 pone la marca a una grabación que no tenía', (await marcas()).includes('g.mk') && !(await pg.$('.recs [data-a="rec-place"]')));
  const y1 = await pg.$eval('#wrap .mk circle', c => c.getBoundingClientRect().top);
  for (let i = 0; i < 4; i++) await click(pg, '[data-a="fs"][data-v="2"]');
  ok('las marcas acompañan al agrandar la letra', (await pg.$eval('#wrap .mk circle', c => c.getBoundingClientRect().top)) > y1 + 30);

  await terminar(b, srv, [pg]);
})().catch(e => { console.error(e); process.exit(1); });
