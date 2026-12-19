# Cambios de la app Albores

Lo más nuevo arriba. El número de versión es el que figura en `sw.js` (`albores-vN`).

## v16 — 2026-12-19 · Marcas enganchadas al renglón
- Las marcas (cuadros, etiquetas, dibujos, 🎤) siguen a su renglón cuando los acordes separan la letra: con 🎸 abierto y al agregar o quitar acordes. Antes quedaban corridas.
- También acompañan el cambio entre centrada e izquierda.
- Por dentro: se guardan sin contar el lugar de los acordes, con `m` (alineación al dibujar). Las anteriores se convierten solas al abrir la app.

## v15 — 2026-12-18 · Sin el cartel de Chrome
- **Pantalla completa** ya no usa la pantalla completa del navegador, que mostraba "Para salir de la pantalla completa…" sobre la letra. Queda visible la barra de estado del celular.
- Los avisitos de abajo ya no impiden dibujar en esa zona mientras están a la vista.

## v14 — 2026-12-18 · Hoja entera, marcas en pantalla completa y actualizaciones
- **Dibujar en toda la hoja:** antes solo respondía el bloque del texto (en la computadora, hasta un 26% de la pantalla). Una línea punteada muestra hasta dónde llega.
- **Pantalla completa** muestra la letra con marcas (Mía; si no, Grupo; si no, la limpia). Se sacó "Letra en el escenario" del evento, que ya no hacía falta.
- Se sacó la leyenda de ayuda de pantalla completa y hay una **✕** siempre visible para salir.
- **Nube:** si la señal se cortaba con la app abierta, no se reconectaba al volver. Arreglado. En Ajustes quedan anotadas las últimas desconexiones con su motivo.
- **Actualizaciones:** la app pide siempre la versión fresca, avisa con un botón dorado "Actualizar" y muestra el número de versión en Ajustes.

## v13 — 2026-12-11 · Novedades y nube más firme
- Pantallita de **Novedades**: aparece una vez después de cada versión nueva; también en Ajustes → Ver novedades.
- La nube **se reconecta sola** (cada 30 segundos y al volver a la app) si al abrir no había señal o falló la conexión.
- El programa de la nube de Google queda **guardado en el aparato**, así conecta aunque la señal sea floja.
- En el Inicio, un indicador muestra si la nube está conectada.

## v12 — 2026-12-11 · Pantalla, orden, resaltador y acordes
- **La pantalla no se apaga** mientras la app está abierta. Botón **Salir** (en el menú ☰ y en Ajustes): guarda todo y deja que el celular se bloquee solo.
- **Ordenar arrastrando** desde ⠿ en el evento, en la pestaña Setlist y en el collage. Se sacaron las flechitas.
- **Cuadro resaltador:** pinta un rectángulo muy transparente sobre la letra.
- Lápices más firmes: ya no se selecciona la letra al dibujar, se ignora la palma o un segundo dedo, y con **dos dedos** se mueve la hoja. Barra de herramientas en una sola fila; los colores se abren con el punto de color.
- **Acordes** con cifrado Do, Re, Mi… (🎸): se elige el tono, se toca el acorde y después la sílaba. Quitar, subir o bajar ½ tono, y mostrar u ocultar (cada uno en su celular). Se ven en el lector, en pantalla completa y en los collages, y se comparten con el grupo.

## 2026-12-11 — orden del proyecto (sin cambios en la app)
- Instrucciones para Claude (`CLAUDE.md`), presentación (`README.md`) y este historial.
- Pruebas automáticas dentro del proyecto (`tests/`), con canciones inventadas y un Firebase simulado.

## v11 — 2026-11-23 · Marcas de ensayo y audio en la letra
- Herramientas nuevas en Grupo y Mía: **recuadro**, **separador de estrofas** y **pegatinas** (ESTRIBILLO, INTRO, PUENTE, SOLO, FINAL, CORTE, x2, SE REPITE o texto propio).
- El 🎤 graba en un **punto de la letra** y deja una marca que, al tocarla, reproduce el audio (también en pantalla completa).
- A las grabaciones sin lugar se les puede poner la marca después (📍).

## v10 — 2026-11-23 · Collages
- **Collage:** de 2 a 4 canciones del repertorio una al lado de la otra. Se actualiza solo si se corrige una letra.
- Se ajusta al ancho de la pantalla; ideal en tablet o con el celular acostado.

## v9 — 2026-11-23 · Grabaciones de voz
- Grabar notas de voz o arreglos (hasta 5 minutos) en Grupo o en Mía; escuchar, cambiar el nombre y borrar.
- Se suben a la nube y se bajan recién al escucharlas.

## v8 — 2026-11-23 · Nube del grupo
- Entrar con Google y **sincronizar** canciones, eventos y contactos entre todos los integrantes.
- Lista de **integrantes** habilitados; cualquiera puede sumar a otro.
- Tres versiones de cada letra: **Limpia**, **Grupo** (compartida) y **Mía** (personal). Favoritas y tamaño de letra son personales.

## v7 — 2026-11-23 · Tamaño de letra
- Agrandar o achicar con **dos dedos**, también en pantalla completa; A− / Ajustar / A+ en el menú del escenario.

## 2026-11-23 · Pasar de canción con un toque
- Tocar a la derecha: siguiente canción; a la izquierda: anterior (repertorio, eventos y pantalla completa).

## 2026-11-23 · Letra centrada
- Botón para centrar la letra en el editor, el lector y la pantalla completa.

## 2026-11-23 · Primera versión
- Repertorio, eventos con setlist, contactos, lector, pantalla completa, respaldo por archivo, versión de ensayo con dibujos.
- Diseño con el fondo del amanecer y el logo de Albores; ícono blanco para el celular.
- Las 134 canciones importadas desde MobileSheets (se cargan con el respaldo, no están en el repositorio).
