// Pantallita de Novedades: aparece una sola vez después de una versión nueva, y se puede volver a ver en Ajustes.
const { SHOTS, sleep, ok, iniciar, celular, click, texto, cargarDatos, terminar, path } = require('./comun');
(async () => {
  console.log('05 · Novedades');
  const { srv, b } = await iniciar();
  const pg = await celular(b, srv.url);
  await sleep(300);
  ok('en una instalación nueva no aparece', !(await pg.$('.nov')));
  await cargarDatos(pg);
  // simula que este celular tenía la versión anterior
  await pg.evaluate(() => localStorage.setItem('letras.visto', 'v11'));
  await pg.reload({ waitUntil: 'networkidle0' }); await sleep(400);
  ok('después de actualizar aparece "Novedades"', (await texto(pg, '.nov')).includes('Novedades'));
  ok('cuenta lo nuevo (acordes, Salir, arrastrar)', /Acordes/.test(await texto(pg, '.nov')) && /Salir/.test(await texto(pg, '.nov')) && /arrastr/.test(await texto(pg, '.nov')));
  await pg.screenshot({ path: path.join(SHOTS, '05-novedades.png') });
  await click(pg, '.nov [data-close]');
  ok('se cierra con "¡Entendido!"', !(await pg.$('.nov')));
  await pg.reload({ waitUntil: 'networkidle0' }); await sleep(400);
  ok('no vuelve a aparecer al abrir de nuevo', !(await pg.$('.nov')));
  await click(pg, '.nav [data-v="settings"]'); await click(pg, '[data-a="nov"]');
  ok('en Ajustes se puede ver el historial', (await pg.$$('.nov h3')).length >= 2);
  pg.nombre = 'el celular';
  await terminar(b, srv, [pg]);
})().catch(e => { console.error(e); process.exit(1); });
