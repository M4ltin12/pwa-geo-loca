# Defensa técnica de GeoView — Tema 6.3

Material de estudio construido sobre el código actual del proyecto. Cada diagrama señala el archivo y las líneas que lo implementan. Cuando el paso lo realiza el navegador, el sistema operativo o el proveedor de ubicación, se indica que no hay una instrucción propia.

Repositorio remoto, solo lectura: `https://github.com/M4ltin12/pwa-geo-loca.git`. Una petición HEAD a `https://m4ltin12.github.io/pwa-geo-loca/` respondió 200. Esa URL no está escrita en `README.md`. No se modificó el código de la aplicación para elaborar este documento.

## Cómo usar este documento

1. Lee el diagrama.
2. Abre el archivo indicado.
3. Pulsa Ctrl + F y busca el identificador o el nombre de la función.
4. Compara la instrucción con el paso de la tabla.
5. Solo después responde la pregunta de defensa con tus palabras.

## Índice

1. [Comprensión general](#capítulo-1--comprensión-general-de-geoview)
2. [Primera apertura](#capítulo-2--primera-apertura-de-geoview)
3. [geo-helper.js](#capítulo-3--arquitectura-modular-geo-helperjs)
4. [Consulta del permiso](#capítulo-4--consulta-del-estado-del-permiso)
5. [Los tres estados y el consentimiento](#capítulo-5--consentimiento-previo-y-los-tres-estados)
6. [Recorrido hasta las coordenadas](#capítulo-6--obtener-ubicación-recorrido-completo)
7. [Callbacks y promesas](#capítulo-7--callbacks-promesas-y-asincronía)
8. [Object.assign y opciones](#capítulo-8--objectassign-y-opciones-de-geolocalización)
9. [Estructura de los datos](#capítulo-9--estructura-de-los-datos-de-ubicación)
10. [Diagnóstico de precisión](#capítulo-10--diagnóstico-de-precisión)
11. [Errores](#capítulo-11--manejo-de-errores-y-propagación-del-rechazo)
12. [TIMEOUT](#capítulo-12--timeout-y-equipos-sin-gps)
13. [Selector manual](#capítulo-13--fallback-selector-manual)
14. [Estados y clics repetidos](#capítulo-14--control-de-estados-y-solicitudes-simultáneas)
15. [getCurrentPosition y watchPosition](#capítulo-15--getcurrentposition-frente-a-watchposition)
16. [Android, iPhone y escritorio](#capítulo-16--compatibilidad-android-iphone-y-escritorio)
17. [Service Worker](#capítulo-17--service-worker-registro-y-ciclo-de-vida)
18. [Caché y offline](#capítulo-18--caché-y-funcionamiento-offline)
19. [Manifest e instalación](#capítulo-19--manifest-e-instalación-multiplataforma)
20. [Demostraciones](#capítulo-20--demostraciones-prácticas-reproducibles)
21. [Preguntas anticipadas](#capítulo-21--preguntas-anticipadas-del-profesor)
22. [Trampas y cambios hipotéticos](#capítulo-22--preguntas-trampa-y-modificaciones-hipotéticas)
23. [Inventario](#capítulo-23--inventario-técnico-del-proyecto)
24. [Guion de cinco minutos](#capítulo-24--defensa-oral-de-cinco-minutos)
25. [Repaso de emergencia](#capítulo-25--resumen-visual-de-emergencia)

## Mapa rápido de nombres reales

| Busco en Cursor | Aparece en |
|---|---|
| `boton-adjuntar` | `index.html` 34 y `app.js` 45, 206 |
| `boton-compartir` | `index.html` 42 y `app.js` 46, 231 |
| `boton-cancelar` | `index.html` 43 y `app.js` 235 |
| `boton-manual` | `index.html` 37 y `app.js` 245 |
| `consultarEstadoPermisoGeo` | `geo-helper.js` 52 y `app.js` 212 |
| `obtenerUbicacionActual` | `geo-helper.js` 14 y `app.js` 162 |
| `pedirUbicacion` | `app.js` 146, 218, 232 |
| `traducirErrorGeolocalizacion` | `geo-helper.js` 1 y 45 |
| `clasificarPrecision` | `app.js` 78 y 106 |
| `mostrarLectura` | `app.js` 105 y 168 |
| `mostrarSelectorManual` | `app.js` 49 |
| `solicitando` | `app.js` 1 |
| `turnoLectura` | `app.js` 2 |
| `geoview-v1` | `sw.js` 1 |

---

# Capítulo 1 — Comprensión general de GeoView

## A. Concepto desde cero

GeoView resuelve una necesidad concreta: adjuntar la ubicación a un reporte técnico. Si el dispositivo puede dar una lectura, la aplicación muestra latitud, longitud, precisión en metros, fecha y una clasificación. Si no puede, o la persona no quiere compartirla, deja elegir una zona: Cuernavaca, Jiutepec, Temixco, Emiliano Zapata, Xochitepec, Yautepec u otro nombre escrito a mano.

Una PWA es una página web que el navegador puede instalar y abrir en una ventana propia, y que puede volver a abrirse sin red después de haberse guardado. En este proyecto eso lo preparan `manifest.json` y `sw.js`. La geolocalización no depende de que la PWA esté instalada.

La geolocalización es pedir una estimación de dónde está el dispositivo. Una coordenada geográfica son dos números:

- Latitud: distancia angular al ecuador. Un valor positivo queda al norte. Una lectura cercana a `18.92` corresponde a la zona de Morelos.
- Longitud: distancia angular al meridiano de Greenwich. Un valor negativo queda al oeste. Una lectura cercana a `-99.22` también corresponde a esa zona.

GPS es la constelación de satélites de Estados Unidos. GNSS es el nombre de la familia: GPS, Galileo, GLONASS y otras. El teléfono combina satélites con Wi-Fi y redes celulares. Una laptop sin chip GPS puede igualmente devolver un punto: el sistema compara redes Wi-Fi conocidas, antenas o la dirección IP. El resultado trae un radio grande. La lectura de 141 metros que ya observaste en tu laptop es ese tipo de resultado.

La Geolocation API es `navigator.geolocation`. La Permissions API es `navigator.permissions`. La primera pide la lectura. La segunda solo consulta si el permiso está concedido, denegado o pendiente.

El consentimiento previo existe porque la ubicación identifica a una persona. El selector manual existe para que el reporte continúe cuando esa lectura no llega. GeoView muestra los datos en la propia pantalla. No tiene backend: ningún `fetch` envía coordenadas. GitHub Pages, o el servidor local, solo entrega los archivos HTML, CSS, JavaScript e iconos.

HTTPS hace que la página sea un contexto seguro. `localhost` también lo es. En `geo-helper.js`, líneas 25-28, si `window.isSecureContext === false`, la promesa se rechaza antes de llamar a la API.

## B. Diagrama de arquitectura

Los archivos propios son `index.html`, `styles.css`, `app.js`, `geo-helper.js`, `sw.js`, `manifest.json` y los tres PNG. `navigator`, las promesas y `GeolocationPosition` son objetos del navegador. GPS, Wi-Fi, red celular e IP son fuentes posibles del proveedor. La página no recibe cuál se usó.

```mermaid
flowchart TB
  Usuario[Usuario]
  Nav[Navegador]
  HTML["index.html"]
  CSS["styles.css"]
  App["app.js"]
  Helper["geo-helper.js"]
  Perm[Permissions API]
  Geo[Geolocation API]
  SO[Sistema operativo]
  Prov[Proveedor de ubicación]
  Fuentes[GPS GNSS Wi-Fi celular o IP]
  SW["sw.js"]
  Cache[Cache Storage]
  Man["manifest.json"]
  Host[Servidor local o GitHub Pages]

  Usuario --> Nav
  Nav --> HTML
  HTML --> CSS
  HTML --> Helper
  HTML --> App
  App --> Helper
  Helper --> Perm
  Helper --> Geo
  Perm --> Nav
  Geo --> Nav
  Nav --> SO
  SO --> Prov
  Prov --> Fuentes
  App --> SW
  SW --> Cache
  Host --> HTML
  Host --> Cache
  Nav --> Man
```

## C. Responsabilidades

| Componente | Tipo | Responsabilidad en GeoView | No hace |
|---|---|---|---|
| Usuario | Persona | Pulsa botones y responde el diálogo del sistema | No escribe coordenadas a mano si usa el GPS |
| `index.html` | Archivo | Declara botones, tarjetas y el orden de los scripts | No consulta permisos |
| `styles.css` | Archivo | Colorea estados y oculta lo que tiene `hidden` | No decide la precisión |
| `app.js` | Archivo | Escucha clics, elige la pantalla y pinta resultados | No llama a `getCurrentPosition` directamente |
| `geo-helper.js` | Archivo | Consulta permiso, pide una lectura y traduce errores | No toca el DOM |
| Permissions API | API del navegador | Devuelve `granted`, `denied` o `prompt` | No entrega coordenadas |
| Geolocation API | API del navegador | Registra callbacks y, más tarde, entrega una posición o un error | No clasifica el umbral de 30 m |
| Navegador | Programa | Muestra el diálogo nativo y ejecuta los callbacks | No elige Cuernavaca |
| Sistema y proveedor | Sistema | Calculan el punto y `accuracy` | No conocen `#valor-latitud` |
| `sw.js` | Archivo en segundo plano | Guarda y sirve los archivos de la app | No obtiene coordenadas |
| Cache Storage | Almacén del navegador | Conserva HTML, CSS, JS, manifiesto e iconos | No es `maximumAge` |
| `manifest.json` | Archivo | Describe nombre, iconos y `standalone` | No concede el permiso de ubicación |
| GitHub Pages | Servidor de archivos | Entrega la página por HTTPS | No recibe la latitud |

---

# Capítulo 2 — Primera apertura de GeoView

## A. Concepto

Abrir GeoView descarga archivos y prepara listeners. En esa fase nadie llama a `navigator.geolocation`. La pantalla queda en “Ubicación no solicitada”.

## B. Diagrama de secuencia

```mermaid
sequenceDiagram
  autonumber
  actor U as "Usuario"
  participant S as "Servidor local o GitHub Pages"
  participant N as "Navegador"
  participant HTML as "index.html"
  participant CSS as "styles.css"
  participant G as "geo-helper.js"
  participant A as "app.js"
  participant M as "manifest.json"
  participant SW as "sw.js"
  U->>S: GET de la página
  S-->>N: entrega la pagina
  N->>HTML: construye el DOM
  Note over N: CSS y el manifest pueden descargarse en paralelo
  N->>CSS: descarga la hoja de estilo
  N->>M: descarga el manifest
  N->>G: ejecuta script bloqueante
  Note over G: declara tres funciones y no las llama
  N->>A: ejecuta script bloqueante
  A->>HTML: mostrarEstado inicial
  A->>HTML: prepara listeners
  A->>N: registra el service worker
  N->>SW: descarga el archivo sw
  SW->>S: guarda la lista de archivos durante install
  Note over A,G: getCurrentPosition no se llama
```

## C. Correspondencia

| Paso | Emisor | Receptor | Acción | Archivo y líneas | Instrucción |
|---|---|---|---|---|---|
| 1-2 | Navegador | Servidor | Pide y recibe el HTML | No hay instrucción de aplicación | El navegador hace el GET |
| 3 | Navegador | DOM | Crea botones y tarjetas ocultas | `index.html` 17-90 | El parser HTML |
| 4 | Navegador | Red | Descarga CSS y manifiesto | `index.html` 12 y 15 | `<link rel="stylesheet">` y `<link rel="manifest">` |
| 5 | Navegador | `geo-helper.js` | Declara funciones | `index.html` 92 y `geo-helper.js` 1, 14, 52 | `<script src="./geo-helper.js">` |
| 6 | Navegador | `app.js` | Ejecuta el final del archivo | `index.html` 93 y `app.js` 317-325 | Llamadas de arranque |
| 7 | `app.js` | DOM | Escribe el estado inicial | `app.js` 317-321 | `mostrarEstado('inicial', ...)` |
| 8 | `app.js` | DOM | Registra clics | `app.js` 322-324 | `prepararUbicacion`, `prepararManual`, `prepararInstalacion` |
| 9 | `app.js` | Navegador | Pide registrar el worker | `app.js` 308-314 | `navigator.serviceWorker.register('./sw.js')` |
| 10 | Navegador | `sw.js` | Instala y guarda archivos | `sw.js` 15-22 | Evento `install` |
| 11 | Aplicación | Geolocation API | No ocurre | — | No existe llamada en el arranque |

El orden entre los dos scripts está garantizado: el navegador no empieza `app.js` hasta terminar `geo-helper.js`, porque no llevan `async` ni `defer`. CSS, manifiesto e iconos pueden descargarse en paralelo con ese trabajo. El `install` del Service Worker también es posterior y asíncrono.

## D. Recorrido en Cursor

1. Abre `index.html`.
2. Ctrl + F: `boton-adjuntar`. Está en la línea 34, dentro de `#tarjeta-estado`.
3. Ctrl + F: `hidden`. Verás consentimiento, resultados, selector, campo “otra zona”, aviso iOS y el botón Instalar.
4. Baja a las líneas 92-93.
5. Abre `geo-helper.js`. Comprueba que no hay ninguna llamada al final del archivo: solo funciones.
6. Abre `app.js` y ve a la línea 317.
7. Abre `styles.css` línea 1. Esa regla es la que hace desaparecer lo que tenga `hidden`.

## E. Fragmentos en orden de ejecución

Primero el HTML declara la pantalla y los scripts.

```30:37:index.html
      <section class="tarjeta" id="tarjeta-estado" data-estado="inicial">
        <p class="etiqueta">Estado</p>
        <h2 id="estado-titulo">Ubicación no solicitada</h2>
        <p id="estado-mensaje">Pulsa el botón para adjuntar tu ubicación al reporte técnico.</p>
        <button id="boton-adjuntar" class="boton boton-principal" type="button">Adjuntar mi ubicación</button>
      </section>

      <button id="boton-manual" class="boton boton-secundario" type="button">Seleccionar zona manualmente</button>
```

```92:93:index.html
  <script src="./geo-helper.js"></script>
  <script src="./app.js"></script>
```

Esas dos etiquetas sí están en la implementación actual, en ese orden.

`geo-helper.js` declara. Declarar guarda la función en el entorno global del documento. No pide ubicación.

```52:60:geo-helper.js
function consultarEstadoPermisoGeo() {
  if (!('permissions' in navigator)) {
    return Promise.resolve('prompt');
  }

  return navigator.permissions.query({ name: 'geolocation' })
    .then((resultado) => resultado.state)
    .catch(() => 'prompt');
}
```

Después `app.js` sí ejecuta, porque estas líneas no están dentro de una función:

```317:325:app.js
mostrarEstado(
  'inicial',
  'Ubicación no solicitada',
  'Pulsa el botón para adjuntar tu ubicación al reporte técnico.'
);
prepararUbicacion();
prepararManual();
prepararInstalacion();
registrarServiceWorker();
```

`mostrarEstado` escribe en `#estado-titulo` y `#estado-mensaje`, y pone `data-estado="inicial"`. `prepararUbicacion` solo registra listeners. El siguiente archivo que interviene, ya en segundo plano, es `sw.js`.

Un script clásico comparte el mismo entorno global. Por eso `app.js` puede llamar `consultarEstadoPermisoGeo` sin `import`. Un módulo ES usaría `export` e `import` y no compartiría las funciones por el simple hecho de cargar dos etiquetas. Este proyecto no es un módulo ES.

Si se invierte el orden de las etiquetas, el arranque de `app.js` no llama al helper. Las llamadas al helper están dentro de los clics, líneas 212, 162 y 232. Con scripts bloqueantes, el segundo archivo termina antes de que el usuario pueda pulsar. Por eso invertirlos no produce por sí solo un error inmediato en este código. El orden actual sigue siendo el contrato de la práctica y protege cualquier llamada futura durante la carga.

Si `geo-helper.js` no se descarga, el clic de Adjuntar entra al `try` de la línea 211. Llamar a una función inexistente lanza `ReferenceError`, el `catch` lo convierte en `Promise.resolve('prompt')` y aparece la tarjeta. El clic de Compartir ya no tiene esa red: `pedirUbicacion` desactiva los botones en la línea 154 y después llama `obtenerUbicacionActual`. Si esa función no existe, la excepción ocurre con `solicitando === true` y los botones siguen deshabilitados. Es una limitación real.

No se solicita geolocalización al cargar porque ninguna línea de las 317-325 llama a `pedirUbicacion` ni a `getCurrentPosition`.

## F. Comprobación

Acción esperada, no una medición nueva de este documento: abre `http://localhost:8000` o la Pages ya comprobada con HEAD. Antes de pulsar nada, el título debe decir “Ubicación no solicitada” y no debe aparecer el diálogo de ubicación. En DevTools, pestaña Red, filtra por `geo-helper.js` y confirma que se pidió antes que `app.js`.

Durante el desarrollo sí se simuló en Chrome headless la carga inicial: el título era “Ubicación no solicitada”, consentimiento y selector seguían ocultos, y no hubo llamada a `getCurrentPosition`. Eso no sustituye una prueba tuya en clase.

## G. Defensa anticipada

Pregunta: ¿qué pasa al abrir la página?

Respuesta: se construye la interfaz, se declaran las funciones del helper, se registran los clics y el Service Worker. No se pide la ubicación.

Señal: `index.html` 92-93 y `app.js` 317-325.

Seguimiento: ¿declarar es lo mismo que ejecutar?

Respuesta: no. `function consultarEstadoPermisoGeo` queda guardada. Solo corre cuando el listener de la línea 212 la llama.

Demo: recarga y muestra que no aparece el diálogo del navegador.

## H. Si se elimina el arranque

Si se borran las líneas 317-321, el HTML inicial seguiría diciendo “Ubicación no solicitada”, porque ese texto también está en `index.html` 32-33. Si se borra `prepararUbicacion()`, el botón existe pero no tiene listener: pulsarlo no hace nada.

---

# Capítulo 3 — Arquitectura modular: geo-helper.js

## A. Concepto

Un helper, en este proyecto, es un archivo con funciones reutilizables de una sola tarea. Encapsular la API significa esconder `getCurrentPosition`, sus callbacks y sus códigos numéricos detrás de una promesa y de mensajes en español.

`geo-helper.js` no sabe qué es un reporte técnico, no conoce `#valor-latitud` y no decide si hay que mostrar el selector. Devuelve datos o un `Error`. `app.js` decide la pantalla.

Separar archivos no es un módulo ES. Tampoco hay clases ni capas con nombres de arquitectura. Hay dos scripts clásicos y tres funciones globales.

Otro proyecto podría copiar `geo-helper.js`, cargarlo antes y llamar:

```javascript
obtenerUbicacionActual({ timeout: 15000 })
```

Esa llamada no existe en GeoView. Sirve para entender la reutilización: el helper acepta un objeto de opciones y no necesita saber para qué se usará el resultado.

## B. Diagrama de responsabilidades

```mermaid
sequenceDiagram
  autonumber
  participant A as "app.js"
  participant G as "geo-helper.js"
  participant API as "APIs del navegador"
  participant D as "DOM"
  A->>G: consultarEstadoPermisoGeo
  G->>API: consulta el permiso
  API-->>G: state
  G-->>A: granted denied o prompt
  A->>D: muestra u oculta tarjetas
  A->>G: obtenerUbicacionActual opciones
  G->>API: getCurrentPosition
  API-->>G: posicion o error numerico
  G-->>A: objeto normalizado o Error
  A->>D: pinta coordenadas o abre el selector
```

## C. Correspondencia

| Paso | Emisor | Receptor | Acción | Archivo y líneas | Instrucción |
|---|---|---|---|---|---|
| 1 | `app.js` | Helper | Pide el estado | `app.js` 212 | `consultarEstadoPermisoGeo()` |
| 2 | Helper | Permissions API | Consulta | `geo-helper.js` 57 | `permissions.query` |
| 3 | Helper | `app.js` | Devuelve un texto | `geo-helper.js` 54, 58 o 59 | `'prompt'` o `resultado.state` |
| 4 | `app.js` | DOM | Cambia `hidden` o pide lectura | `app.js` 216-228 | `if (estado === ...)` |
| 5 | `app.js` | Helper | Pide coordenadas | `app.js` 162 | `obtenerUbicacionActual(...)` |
| 6 | Helper | Geolocation API | Registra callbacks | `geo-helper.js` 35 | `getCurrentPosition` |
| 7 | Helper | `app.js` | Resuelve o rechaza | `geo-helper.js` 37 o 45 | `resolve` o `reject` |
| 8 | `app.js` | DOM | Muestra el resultado | `app.js` 168 o 175-176 | `mostrarLectura` o `mostrarSelectorManual` |

## D. Recorrido

1. Abre `geo-helper.js`.
2. Ctrl + F: `function `. Aparecen exactamente tres: líneas 1, 14 y 52.
3. Busca `document` o `getElementById` en ese archivo. No hay coincidencias: el helper no conoce el HTML.
4. Abre `app.js` y busca `obtenerUbicacionActual`. Solo está en la línea 162.
5. Busca `consultarEstadoPermisoGeo`. Solo está en la línea 212.

## E. Las tres funciones, línea por línea

### `traducirErrorGeolocalizacion(error)`

```1:12:geo-helper.js
function traducirErrorGeolocalizacion(error) {
  switch (error.code) {
    case 1:
      return 'Permiso de ubicación denegado. Puedes ingresar tu zona manualmente.';
    case 2:
      return 'No fue posible determinar tu ubicación (señal GPS o Wi-Fi no disponible).';
    case 3:
      return 'Se agotó el tiempo de espera intentando obtener las coordenadas.';
    default:
      return 'Ocurrió un error inesperado al consultar la ubicación.';
  }
}
```

Recibe el objeto de error de la API. Lee `error.code`. `switch` compara ese número. Cada `case` regresa un texto y termina la función. `default` cubre cualquier otro código. La llama únicamente el callback de error, línea 45. Devuelve un string. No modifica la pantalla.

### `obtenerUbicacionActual(opcionesPersonalizadas)`

Líneas 14-50. El detalle de cada bloque está en el capítulo 6. Aquí importa el contrato: recibe un objeto de opciones o, si alguien la llamara sin argumento, `undefined`. `Object.assign` ignora un origen `undefined`, así que sobrevivirían los valores base. En GeoView siempre recibe el objeto de `opcionesParaEsteEquipo()`. Devuelve una promesa. El éxito trae `{ latitud, longitud, precisionMetros, timestamp }`. El fallo trae un `Error` cuyo `message` ya está en español.

### `consultarEstadoPermisoGeo()`

Líneas 52-60, citadas arriba. No recibe parámetros. Devuelve una promesa de string. No abre el diálogo ni pide coordenadas.

## F. Comprobación

En la consola, después de cargar la página, escribe `typeof obtenerUbicacionActual`. El resultado esperado es `"function"`, porque el script clásico la dejó global. No pulses Enter sobre `obtenerUbicacionActual()` si no quieres saltarte el aviso visual: esa llamada sí pediría ubicación.

## G. Defensa anticipada

Pregunta: ¿por qué el helper no modifica el HTML?

Respuesta: para poder reutilizarlo. Devuelve datos o un error. `app.js` es quien conoce los id.

Señal: ausencia de `document` en `geo-helper.js`; presencia de `getElementById` en `mostrarLectura`, `app.js` 105-118.

Seguimiento: ¿entonces es un módulo de `import`?

Respuesta: no. Son funciones globales cargadas con dos etiquetas `script`.

## H. Si todo viviera en app.js

La aplicación podría funcionar, pero la práctica pide el helper reusable. Mezclar `getCurrentPosition` con `hidden` obligaría a copiar callbacks en cada pantalla nueva.

## Tabla del helper

| Función | Responsabilidad | Parámetros | Retorno | Quién la llama | Quién consume el resultado |
|---|---|---|---|---|---|
| `traducirErrorGeolocalizacion` | Texto español según `error.code` | Objeto con `code` | String | Callback de error, línea 45 | `new Error(...)` y luego `.catch` |
| `obtenerUbicacionActual` | Una lectura envuelta en promesa | Objeto de opciones | Promesa | `pedirUbicacion`, línea 162 | `.then` línea 162 y `.catch` línea 169 |
| `consultarEstadoPermisoGeo` | Leer el permiso | Ninguno | Promesa de `'granted'`, `'denied'` o `'prompt'` | Clic de Adjuntar, línea 212 | `.then` línea 216 |

---

# Capítulo 4 — Consulta del estado del permiso

## A. Concepto

`navigator` es el objeto JavaScript del navegador. `navigator.permissions` es la API de permisos, si ese navegador la tiene. `query` pregunta por un permiso concreto. `{ name: 'geolocation' }` significa “el permiso de ubicación”. No significa “dame las coordenadas”.

`query()` devuelve de inmediato una promesa. Más tarde, `.then` recibe un objeto. De ese objeto el helper solo guarda `resultado.state`.

## B. Diagrama de secuencia

```mermaid
sequenceDiagram
  autonumber
  actor U as "Usuario"
  participant D as "boton-adjuntar"
  participant A as "app.js"
  participant G as "geo-helper.js"
  participant P as "navigator.permissions"
  participant N as "Navegador"
  U->>D: clic
  D->>A: listener click línea 206
  alt solicitando es true
    A-->>U: return sin consultar
  else puede consultar
    A->>G: consultarEstadoPermisoGeo
    alt no existe permissions
      G-->>A: promesa ya resuelta con prompt
    else query disponible
      G->>P: query name geolocation
      P->>N: lee el permiso guardado
      N-->>P: state
      P-->>G: resultado
      G-->>A: devuelve el estado
    else query rechaza
      G-->>A: catch devuelve prompt
    end
    A->>A: if granted denied o el resto
  end
```

## C. Correspondencia

| Paso | Emisor | Receptor | Acción | Archivo y líneas | Instrucción |
|---|---|---|---|---|---|
| 1 | Usuario | Botón | Clic | `index.html` 34 | `#boton-adjuntar` |
| 2 | DOM | `app.js` | Entrega el evento | `app.js` 206 | `addEventListener('click', ...)` |
| 3 | `app.js` | `app.js` | Corta si ya hay lectura | `app.js` 208-210 | `if (solicitando) return` |
| 4 | `app.js` | Helper | Llama la consulta | `app.js` 212 | `consultarEstadoPermisoGeo()` |
| 5 | Helper | Helper | Comprueba la API | `geo-helper.js` 53-55 | `if (!('permissions' in navigator))` |
| 6 | Helper | Navegador | Pide el estado | `geo-helper.js` 57 | `query({ name: 'geolocation' })` |
| 7 | Navegador | Helper | Entrega `resultado` | `geo-helper.js` 58 | `.then((resultado) => resultado.state)` |
| 8 | Helper | `app.js` | Promesa de string | `app.js` 216 | `consulta.then(function (estado)` |
| 9 | `app.js` | `app.js` | Elige camino | `app.js` 217-225 | Tres ramas |
| Diálogo nativo | Navegador | Usuario | No ocurre en esta secuencia | No hay instrucción aquí | `query` no muestra el diálogo |

## D. Recorrido físico, en el orden pedido

1. `index.html` línea 34: el botón.
2. `app.js` línea 206: el listener. Ctrl + F: `boton-adjuntar`.
3. Línea 212: la llamada.
4. `geo-helper.js` línea 52: la declaración.
5. Línea 53: disponibilidad.
6. Línea 57: `query`.
7. El objeto `{ name: 'geolocation' }` está en esa misma línea.
8. Lo que se devuelve de inmediato es la promesa de `query`, o `Promise.resolve('prompt')`.
9. Línea 58: el callback `.then`.
10. `resultado.state` es la única propiedad leída.
11. Ese string vuelve a `app.js`.
12. Línea 216: el parámetro se llama `estado`.
13. Líneas 217, 221 y 225: `granted`, `denied` y cualquier otro valor, tratado como aviso previo.

`Promise.resolve('prompt')` fabrica una promesa ya cumplida. No escribe nada en los permisos reales del navegador. `.catch(() => 'prompt')` cubre el rechazo de `query`. El `try/catch` de `app.js` 211-215 cubre un fallo síncrono, por ejemplo una implementación rara que lance en vez de rechazar la promesa.

Quien conoce el estado es el navegador. Quien decide la tarjeta es `app.js`.

## E. Fragmentos conectados

Ida, de la interfaz al helper:

```206:228:app.js
  document.getElementById('boton-adjuntar').addEventListener('click', function () {
    var consulta;
    if (solicitando) {
      return;
    }
    try {
      consulta = consultarEstadoPermisoGeo();
    } catch (error) {
      consulta = Promise.resolve('prompt');
    }
    consulta.then(function (estado) {
      if (estado === 'granted') {
        pedirUbicacion();
        return;
      }
      if (estado === 'denied') {
        mostrarPermisoDenegado();
        return;
      }
      document.getElementById('tarjeta-consentimiento').hidden = false;
    }).catch(function () {
      document.getElementById('tarjeta-consentimiento').hidden = false;
    });
  });
```

Regreso: el helper no llama a `app.js`. Cumple la promesa y el `.then` de arriba continúa. Si `estado` no es `granted` ni `denied`, la línea 225 muestra la tarjeta. El HTML de esa tarjeta es:

```39:44:index.html
      <section class="tarjeta" id="tarjeta-consentimiento" hidden>
        <h2>Compartir ubicación</h2>
        <p>Necesitamos tu ubicación aproximada para adjuntar las coordenadas al reporte técnico. Tu ubicación se mostrará únicamente en esta aplicación y no se enviará a servidores externos.</p>
        <button id="boton-compartir" class="boton boton-principal" type="button">Compartir mi ubicación</button>
        <button id="boton-cancelar" class="boton boton-secundario" type="button">Cancelar</button>
      </section>
```

`styles.css` líneas 1-3 obligan a que `[hidden]` no se vea.

## F. Comprobación

En consola:

```javascript
navigator.permissions.query({ name: 'geolocation' })
  .then(resultado => console.log(resultado.state))
```

Debes ver `granted`, `denied` o `prompt`. No deben aparecer coordenadas. En Safari esta API puede no existir; entonces el helper, no este comando, usa `'prompt'`.

Resultado ya simulado en Chrome headless durante el desarrollo: con el permiso en `prompt`, el primer clic mostró `#tarjeta-consentimiento` y no llamó a `getCurrentPosition`. Compruébalo tú en clase restableciendo el permiso del sitio.

## G. Defensa anticipada

Pregunta: ¿consultar el permiso lo solicita?

Respuesta: no. `query` lee un estado. El diálogo lo muestra el navegador cuando más adelante corre `getCurrentPosition` y el estado sigue siendo `prompt`.

Señal: `geo-helper.js` 57-58 frente a la línea 35.

Seguimiento: ¿`prompt` significa que ya me dieron permiso?

Respuesta: no. Significa que el navegador todavía no tiene una decisión guardada.

Seguimiento: ¿`Promise.resolve('prompt')` cambia el permiso?

Respuesta: no. Solo permite que `app.js` entre a la rama del aviso.

Si el permiso cambia después de la consulta, la lectura real puede fallar con código 1. Ese caso lo atiende el callback de error, no esta consulta.

## H. Si se elimina la consulta

Si se borra `consultarEstadoPermisoGeo` y el clic llama directo a `pedirUbicacion`, desaparece el aviso previo en el estado `prompt`. El navegador podría mostrar su diálogo en el primer clic. Eso rompe el flujo pedido por la práctica.

---

# Capítulo 5 — Consentimiento previo y los tres estados

Hay tres permisos distintos que conviene no mezclar:

- El texto de `#tarjeta-consentimiento` es una decisión de interfaz. Lo controla `app.js`.
- El diálogo del navegador es el permiso del sitio. Lo controla el navegador.
- El interruptor de ubicación del teléfono es el permiso del sistema operativo. La página no lo cambia.

## Escenario A — `granted`

```mermaid
sequenceDiagram
  autonumber
  actor U as "Usuario"
  participant A as "app.js"
  participant G as "geo-helper.js"
  participant N as "Navegador"
  participant SO as "Proveedor"
  U->>A: clic Adjuntar
  A->>G: consultarEstadoPermisoGeo
  G-->>A: granted
  A->>A: pedirUbicacion línea 218
  A->>G: obtenerUbicacionActual
  G->>N: getCurrentPosition
  alt el proveedor responde
    SO-->>N: posicion
    N-->>A: then datos
  else no hay lectura
    SO-->>N: error
    N-->>A: catch y selector
  end
```

| Paso | Emisor | Receptor | Acción | Archivo y líneas | Instrucción |
|---|---|---|---|---|---|
| 1 | Usuario | `app.js` | Clic | `app.js` 206 | listener |
| 2 | Helper | `app.js` | Estado `granted` | `geo-helper.js` 58 | `resultado.state` |
| 3 | `app.js` | `pedirUbicacion` | Salta el aviso | `app.js` 217-219 | `if (estado === 'granted')` |
| 4 | Proveedor | Callback | Posición o error | No es código nuestro | El sistema calcula o falla |
| 5 | `app.js` | DOM | Resultados o Plan B | `app.js` 168 o 175-176 | `mostrarLectura` o `mostrarSelectorManual` |

Tener `granted` no garantiza coordenadas. Falta señal, el tiempo de 8000 ms puede agotarse, o el proveedor puede responder con un error 2.

En este camino, `pedirUbicacion()` corre dentro de `.then`, cuando el clic original ya terminó. En iPhone, un permiso nuevo debe nacer de un clic directo. Si el permiso ya estaba concedido, la lectura normalmente continúa. La llamada que sí está dentro del clic es la de Compartir, capítulo siguiente. Esa diferencia está implementada y hay que saber decirla.

## Escenario B — `prompt`

```mermaid
sequenceDiagram
  autonumber
  actor U as "Usuario"
  participant A as "app.js"
  participant G as "geo-helper.js"
  participant D as "DOM"
  participant N as "Navegador"
  U->>A: primer clic Adjuntar
  A->>G: consultarEstadoPermisoGeo
  G-->>A: prompt
  A->>D: tarjeta-consentimiento hidden false
  Note over G,N: getCurrentPosition todavía no existe en este tramo
  alt Cancelar
    U->>A: clic boton-cancelar
    A->>D: oculta aviso y muestra selector
  else Compartir
    U->>A: clic boton-compartir
    A->>G: pedirUbicacion y obtenerUbicacionActual
    G->>N: getCurrentPosition
    alt Permite
      N-->>G: callback de éxito
    else Niega
      N-->>G: callback código 1
    end
  end
```

| Paso | Emisor | Receptor | Acción | Archivo y líneas | Instrucción |
|---|---|---|---|---|---|
| 1 | Usuario | `#boton-adjuntar` | Primer clic | `index.html` 34 | Botón |
| 2 | `app.js` | Helper | Consulta | `app.js` 212 | `consultarEstadoPermisoGeo()` |
| 3 | Helper | `app.js` | `prompt` | `geo-helper.js` 54 o 59 | Respuesta segura |
| 4 | `app.js` | `#tarjeta-consentimiento` | La muestra | `app.js` 225 | `hidden = false` |
| 5 | Usuario | `#boton-compartir` | Segundo clic | `index.html` 42 | Botón |
| 6 | `app.js` | `pedirUbicacion` | Inicia lectura | `app.js` 231-232 | listener directo |
| 7 | Helper | Geolocation API | Aquí empieza la solicitud real | `geo-helper.js` 35 | `getCurrentPosition` |
| 8 | Navegador | Usuario | Diálogo nativo, si el permiso sigue en prompt | No hay instrucción que dibuje ese diálogo | Lo hace el navegador |

El primer clic informa. El segundo pide. La instrucción exacta donde nace la solicitud de coordenadas es `navigator.geolocation.getCurrentPosition` en `geo-helper.js` línea 35, alcanzada desde `app.js` línea 162.

Recorrido: Ctrl + F `boton-compartir` en `index.html` línea 42, luego en `app.js` línea 231, luego `pedirUbicacion` línea 146, luego `obtenerUbicacionActual` línea 162, luego el helper línea 14 y finalmente la línea 35.

## Escenario C — `denied`

```mermaid
sequenceDiagram
  autonumber
  actor U as "Usuario"
  participant A as "app.js"
  participant G as "geo-helper.js"
  participant P as "Permissions API"
  participant D as "DOM"
  U->>A: clic Adjuntar
  A->>G: consultarEstadoPermisoGeo
  G->>P: query
  P-->>A: denied
  A->>A: mostrarPermisoDenegado
  A->>D: mensaje de ajustes
  A->>D: tarjeta-manual hidden false
  Note over G: getCurrentPosition no se ejecuta
```

| Paso | Emisor | Receptor | Acción | Archivo y líneas | Instrucción |
|---|---|---|---|---|---|
| 1 | `app.js` | Helper | Consulta | `app.js` 212 | llamada |
| 2 | Helper | `app.js` | `denied` | `geo-helper.js` 58 | `resultado.state` |
| 3 | `app.js` | `mostrarPermisoDenegado` | Entra a la rama | `app.js` 221-223 | `if (estado === 'denied')` |
| 4 | `app.js` | DOM | Texto de ajustes y selector | `app.js` 136-144 | `mostrarPermisoDenegado` |

No se vuelve a pedir el permiso porque el navegador, con el sitio bloqueado, no mostraría otra vez el diálogo. La persona lo cambia en el candado de la barra de direcciones o en los ajustes del sistema.

Este camino es distinto de negar el diálogo nativo. Negar el diálogo ocurre después de `getCurrentPosition` y llega como código 1. El permiso ya denegado nunca llama a esa API. Los dos terminan mostrando el selector, pero el mensaje no es el mismo: el primero habla de los ajustes del navegador; el segundo usa la frase de `traducirErrorGeolocalizacion` para el código 1.

## Cancelar

```235:243:app.js
  document.getElementById('boton-cancelar').addEventListener('click', function () {
    ocultarConsentimiento();
    mostrarSelectorManual();
    mostrarEstado(
      'inicial',
      'Ubicación no solicitada',
      'Puedes elegir una zona manualmente.'
    );
  });
```

`ocultarConsentimiento` pone `hidden = true` en la tarjeta del aviso, línea 56. `mostrarSelectorManual` pone `hidden = false` en `#tarjeta-manual`, líneas 49-52. No hay llamada al helper.

## F. Comprobación

Para ver `prompt`: icono del candado, permisos del sitio, restablece Ubicación. Recarga. Primer clic: aparece “Compartir ubicación” y no el diálogo del sistema. Segundo clic: aparece el diálogo. Cancelar, en una prueba aparte, debe abrir “Selección manual”.

El desarrollo simuló en Chrome estos tres estados y la cancelación. La simulación de `denied` comprobó que `getCurrentPosition` no se llamaba. Repítelo en tu navegador antes de la defensa; esa repetición será tu prueba física.

## G. Defensa anticipada

Pregunta: ¿quién muestra el diálogo nativo?

Respuesta: el navegador, y solo después de `getCurrentPosition` si todavía debe preguntar. Mi tarjeta la muestro yo con `hidden = false`.

Señal: `app.js` 225 y `geo-helper.js` 35.

Seguimiento: ¿JavaScript puede aceptarse el permiso?

Respuesta: no. Solo el usuario, en el diálogo del navegador o en los ajustes.

## H. Si se quita el aviso

Borrar la línea 225 y llamar siempre a `pedirUbicacion` elimina el consentimiento informado. El primer clic dispararía la API.

---

# Capítulo 6 — Obtener ubicación: recorrido completo

## A. Concepto

Este capítulo sigue una lectura exitosa desde el clic de confirmación hasta el texto visible en la tarjeta de resultados.

## B. Diagrama de secuencia

```mermaid
sequenceDiagram
  autonumber
  actor U as "Usuario"
  participant D as "DOM"
  participant A as "app.js"
  participant G as "geo-helper.js"
  participant P as "Promise"
  participant Geo as "getCurrentPosition"
  participant N as "Navegador"
  participant SO as "Proveedor"
  U->>D: clic Compartir o Adjuntar si ya era granted
  D->>A: pedirUbicacion
  A->>A: opcionesParaEsteEquipo
  A->>G: obtenerUbicacionActual objeto
  G->>G: mezcla las opciones
  G->>P: new Promise executor
  P-->>A: promesa pending
  A->>A: registra then y catch
  G->>Geo: éxito, error, opciones
  Note over A,D: la interfaz ya dice Solicitando ubicación
  Geo->>N: solicita una lectura
  N->>SO: el proveedor calcula
  SO-->>N: coords y timestamp
  N->>G: ejecuta callback de éxito
  G->>P: resolve objeto normalizado
  P->>A: then datos
  A->>A: clasificarPrecision
  A->>D: mostrarLectura escribe los id
```

## C. Correspondencia

| Paso | Emisor | Receptor | Acción | Archivo y líneas | Instrucción |
|---|---|---|---|---|---|
| 1 | Usuario | DOM | Confirma | `index.html` 34 o 42 | Botón real según el estado |
| 2 | `app.js` | `pedirUbicacion` | Arranca la lectura | `app.js` 218 o 232 | Llamada |
| 3 | `app.js` | Helper | Arma opciones | `app.js` 30-35 y 162 | `opcionesParaEsteEquipo()` |
| 4 | Helper | Objeto `opciones` | Mezcla defaults | `geo-helper.js` 15-22 | `Object.assign` |
| 5 | Helper | `app.js` | Devuelve promesa pending | `geo-helper.js` 24 | `return new Promise` |
| 6 | `app.js` | Promesa | Registra consumidores | `app.js` 162 y 169 | `.then` y `.catch` |
| 7 | Helper | API | Registra callbacks | `geo-helper.js` 35-48 | Tres argumentos |
| 8 | Navegador y proveedor | Callback | Entregan `posicion` | No hay instrucción que calcule el punto | Callback de la línea 36 |
| 9 | Helper | Promesa | Cumple | `geo-helper.js` 37-42 | `resolve({...})` |
| 10 | Promesa | `app.js` | Entrega `datos` | `app.js` 162 | `function (datos)` |
| 11 | `app.js` | DOM | Pinta | `app.js` 105-118 | `mostrarLectura` |
| 12 | CSS | Pantalla | Color | `styles.css` 217-223 y 275-281 | `.alta` o `.aproximada` |

## D. Recorrido

1. Abre `app.js`. Ctrl + F: `function pedirUbicacion`.
2. Baja hasta la línea 162.
3. Ctrl + clic o búsqueda de `obtenerUbicacionActual` y abre `geo-helper.js` línea 14.
4. Sigue hasta `resolve` en la línea 37.
5. Vuelve a `app.js` línea 162, entra a `mostrarLectura` línea 105.
6. Abre `index.html` y busca `valor-latitud`, línea 49.
7. Abre `styles.css` y busca `.indicador.alta`, línea 217.

## E. Bloques de ejecución

La única llamada real a `obtenerUbicacionActual` está en `pedirUbicacion`. Hay dos formas de llegar a `pedirUbicacion`: línea 218 si el estado fue `granted`, y línea 232 si pulsaron Compartir. No hay otra.

```146:178:app.js
function pedirUbicacion() {
  var turno;
  if (solicitando) {
    return;
  }
  solicitando = true;
  turnoLectura = turnoLectura + 1;
  turno = turnoLectura;
  ocultarConsentimiento();
  bloquearLectura(true);
  mostrarEstado(
    'solicitando',
    'Solicitando ubicación',
    'Consultando la ubicación del dispositivo. Esto puede tardar unos segundos.'
  );

  obtenerUbicacionActual(opcionesParaEsteEquipo()).then(function (datos) {
    if (turno !== turnoLectura) {
      return;
    }
    solicitando = false;
    bloquearLectura(false);
    mostrarLectura(datos);
  }).catch(function (error) {
    if (turno !== turnoLectura) {
      return;
    }
    solicitando = false;
    bloquearLectura(false);
    mostrarEstado('error', 'Error de ubicación', error.message);
    mostrarSelectorManual();
  });
}
```

Quién ejecuta `pedirUbicacion`: el listener, de forma síncrona. En ese momento `solicitando` pasa a `true`, los botones `#boton-adjuntar` y `#boton-compartir` quedan `disabled`, y el título cambia. El argumento que viaja al helper es el retorno de `opcionesParaEsteEquipo()`: `{ enableHighAccuracy: false }` si `pareceEscritorio()` es verdadero, o `{}` en caso contrario.

```14:49:geo-helper.js
function obtenerUbicacionActual(opcionesPersonalizadas) {
  const opciones = Object.assign(
    {
      enableHighAccuracy: true,
      timeout: 8000,
      maximumAge: 30000
    },
    opcionesPersonalizadas
  );

  return new Promise((resolve, reject) => {
    if (window.isSecureContext === false) {
      reject(new Error('La geolocalización requiere un contexto seguro (HTTPS o localhost).'));
      return;
    }

    if (!('geolocation' in navigator)) {
      reject(new Error('Este navegador no soporta la API de Geolocalización.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        resolve({
          latitud: posicion.coords.latitude,
          longitud: posicion.coords.longitude,
          precisionMetros: Math.round(posicion.coords.accuracy),
          timestamp: posicion.timestamp
        });
      },
      (error) => {
        reject(new Error(traducirErrorGeolocalizacion(error)));
      },
      opciones
    );
  });
}
```

`return new Promise` devuelve ya una promesa en estado pending. `resolve` y `reject` son funciones que entrega el propio `new Promise`. El executor, la flecha `(resolve, reject) => { ... }`, corre en ese instante, antes de que `pedirUbicacion` llegue a `.then`. Por eso las validaciones y el registro de `getCurrentPosition` ocurren antes de enganchar los manejadores. Cuando después se llama `resolve`, la promesa ya tiene un `.then` esperando, porque `.then` se registra en la misma vuelta, justo después de que el executor terminó de registrar los callbacks.

Ejemplo de objeto final en una laptop detectada como escritorio:

```javascript
{
  enableHighAccuracy: false,
  timeout: 8000,
  maximumAge: 30000
}
```

En un Android o iPhone detectado por las funciones de `app.js`, `opcionesPersonalizadas` es `{}` y el objeto final conserva `enableHighAccuracy: true`.

`getCurrentPosition` recibe tres argumentos: callback de éxito, callback de error y `opciones`. Su retorno inmediato es vacío. No devuelve coordenadas ni una promesa. Quien ejecuta el callback de éxito es el navegador, más tarde.

`posicion` es un `GeolocationPosition`. `posicion.coords` es un `GeolocationCoordinates`. `posicion.coords.latitude` y `longitude` son números decimales. `accuracy` es un radio en metros. `timestamp` es milisegundos desde el 1 de enero de 1970. `Math.round` convierte la precisión al entero más cercano: 141 se queda 141; 29.6 se convierte en 30; 29.4 se convierte en 29.

El objeto que entra a `resolve` ya no se llama `coords`. Usa nombres en español y no incluye altitud, rumbo ni velocidad.

El `.then` recibe ese objeto con el nombre `datos`. Si el turno sigue vigente, llama `mostrarLectura(datos)`.

```105:118:app.js
function mostrarLectura(datos) {
  var clase = clasificarPrecision(datos.precisionMetros);
  document.getElementById('tarjeta-manual').hidden = true;
  document.getElementById('bloque-manual').hidden = true;
  document.getElementById('valor-zona').textContent = '';
  document.getElementById('bloque-coordenadas').hidden = false;
  document.getElementById('valor-latitud').textContent = Number(datos.latitud).toFixed(6);
  document.getElementById('valor-longitud').textContent = Number(datos.longitud).toFixed(6);
  document.getElementById('valor-precision').textContent = datos.precisionMetros + ' m';
  document.getElementById('valor-fecha').textContent = formatearFecha(datos.timestamp);
  document.getElementById('indicador-calidad').className = 'indicador ' + clase.nivel;
  document.getElementById('texto-calidad').textContent = clase.texto;
  document.getElementById('tarjeta-resultado').hidden = false;
  mostrarEstado(clase.clave, clase.titulo, 'La lectura está lista para el reporte técnico.');
}
```

Esos id viven en `index.html` 46-59. `toFixed(6)` devuelve un string de seis decimales. `formatearFecha`, líneas 70-76, hace `new Date(marca)` y `toLocaleString('es-MX')`. La clase `alta` o `aproximada` la pinta `styles.css`:

```217:223:styles.css
.indicador.alta {
  color: #3dcc84;
}

.indicador.aproximada {
  color: #e6b325;
}
```

El punto de color usa `currentColor`, líneas 209-214, así que hereda el verde o el amarillo. El título del estado usa además `#tarjeta-estado[data-estado="obtenida"]` o `"aproximada"`, líneas 275-281.

## F. Comprobación

Con permiso concedido, pulsa Adjuntar. Debes ver “Solicitando ubicación” y, si el proveedor responde, la tarjeta “Datos de la ubicación”. Señala latitud, longitud, metros, fecha e indicador. En tu laptop ya viste 141 m: el título esperado para ese número es “Ubicación aproximada” y el texto “Ubicación Aproximada (Wi-Fi / IP)”.

Durante el desarrollo, Chrome headless con una ubicación simulada de accuracy 12 mostró “Precisión GPS Alta” y seis decimales. Accuracy 30 y 80 mostraron la clasificación aproximada. Esas coordenadas eran simuladas, no tu lectura de 141 m.

## G. Defensa anticipada

Pregunta: ¿quién ejecuta `resolve`?

Respuesta: el callback de éxito del helper, línea 37. Ese callback lo dispara el navegador cuando ya tiene `posicion`. `app.js` no llama a `resolve`.

Seguimiento: ¿quién recibe el objeto?

Respuesta: el parámetro `datos` del `.then` en `app.js` línea 162, y después `mostrarLectura`.

## H. Si se elimina `resolve`

La promesa se queda pending. `.then` no corre. `solicitando` sigue en `true` y los botones no se rehabilitan, porque esa rehabilitación está dentro de `.then` y `.catch`.

---

# Capítulo 7 — Callbacks, promesas y asincronía

## A. Concepto

Un callback es una función que entregas para que otro la ejecute más tarde. En GeoView, `(posicion) => { ... }` y `(error) => { ... }` son callbacks y también funciones flecha anónimas: no tienen nombre y usan `=>`.

Una promesa es un objeto que hoy está pendiente y mañana queda cumplido o rechazado. `pending` significa que nadie ha llamado todavía a `resolve` o `reject`. `fulfilled` significa que `resolve` ya entregó un valor. `rejected` significa que `reject` entregó el motivo del fallo.

`then` registra qué hacer con el valor. `catch` registra qué hacer con el rechazo. Este proyecto no usa `finally`.

`async/await` también consume promesas, con otra sintaxis. La práctica lo prohíbe. La geolocalización no lo exige. Por eso el código usa `new Promise`, `.then` y `.catch`.

## B. Diagrama de secuencia

```mermaid
sequenceDiagram
  autonumber
  participant A as "app.js"
  participant G as "obtenerUbicacionActual"
  participant P as "Promise"
  participant Geo as "getCurrentPosition"
  participant N as "Navegador"
  A->>G: llamada sincrona
  G->>P: new Promise
  Note over P: el executor corre ya
  G->>Geo: registra callbacks
  P-->>A: retorno inmediato pending
  A->>P: registra then y catch
  Note over A: JavaScript puede seguir pintando Solicitando
  alt lectura correcta
    N->>Geo: ejecuta callback de exito
    Geo->>P: resolve datos
    P->>A: then
    A->>A: mostrarLectura
  else fallo
    N->>Geo: ejecuta callback de error
    Geo->>P: reject Error
    P->>A: catch
    A->>A: mostrarSelectorManual
  end
```

## C. Correspondencia

| Paso | Emisor | Receptor | Acción | Archivo y líneas | Instrucción |
|---|---|---|---|---|---|
| 1 | `pedirUbicacion` | Helper | Llama | `app.js` 162 | `obtenerUbicacionActual(...)` |
| 2 | Helper | Motor de promesas | Crea la promesa | `geo-helper.js` 24 | `new Promise` |
| 3 | Executor | API | Registra callbacks | `geo-helper.js` 35 | `getCurrentPosition` |
| 4 | Helper | `app.js` | Devuelve pending | `geo-helper.js` 24 | `return` |
| 5 | `app.js` | Promesa | Engancha manejadores | `app.js` 162 y 169 | `.then` y `.catch` |
| 6 éxito | Navegador | Flecha de éxito | Más tarde | `geo-helper.js` 36 | `(posicion) =>` |
| 7 éxito | Flecha | Promesa | Cumple | `geo-helper.js` 37 | `resolve` |
| 8 éxito | Promesa | `app.js` | Microtarea | `app.js` 162-168 | `function (datos)` |
| 6 error | Navegador | Flecha de error | Más tarde | `geo-helper.js` 44 | `(error) =>` |
| 7 error | Flecha | Promesa | Rechaza | `geo-helper.js` 45 | `reject` |
| 8 error | Promesa | `app.js` | Microtarea | `app.js` 169-176 | `function (error)` |

## D y E. Orden real

En una sola vuelta síncrona ocurre esto, en este orden:

1. `solicitando = true` y el texto “Solicitando ubicación”.
2. Entra `obtenerUbicacionActual`.
3. `Object.assign` construye `opciones`.
4. Corre el executor: validaciones y `getCurrentPosition`. La API guarda los callbacks y regresa.
5. La función del helper regresa la promesa.
6. `pedirUbicacion` llama `.then` y `.catch`.

Después el hilo queda libre. La página ya muestra el estado de espera. Cuando el proveedor responde, el navegador pone el callback en la cola de tareas. Ese callback llama `resolve` o `reject`. Los manejadores `.then` y `.catch` se ejecutan como microtareas de la promesa: después del callback que las originó y antes de volver a esperar otro clic. Por eso `mostrarLectura` corre sin que tú vuelvas a pulsar.

Camino de éxito: `getCurrentPosition` → flecha de la línea 36 → `resolve` → `.then` de la línea 162 → `mostrarLectura` → `#valor-latitud`.

Camino de error: `getCurrentPosition` → flecha de la línea 44 → `traducirErrorGeolocalizacion` → `reject(new Error(...))` → `.catch` de la línea 169 → `mostrarEstado` y `mostrarSelectorManual`.

## F. Comprobación

En Sources puedes poner un punto de interrupción en `geo-helper.js` línea 37 y otro en `app.js` línea 168. Al obtener una lectura, el depurador debe detenerse primero en `resolve` y después en `mostrarLectura`. Es una comprobación que puedes hacer en clase; este documento no la ejecutó de nuevo.

## G. Defensa anticipada

Pregunta: ¿qué devuelve `getCurrentPosition`?

Respuesta: no devuelve la ubicación. Pide dos callbacks. Quien devuelve la promesa es `obtenerUbicacionActual`.

Seguimiento: ¿por qué uso `.then` si la API no devuelve promesa?

Respuesta: porque yo creé la promesa en la línea 24 y la cumplo con `resolve` cuando el callback de éxito corre.

## H. Qué se rompe si se borra una pieza

| Se elimina | Efecto |
|---|---|
| `return new Promise` | La función devuelve `undefined`. `undefined.then` lanza un error y la interfaz puede quedar bloqueada |
| `resolve` | `.then` nunca corre. La pantalla sigue en “Solicitando ubicación” |
| `reject` | Un fallo de la API no llega a `.catch` si nadie rechaza. El callback de error terminaría sin avisar a `app.js` |
| `.then` | Aunque `resolve` entregue datos, nadie pinta la tarjeta |
| `.catch` | Un rechazo queda sin manejador visible. Los botones no se rehabilitan por la rama de error |
| El `return` después de `reject` en las líneas 27 y 32 | Después de rechazar, el executor seguiría y también llamaría a `getCurrentPosition` |

Si la promesa permanece pending, no hay segundo intento automático. `solicitando` sigue en `true`.

---

# Capítulo 8 — Object.assign y opciones de geolocalización

## A. Concepto

`PositionOptions` tiene tres propiedades que este proyecto usa. Son indicaciones para el navegador, no interruptores de hardware.

## B. Diagrama

```mermaid
sequenceDiagram
  autonumber
  participant A as "opcionesParaEsteEquipo"
  participant G as "obtenerUbicacionActual"
  participant O as "objeto opciones"
  participant API as "getCurrentPosition"
  A-->>G: objeto personalizado o vacio
  G->>O: mezcla la base y las opciones
  O-->>API: tercer argumento
  Note over API: el navegador interpreta el tiempo y la preferencia
```

## C. Correspondencia

| Paso | Emisor | Receptor | Acción | Archivo y líneas | Instrucción |
|---|---|---|---|---|---|
| 1 | `pareceEscritorio` | `opcionesParaEsteEquipo` | Elige el objeto | `app.js` 19-35 | `if` |
| 2 | `pedirUbicacion` | Helper | Lo pasa | `app.js` 162 | argumento |
| 3 | Helper | `opciones` | Copia y pisa | `geo-helper.js` 15-22 | `Object.assign` |
| 4 | Helper | API | Lo entrega | `geo-helper.js` 47 | tercer argumento |

## D y E. La mezcla

```15:22:geo-helper.js
  const opciones = Object.assign(
    {
      enableHighAccuracy: true,
      timeout: 8000,
      maximumAge: 30000
    },
    opcionesPersonalizadas
  );
```

`Object.assign` copia en el primer objeto las propiedades enumerables de los siguientes. Si una propiedad se repite, gana la última fuente.

Entrada de escritorio: `{ enableHighAccuracy: false }`.

Salida:

```javascript
{
  enableHighAccuracy: false,
  timeout: 8000,
  maximumAge: 30000
}
```

Entrada móvil: `{}`. Salida: los tres valores base, con `enableHighAccuracy: true`.

`enableHighAccuracy: true` pide al navegador que prefiera el mejor resultado disponible. No enciende un GPS que el equipo no tiene. Puede tardar más y gastar más batería en un teléfono. `false` pide que no fuerce ese modo. Tampoco promete una respuesta rápida ni evita el código 3.

`timeout: 8000` son 8000 milisegundos, es decir 8 segundos. Lo controla el navegador a partir de la llamada a `getCurrentPosition`. La especificación lo describe como el tiempo máximo para lograr el callback de éxito. Si se vence, y no hubo otro error, el callback de error recibe el código 3. Si el usuario deja el diálogo de permiso sin responder, no debes afirmar que esos 8 segundos siempre incluyen esa espera: distintos navegadores tratan el diálogo de forma distinta y este código no lo configura. Un timeout de 1 ms haría muy probable el código 3. Uno de 60000 dejaría la interfaz bloqueada mucho más tiempo, porque `solicitando` no se apaga hasta el callback.

`maximumAge: 30000` permite reutilizar una lectura que el navegador o el proveedor ya tengan, si tiene como máximo 30 segundos. Cero significaría “no aceptes caché de posición; quiero una lectura nueva”. 60000 aceptaría hasta un minuto. No es Cache Storage. Cache Storage guarda `geo-helper.js`. `maximumAge` habla de una coordenada reciente. El `timestamp` de esa lectura puede ser anterior al clic.

| Configuración | Alta precisión | Espera máxima | Lectura reutilizable | Uso en este proyecto |
|---|---|---|---|---|
| Base del helper | `true` | 8000 ms | 30000 ms | Móvil, porque `app.js` manda `{}` |
| Escritorio detectado | `false` | 8000 ms | 30000 ms | `opcionesParaEsteEquipo` |
| Hipotética `maximumAge: 0` | según el equipo | 8000 ms | ninguna | No está implementada |
| Hipotética `timeout: 60000` | según el equipo | 60 s | 30000 ms | No está implementada |

## F. Comprobación

En una laptop, un punto de interrupción en `geo-helper.js` línea 35 deja ver el tercer argumento. Lo esperado en escritorio es `enableHighAccuracy: false` con `timeout` 8000 y `maximumAge` 30000. Durante el desarrollo, Chrome headless de escritorio mostró exactamente esa combinación. Con un user agent Android simulado, `enableHighAccuracy` quedó en `true`. No es una prueba de un teléfono físico.

## G. Defensa anticipada

Pregunta: ¿`enableHighAccuracy: true` obliga a usar GPS?

Respuesta: no. Es una preferencia. Quien elige la fuente es el proveedor. Yo solo veo `accuracy`.

Seguimiento: ¿qué conserva `Object.assign` en mi laptop?

Respuesta: cambia la alta precisión a `false` y conserva 8000 y 30000.

## H. Si se invierten las fuentes de Object.assign

Si el objeto personalizado fuera el destino y los defaults se copiaran después, `enableHighAccuracy: false` quedaría pisado por `true`. El orden actual es el que permite a `app.js` sustituir una sola propiedad.

---

# Capítulo 9 — Estructura de los datos de ubicación

## A. Concepto

Un objeto es una colección de propiedades con nombre. `posicion.coords` es un objeto dentro de otro. Por eso se escribe `posicion.coords.latitude`: primero el resultado, luego el grupo de coordenadas, luego el número.

El ejemplo siguiente es didáctico. El 141 sí corresponde a la lectura que reportaste en tu laptop. El timestamp `1732920000000` es un valor de estudio, no el reloj de aquella lectura. Representa milisegundos desde el 1 de enero de 1970.

## B. Del navegador al helper

Objeto que entrega el navegador, simplificado para la defensa:

```javascript
{
  coords: {
    latitude: 18.9242,
    longitude: -99.2216,
    accuracy: 141,
    altitude: null,
    altitudeAccuracy: null,
    heading: null,
    speed: null
  },
  timestamp: 1732920000000
}
```

`altitude`, `altitudeAccuracy`, `heading` y `speed` pueden venir `null` o ausentes. GeoView no las lee. No afirmes que siempre vienen.

Objeto que construye el helper antes de `resolve`:

```javascript
{
  latitud: 18.9242,
  longitud: -99.2216,
  precisionMetros: 141,
  timestamp: 1732920000000
}
```

`Math.round(141)` sigue siendo 141. Los nombres cambian a español para que `app.js` no dependa de los nombres ingleses de la API.

## C. Tabla de transformación

| Propiedad original | Propiedad del helper | Tipo tras la transformación | Transformación | Dónde se muestra |
|---|---|---|---|---|
| `coords.latitude` | `latitud` | número y luego string | `toFixed(6)` en `app.js` 111 | `#valor-latitud`, `index.html` 49 |
| `coords.longitude` | `longitud` | número y luego string | `toFixed(6)` en `app.js` 112 | `#valor-longitud`, línea 50 |
| `coords.accuracy` | `precisionMetros` | número entero | `Math.round`, helper línea 40 | `#valor-precision`, línea 51, con el texto `" m"` |
| `timestamp` | `timestamp` | número y luego texto local | `new Date` y `toLocaleString('es-MX')`, `app.js` 70-75 | `#valor-fecha`, línea 52 |
| `altitude` y el resto | No existe | — | No se copian | No hay elemento |

`toFixed(6)` devuelve un string, no un número. `"18.924200"` tiene seis decimales de presentación. Eso no vuelve más precisa una lectura de 141 m. La precisión geográfica es el radio, no la cantidad de decimales.

`formatearFecha` devuelve `'Fecha no disponible'` si `new Date` no puede interpretar el valor. Con un timestamp numérico válido devuelve la fecha y hora locales en formato `es-MX`.

## D. Recorrido

Ctrl + F en el helper: `precisionMetros`. Está en la línea 40. En `app.js`, la misma palabra está en las líneas 79, 106 y 113. En el HTML, el destino visual es `valor-precision`.

## F. Comprobación

Cuando tengas una lectura real, compara los decimales de la pantalla con `toFixed(6)` y los metros con el entero redondeado. No hay en el código un `console.log` permanente del objeto original.

## G. Defensa anticipada

Pregunta: ¿por qué cambias `latitude` por `latitud`?

Respuesta: el helper normaliza la respuesta a un objeto pequeño, en español, con la precisión ya redondeada. La pantalla consume ese objeto, no `posicion.coords`.

Seguimiento: ¿y la altitud?

Respuesta: la API puede traerla, pero mi `resolve` no la copia y no tengo un elemento HTML para ella.

---

# Capítulo 10 — Diagnóstico de precisión

## A. Concepto

`accuracy` es un radio en metros alrededor del punto reportado. La especificación de Geolocalización lo asocia a un nivel de confianza del 95 por ciento: la posición real probablemente cae dentro de ese círculo. No es una promesa de que el punto sea exacto. Un número menor indica un círculo más chico y, en general, una mejor estimación. Quien calcula ese radio es el proveedor. GeoView solo lo redondea y lo clasifica.

La frase “Precisión GPS Alta” es la etiqueta pedida por la práctica cuando el entero es menor que 30. No demuestra que el sensor fuera GPS. “Ubicación Aproximada (Wi-Fi / IP)” tampoco demuestra que la fuente haya sido Wi-Fi o IP. El párrafo `#tarjeta-resultado .aclaracion`, `index.html` líneas 54, lo dice en la propia interfaz.

## B. Diagrama

```mermaid
sequenceDiagram
  autonumber
  participant SO as "Proveedor"
  participant N as "Navegador"
  participant G as "geo-helper.js"
  participant A as "app.js"
  participant CSS as "styles.css"
  participant D as "DOM"
  SO-->>N: accuracy en metros
  N->>G: entrega accuracy
  G->>G: redondea los metros
  G->>A: resolve precisionMetros
  A->>A: clasificarPrecision
  alt metros menor que 30
    A->>D: texto Precision GPS Alta y clase alta
    CSS->>D: color 3dcc84
  else metros igual o mayor que 30
    A->>D: texto Ubicacion Aproximada y clase aproximada
    CSS->>D: color e6b325
  end
```

## C. Correspondencia

| Paso | Emisor | Receptor | Acción | Archivo y líneas | Instrucción |
|---|---|---|---|---|---|
| 1 | Proveedor | `posicion.coords` | Informa el radio | No es código nuestro | `accuracy` |
| 2 | Helper | Objeto normalizado | Redondea | `geo-helper.js` 40 | `Math.round` |
| 3 | Helper | `.then` | Entrega el entero | `geo-helper.js` 37 | `resolve` |
| 4 | `mostrarLectura` | `clasificarPrecision` | Clasifica | `app.js` 78-92 y 106 | `if (metros < 30)` |
| 5 | `app.js` | `#texto-calidad` y `#indicador-calidad` | Escribe texto y clase | `app.js` 115-116 | `className` y `textContent` |
| 6 | CSS | Indicador | Pinta | `styles.css` 217-223 | `.alta` o `.aproximada` |

```78:93:app.js
function clasificarPrecision(metros) {
  if (metros < 30) {
    return {
      clave: 'obtenida',
      titulo: 'Ubicación obtenida',
      texto: 'Precisión GPS Alta',
      nivel: 'alta'
    };
  }
  return {
    clave: 'aproximada',
    titulo: 'Ubicación aproximada',
    texto: 'Ubicación Aproximada (Wi-Fi / IP)',
    nivel: 'aproximada'
  };
}
```

El umbral compara el valor ya redondeado, porque `Math.round` ocurrió en el helper.

| Radio ya redondeado | Condición | Clave | Texto | Clase | Color |
|---|---|---|---|---|---|
| 5 | `5 < 30` | `obtenida` | Precisión GPS Alta | `alta` | `#3dcc84` |
| 12 | `12 < 30` | `obtenida` | Precisión GPS Alta | `alta` | `#3dcc84` |
| 29 | `29 < 30` | `obtenida` | Precisión GPS Alta | `alta` | `#3dcc84` |
| 30 | la condición falla | `aproximada` | Ubicación Aproximada (Wi-Fi / IP) | `aproximada` | `#e6b325` |
| 141 | la condición falla | `aproximada` | Ubicación Aproximada (Wi-Fi / IP) | `aproximada` | `#e6b325` |
| 1000 | la condición falla | `aproximada` | Ubicación Aproximada (Wi-Fi / IP) | `aproximada` | `#e6b325` |

29.6 original se redondea a 30 y cae en aproximada. 29.4 se redondea a 29 y cae en alta. Esa frontera está en el código; no hace falta observarla en un dispositivo para explicarla.

Los círculos siguientes no están a escala entre sí. Si 5 m midiera 2 mm en la hoja, 1000 m mediría 40 cm. Se dibujan para comparar el significado, no el tamaño real.

```text
5 m     (  )           alta
12 m    (    )         alta
29 m    (      )       alta
30 m    (      )       aproximada, justo en el umbral
141 m   (            ) aproximada, tu lectura de laptop
1000 m  (                  ) aproximada
```

Tu 141 m es un círculo casi cinco veces más ancho que el límite de 30 m. Por eso el código no lo trata como alta precisión, aunque la latitud muestre seis decimales.

## F. Comprobación

Con tu laptop, pulsa el flujo normal y señala el indicador amarillo si la precisión vuelve a salir en 141 o en cualquier entero de 30 o más. En el desarrollo, accuracy simulada de 12 dio verde y accuracy simulada de 30 dio amarillo. Esas dos fueron simulaciones de Chrome, no tu lectura.

## G. Defensa anticipada

Pregunta: ¿cómo sabes que usó GPS?

Respuesta: no lo sé. Clasifico el entero `precisionMetros`. La aclaración del HTML dice que la etiqueta no identifica la fuente.

Señal: `app.js` 79 y `index.html` 54.

Seguimiento: ¿qué pasa exactamente con 30?

Respuesta: 30 no es menor que 30, así que entra al `return` de aproximada.

## H. Si cambia el umbral o desaparece Math.round

Si la condición pasara a `metros < 20`, tu lectura de 141 seguiría siendo aproximada, pero una de 25 cambiaría de alta a aproximada. Si se quita `Math.round`, una accuracy de 29.6 compararía `29.6 < 30` y se clasificaría como alta, al revés de lo que hace el código actual.

---

# Capítulo 11 — Manejo de errores y propagación del rechazo

## A. Concepto

El navegador no entrega el texto en español. Entrega un `GeolocationPositionError` con un `code` numérico. El helper traduce ese número, crea un `Error` nuevo y rechaza la promesa. A partir de ahí el código numérico ya no viaja: `app.js` solo lee `error.message`.

## B. Diagrama

```mermaid
sequenceDiagram
  autonumber
  participant API as "Geolocation API"
  participant G as "geo-helper.js"
  participant T as "traducirErrorGeolocalizacion"
  participant A as "app.js"
  participant D as "DOM"
  API->>G: callback de error con code
  G->>T: traducirErrorGeolocalizacion error
  T-->>G: string
  G->>G: reject new Error string
  G-->>A: catch error
  A->>D: muestra el mensaje de error
  A->>D: mostrarSelectorManual
  A->>D: bloquearLectura false
```

## C. Correspondencia

| Paso | Emisor | Receptor | Acción | Archivo y líneas | Instrucción |
|---|---|---|---|---|---|
| 1 | Navegador | Callback | Entrega el error nativo | `geo-helper.js` 44 | `(error) =>` |
| 2 | Callback | Traductor | Pasa el objeto | `geo-helper.js` 45 | llamada |
| 3 | Traductor | Callback | Devuelve el texto | `geo-helper.js` 2-11 | `switch` |
| 4 | Callback | Promesa | Rechaza | `geo-helper.js` 45 | `reject(new Error(...))` |
| 5 | Promesa | `pedirUbicacion` | Entra al catch | `app.js` 169 | `.catch(function (error)` |
| 6 | `app.js` | `#estado-mensaje` | Muestra `error.message` | `app.js` 175 | `mostrarEstado('error', ...)` |
| 7 | `app.js` | `#tarjeta-manual` | Abre el Plan B | `app.js` 176 | `mostrarSelectorManual` |
| 8 | `app.js` | Botones | Los habilita | `app.js` 173 | `bloquearLectura(false)` |

## D y E. Traductor completo

```1:12:geo-helper.js
function traducirErrorGeolocalizacion(error) {
  switch (error.code) {
    case 1:
      return 'Permiso de ubicación denegado. Puedes ingresar tu zona manualmente.';
    case 2:
      return 'No fue posible determinar tu ubicación (señal GPS o Wi-Fi no disponible).';
    case 3:
      return 'Se agotó el tiempo de espera intentando obtener las coordenadas.';
    default:
      return 'Ocurrió un error inesperado al consultar la ubicación.';
  }
}
```

| Código | Nombre de la API | Texto que queda en `error.message` |
|---|---|---|
| 1 | `PERMISSION_DENIED` | Permiso de ubicación denegado. Puedes ingresar tu zona manualmente. |
| 2 | `POSITION_UNAVAILABLE` | No fue posible determinar tu ubicación (señal GPS o Wi-Fi no disponible). |
| 3 | `TIMEOUT` | Se agotó el tiempo de espera intentando obtener las coordenadas. |
| otro | — | Ocurrió un error inesperado al consultar la ubicación. |

El error nativo tiene `code` y `message` en inglés o técnico. `new Error(texto)` tiene `message` en español y su propio stack. No copia `code`. Si en la defensa buscas `error.code` dentro de `.catch`, no está. Hay que decirlo con claridad.

El contexto inseguro y la API ausente también rechazan, pero no pasan por el traductor. Sus mensajes nacen en las líneas 26 y 31. Igual llegan al mismo `.catch`, que no distingue el origen: siempre pone el estado `error` y abre el selector.

Quién decide el texto visible: el helper, porque arma `message`. Quién decide abrir el selector: `app.js` línea 176.

## F. Comprobación

Bloquea el permiso después de haber pasado por `prompt`, pulsa Compartir y niega el diálogo. El mensaje esperado es el del código 1, no el párrafo de “ajustes del navegador”. Ese segundo párrafo solo sale de `mostrarPermisoDenegado`, cuando `query` ya devolvió `denied`.

En el desarrollo se simuló el callback con `{ code: 3 }` y la pantalla mostró la frase de tiempo agotado, abrió el selector y rehabilitó el botón. Fue una simulación del callback, no un sensor esperando 8 segundos.

## G. Defensa anticipada

Pregunta: ¿quién traduce el error?

Respuesta: `traducirErrorGeolocalizacion`, llamada solo desde el callback de error.

Seguimiento: ¿el catch recibe el código 3?

Respuesta: no. Recibe un `Error` con la frase ya traducida. El número se pierde al hacer `new Error`.

## H. Si se elimina el traductor

`reject` necesitaría otro valor. Si se rechazara el error nativo, `error.message` podría verse en inglés y el `switch` dejaría de ser el único lugar de los textos.

---

# Capítulo 12 — TIMEOUT y equipos sin GPS

## A. Concepto

TIMEOUT significa que pasaron 8000 ms sin una posición nueva aceptable y sin otro error. Una laptop puede obtener ubicación por Wi-Fi o IP, puede tardar, o puede no conseguir nada. `enableHighAccuracy: true` no instala un GPS. `false` tampoco garantiza que el proveedor responda dentro del tiempo.

## B. Diagrama

```mermaid
sequenceDiagram
  autonumber
  actor U as "Usuario"
  participant A as "app.js"
  participant G as "geo-helper.js"
  participant N as "Navegador"
  participant SO as "Proveedor"
  U->>A: confirma la lectura
  A->>G: obtenerUbicacionActual
  G->>N: getCurrentPosition con timeout 8000
  N->>SO: intenta adquirir
  Note over N: vencen 8000 ms sin posicion ni otro error
  N->>G: callback error code 3
  G->>G: traduce y reject
  G-->>A: catch
  A->>A: mensaje de tiempo agotado
  A->>A: mostrarSelectorManual
```

## C. Correspondencia

| Paso | Emisor | Receptor | Acción | Archivo y líneas | Instrucción |
|---|---|---|---|---|---|
| 1 | `app.js` | Helper | Pide lectura | `app.js` 162 | llamada |
| 2 | Helper | API | Fija 8000 | `geo-helper.js` 18 y 47 | `timeout` dentro de `opciones` |
| 3 | Navegador | Proveedor | Espera | No es código nuestro | Adquisición |
| 4 | Navegador | Callback | Código 3 | `geo-helper.js` 44-45 | callback de error |
| 5 | Traductor | `reject` | Frase de tiempo | `geo-helper.js` 7-8 | `case 3` |
| 6 | `.catch` | DOM | Plan B | `app.js` 175-176 | estado error y selector |

No hay reintento. Un nuevo intento exige otro clic, y solo cuando `solicitando` volvió a `false`.

## D y E. Detección de escritorio

```19:35:app.js
function pareceEscritorio() {
  if (esIos()) {
    return false;
  }
  var agente = window.navigator.userAgent || '';
  if (/Android|webOS|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(agente)) {
    return false;
  }
  return true;
}

function opcionesParaEsteEquipo() {
  if (pareceEscritorio()) {
    return { enableHighAccuracy: false };
  }
  return {};
}
```

En escritorio el helper recibe alta precisión en `false`, pero el timeout sigue siendo 8000. El código 2 y el código 3 no son iguales. El 2 dice que la posición no está disponible. El 3 dice que el tiempo se acabó. Una laptop puede producir cualquiera de los dos, o una lectura de 141 m.

Si la persona ignora el diálogo, la interfaz permanece en “Solicitando ubicación” hasta que el navegador ejecute un callback. No hay un temporizador propio en `app.js`.

## F. Comprobación

DevTools no ofrece en todas las versiones un botón fiable de TIMEOUT. Location unavailable, cuando aparece en Sensores, corresponde mejor al código 2. Para explicar el código 3 sin dejar el proyecto modificado, se puede pegar temporalmente en la consola, solo como diagnóstico:

```javascript
navigator.geolocation.getCurrentPosition = function (ok, err) {
  err({ code: 3 });
};
```

Después hay que recargar para recuperar la API real. Durante el desarrollo se hizo una simulación equivalente y apareció la frase del `case 3`. No se dejó ese reemplazo en el código.

## G. Defensa anticipada

Pregunta: ¿por qué mi laptop puede hacer TIMEOUT si le pedí alta precisión en false?

Respuesta: `false` es una preferencia. El proveedor sigue teniendo 8 segundos. Si no responde, el navegador llama al callback con código 3 y yo abro el selector.

## H. Si el timeout fuera 1

La llamada casi siempre llegaría al `case 3` antes de que un proveedor real contestara. El usuario vería el error de tiempo y el selector.

---

# Capítulo 13 — Fallback: selector manual

## A. Concepto

Fallback significa un camino de reserva. En GeoView es elegir una zona sin coordenadas. Lo activa `app.js`, nunca el helper. No usa Geolocation API, no necesita red y no inventa latitud ni precisión.

## B. Caminos que sí existen

```mermaid
sequenceDiagram
  autonumber
  actor U as "Usuario"
  participant A as "app.js"
  participant D as "tarjeta-manual"
  alt Permiso ya denied
    A->>A: mostrarPermisoDenegado
    A->>D: hidden false
  else Error de getCurrentPosition incluido codigo 1 2 o 3
    A->>A: catch de pedirUbicacion
    A->>D: mostrarSelectorManual
  else API ausente o contexto inseguro
    A->>A: el mismo catch recibe el Error
    A->>D: mostrarSelectorManual
  else Cancelar
    U->>A: boton-cancelar
    A->>D: mostrarSelectorManual
  else Eleccion voluntaria
    U->>A: boton-manual
    A->>D: mostrarSelectorManual
  end
```

| Camino | ¿Existe? | Función | Líneas |
|---|---|---|---|
| Permiso previamente `denied` | Sí | `mostrarPermisoDenegado` | 136-144 |
| Usuario niega el diálogo nativo | Sí, como código 1 dentro del `.catch` | `.catch` de `pedirUbicacion` | 169-176 |
| TIMEOUT código 3 | Sí | el mismo `.catch` | 169-176 |
| Posición no disponible código 2 | Sí | el mismo `.catch` | 169-176 |
| API no soportada o HTTP inseguro | Sí | el mismo `.catch`, con otro mensaje | helper 25-32 y `app.js` 169-176 |
| Cancelar | Sí | listener de `boton-cancelar` | 235-242 |
| Abrir el selector sin pedir ubicación | Sí | listener de `boton-manual` | 245-247 |
| Reintento automático | No | — | No hay bucle |

## C. De la confirmación a la tarjeta

```mermaid
sequenceDiagram
  autonumber
  actor U as "Usuario"
  participant F as "formulario-zona"
  participant A as "confirmarZona"
  participant D as "DOM"
  U->>F: elige option y pulsa Confirmar zona
  F->>A: submit con preventDefault
  alt valor vacio
    A->>D: aviso-zona
  else valor otra y texto vacio
    A->>D: aviso de escribir el nombre
  else zona valida
    A->>A: mostrarZonaManual
    A->>D: limpia coordenadas
    A->>D: valor-zona y frase manual
  end
```

| Paso | Emisor | Receptor | Acción | Archivo y líneas | Instrucción |
|---|---|---|---|---|---|
| 1 | Cualquier camino de arriba | `#tarjeta-manual` | La muestra | `app.js` 49-52 | `hidden = false` |
| 2 | HTML | Usuario | Ofrece opciones | `index.html` 66-74 | `<select id="selector-zona">` |
| 3 | `change` | `#grupo-otra` | Muestra el campo solo si value es `otra` | `app.js` 254-260 | listener `change` |
| 4 | Usuario | `#campo-otra` | Escribe, máximo 80 caracteres | `index.html` 78 | `maxlength="80"` |
| 5 | Formulario | `confirmarZona` | Confirma | `app.js` 263-265 | `submit` y `preventDefault` |
| 6 | `confirmarZona` | Avisos | Valida vacío | `app.js` 186-196 | `if (!valor)` y `trim` |
| 7 | `mostrarZonaManual` | Coordenadas previas | Las borra | `app.js` 121-124 y 95-103 | `limpiarCoordenadas` |
| 8 | `app.js` | `#valor-zona` | Escribe el nombre | `app.js` 126 | `textContent = nombre` |
| 9 | HTML | Usuario | Muestra la frase fija | `index.html` 58 | “Ubicación seleccionada manualmente” |

`mostrarZonaManual` también hace `turnoLectura = turnoLectura + 1`. Si había una lectura GPS en vuelo, su `.then` verá un turno distinto y no volverá a pintar coordenadas encima de la zona.

## D. Recorrido

1. Ctrl + F: `boton-manual` en `index.html` 37 y en `app.js` 245.
2. Ctrl + F: `tarjeta-manual` en `index.html` 62.
3. Ctrl + F: `selector-zona`.
4. Sigue `formulario-zona` hasta `confirmarZona`, línea 180.
5. Entra a `mostrarZonaManual`, línea 121.
6. Observa `limpiarCoordenadas`, línea 95: vacía `#valor-latitud`, `#valor-longitud`, `#valor-precision`, `#valor-fecha` y oculta `#bloque-coordenadas`.

## E. Por qué no hay coordenadas falsas

`confirmarZona` solo trabaja con `selector.value` o con `campo.value.trim()`. No llama a `obtenerUbicacionActual`. No asigna `precisionMetros`. El estado dice: “No se asignaron coordenadas ni precisión a esta zona.”

La zona no se guarda. Está en el DOM. Recargar ejecuta otra vez `mostrarEstado` inicial y el selector vuelve a `hidden` porque así está en el HTML. No hay `localStorage` ni IndexedDB.

El helper no abre el selector. Si el usuario cancela, el listener 235 sí lo abre. Una zona como Cuernavaca es un nombre, no un punto GPS.

## F. Comprobación

Sin pedir ubicación, pulsa “Seleccionar zona manualmente”, elige Jiutepec y Confirmar. Debes ver el nombre y la frase, y no debes ver latitud. Elige “Otra zona”, deja el campo vacío y debe aparecer “Escribe el nombre de la zona.” Escribe Tepoztlán y confirma. En el desarrollo esto se simuló, incluida la confirmación de Temixco con la red desactivada después de haber cacheado la app.

## G. Defensa anticipada

Pregunta: ¿el helper activa el fallback?

Respuesta: no. Rechaza la promesa o ni siquiera se llama. `mostrarSelectorManual` está en `app.js`.

Seguimiento: ¿la zona queda guardada?

Respuesta: no. Al recargar, el HTML vuelve a ocultar el selector y no hay almacenamiento.

## H. Si se inventaran coordenadas

Asignar una latitud fija a Cuernavaca haría pasar un nombre por una lectura. El código actual lo evita limpiando el bloque de coordenadas.

---

# Capítulo 14 — Control de estados y solicitudes simultáneas

## A. Concepto

`solicitando` impide lanzar otra `getCurrentPosition` mientras la anterior no terminó. `turnoLectura` invalida una respuesta vieja si la persona confirmó una zona manual durante la espera.

## B. Diagrama de doble clic

```mermaid
sequenceDiagram
  autonumber
  actor U as "Usuario"
  participant A as "app.js"
  participant G as "geo-helper.js"
  U->>A: primer clic que llega a pedirUbicacion
  A->>A: solicitando true y turno 1
  A->>G: obtenerUbicacionActual
  U->>A: segundo clic
  A->>A: solicitando es true
  A-->>U: return
  G-->>A: respuesta del turno 1
  A->>A: solicitando false y botones habilitados
```

## C. Correspondencia

| Paso | Emisor | Receptor | Acción | Archivo y líneas | Instrucción |
|---|---|---|---|---|---|
| 1 | `pedirUbicacion` | Variable | Abre la esclusa | `app.js` 148-152 | `if (solicitando) return` y luego `true` |
| 2 | `bloquearLectura(true)` | Dos botones | Los deshabilita | `app.js` 44-47 y 154 | `disabled = true` |
| 3 | Segundo clic de Adjuntar | Listener | También puede salir antes | `app.js` 208-210 | otro `if (solicitando)` |
| 4 | `.then` o `.catch` | Variable | Cierra la esclusa si el turno coincide | `app.js` 163-173 | comparación de `turno` |
| 5 | `mostrarZonaManual` | Turno | Invalida la lectura vieja | `app.js` 122-124 | `turnoLectura + 1` y `solicitando = false` |

## D. Tabla de seguimiento

| Momento | Permiso | `solicitando` | Botones de lectura | Aviso | Resultados | Selector |
|---|---|---|---|---|---|---|
| Al cargar | El que tenga el navegador, aún no consultado | `false` | Habilitados | Oculto | Oculto | Oculto |
| Clic Adjuntar y `prompt` | `prompt` | `false` | Habilitados | Visible | Oculto | Oculto |
| Clic Compartir | Se está pidiendo | `true` | `#boton-adjuntar` y `#boton-compartir` deshabilitados | Oculto por `ocultarConsentimiento` | El anterior, si existía | Como estuviera |
| Lectura correcta | `granted` | `false` | Habilitados | Oculto | Coordenadas visibles | Oculto por `mostrarLectura` |
| Error 1, 2, 3, API o HTTP | El que corresponda | `false` | Habilitados | Oculto | El estado de error en la tarjeta principal | Visible |
| `query` devolvió `denied` | `denied` | `false`, porque no se llamó `pedirUbicacion` | Habilitados | Oculto | Sin lectura nueva | Visible |
| Zona confirmada | Sin consulta nueva | `false` | Habilitados | Oculto | Nombre de zona, coordenadas vacías | Sigue visible |
| Diálogo nativo ignorado | Sigue `prompt` | `true` hasta un callback | Deshabilitados | Oculto | “Solicitando ubicación” | No se abre solo |

Esta última fila es una limitación: no hay botón de cancelar la espera. Si el navegador no dispara timeout mientras el diálogo sigue abierto, la interfaz permanece bloqueada. No se modificó el código para agregar esa cancelación.

## E. Variables

`solicitando` nace en `false`, línea 1. La ponen en `true` `pedirUbicacion` y en `false` el `.then`, el `.catch` y `mostrarZonaManual`.

`turnoLectura` nace en 0, línea 2. Sube en `pedirUbicacion` y en `mostrarZonaManual`.

## F. Comprobación

En el desarrollo se sustituyó temporalmente `getCurrentPosition` para que no respondiera y se pulsaron dos veces Adjuntar con permiso `granted`. Solo quedó una solicitud registrada, y el botón permaneció deshabilitado hasta completar el callback. Fue una simulación. Puedes repetirla en consola y luego recargar.

## G. Defensa anticipada

Pregunta: ¿qué impide dos lecturas a la vez?

Respuesta: `solicitando`. La segunda entrada a `pedirUbicacion` regresa en la línea 149.

Seguimiento: ¿y si confirmo una zona mientras el GPS sigue pensando?

Respuesta: `mostrarZonaManual` aumenta `turnoLectura`. Cuando el GPS responda, el `.then` verá otro turno y no pintará esas coordenadas.

## H. Si se quita el if

Sin la línea 148, dos clics muy seguidos, antes de que la primera línea ponga `solicitando` en true, podrían registrar dos lecturas. Dentro de un mismo `pedirUbicacion` el flag se enciende enseguida, pero el clic de Adjuntar espera a `query` antes de llamar a `pedirUbicacion`. Dos clics en ese hueco lanzan dos consultas; la segunda `pedirUbicacion` ya encuentra `solicitando` en true si la primera llegó a la línea 150. Quitar el `if` de la línea 148 permitiría dos `getCurrentPosition` encadenadas.

---

# Capítulo 15 — getCurrentPosition frente a watchPosition

`watchPosition` no aparece en el proyecto. Se explica solo como comparación.

```mermaid
sequenceDiagram
  autonumber
  participant A as "app.js"
  participant G as "geo-helper.js"
  participant API as "getCurrentPosition"
  participant N as "Navegador"
  A->>G: una llamada
  G->>API: registra dos callbacks
  N-->>G: un exito o un error
  Note over API: no hay mas avisos
```

```mermaid
sequenceDiagram
  autonumber
  participant X as "Codigo que no existe en GeoView"
  participant API as "watchPosition"
  participant N as "Navegador"
  X->>API: registra callbacks
  API-->>X: devuelve un id numerico
  Note over N,X: el aviso se repite hasta clearWatch
  N-->>X: otro callback de exito o error
  X->>API: clearWatch id
```

| | `getCurrentPosition` | `watchPosition` |
|---|---|---|
| Objetivo en general | Una lectura | Seguir el movimiento |
| En GeoView | Sí, helper línea 35 | No está |
| Argumentos | Éxito, error, opciones | Los mismos tres |
| Retorno inmediato | Vacío | Un número identificador |
| Cuántas veces llama al éxito | Una, si hay posición | Cada vez que cambia |
| Cómo se detiene | No hace falta | `clearWatch(id)` |
| Consumo | Termina | Sigue usando el proveedor |
| Privacidad | Un dato puntual | Un rastro |
| Caso adecuado | Adjuntar una ubicación al reporte | Navegación turno a turno |

GeoView usa la lectura única porque el reporte necesita un punto, no un seguimiento. No hay `clearWatch` porque no hay identificador que detener.

Pregunta probable: ¿qué devolvería `watchPosition` si lo usaras?

Respuesta: un id. Tendría que guardarlo y llamar `clearWatch` al terminar. Hoy no lo hago.

---

# Capítulo 16 — Compatibilidad Android, iPhone y escritorio

| | Android Chrome | iPhone Safari | PWA Android | PWA iPhone | Laptop |
|---|---|---|---|---|---|
| Geolocation API | Habitual si hay HTTPS | Habitual si hay HTTPS | La misma API | La misma API, permiso a veces distinto del de Safari | Disponible, a menudo sin GPS |
| Permissions API | Habitual | Puede faltar; el helper devuelve `prompt` | Similar a Chrome | Puede faltar | Habitual en Chrome de escritorio |
| Sensores | Puede haber GNSS | Puede haber GNSS | Igual | Igual | A menudo no hay GNSS |
| Fuentes posibles | GNSS, Wi-Fi, celda, IP | Las que decida iOS | Las mismas | Las mismas | Wi-Fi, IP, a veces ninguna |
| Precisión | Variable | Variable | Variable | Variable | Puede ser 141 m, como tu lectura |
| Permiso | Diálogo de Chrome | Debe nacer de un gesto | Puede recordarse | Puede pedirse otra vez, distinto de Safari | Diálogo del navegador de escritorio |
| TIMEOUT | Posible | Posible | Posible | Posible | Posible |
| Offline de la interfaz | Tras cachear | Tras cachear, con límites de Safari | Igual | Igual | Tras cachear |
| Instalable | `beforeinstallprompt` puede mostrar Instalar | No depende de ese evento | Ya instalada | Agregar a inicio | Chrome puede ofrecer Instalar |

```4:35:app.js
function esIos() {
  var agente = window.navigator.userAgent || '';
  var plataforma = window.navigator.platform || '';
  var puntos = window.navigator.maxTouchPoints || 0;
  var dispositivo = /iPhone|iPad|iPod/i.test(agente);
  var ipadComoEscritorio = plataforma === 'MacIntel' && puntos > 1;
  return dispositivo || ipadComoEscritorio;
}
```

`navigator.userAgent` es el texto con el que el navegador se identifica. La expresión regular busca iPhone, iPad o iPod. `navigator.platform === 'MacIntel'` junto con `maxTouchPoints > 1` trata como iOS a un iPad que se anuncia como Mac de escritorio. `maxTouchPoints` es cuántos dedos puede registrar el puntero.

`pareceEscritorio` devuelve `false` para iOS y para un user agent con Android o Mobile. En ese caso las opciones son `{}` y queda `enableHighAccuracy: true`. Si devuelve `true`, manda `{ enableHighAccuracy: false }`.

Detectar “parece teléfono” no prueba que exista un chip GPS. Detectar escritorio no prueba que no exista.

`estaInstalada` es verdadera si `matchMedia('(display-mode: standalone)')` coincide o si `navigator.standalone === true`. Esa segunda bandera es de iOS. En `beforeinstallprompt`, si `esIos()` es verdadero, el código no muestra el botón Instalar: iPhone usa el aviso de Compartir.

Estas detecciones se simularon con user agents en Chrome de escritorio. No son mediciones hechas en un iPhone ni en un Android físico. El comportamiento del permiso entre Safari y la PWA instalada puede cambiar entre versiones: el README lo advierte y el código no intenta igualar esos permisos.

---

# Capítulo 17 — Service Worker: registro y ciclo de vida

## A. Concepto

El Service Worker es un script que el navegador ejecuta aparte de la página. Puede interceptar peticiones de archivos. No está corriendo todo el tiempo: el navegador lo despierta para `install`, `activate` o `fetch`, y puede volver a dormirlo.

## B. Diagrama

```mermaid
sequenceDiagram
  autonumber
  participant A as "app.js"
  participant N as "Navegador"
  participant SW as "sw.js"
  participant C as "Cache Storage"
  participant Red as "Red"
  A->>N: registra el archivo sw
  N->>Red: descarga el archivo sw
  N->>SW: dispara install
  SW->>C: abre la cache geoview-v1
  SW->>Red: guarda la lista de archivos
  SW->>N: skipWaiting
  N->>SW: dispara activate
  SW->>C: borra caches geoview anteriores
  SW->>N: el worker toma el control de la pagina
```

## C. Correspondencia

| Paso | Emisor | Receptor | Acción | Archivo y líneas | Instrucción |
|---|---|---|---|---|---|
| 1 | `registrarServiceWorker` | Navegador | Pide el registro | `app.js` 308-314 | `register('./sw.js')` |
| 2 | Navegador | `sw.js` | Descarga el script | No está en `app.js` | El navegador |
| 3 | Navegador | Listener | Dispara `install` | `sw.js` 15 | `addEventListener('install'` |
| 4 | Listener | Promesa de instalación | Espera a terminar | `sw.js` 16 | `evento.waitUntil` |
| 5 | `caches.open` | Cache Storage | Abre o crea `geoview-v1` | `sw.js` 1 y 17 | `caches.open(nombreCache)` |
| 6 | `cache.addAll` | Red | Pide todos los archivos | `sw.js` 3-13 y 18 | lista `archivos` |
| 7 | `skipWaiting` | Navegador | Pide activarse sin esperar a que se cierren otras páginas | `sw.js` 20 | `self.skipWaiting()` |
| 8 | Navegador | Listener | Dispara `activate` | `sw.js` 25 | `addEventListener('activate'` |
| 9 | `activate` | Cache Storage | Borra otras cachés `geoview-` | `sw.js` 27-33 | `caches.delete` |
| 10 | `clients.claim` | Páginas abiertas | El worker activo toma el control | `sw.js` 35 | `self.clients.claim()` |

`waitUntil` recibe una promesa. El navegador considera la etapa terminada cuando esa promesa se cumple. `caches.open` devuelve una promesa del objeto caché. `addAll` devuelve una promesa que falla si un solo archivo falla; entonces la instalación no queda lista. `caches.keys` devuelve los nombres. El filtro conserva solo nombres que empiezan por `geoview-` y que no son `geoview-v1`.

`navigator.serviceWorker.ready` y `navigator.serviceWorker.controller` no se usan en el código. Sirven en DevTools y en la consola para ver si ya controla la página. “Activo” significa que terminó `activate`. “Ejecutándose” significa que el navegador lo despertó en este momento. Puede estar activo y dormido.

## D. Recorrido

1. `app.js` línea 325 llama `registrarServiceWorker`.
2. Línea 312: `register('./sw.js')`. El `.catch` devuelve `null` y no muestra nada si el registro falla. Es una limitación: un fallo queda en silencio.
3. Abre `sw.js`. La constante `nombreCache` es `'geoview-v1'`, línea 1.
4. Lee los tres listeners completos, líneas 15, 25 y 40.

## F. Comprobación

Chrome: F12, Application, Service Workers. Después de una carga en `localhost` o HTTPS debes poder ver `./sw.js` activado. Si `controller` es null justo al primer instante, recarga: `skipWaiting` y `clients.claim` están para adelantar ese control, pero la comprobación visual la haces en la pestaña. En el desarrollo, tras la carga, la caché `geoview-v1` contenía `geo-helper.js`.

## G. Defensa anticipada

Pregunta: ¿quién dispara `install`?

Respuesta: el navegador, cuando termina de descargar un worker nuevo. Yo solo llamo a `register`.

Seguimiento: ¿`waitUntil` devuelve la caché?

Respuesta: no. Recibe la promesa de `open`, `addAll` y `skipWaiting` para que el navegador espere a que terminen.

---

# Capítulo 18 — Caché y funcionamiento offline

## A. Concepto

La estrategia implementada es cache-first para peticiones GET del mismo origen: si el archivo está en caché, se devuelve; si no, se pide a la red. Si la red falla y la petición es una navegación, se intenta `./index.html`. Si no, se responde con estado 504.

## B. Diagrama

```mermaid
sequenceDiagram
  autonumber
  participant N as "Navegador"
  participant SW as "fetch de sw.js"
  participant C as "Cache Storage geoview-v1"
  participant Red as "GitHub Pages o servidor local"
  N->>SW: fetch GET mismo origen
  SW->>C: busca en la cache
  alt esta en cache
    C-->>N: Response guardada
  else no esta
    SW->>Red: fetch
    alt hay red
      Red-->>N: Response de red
    else navegacion
      SW->>C: busca la pagina principal
      C-->>N: index si existe
    else otro recurso
      SW-->>N: Response 504
    end
  end
```

## C. El listener real

```40:62:sw.js
self.addEventListener('fetch', function (evento) {
  var url;
  if (evento.request.method !== 'GET') {
    return;
  }
  url = new URL(evento.request.url);
  if (url.origin !== self.location.origin) {
    return;
  }
  evento.respondWith(
    caches.match(evento.request).then(function (enCache) {
      if (enCache) {
        return enCache;
      }
      return fetch(evento.request).catch(function () {
        if (evento.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return new Response('', { status: 504, statusText: 'Sin conexión' });
      });
    })
  );
});
```

`self` es el worker. `evento.request` es la petición. `respondWith` entrega la respuesta que verá la página. `caches.match` busca en las cachés. `fetch` va a la red. Las peticiones que no son GET, o que van a otro origen, no se interceptan: el listener hace `return` sin `respondWith`.

Archivos de `archivos`, líneas 3-13:

- `./`
- `./index.html`
- `./styles.css`
- `./geo-helper.js`
- `./app.js`
- `./manifest.json`
- `./icons/icon-192.png`
- `./icons/icon-512.png`
- `./icons/apple-touch-icon.png`

Si `index.html` y `app.js` estuvieran en caché pero faltara `geo-helper.js`, la página podría verse y `app.js` podría arrancar. Al pulsar Compartir, `obtenerUbicacionActual` no existiría. Como `bloquearLectura(true)` ocurre antes, los botones pueden quedar deshabilitados. Por eso el helper está en la lista.

| Almacén | ¿Lo usa GeoView? | Qué guardaría |
|---|---|---|
| Cache Storage `geoview-v1` | Sí | Archivos de la aplicación |
| Caché HTTP del navegador | Puede ocurrir sola; el código no la configura | Respuestas HTTP |
| `maximumAge` | Sí, dentro de PositionOptions | Una coordenada reciente del proveedor, hasta 30 s |
| Memoria de la página | Sí | `solicitando`, `turnoLectura` y el DOM |
| `localStorage` | No | — |
| IndexedDB | No | — |

El Service Worker no obtiene coordenadas: `sw.js` no menciona `geolocation`. En el ámbito del worker no está la Geolocation API de la página. No recibe el clic. No puede hacer `getElementById` porque no tiene el DOM de la página. No guarda coordenadas: la lista `archivos` solo tiene estáticos.

El selector manual funciona offline porque es HTML y JavaScript ya cacheados. Cachear la interfaz no garantiza una lectura nueva: el proveedor puede necesitar red o sensores. Al recargar, el DOM nace otra vez desde `index.html`: se pierde la zona elegida y las coordenadas. La caché de archivos permanece hasta que el navegador la borre. Cerrar la pestaña también pierde la memoria. La primera visita sin internet no puede llenar la caché, así que la app no abre.

En el desarrollo se simuló, con Chrome headless y red cortada después de instalar el worker, que la recarga mostraba “Ubicación no solicitada” y que Temixco se confirmaba a mano. No es una prueba de iPhone sin cobertura.

## G. Defensa anticipada

Pregunta: ¿el Service Worker me da la latitud?

Respuesta: no. Solo puede devolver `geo-helper.js` desde la caché. La latitud la pide la página con `getCurrentPosition`.

---

# Capítulo 19 — Manifest e instalación multiplataforma

```1:24:manifest.json
{
  "name": "GeoView",
  "short_name": "GeoView",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "background_color": "#0c1929",
  "theme_color": "#0c1929",
  "lang": "es",
  "icons": [
    {
      "src": "./icons/icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "./icons/icon-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any"
    }
  ]
}
```

| Propiedad | Valor real | Quién la usa |
|---|---|---|
| `name` y `short_name` | GeoView | Instalador y nombre bajo el icono |
| `start_url` | `./` | Qué página abre la app instalada |
| `scope` | `./` | Qué URLs pertenecen a la app |
| `display` | `standalone` | Ventana sin barra de navegación del sitio |
| `background_color` y `theme_color` | `#0c1929` | Fondo de arranque y barra del sistema |
| `icons.src` | rutas `./icons/...` | Icono de instalación |
| `sizes` | 192 y 512 | El navegador elige según la densidad |
| `type` | `image/png` | Formato |
| `purpose` | `any` | Icono normal, no una máscara especial |

`index.html` línea 12 enlaza el manifiesto. Línea 13 enlaza el icono de 192 como favicon. Línea 14 enlaza `apple-touch-icon` de 180, que no está dentro del JSON. Los tres PNG existen en `icons/`.

`start_url` es la página de arranque. `scope` es el conjunto de direcciones que la app instalada considera suyas. El scope del Service Worker es la carpeta desde la que se registró `./sw.js`. Aquí las rutas relativas hacen que ambos queden en la carpeta del sitio, también si GitHub Pages publica el repositorio en un subdirectorio.

GitHub Pages sirve por HTTPS, así que `isSecureContext` es verdadero. `http://localhost` también lo es. Una IP de la red local con `http://192.168...` normalmente tiene `isSecureContext === false`: el helper rechaza antes de `getCurrentPosition` con el mensaje de las líneas 25-27. Instalar no concede el permiso de ubicación; ese permiso sigue su propio diálogo.

### Android

```mermaid
sequenceDiagram
  autonumber
  participant N as "Chrome"
  participant A as "app.js"
  participant D as "boton-instalar"
  participant U as "Usuario"
  N->>A: beforeinstallprompt
  A->>A: preventDefault y guarda eventoPendiente
  A->>D: hidden false
  U->>D: clic
  D->>N: abre el dialogo de instalacion
  N-->>A: userChoice
  A->>D: hidden true
  N->>A: appinstalled
  A->>D: hidden true
```

El código está en `app.js` 269-306. `eventoPendiente` nace en `null` dentro de `prepararInstalacion`. `prompt()` lo llama el clic, no el arranque. `userChoice` es una promesa. Tanto si se cumple como si falla, el botón se oculta. `appinstalled` también oculta el aviso de iPhone.

### iPhone

```mermaid
sequenceDiagram
  autonumber
  participant A as "app.js"
  participant D as "aviso-ios"
  participant U as "Usuario"
  participant S as "Safari"
  A->>A: esIos y no estaInstalada
  A->>D: hidden false
  Note over A: beforeinstallprompt se ignora si esIos
  U->>S: Compartir
  U->>S: Agregar a inicio
  S->>S: usa apple-touch-icon
```

La frase visible está en `index.html` 86. Safari controla la instalación. JavaScript solo muestra la instrucción. El icono de 180 existe para ese acceso directo. El de 192 y el de 512 existen para el manifiesto.

En el desarrollo, Chrome de escritorio disparó `beforeinstallprompt` y el botón Instalar apareció. Con un user agent de iPhone simulado, el aviso de Compartir también se mostró. No se aceptó un diálogo real de instalación ni se probó un iPhone físico.

---

# Capítulo 20 — Demostraciones prácticas reproducibles

Leyenda: “esperado” es lo que el código debe producir. “Ya simulado” es Chrome headless durante el desarrollo. “Físico pendiente” es lo que tú debes repetir en tu máquina o teléfono. No marques una fila como hecha si solo la leíste.

| Demostración | Acción | Qué observo | Archivo y Ctrl + F | Líneas | Qué digo | Estado |
|---|---|---|---|---|---|---|
| A. Local | En la carpeta: `python -m http.server 8000`. Abrir `http://localhost:8000` | La app carga. Con `file://` el helper debe rechazar por contexto inseguro | `geo-helper.js`, `isSecureContext` | 25-28 | “Uso localhost porque es contexto seguro” | Esperado. El README documenta el comando |
| B. Permiso | Consola: `navigator.permissions.query({ name: 'geolocation' }).then(r => console.log(r.state))` | `granted`, `denied` o `prompt`. Sin coordenadas | `consultarEstadoPermisoGeo` | 57-58 | “Esto lee el estado. No llama a getCurrentPosition” | Esperado |
| C. Aviso previo | Candado, restablecer ubicación, recargar, pulsar Adjuntar y no confirmar | Aparece la tarjeta. El diálogo del sistema aparece en Compartir | `boton-adjuntar`, `tarjeta-consentimiento` | HTML 34 y 39; `app.js` 225 y 35 del helper | “El primer clic informa. La solicitud real es la línea 35” | Ya simulado en headless. Físico pendiente en tu Chrome |
| D. Lectura real | Flujo normal en tu laptop | Latitud, longitud, metros, fecha, color | `mostrarLectura`, `valor-latitud` | `app.js` 111-116; HTML 49-54 | “141 m no es menor que 30, por eso es aproximada” | 141 m lo reportaste tú. Una repetición en clase es tu prueba física |
| E. Helper en consola | Solo si el profesor lo pide: `obtenerUbicacionActual({ enableHighAccuracy: false }).then(console.log).catch(console.error)` | Objeto o Error. Puede saltarse la tarjeta | `obtenerUbicacionActual` | 14-49 | “Es diagnóstico. El flujo normal pasa por el botón” | No ejecutado para este documento. Úsalo con cuidado |
| F. Sensores | F12, More tools o Más herramientas, Sensors | Puedes fijar latitud y longitud. No todas las versiones de Chrome dejan escribir `accuracy` | `precisionMetros` | helper 40 | “Si no puedo fijar accuracy, esta simulación no demuestra el umbral” | Esperado según la versión. No afirmes un control que no veas |
| G. Denegado | Candado, bloquear ubicación, recargar, Adjuntar | Mensaje de ajustes y selector. Para restaurar: permitir otra vez y recargar | `mostrarPermisoDenegado` | 136-144 | “Como query ya dijo denied, no llamo a getCurrentPosition” | Ya simulado. Físico pendiente |
| H. No disponible | Sensores, Location unavailable, si el menú existe | Mensaje del código 2 | `case 2` | helper 5-6 | “Esto es posición no disponible, no TIMEOUT” | Depende de tu Chrome. No se comprobó el menú en este documento |
| I. TIMEOUT | Si no hay botón fiable, en consola sustituye `getCurrentPosition` para llamar `err({ code: 3 })`, pulsa el flujo y recarga | Frase del case 3 y selector | `case 3` | helper 7-8 | “Esto simula el callback. No esperé 8 segundos de un sensor” | Ya simulado así. No dejar la sustitución |
| J. Manual | Seleccionar zona manualmente, Cuernavaca, Confirmar. Luego Otra zona | Nombre y frase. Sin latitud. Vacío muestra el aviso | `confirmarZona`, `limpiarCoordenadas` | 180-203 y 95-103 | “No genero coordenadas” | Ya simulado. Repítelo en pantalla |
| K. Worker | F12, Application, Service Workers | `sw.js` activado y, tras controlar, la página bajo su control | `register` | `app.js` 312; `sw.js` 15 | “Yo registro. El navegador instala y activa” | Esperado. En desarrollo la caché sí se llenó |
| L. Caché | Application, Cache Storage, `geoview-v1` | Debe aparecer `geo-helper.js` | `archivos` | `sw.js` 6 | “El helper forma parte del app shell” | Ya simulado en headless |
| M. Offline | Application, Service Workers, Offline, o la red del sistema. Recargar. Usar el selector | La interfaz abre. La zona se confirma. Una lectura nueva no está garantizada | `fetch` y `boton-manual` | `sw.js` 40; `app.js` 245 | “Offline garantiza archivos cacheados, no el proveedor de ubicación” | Recarga offline ya simulada. Tu teléfono queda pendiente |
| N. Instalar | Android: botón Instalar si Chrome lo ofrece, o menú Agregar a pantalla principal. iPhone: Compartir, Agregar a inicio | `standalone` al abrir desde el icono. El permiso de ubicación se pide aparte | `beforeinstallprompt`, `aviso-ios` | `app.js` 278; HTML 86 | “Instalar no concede geolocalización” | El evento se observó en Chrome de escritorio. No hubo instalación física |

Para la demo E, di explícitamente que una llamada directa puede mostrar el diálogo del navegador sin la tarjeta. No la uses como sustituto del flujo de los dos clics.

---

# Capítulo 21 — Preguntas anticipadas del profesor

Son escenarios de estudio, no una lista oficial del examen. Cada cadena sube de dificultad.

## Imprescindibles

1. Profesor: ¿qué problema resuelve GeoView?
   Respuesta: adjuntar una ubicación al reporte o, si no se puede, una zona manual, sin enviar las coordenadas a un servidor.
   Señal: `README.md` líneas 3-3 y la ausencia de `fetch` de coordenadas.
   Repregunta: ¿GitHub Pages recibe mi latitud?
   Respuesta: no. Recibe la petición de los archivos. La lectura queda en la página.
   Demo: muestra que no hay `fetch` en `app.js` ni en el helper.

2. Profesor: ¿quién recibe el clic de Adjuntar?
   Respuesta: el listener registrado en `#boton-adjuntar`.
   Señal: `app.js` 206.
   Repregunta: ¿ese listener pide ya el GPS?
   Respuesta: no. Llama a `consultarEstadoPermisoGeo`.

3. Profesor: ¿quién consulta el permiso?
   Respuesta: `consultarEstadoPermisoGeo` en el helper, usando `permissions.query` si existe.
   Señal: `geo-helper.js` 52-60.
   Repregunta: ¿qué recibe `query`?
   Respuesta: `{ name: 'geolocation' }`.

4. Profesor: ¿qué devuelve `query` en el acto?
   Respuesta: una promesa. El estado llega después, en `.then`, como `resultado.state`.
   Repregunta: ¿devuelve coordenadas?
   Respuesta: no.

5. Profesor: ¿qué significan los tres estados?
   Respuesta: `granted` ya dijo sí, `denied` ya dijo no, `prompt` todavía no hay decisión.
   Señal: ramas `app.js` 217-225.
   Repregunta: ¿`prompt` es un sí?
   Respuesta: no.

6. Profesor: ¿`Promise.resolve('prompt')` cambia el permiso?
   Respuesta: no. Fabrica una promesa ya cumplida para seguir el flujo cuando no hay Permissions API o cuando `query` falla.
   Señal: helper 54 y 59.

7. Profesor: ¿quién muestra la tarjeta de consentimiento?
   Respuesta: `app.js`, poniendo `hidden = false` en `#tarjeta-consentimiento`.
   Señal: línea 225 y HTML 39.
   Repregunta: ¿y el diálogo del sistema?
   Respuesta: el navegador, al ejecutar `getCurrentPosition` si aún debe preguntar.

8. Profesor: ¿en qué línea empieza la solicitud real?
   Respuesta: `geo-helper.js` línea 35.
   Repregunta: ¿qué función de `app.js` llega hasta ahí?
   Respuesta: `pedirUbicacion`, línea 162.

9. Profesor: ¿qué devuelve `getCurrentPosition`?
   Respuesta: nada útil. La posición llega por el callback.
   Repregunta: ¿entonces qué devuelve `obtenerUbicacionActual`?
   Respuesta: una promesa.

10. Profesor: ¿quién ejecuta `resolve`?
    Respuesta: la flecha de éxito del helper, cuando el navegador le entrega `posicion`.
    Señal: líneas 36-42.
    Repregunta: ¿qué objeto le pasa?
    Respuesta: `{ latitud, longitud, precisionMetros, timestamp }`.

11. Profesor: ¿quién recibe ese objeto?
    Respuesta: el parámetro `datos` en `app.js` 162.
    Repregunta: ¿cómo llega al HTML?
    Respuesta: `mostrarLectura` escribe `#valor-latitud`, `#valor-longitud`, `#valor-precision`, `#valor-fecha` y `#texto-calidad`.

12. Profesor: ¿quién ejecuta `reject`?
    Respuesta: el callback de error, y también las dos validaciones del executor si el contexto no es seguro o no existe la API.
    Señal: líneas 26, 31 y 45.

13. Profesor: ¿qué hace `Object.assign` aquí?
    Respuesta: parte de alta precisión true, 8000 y 30000, y deja que `app.js` sustituya propiedades.
    Repregunta: ¿qué queda en escritorio?
    Respuesta: alta precisión false, timeout 8000, maximumAge 30000.

14. Profesor: ¿`enableHighAccuracy: true` garantiza GPS?
    Respuesta: no. Es una preferencia. La fuente la elige el proveedor.

15. Profesor: ¿por qué 141 m es aproximada?
    Respuesta: porque `clasificarPrecision` pide `metros < 30`. 141 no cumple.
    Señal: `app.js` 79.
    Repregunta: ¿entonces usó Wi-Fi?
    Respuesta: no lo puedo afirmar. La etiqueta es la clasificación del curso. El HTML lo aclara en la línea 54.

16. Profesor: ¿qué pasa con 30 m exactos?
    Respuesta: no es menor que 30, así que es aproximada.

17. Profesor: ¿qué hace `Math.round` antes de clasificar?
    Respuesta: 29.6 pasa a 30 y se clasifica como aproximada. 29.4 pasa a 29 y queda alta.
    Señal: helper 40 y `app.js` 79.

18. Profesor: ¿quién traduce el código 3?
    Respuesta: el `case 3` de `traducirErrorGeolocalizacion`.
    Repregunta: ¿el catch ve el número 3?
    Respuesta: no. Ve `error.message` del `new Error`.

19. Profesor: ¿quién abre el selector si niegas el permiso en el diálogo?
    Respuesta: el `.catch` de `pedirUbicacion`, línea 176.
    Repregunta: ¿y si `query` ya decía denied?
    Respuesta: `mostrarPermisoDenegado`. En ese camino no hay `getCurrentPosition`.

20. Profesor: ¿el helper modifica el DOM?
    Respuesta: no. No hay `document` en `geo-helper.js`.

## Probables

21. Profesor: ¿por qué `geo-helper.js` va antes?
    Respuesta: porque `app.js` depende de sus funciones globales.
    Repregunta: ¿si los invierto, truena al cargar?
    Respuesta: en este código, no necesariamente. El arranque no llama al helper. Los clics ocurren después de que los dos scripts bloqueantes terminaron. Aun así el orden pedido evita un `ReferenceError` si alguien llama al helper durante la carga.

22. Profesor: ¿qué es declarar frente a ejecutar?
    Respuesta: `function pedirUbicacion` declara. La línea 218 ejecuta.
    Demo: señala el final de `app.js`, que sí ejecuta `prepararUbicacion`.

23. Profesor: ¿por qué no hay `import`?
    Respuesta: los scripts clásicos comparten el global. `import` sería un módulo ES, y la práctica no lo usa.

24. Profesor: ¿qué es `navigator`?
    Respuesta: el objeto del navegador. De ahí salen `geolocation`, `permissions` y `serviceWorker`.

25. Profesor: ¿quién ejecuta el callback de éxito?
    Respuesta: el navegador, de forma asíncrona, cuando el proveedor ya respondió.

26. Profesor: ¿qué es el executor?
    Respuesta: la función que `new Promise` corre de inmediato para recibir `resolve` y `reject` y registrar `getCurrentPosition`.
    Señal: línea 24.

27. Profesor: ¿por qué la página no se congela mientras busca el punto?
    Respuesta: `getCurrentPosition` registra el callback y regresa. El resultado llega después. Mientras tanto ya pintamos “Solicitando ubicación”.

28. Profesor: ¿qué pasa si nadie llama a `resolve` ni a `reject`?
    Respuesta: `.then` y `.catch` no corren. `solicitando` se queda en true.

29. Profesor: ¿diferencia entre timeout y maximumAge?
    Respuesta: 8000 es el tiempo máximo para conseguir la lectura. 30000 es la antigüedad máxima de una lectura que el navegador puede reutilizar. El primero puede producir el código 3. El segundo no es la caché del Service Worker.

30. Profesor: ¿qué es `timestamp`?
    Respuesta: los milisegundos de la lectura, copiados sin cambiarlos. `formatearFecha` los convierte con `toLocaleString('es-MX')`.

31. Profesor: ¿`toFixed(6)` mejora la precisión?
    Respuesta: no. Solo formatea el texto. La precisión es `precisionMetros`.

32. Profesor: ¿usas altitud?
    Respuesta: no. No la copio en `resolve`.

33. Profesor: ¿qué es un fallback?
    Respuesta: el selector manual cuando no hay una lectura utilizable, o cuando la persona no quiere compartirla.

34. Profesor: ¿Cancelar pide el GPS?
    Respuesta: no. Oculta el aviso y muestra `#tarjeta-manual`.
    Señal: `app.js` 235-242.

35. Profesor: ¿puedo abrir el selector sin pedir ubicación?
    Respuesta: sí. `#boton-manual` llama a `mostrarSelectorManual`.

36. Profesor: ¿la zona se guarda?
    Respuesta: no. Vive en el DOM. Recargar la pierde. No uso `localStorage`.

37. Profesor: ¿qué variable evita clics dobles?
    Respuesta: `solicitando`.
    Repregunta: ¿qué hace `turnoLectura`?
    Respuesta: descarta una respuesta GPS vieja si ya confirmé una zona.

38. Profesor: ¿`watchPosition` está en tu código?
    Respuesta: no. Uso una sola lectura porque el reporte no necesita seguimiento. `watchPosition` devolvería un id y exigiría `clearWatch`.

39. Profesor: ¿cómo distingues escritorio?
    Respuesta: si no parece iOS y el user agent no parece móvil, mando `enableHighAccuracy: false`. Es una heurística, no una prueba de que no haya GPS.

40. Profesor: ¿y un iPad que se identifica como Mac?
    Respuesta: `platform === 'MacIntel'` y `maxTouchPoints > 1` hacen que `esIos` sea verdadero. Entonces no lo trato como escritorio.

## Avanzadas

41. Profesor: ¿el camino `granted` está dentro del clic?
    Respuesta: el clic llama a `query`. `pedirUbicacion` corre después, en el `.then`. En iPhone, el clic directo de la API es el botón Compartir, línea 231, que se usa cuando el estado es `prompt` o cuando no hay Permissions API.

42. Profesor: ¿qué microtarea pinta la latitud?
    Respuesta: el callback de `.then`, después de que `resolve` cumple la promesa.

43. Profesor: ¿qué ocurre con el `return` después de `reject` en la línea 27?
    Respuesta: evita que el executor siga y llame también a `getCurrentPosition`.

44. Profesor: ¿el Service Worker puede leer `navigator.geolocation`?
    Respuesta: no en su ámbito, y mi `sw.js` no lo intenta. Tampoco tiene el DOM ni el clic.

45. Profesor: ¿cachear la app me da coordenadas sin red?
    Respuesta: no. Me da los archivos. El selector sí funciona offline. La lectura depende del proveedor.

46. Profesor: ¿qué pasa la primera vez si no hay red?
    Respuesta: no hay caché que llenar. `addAll` necesita haber ocurrido en una visita anterior con red.

47. Profesor: ¿instalar concede el permiso?
    Respuesta: no. `appinstalled` solo oculta botones. El permiso sigue siendo de la Geolocation API.

48. Profesor: ¿por qué localhost puede ir por HTTP?
    Respuesta: el navegador lo trata como contexto seguro. Una IP `http://192.168...` normalmente no, y mi helper rechaza con el mensaje de las líneas 25-27.

49. Profesor: ¿dónde se pierde el `error.code`?
    Respuesta: en `new Error(texto)`. El `.catch` ya no puede hacer `switch` por el número.

50. Profesor: ¿qué limitación tiene dejar el diálogo abierto?
    Respuesta: `solicitando` sigue true y no hay botón para abortar. Si el navegador no llama al callback, la pantalla queda en espera. El timeout de 8000 no es un temporizador escrito por mí sobre el diálogo.

51. Profesor: ¿`userChoice` distingue si la persona canceló la instalación?
    Respuesta: el código oculta el botón tanto en el `.then` como en el `.catch`. No lee `resultado.outcome`.

52. Profesor: ¿puedes señalar el color amarillo?
    Respuesta: `clasificarPrecision` devuelve `nivel: 'aproximada'`. `mostrarLectura` pone la clase. `styles.css` 221 aplica `#e6b325`.

53. Profesor: demuestra que 30 no es alta.
    Respuesta: la condición es estricta: `metros < 30`. 30 cae en el segundo return.

54. Profesor: ¿qué archivos no participan en la lectura?
    Respuesta: `styles.css` solo pinta, `sw.js` solo cachea, `manifest.json` solo describe la instalación. Ninguno llama a `getCurrentPosition`.

55. Profesor: ¿qué prueba fue física y cuál simulada?
    Respuesta: la lectura de 141 m la observaste en tu laptop. Las pruebas de `prompt`, `denied`, accuracy 12 y 30, el callback código 3, el selector y la recarga offline se simularon en Chrome headless durante el desarrollo. No tengo una medición de un iPhone físico documentada en el proyecto.

---

# Capítulo 22 — Preguntas trampa y modificaciones hipotéticas

Ningún cambio de esta tabla está aplicado. “Qué vería” es una consecuencia del código actual, no un experimento ejecutado, salvo donde se dice que ya se simuló.

| Cambio | Instrucción actual | Qué se afecta | Qué vería el usuario | Por qué | Frase de defensa |
|---|---|---|---|---|---|
| Borrar `geo-helper.js` | scripts línea 92 | Clics | El aviso puede aparecer por el `try`, y Compartir puede dejar los botones muertos | `pedirUbicacion` desactiva botones y luego llama una función ausente | “El helper es una dependencia del segundo clic” |
| Invertir scripts | líneas 92-93 | Orden de carga | En este código el arranque seguiría, porque no llama al helper | Las llamadas están en los listeners | “No truena al cargar, pero el orden correcto es el del contrato” |
| Sacar `geo-helper.js` de `archivos` | `sw.js` 6 | Offline | La página podría abrir y fallar al pedir ubicación | Faltaría la función global | “Por eso el helper está en el app shell” |
| Mudar todo a `app.js` | separación actual | Reutilización | Podría funcionar, pero el helper dejaría de existir | Se mezcla DOM con API | “La práctica pide encapsular la API” |
| Borrar `consultarEstadoPermisoGeo` | línea 212 | Primer clic | Error o, si se sustituye por la lectura directa, diálogo sin aviso | Desaparece la rama de estados | “La consulta decide la tarjeta” |
| Borrar `Promise.resolve('prompt')` | línea 54 | Navegadores sin Permissions API | La función devolvería `undefined` y `consulta.then` fallaría | Ya no hay promesa | “Ese resolve mantiene el mismo contrato” |
| Borrar `.catch` de `query` | línea 59 | `query` rechazada | El `.catch` de `app.js` 226 mostraría igual la tarjeta | Hay una segunda red en `app.js` | “El catch del helper evita tratar un fallo de query como excepción” |
| Pedir ubicación al cargar | no existe | Arranque | Diálogo sorpresa y fallo probable en iOS | No habría gesto | “Por eso el arranque solo registra listeners” |
| Borrar el aviso `hidden = false` | línea 225 | Estado `prompt` | No habría consentimiento informado | El primer clic no mostraría la tarjeta | “Esa línea es el pre-permiso” |
| Borrar `return new Promise` | línea 24 | `pedirUbicacion` | Error al usar `.then` y posible bloqueo | La función no devolvería la promesa | “El return entrega el objeto que app.js espera” |
| Borrar `resolve` | línea 37 | Éxito | Se queda en Solicitando | Nadie cumple la promesa | “resolve es el puente hacia mostrarLectura” |
| Borrar `reject` del callback | línea 45 | Errores 1, 2 y 3 | No aparecería el mensaje ni el selector por esa vía | El callback moriría en silencio | “reject es el puente hacia el catch” |
| Borrar el callback de error | argumento 2 de la línea 35 | Fallos | La API no podría avisar al helper | Faltaría la función | “Sin ese callback no hay traducción” |
| Borrar `.then` | línea 162 | Éxito | Coordenadas obtenidas y no pintadas | Nadie llama a `mostrarLectura` | “then es el regreso a la interfaz” |
| Borrar `.catch` | línea 169 | Fallo | Rechazo sin UI y botones bloqueados | La rehabilitación está ahí | “catch restaura y abre el Plan B” |
| Borrar `Object.assign` | líneas 15-22 | Opciones | Habría que pasar el objeto a mano | Se perdería la mezcla | “assign conserva 8000 y 30000” |
| Invertir fuentes de `assign` | orden actual | Escritorio | `true` pisaría a `false` | La última fuente gana | “El default va primero a propósito” |
| `timeout: 1` | línea 18 | Casi toda lectura | Error de tiempo y selector | 1 ms no alcanza | “8000 es el compromiso actual” |
| `timeout: 60000` | línea 18 | Espera | Hasta un minuto con botones apagados | `solicitando` dura lo que dure la API | “No hay reintento, pero la espera sería larga” |
| `maximumAge: 0` | línea 19 | Cada clic | Más probabilidad de lectura nueva y de tardar | No se acepta caché de posición | “30000 permite reutilizar 30 segundos” |
| Subir `maximumAge` | línea 19 | Lecturas | Un punto más viejo podría mostrarse con su timestamp real | El navegador lo permite | “La fecha revelaría que no es de este instante” |
| Forzar alta precisión siempre | `opcionesParaEsteEquipo` | Laptop | Podría tardar más o hacer TIMEOUT | `true` no crea un GPS | “En escritorio lo apago como preferencia” |
| Forzar `false` siempre | igual | Teléfono | Podría perder una lectura fina disponible | Es una pista, no una prohibición absoluta | “El móvil deja el default en true” |
| Cambiar a `watchPosition` | línea 35 | Seguimiento | Varias lecturas y un id que hoy no guardo | Habría que usar `clearWatch` | “El reporte solo necesita una” |
| No llamar `clearWatch` | no existe | Batería y privacidad | El seguimiento seguiría | El id seguiría activo | “Por eso no uso watch” |
| Quitar `Math.round` | línea 40 | Umbral | 29.6 se clasificaría como alta | La comparación vería el decimal | “Redondeo antes de clasificar” |
| Umbral a 20 | línea 79 | Clasificación | 25 m pasaría a aproximada; 141 seguiría igual | Cambia la condición | “Hoy la frontera es menor que 30” |
| Más decimales | `toFixed(6)` | Texto | Más dígitos, el mismo radio | Presentación distinta de precisión | “Los decimales no reducen el círculo” |
| Quitar `timestamp` | línea 41 | Fecha | `formatearFecha` recibiría `undefined` y podría decir fecha no disponible | Faltaría el dato | “Copio el timestamp original” |
| Quitar el traductor | líneas 1-12 | Mensajes | Habría que rechazar otra cosa | Se pierde el switch | “El traductor es el único lugar de los tres textos” |
| Quitar el selector | `mostrarSelectorManual` | Errores | Mensaje sin forma de continuar | No hay Plan B | “El selector es el cierre del fallo” |
| Inventar coordenadas de Cuernavaca | no existe | Honestidad | Una zona parecería una lectura | El código actual limpia el bloque | “Una zona no tiene accuracy” |
| Permitir lecturas simultáneas | línea 148 | Carreras | Dos respuestas podrían pisarse | Faltaría la esclusa | “solicitando corta la segunda” |
| Quitar la validación de contexto seguro | líneas 25-28 | HTTP | La API fallaría con un error menos claro, o el navegador la bloquearía | Hoy rechazo con una frase propia | “La validación explica el fallo antes de llamar” |
| Abrir por HTTP en una IP | `isSecureContext` | Lectura | Mensaje de contexto seguro y selector | El helper rechaza | “Por eso uso localhost o HTTPS” |
| Denegar para siempre | estado `denied` | Cada Adjuntar | Mensaje de ajustes y selector | No llamo a la API | “El usuario lo cambia en el candado” |
| Ignorar el diálogo | no hay cancelación de espera | UI | Se queda solicitando | `solicitando` espera callback | “Es una limitación: no hay abortar” |
| Primera visita offline | `addAll` | Apertura | No carga la app | La caché está vacía | “Offline es para la segunda visita” |
| Offline después de cachear | `fetch` del worker | Apertura | Abre la interfaz y el selector | Los archivos están guardados | “La lectura nueva no queda prometida” |
| Borrar el Service Worker | `register` | Instalación y offline | La página online sigue; offline deja de abrir | No hay interceptación | “El worker no participa en el cálculo del punto” |
| Creer que instalar da permiso | `appinstalled` | Ubicación | Al pedirla, el sistema pregunta otra vez | El listener solo oculta botones | “Son permisos distintos” |

---

# Capítulo 23 — Inventario técnico del proyecto

## Funciones

| Función | Archivo | Líneas | Quién la llama | Parámetros | Retorno | Siguiente |
|---|---|---|---|---|---|---|
| `traducirErrorGeolocalizacion` | helper | 1-12 | callback línea 45 | error nativo | string | `new Error` |
| `obtenerUbicacionActual` | helper | 14-50 | `pedirUbicacion` 162 | objeto opciones | promesa | `.then` o `.catch` |
| `consultarEstadoPermisoGeo` | helper | 52-60 | clic Adjuntar 212 | ninguno | promesa de estado | ramas 217-225 |
| `esIos` | `app.js` | 4-11 | `pareceEscritorio`, `prepararInstalacion`, `beforeinstallprompt` | ninguno | booleano | decide opciones o aviso |
| `estaInstalada` | `app.js` | 13-17 | `prepararInstalacion` 274 y 280 | ninguno | booleano | oculta avisos |
| `pareceEscritorio` | `app.js` | 19-28 | `opcionesParaEsteEquipo` | ninguno | booleano | elige opciones |
| `opcionesParaEsteEquipo` | `app.js` | 30-35 | línea 162 | ninguno | objeto | `Object.assign` |
| `mostrarEstado` | `app.js` | 37-42 | arranque, lectura, errores, manual | clave, título, mensaje | undefined | cambia `data-estado` y textos |
| `bloquearLectura` | `app.js` | 44-47 | `pedirUbicacion` y `mostrarZonaManual` | booleano | undefined | `disabled` |
| `mostrarSelectorManual` | `app.js` | 49-53 | denied, catch, cancelar, botón manual | ninguno | undefined | `hidden = false` |
| `ocultarConsentimiento` | `app.js` | 55-57 | `pedirUbicacion`, denied, cancelar | ninguno | undefined | oculta aviso |
| `avisoZona` | `app.js` | 59-68 | `confirmarZona` y `change` | texto o vacío | undefined | `#aviso-zona` |
| `formatearFecha` | `app.js` | 70-76 | `mostrarLectura` | timestamp | string | `#valor-fecha` |
| `clasificarPrecision` | `app.js` | 78-93 | `mostrarLectura` | metros | objeto de textos | clase CSS |
| `limpiarCoordenadas` | `app.js` | 95-103 | `mostrarZonaManual` | ninguno | undefined | oculta bloque GPS |
| `mostrarLectura` | `app.js` | 105-119 | `.then` | `datos` | undefined | HTML de resultados |
| `mostrarZonaManual` | `app.js` | 121-134 | `confirmarZona` | nombre | undefined | tarjeta manual |
| `mostrarPermisoDenegado` | `app.js` | 136-144 | estado `denied` | ninguno | undefined | mensaje y selector |
| `pedirUbicacion` | `app.js` | 146-178 | líneas 218 y 232 | ninguno | undefined o sale con return | helper |
| `confirmarZona` | `app.js` | 180-203 | `submit` | ninguno | undefined | `mostrarZonaManual` o aviso |
| `prepararUbicacion` | `app.js` | 205-248 | línea 322 | ninguno | undefined | tres listeners |
| `prepararManual` | `app.js` | 250-267 | línea 323 | ninguno | undefined | `change` y `submit` |
| `prepararInstalacion` | `app.js` | 269-306 | línea 324 | ninguno | undefined | aviso iOS y prompt de instalación |
| `registrarServiceWorker` | `app.js` | 308-315 | línea 325 | ninguno | undefined | `register` |
| Listener `install` | `sw.js` | 15-23 | el navegador | evento | undefined | `addAll` y `skipWaiting` |
| Listener `activate` | `sw.js` | 25-38 | el navegador | evento | undefined | borra cachés y `claim` |
| Listener `fetch` | `sw.js` | 40-62 | el navegador | evento | undefined | `respondWith` |

## Variables

| Variable | Archivo | Inicial | Quién la modifica | Cuándo | Para qué |
|---|---|---|---|---|---|
| `solicitando` | `app.js` 1 | `false` | `pedirUbicacion`, `.then`, `.catch`, `mostrarZonaManual` | Al pedir y al terminar | Esclusa |
| `turnoLectura` | `app.js` 2 | `0` | `pedirUbicacion`, `mostrarZonaManual` | Cada lectura o zona | Ignorar respuestas viejas |
| `opciones` | helper 15 | el resultado de `assign` | no se reasigna | Cada llamada | Tercer argumento |
| `nombreCache` | `sw.js` 1 | `'geoview-v1'` | constante | — | Nombre de caché |
| `archivos` | `sw.js` 3 | lista de 9 rutas | constante | — | Precarga |
| `eventoPendiente` | `app.js` 272 | `null` | `beforeinstallprompt`, clic, `appinstalled` | Cuando Chrome ofrece instalar | Guardar el evento para `prompt()` |
| `consulta` | `app.js` 207 | se asigna en el clic | el listener | Cada Adjuntar | La promesa del permiso |
| `turno` | `app.js` 147 | copia local | `pedirUbicacion` | Cada lectura | Comparar con `turnoLectura` |
| `clase` | `app.js` 106 | retorno del clasificador | `mostrarLectura` | Cada éxito | Textos y nivel |

## Eventos

| Evento | Quién lo dispara | Quién lo recibe | Objeto | Archivo | Después |
|---|---|---|---|---|---|
| `click` de Adjuntar | Usuario | listener | evento no usado | `app.js` 206 | consulta el permiso |
| `click` de Compartir | Usuario | listener | no usado | `app.js` 231 | `pedirUbicacion` |
| `click` de Cancelar | Usuario | listener | no usado | `app.js` 235 | selector |
| `click` de zona manual | Usuario | listener | no usado | `app.js` 245 | muestra selector |
| `change` del select | Usuario | listener | no usado | `app.js` 254 | muestra u oculta `#grupo-otra` |
| `submit` | Confirmar zona | listener | `evento` | `app.js` 263 | `preventDefault` y `confirmarZona` |
| `beforeinstallprompt` | Chrome, si puede | listener | `evento` | `app.js` 278 | guarda y muestra Instalar, salvo iOS |
| `click` de Instalar | Usuario | listener | no usado | `app.js` 287 | `prompt()` |
| `appinstalled` | Navegador | listener | evento no usado | `app.js` 301 | oculta botones |
| `install` | Navegador | worker | `evento` | `sw.js` 15 | precarga |
| `activate` | Navegador | worker | `evento` | `sw.js` 25 | limpia cachés |
| `fetch` | Navegador | worker | `evento` | `sw.js` 40 | cache-first |

## Comunicación

| Emisor | Receptor | Acción | Envía | Devuelve |
|---|---|---|---|---|
| `app.js` | helper | consultar permiso | nada | promesa de estado |
| helper | Permissions API | `query` | `{ name: 'geolocation' }` | promesa de `resultado` |
| `app.js` | helper | pedir ubicación | opciones | promesa |
| helper | Geolocation API | `getCurrentPosition` | dos callbacks y opciones | vacío |
| Navegador | helper | callback éxito | `posicion` | el helper llama `resolve` |
| Navegador | helper | callback error | error con `code` | el helper llama `reject` |
| helper | `app.js` | promesa cumplida | objeto normalizado | `mostrarLectura` |
| helper | `app.js` | promesa rechazada | `Error` | selector |
| `app.js` | DOM | escribir | strings | la pantalla |
| `app.js` | worker | `register` | `'./sw.js'` | promesa de registro |
| worker | Cache Storage | `addAll` / `match` | rutas o request | respuestas |

## APIs

| API | Método | Argumentos en este proyecto | Retorno inmediato | Archivo | Responsabilidad |
|---|---|---|---|---|---|
| Permissions | `query` | `{ name: 'geolocation' }` | promesa | helper 57 | Leer estado |
| Geolocation | `getCurrentPosition` | éxito, error, opciones | vacío | helper 35 | Una lectura |
| Geolocation | `watchPosition` | — | — | no se usa | Solo comparación |
| Service Worker | `register` | `'./sw.js'` | promesa | `app.js` 312 | Instalar el worker |
| Cache | `open`, `addAll`, `match`, `keys`, `delete` | nombre o request | promesas | `sw.js` | Archivos |
| `beforeinstallprompt` | `prompt` | ninguno | el diálogo de Chrome | `app.js` 290 | Instalar en Android/escritorio Chrome |

Las diez piezas que debes encontrar en menos de diez segundos: `boton-adjuntar`, `consultarEstadoPermisoGeo`, `obtenerUbicacionActual`, `getCurrentPosition`, `resolve`, `.then`, `clasificarPrecision`, `traducirErrorGeolocalizacion`, `mostrarSelectorManual`, `geoview-v1`.

---

# Capítulo 24 — Defensa oral de cinco minutos

El profesor puede interrumpirte. Esta tabla es un respaldo, no un discurso memorizado. Si pregunta “¿quién llama a quién?”, paras y señalas el archivo.

| Tiempo | Qué haces | Archivo | Qué señalas | Qué dices |
|---|---|---|---|---|
| 0:00-0:30 | Muestras la pantalla en “Ubicación no solicitada” | `index.html` | líneas 92-93 | “GeoView adjunta una ubicación o una zona. Este script carga el helper y después la interfaz. Al abrir no pido el GPS.” |
| 0:30-1:10 | Abres el helper | `geo-helper.js` | 52-60 | “El helper no conoce el HTML. `consultarEstadoPermisoGeo` solo lee granted, denied o prompt. Si no hay Permissions API, devuelvo prompt.” |
| 1:10-1:50 | Pulsas Adjuntar si el permiso está en prompt | `app.js` | 216-225 y HTML 39 | “El primer clic muestra mi aviso. Eso no es el permiso del navegador.” |
| 1:50-2:40 | Pulsas Compartir o señalas el código si no quieres gastar el permiso | `app.js` 162 y helper 24-48 | `new Promise` y `getCurrentPosition` | “`getCurrentPosition` no devuelve la coordenada. Registro callbacks. Cuando el navegador llama al de éxito, yo hago resolve con latitud, longitud, precisión redondeada y timestamp. El then de app.js pinta la tarjeta.” |
| 2:40-3:20 | Señalas el indicador | `app.js` 78-92 y `styles.css` 217-223 | condición `< 30` | “Clasifico el entero. Menos de 30 es la etiqueta de alta. 30 y 141 son aproximadas. La etiqueta no identifica si fue GPS, Wi-Fi o IP.” |
| 3:20-4:00 | Señalas el switch | helper 1-12 y `app.js` 169-176 | `case 1`, `case 2`, `case 3` | “El navegador me da un código. Yo lo traduzco y reject con un Error. El catch abre el selector. Si query ya decía denied, ni siquiera llamo a la API.” |
| 4:00-4:30 | Muestras el selector | `confirmarZona` y `limpiarCoordenadas` | 180 y 95 | “Una zona es un nombre. Borro coordenadas anteriores para no hacerlas pasar por esta selección. Funciona sin red porque no llama al helper.” |
| 4:30-5:00 | Mencionas plataforma y worker en una frase | `opcionesParaEsteEquipo` y `sw.js` 6 | `enableHighAccuracy: false` y `geo-helper.js` en la lista | “En escritorio pido no forzar alta precisión. El Service Worker guarda el helper para que la página abra offline. No calcula la ubicación ni la guarda.” |

Frases cortas si te interrumpen:

- “Eso lo recibe el listener de la línea 206.”
- “Eso lo ejecuta el navegador, no mi función.”
- “Eso vuelve por resolve y lo consume el then.”
- “El selector lo abre app.js, no el helper.”

---

# Capítulo 25 — Resumen visual de emergencia

## Arquitectura en una mirada

Usuario pulsa. `app.js` decide. `geo-helper.js` habla con el navegador. El proveedor calcula. El helper devuelve datos o un Error. `app.js` escribe el DOM. `styles.css` pinta. `sw.js` solo guarda archivos.

## Secuencia global

```mermaid
sequenceDiagram
  autonumber
  actor U as "Usuario"
  participant A as "app.js"
  participant G as "geo-helper.js"
  participant N as "Navegador"
  participant SO as "Proveedor"
  participant D as "DOM"
  U->>A: Adjuntar
  A->>G: consultarEstadoPermisoGeo
  G->>N: consulta el permiso si la API existe
  N-->>A: granted denied o prompt
  alt granted
    A->>G: obtenerUbicacionActual
  else prompt
    A->>D: muestra tarjeta
    U->>A: Compartir
    A->>G: obtenerUbicacionActual
  else denied
    A->>D: selector manual
  end
  G->>N: getCurrentPosition
  N->>SO: una lectura
  SO-->>G: posicion o error
  G-->>A: resolve o reject
  A->>D: coordenadas o selector
```

## Consulta

`app.js` 212 llama. Helper 57 pregunta. Helper 58 devuelve `state`. `app.js` 217-225 decide. `query` no trae coordenadas.

## Consentimiento

Primer clic: línea 225. Segundo clic: línea 232 y helper línea 35. Cancelar: líneas 235-242.

## Éxito

Callback línea 36, `resolve` línea 37, `.then` línea 162, `mostrarLectura` línea 105, `#valor-latitud` línea 49 del HTML.

## Error

Callback línea 44, `switch` líneas 2-11, `reject` línea 45, `.catch` línea 169, `mostrarSelectorManual` línea 176.

## Promesa

`getCurrentPosition` regresa vacío. `obtenerUbicacionActual` regresa pending. El executor corre ya. `resolve` y `reject` corren después. `.then` y `.catch` actualizan la interfaz. No hay `.finally`. No hay `async/await`.

## Selector

Lo muestran `mostrarPermisoDenegado`, el `.catch`, Cancelar y `#boton-manual`. Lo confirma `confirmarZona`. `limpiarCoordenadas` borra la lectura anterior. No hay coordenadas inventadas.

## Funciones imprescindibles

| Función | Línea | Papel |
|---|---|---|
| `consultarEstadoPermisoGeo` | helper 52 | Lee el permiso |
| `obtenerUbicacionActual` | helper 14 | Crea la promesa y llama a la API |
| `traducirErrorGeolocalizacion` | helper 1 | Código a español |
| `pedirUbicacion` | `app.js` 146 | Único caller del helper de lectura |
| `mostrarLectura` | `app.js` 105 | Pinta coordenadas |
| `clasificarPrecision` | `app.js` 78 | Umbral de 30 |
| `mostrarSelectorManual` | `app.js` 49 | Plan B |
| `confirmarZona` | `app.js` 180 | Zona sin GPS |
| `opcionesParaEsteEquipo` | `app.js` 30 | true o false de alta precisión |
| `registrarServiceWorker` | `app.js` 308 | Arranque del worker |

## granted, denied, prompt

| Estado | Lo produce | Qué hace `app.js` | ¿Llama a getCurrentPosition? |
|---|---|---|---|
| `granted` | el navegador | `pedirUbicacion` línea 218 | Sí |
| `denied` | el navegador | `mostrarPermisoDenegado` | No |
| `prompt` | el navegador, o el helper si falta la API o falla `query` | muestra `#tarjeta-consentimiento` | No hasta Compartir |

## Errores

| Código | Nombre | Mensaje del helper | Efecto en pantalla |
|---|---|---|---|
| 1 | permiso denegado en la API | Puedes ingresar tu zona manualmente | Estado error y selector |
| 2 | posición no disponible | Señal no disponible | Estado error y selector |
| 3 | TIMEOUT | Se agotó el tiempo | Estado error y selector |

El camino `query === 'denied'` usa otro texto, el de ajustes, y no pasa por esta tabla.

## Opciones

| Propiedad | Valor base | Escritorio | Unidad | Si se acaba o se usa |
|---|---|---|---|---|
| `enableHighAccuracy` | `true` | `false` | preferencia | No crea un GPS |
| `timeout` | `8000` | se conserva | milisegundos | Código 3 |
| `maximumAge` | `30000` | se conserva | milisegundos de antigüedad | Puede reutilizar una lectura; no es Cache Storage |

## getCurrentPosition frente a watchPosition

| | Lectura del proyecto | Seguimiento que no está |
|---|---|---|
| Método | `getCurrentPosition` línea 35 | `watchPosition` |
| Veces | Una | Muchas |
| Retorno | Vacío | Un id |
| Parar | No aplica | `clearWatch(id)` |

## Veinte preguntas más probables

1. ¿Quién recibe el clic de Adjuntar? El listener de `app.js` 206.
2. ¿Ese clic pide coordenadas? No. Consulta el permiso.
3. ¿Qué recibe `query`? `{ name: 'geolocation' }`.
4. ¿Qué devuelve en el acto? Una promesa.
5. ¿Quién decide la tarjeta? El `.then` de `app.js` 216.
6. ¿`prompt` es concedido? No.
7. ¿Quién muestra el diálogo nativo? El navegador, en `getCurrentPosition`.
8. ¿Dónde empieza la solicitud real? Helper línea 35.
9. ¿Qué devuelve `getCurrentPosition`? Vacío.
10. ¿Qué devuelve el helper? Una promesa.
11. ¿Quién ejecuta `resolve`? El callback de éxito.
12. ¿Qué objeto entrega? `latitud`, `longitud`, `precisionMetros`, `timestamp`.
13. ¿Quién lo pinta? `mostrarLectura`.
14. ¿Por qué 141 es aproximada? Porque no es menor que 30.
15. ¿30 exacto? Aproximada.
16. ¿La etiqueta prueba que hubo GPS? No.
17. ¿Quién traduce el código 3? El `case 3`.
18. ¿El catch ve el número? No.
19. ¿Quién abre el selector? `app.js`, no el helper.
20. ¿El Service Worker calcula la ubicación? No.

## Quince trampas

1. Invertir los scripts no rompe el arranque de este código, porque el helper se llama en el clic.
2. `Promise.resolve('prompt')` no concede ni niega nada.
3. `granted` no garantiza una coordenada.
4. El camino `granted` llama a `pedirUbicacion` dentro de `.then`, no en la pila original del clic.
5. El clic directo de iOS, en este código, es Compartir.
6. `denied` previo y código 1 son dos caminos hacia el selector, con mensajes distintos.
7. `enableHighAccuracy` no enciende hardware.
8. `timeout` está en milisegundos y no es un temporizador escrito sobre el diálogo.
9. `maximumAge` no es `geoview-v1`.
10. `toFixed(6)` no mejora el círculo de 141 m.
11. `Math.round(29.6)` cambia la clasificación.
12. `new Error` pierde `error.code`.
13. Ignorar el diálogo puede dejar `solicitando` en true.
14. Instalar no da permiso de ubicación.
15. Offline muestra la interfaz cacheada; no promete una lectura nueva.

## Un minuto

“GeoView separa la pantalla y la API. `app.js` recibe el clic y llama a `consultarEstadoPermisoGeo`. Si el estado es prompt, muestro mi aviso y espero el botón Compartir. Ese segundo clic entra a `obtenerUbicacionActual`, que crea una promesa y registra `getCurrentPosition`. El navegador ejecuta el callback. Si hay posición, hago resolve con latitud, longitud, precisión redondeada y timestamp. `mostrarLectura` pinta los datos y clasifica: menor que 30 es la etiqueta alta; 30 y mi lectura de 141 son aproximadas, sin afirmar la fuente. Si hay error, traduzco el código, reject, y el catch abre el selector. El helper no toca el DOM. El Service Worker solo guarda los archivos, incluido `geo-helper.js`.”

## Cinco minutos antes de entrar

- Abre estos tres archivos y no los cierres: `geo-helper.js`, `app.js`, `index.html`.
- Ten localizados: líneas 35, 37, 45, 52 del helper; líneas 162, 206, 218, 225, 231 del `app.js`.
- Repite en voz baja: query lee, getCurrentPosition pide, resolve entrega, then pinta, catch abre el selector.
- Recuerda tu 141: no es menor que 30, círculo grande, etiqueta aproximada, fuente desconocida.
- Si te trabas, di quién envía, quién recibe y qué devuelve. Luego señala la línea.
- No digas que probaste un iPhone si no lo hiciste. La simulación de Chrome y tu lectura de laptop sí las puedes contar como lo que son.

## Checklist de estudio

- [ ] Seguí el primer clic desde `index.html` 34 hasta `geo-helper.js` 57 y de vuelta a `app.js` 216.
- [ ] Seguí el segundo clic desde `boton-compartir` hasta `getCurrentPosition` y hasta `#valor-latitud`.
- [ ] Expliqué `Object.assign` con el objeto de escritorio.
- [ ] Expliqué 29, 30, 29.6 y 141.
- [ ] Expliqué los códigos 1, 2 y 3 y la pérdida del número.
- [ ] Confirmé una zona manual sin coordenadas.
- [ ] Vi `geoview-v1` y `geo-helper.js` en Application, o sé exactamente dónde mirar.
- [ ] Distinguí prueba simulada, lectura propia de 141 m y prueba física todavía no hecha.

## Limitaciones documentadas, sin corregir

- El éxito de `granted` no llama a `getCurrentPosition` dentro de la pila del clic original.
- No hay forma de cancelar una espera si el diálogo permanece abierto.
- El código numérico del error no llega a `app.js`.
- El registro del Service Worker traga el fallo en un `.catch` vacío de efecto.
- `userChoice` oculta Instalar sin leer si la persona aceptó o descartó.
- La detección de escritorio, iPhone e iPad depende del user agent, `platform` y `maxTouchPoints`.
- No hay `localStorage`. Recargar borra la lectura y la zona.
- El README no documenta la URL de GitHub Pages. El remoto es `https://github.com/M4ltin12/pwa-geo-loca.git`. Una petición HEAD a `https://m4ltin12.github.io/pwa-geo-loca/` respondió 200; este documento no revalidó visualmente esa página.
- No hay prueba física registrada aquí de un Android ni de un iPhone.
