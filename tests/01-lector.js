// Lo básico: cargar respaldo, repertorio, lector, toques, tamaño, centrado, eventos y pantalla completa.
const { SHOTS, sleep, ok, iniciar, celular, click, texto, cargarDatos, abrirCancion, terminar, path } = require('./comun');
(async () => {
  console.log('01 · Lector, toques, tamaño y eventos');
  const { srv, b } = await iniciar();
  const pg = await celular(b, srv.url, { ancho: 800, alto: 1280 });
  const titulo = () => pg.$eval('.top h1', h => h.textContent);
  const toque = async (x, y = 700) => { await pg.touchscreen.tap(x, y); await sleep(350); };

  await cargarDatos(pg);
  await click(pg, '.nav [data-v="songs"]');
  ok('se cargaron las 10 canciones', (await pg.$$('#res [data-a="open"]')).length === 10);

  // filtro por género
  await click(pg, '[data-a="chip"][data-v="Zamba"]');
  ok('filtro Zamba muestra 2', (await pg.$$('#res [data-a="open"]')).length === 2);
  await click(pg, '[data-a="chip"][data-v="all"]');

  // buscador por letra
  await pg.$eval('#q', i => { i.value = 'arriero'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(200);
  ok('el buscador encuentra por la letra', (await texto(pg, '#res')).includes('Chacarera del Monte'));
  await pg.$eval('#q', i => { i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(200);

  // toques a los costados
  await click(pg, '#res [data-a="open"][data-id="s01"]');
  const t0 = await titulo();
  await toque(700); const t1 = await titulo();
  await toque(100); const t2 = await titulo();
  await toque(400); const t3 = await titulo();
  ok('toque a la derecha pasa a la siguiente', t1 !== t0, t0 + ' → ' + t1);
  ok('toque a la izquierda vuelve', t2 === t0);
  ok('toque en el centro no cambia', t3 === t0);

  // tamaño con pellizco y A+
  const cdp = await pg.createCDPSession();
  const pellizco = async (d0, d1) => {
    const pts = d => [{ x: 400 - d / 2, y: 700, id: 1 }, { x: 400 + d / 2, y: 700, id: 2 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(d0) });
    for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts(d0 + (d1 - d0) * i / 8) }); await sleep(20); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(400);
  };
  const fs = () => pg.$eval('#wrap', w => parseFloat(getComputedStyle(w).fontSize));
  const f0 = await fs(); await pellizco(150, 300); const f1 = await fs();
  ok('abrir dos dedos agranda la letra', f1 > f0 * 1.6, f0 + ' → ' + f1);
  ok('pellizcar no pasa de canción', (await titulo()) === t0);
  await click(pg, '[data-a="fs"][data-v="2"]');
  ok('A+ agranda', (await fs()) > f1);
  await click(pg, '[data-a="back"]'); await click(pg, '#res [data-a="open"][data-id="s01"]');
  ok('el tamaño queda guardado en la canción', (await fs()) > f1);

  // centrado
  await click(pg, '[data-a="align"]');
  ok('botón de centrar centra la letra', (await pg.$eval('#wrap pre', p => getComputedStyle(p).textAlign)) === 'center');
  await click(pg, '[data-a="align"]');

  // canción nueva desde el +
  await click(pg, '[data-a="back"]'); await click(pg, '.fab'); await click(pg, '[data-x="song"]');
  await pg.type('#d-title', 'Canción nueva de prueba'); await pg.type('#d-text', 'Renglón uno\nRenglón dos');
  await click(pg, '[data-a="d-align"][data-v="center"]'); await click(pg, '[data-a="save-song"]'); await sleep(300);
  ok('se guarda una canción nueva', (await texto(pg, '#app')).includes('Canción nueva de prueba') || (await pg.$$('#res [data-a="open"]')).length === 11);

  // eventos: abrir desde el setlist y pasar con toques
  await click(pg, '.nav [data-v="events"]'); await click(pg, '[data-a="open-ev"][data-id="e01"]');
  await click(pg, '[data-a="open"][data-ev]');
  const e0 = await titulo(); await toque(700);
  ok('en el evento, el toque sigue el setlist', e0 === 'Intro 1' && (await titulo()) === 'Intro 2', e0 + ' → ' + (await titulo()));

  // pantalla completa
  await click(pg, '[data-a="stage"]'); await sleep(500);
  const st = () => pg.$eval('#fb h2', h => h.textContent);
  const s0 = await st(); await toque(700, 600); const s1 = await st();
  ok('pantalla completa: toque a la derecha pasa', s0 !== s1, s0 + ' → ' + s1);
  await toque(400, 600);
  ok('pantalla completa: toque al centro abre el menú', await pg.$eval('#fm', f => f.classList.contains('show')));
  await click(pg, '.fm [data-a="st-fs"][data-v="2"]');
  const fsA = await pg.$eval('#fb', b => parseFloat(b.style.fontSize));
  await click(pg, '.fm [data-a="st-auto"]');
  ok('pantalla completa: A+ y Ajustar', fsA > 0 && (await pg.$eval('#fb', b => parseFloat(b.style.fontSize))) !== fsA);
  await pg.screenshot({ path: path.join(SHOTS, '01-escenario.png') });

  // al reabrir la app los datos siguen ahí
  await pg.reload({ waitUntil: 'networkidle0' }); await sleep(500);
  ok('tras reabrir sigue el próximo evento', (await texto(pg, '#app')).includes('Peña de prueba'));

  await terminar(b, srv, [pg]);
})().catch(e => { console.error(e); process.exit(1); });
