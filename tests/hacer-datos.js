// Genera datos-prueba.json: canciones y eventos INVENTADOS para las pruebas.
// (Las letras reales del grupo no se suben nunca al repositorio.)
// Uso: node hacer-datos.js
const fs = require('fs'), path = require('path');
const versos = [
  ['Por el camino del monte', 'va cantando el arriero', 'lleva la luna en el poncho', 'y en la guitarra un lucero'],
  ['Cuando la tarde se apaga', 'se enciende el patio en la peña', 'suena el bombo despacito', 'y la noche se hace leña'],
  ['Viene bajando del cerro', 'una vidala perdida', 'la recoge el viento norte', 'y la vuelve a dar la vida'],
  ['Mañanita de domingo', 'repica la caja vieja', 'el río lleva mis penas', 'y la zamba no las deja'],
  ['Esta es una línea bastante larga para probar cómo entra en la pantalla del celular', 'y esta otra también es larga para ver el ajuste de las columnas', 'corta', 'otra más']
];
const letra = (a, b) => '— 1 —\n' + versos[a].join('\n') + '\n\n— 2 —\n' + versos[b].join('\n') + '\n\n— 3 —\n' + versos[a].slice().reverse().join('\n');
const canciones = [
  ['s01', 'Chacarera del Monte', 'Chacarera', 0, 1],
  ['s02', 'Chacarera del Río', 'Chacarera', 1, 2],
  ['s03', 'Chacarera Larga', 'Chacarera', 4, 0],
  ['s04', 'Zamba del Alba', 'Zamba', 3, 2],
  ['s05', 'Zamba de la Luna', 'Zamba', 2, 3],
  ['s06', 'Chamamé del Puerto', 'Chamamé', 1, 3],
  ['s07', 'Gato del Patio', 'Gato', 0, 3],
  ['s08', 'Vidala del Cerro', 'Vidala', 2, 0],
  ['s09', 'Intro 1', '', 0, 1],
  ['s10', 'Intro 2', '', 1, 0]
].map(([id, title, genre, a, b]) => ({ type: 'song', id, title, text: letra(a, b), genre, fs: 24, reh: { text: null, draw: [], notes: '' }, upd: 1 }));
const eventos = [
  { type: 'event', id: 'e01', name: 'Peña de prueba', date: '2099-12-31', time: '21:00', place: 'Club de prueba', notes: '', ver: 'clean', songs: ['s09', 's10', 's04', 's01'], upd: 1 },
  { type: 'event', id: 'e02', name: 'Lista sin fecha', date: '', time: '', place: '', notes: '', ver: 'clean', songs: ['s02', 's05'], upd: 1 }
];
fs.writeFileSync(path.join(__dirname, 'datos-prueba.json'), JSON.stringify({ app: 'albores', formato: 2, songs: canciones, events: eventos, contacts: [] }, null, 1));
console.log('datos-prueba.json listo:', canciones.length, 'canciones,', eventos.length, 'eventos');
