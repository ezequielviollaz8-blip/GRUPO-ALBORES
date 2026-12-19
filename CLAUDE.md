# App Albores — instrucciones para Claude

App de letras de canciones del grupo de folklore **Albores**: repertorio, eventos con setlist, contactos, versiones de ensayo, grabaciones y collages. Se usa en celulares y tablets durante ensayos y eventos.

## Cómo trabajar con el usuario
- **Consultar siempre antes de hacer algo.** Proponer el cambio en palabras simples, esperar el "sí" y recién ahí programar. Lo mismo antes de **publicar**.
- Hablar en **español rioplatense**, sin palabras técnicas. El usuario no programa: explicar con pasos numerados y qué va a ver en la pantalla.
- Mostrar el resultado (capturas o descripción) antes de pedir el OK para publicar.

## Reglas que no se rompen
- **Nunca subir las letras reales del grupo al repositorio** (es público). Los respaldos `respaldo-*.json`, `albores-respaldo-*.json` y `evento-*.json` están en `.gitignore`. Las pruebas usan canciones inventadas (`tests/datos-prueba.json`).
- **Las reglas de seguridad de Firestore no van al repositorio** (tienen el mail del dueño). Se pegan a mano en la consola de Firebase. Si una función nueva usa una colección nueva de Firestore, darle al usuario el texto completo de las reglas para pegar **antes** de publicar.
- La app tiene que **funcionar sin señal**: todo se guarda primero en el aparato y la nube solo sincroniza.
- Mantener el diseño: fondo oscuro con dorado, `fondo.jpg` (amanecer) y el logo `albores-logo.png`.

## Cómo está hecha
- Todo está en **`index.html`** (HTML + CSS + JavaScript, sin librerías propias). `sw.js` guarda la app en el aparato para que abra sin internet. `manifest.webmanifest` permite instalarla.
- Datos en el aparato: IndexedDB (base `letras`; almacén `kv` para todo y `aud` para los audios).
- Nube: **Firebase** (proyecto `alboresapp`): ingreso con Google y Firestore. Se carga desde gstatic solo si el usuario entró a la nube.
  - Colecciones: `songs`, `events`, `contacts`, `members/{email}`, `audio/{id}` y, por usuario, `users/{uid}/mine/{songId}` y `users/{uid}/audio/{id}`.
  - Lo compartido se guarda con `save()` (campo `upd`); lo personal (mi ensayo, favoritas, tamaño de letra) con `saveMine()` (campo `mupd`). Gana la versión más nueva.
- Cada letra tiene tres versiones: **Limpia**, **Grupo** (`s.grp`, compartida) y **Mía** (`s.reh`, personal). Dibujos, pegatinas, recuadros y marcas 🎤 van en `draw` de cada versión, en unidades "em" para que acompañen al tamaño de letra. Se guardan como si no hubiera acordes y con la alineación del momento (`m`); `verMarcas()` las lleva a su renglón actual y `guardarMarca()` hace lo inverso. Si se cambia el alto de renglón en el CSS, cambiar también `REN` y `AIRE`.
- **Acordes**: en la canción, `s.ch=[{l,c,r,q}]` (renglón, letra, nota 0-11 con 0 = Do, tipo) y tono `s.key={r,m}`. Siempre cifrado Do, Re, Mi… (nunca C, D, E). Mostrar u ocultar es personal (`localStorage letras.acordes`).
- Un **collage** es una canción con `combo: [ids]` (2 a 4 canciones).

## Para publicar (siempre con el OK del usuario)
1. Correr las pruebas: `cd tests` y `node correr.js` (la primera vez, `npm install`). Tienen que pasar todas.
2. Subir el número de `CACHE` en `sw.js` (por ejemplo `albores-v11` → `albores-v12`), si no los celulares no reciben la versión nueva.
3. Anotar el cambio en `CHANGELOG.md` y, en palabras simples, en la lista `NOVE` de `index.html` (la pantallita de Novedades que ven los integrantes), con el mismo número de versión.
4. `git commit` y `git push` a `main`. GitHub Pages publica solo en 1 o 2 minutos: https://ezequielviollaz8-blip.github.io/GRUPO-ALBORES/
5. Desde la v14 aparece un botón dorado **"Hay una versión nueva · Actualizar"** en las pantallas principales. La versión instalada se ve en Ajustes. El número de `CACHE` y el primero de `NOVE` tienen que coincidir (la prueba 06 lo revisa).

## Pruebas automáticas (`tests/`)
- Usan Chrome simulando celulares (librería `puppeteer-core`). Para la nube usan un **Firebase simulado** (`fakefb.js`) con las mismas reglas: nunca tocan el Firebase real del grupo.
- `01-lector.js`: repertorio, toques a los costados, tamaño de letra, centrado, eventos, pantalla completa.
- `02-nube.js`: dos celulares sincronizando, integrantes, ensayo grupo/mío, grabaciones.
- `03-collage-y-marcas.js`: collages, recuadros, separadores, pegatinas y audio marcado en la letra.
- `05-novedades.js`: la pantallita de Novedades aparece una sola vez y se puede volver a ver en Ajustes.
- `04-pantalla-orden-acordes.js`: pantalla prendida y Salir, ordenar arrastrando, cuadro resaltador y acordes.
- `06-hoja-escenario-version.js`: dibujar en toda la hoja (márgenes incluidos), pantalla completa con marcas y aviso de versión nueva.
- `07-marcas-ancladas.js`: las marcas siguen a su renglón con acordes, alineación, tamaño, pantalla completa, collage y marcas viejas.
- Al agregar una función nueva, sumarle chequeos a la prueba que corresponda (o una nueva `08-...js`).
