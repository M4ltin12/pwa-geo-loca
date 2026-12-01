# GeoView, desglosado

Sí: es corto. La lógica vive en tres archivos.

| Archivo | Líneas aprox. | Para qué existe |
|---|---|---|
| `index.html` | 95 | La pantalla. Botones, textos, tarjetas. No decide nada. |
| `geo-helper.js` | 60 | Habla con el navegador: permiso y lectura. No toca la pantalla. |
| `app.js` | 325 | Recibe los clics, decide qué mostrar y llama al helper. |
| `sw.js` | 63 | Guarda los archivos para abrirlos sin red. No pide el GPS. |
| `manifest.json` | 24 | La ficha de la app: nombre, iconos, pantalla completa. |
| `styles.css` | colores y ocultar | Cómo se ve. El JS solo enciende o apaga piezas. |

Léelo por capítulos. Cada capítulo responde: qué entra, qué hace esa función y qué queda en la pantalla.

Hay dos palabras que se parecen y no son lo mismo.

- **Instalar la app** es el botón Instalar. Vive en `app.js`, función `prepararInstalacion`.
- **Install del Service Worker** es guardar archivos en la caché. Vive en `sw.js`.

Si el profesor dice “el listener de instalación”, pregunta cuál de los dos y luego explica ese.

---

## 1. La pantalla

`index.html` es el escenario. Todo lo que el usuario ve tiene un `id`. JavaScript busca ese `id` y cambia el texto o lo oculta.

Lo que se ve al abrir:

- Título GeoView.
- Botón **Instalar**. Nace con `hidden`. Línea 26. No se ve hasta que Chrome avisa que se puede instalar.
- Tarjeta de estado. Líneas 30 a 35. Título “Ubicación no solicitada” y botón **Adjuntar mi ubicación** (`boton-adjuntar`).
- Botón **Seleccionar zona manualmente** (`boton-manual`). Línea 37. Este sí se ve desde el principio.
- Una nota al final: los datos se quedan en el dispositivo.

Lo que está en el HTML pero escondido (`hidden`):

| id | Línea | Qué es |
|---|---|---|
| `tarjeta-consentimiento` | 39 | Tu aviso: Compartir o Cancelar. No es el diálogo de Chrome. |
| `tarjeta-resultado` | 46 | Donde luego salen coordenadas o el nombre de la zona. |
| `bloque-manual` | 56 | La fila “Zona: Temixco”. Empieza escondida dentro del resultado. |
| `tarjeta-manual` | 62 | El formulario de zonas. |
| `grupo-otra` | 76 | El campo de texto de “Otra zona”. |
| `aviso-zona` | 80 | “Selecciona una zona…” si confirman vacío. |
| `aviso-ios` | 85 | Texto para iPhone: Compartir y Agregar a inicio. |

Dentro del resultado, los huecos que se llenan después:

- `valor-latitud`, `valor-longitud`, `valor-precision`, `valor-fecha`
- `texto-calidad` y `indicador-calidad`
- `valor-zona`

La aclaración de la línea 54 está escrita fija: la clasificación sale de los metros. No dice si fue GPS, Wi-Fi o IP.

Al final del HTML, líneas 92 y 93:

```html
<script src="./geo-helper.js"></script>
<script src="./app.js"></script>
```

El navegador ejecuta el helper primero y `app.js` después. El helper solo deja las funciones guardadas. `app.js` sí corre unas líneas al final. Por eso el orden importa como hábito: el que llama va después del que declara. En este proyecto, al cargar, `app.js` todavía no llama al helper. Las llamadas están dentro de los clics, y los dos scripts ya terminaron antes de que puedas pulsar.

En el `head`, línea 12, hay un enlace al `manifest.json`. Líneas 13 y 14, los iconos. Sin eso Chrome no trata la página como app instalable.

`hidden` en una etiqueta significa “no lo muestres”. En `styles.css` línea 1, `[hidden] { display: none !important; }` obliga a que no se vea. Para mostrarlo, el JS pone `elemento.hidden = false`. Para esconderlo, `true`.

---

## 2. Qué corre solo al abrir

Abres `http://localhost:8000` (o GitHub Pages). El servidor entrega el HTML. El navegador pinta la pantalla. Luego ejecuta los dos scripts.

En `geo-helper.js` no hay ninguna llamada suelta al final. Declarar `function consultarEstadoPermisoGeo` no la ejecuta. Queda esperando a que alguien la llame.

En `app.js` las últimas líneas sí se ejecutan, de la 317 a la 325:

```javascript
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

Qué hace cada una en ese momento:

1. `mostrarEstado` escribe el título y el mensaje en la tarjeta de arriba, y pone `data-estado="inicial"`. El CSS pinta ese título en blanco.
2. `prepararUbicacion` cuelga los clics de Adjuntar, Compartir, Cancelar y zona manual. Cuelga significa: deja la función dormida hasta el clic. No pide el GPS.
3. `prepararManual` cuelga el cambio del select y el envío del formulario.
4. `prepararInstalacion` cuelga los avisos de instalar. En iPhone, si aún no está instalada, muestra el texto de Compartir. En computadora el botón sigue oculto hasta que Chrome avise.
5. `registrarServiceWorker` le dice al navegador que vigile `sw.js`.

Al terminar la carga la pantalla dice “Ubicación no solicitada”. Nadie llamó a `getCurrentPosition`.

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuario
  participant N as Navegador
  participant H as Helper
  participant A as App
  U->>N: abre la pagina
  N->>H: lee el helper
  Note over H: guarda tres funciones y no llama a ninguna
  N->>A: lee app.js
  A->>N: escribe Ubicacion no solicitada
  A->>N: deja los clics dormidos
  A->>N: registra el service worker
```

---

## 3. Dos variables que viven todo el tiempo

Arriba de `app.js`:

```javascript
var solicitando = false;
var turnoLectura = 0;
```

`solicitando` es un candado.

- `false`: se puede pedir una lectura.
- `true`: ya hay una lectura en camino. Otro clic en Adjuntar sale en la línea 209. Otra llamada a `pedirUbicacion` sale en la línea 149.

Se pone en `true` al empezar `pedirUbicacion` (línea 151). Vuelve a `false` cuando llega el éxito (166), cuando llega el error (173) o cuando confirman una zona (123).

Si la persona deja el diálogo de Chrome abierto y no pulsa Permitir ni Bloquear, el candado sigue cerrado. No hay botón de “ya no quiero”. Los botones de lectura quedan desactivados hasta que Chrome conteste. Es una limitación real del código.

`turnoLectura` es un número de turno, como el de la fila del banco.

- Empieza en 0.
- Cada `pedirUbicacion` le suma 1 y se guarda ese número en una variable local llamada `turno` (líneas 152 y 153).
- Cuando la respuesta llega, compara: `if (turno !== turnoLectura) return;` (líneas 163 y 170).
- `mostrarZonaManual` también le suma 1 (línea 122).

Para qué sirve. La persona pidió el GPS. Mientras espera, confirma “Temixco”. El turno sube. Cuando el GPS por fin contesta, su `turno` viejo ya no coincide y esa respuesta no pinta coordenadas encima del nombre.

---

## 4. Funciones que solo miran el aparato

No escriben en la pantalla. Devuelven verdadero, falso, o un objeto de opciones.

### `esIos` — líneas 4 a 11

Lee el texto que el navegador dice ser (`userAgent`), la plataforma y cuántos dedos puede detectar.

Devuelve verdadero si el texto trae iPhone, iPad o iPod, o si dice que es una Mac (`MacIntel`) y además hay más de un punto táctil. Ese segundo caso es el iPad que se disfraza de computadora.

Devuelve falso en una laptop Windows y en un Android.

No instala nada. Solo contesta “¿esto parece iOS?”.

### `estaInstalada` — líneas 13 a 17

Devuelve verdadero en dos casos:

- La ventana está en modo `standalone`. Eso pasa cuando abriste la app desde el icono del inicio, no desde una pestaña.
- En Safari viejo de iPhone, `navigator.standalone` es verdadero.

Si la abres en una pestaña normal de Chrome, devuelve falso.

### `pareceEscritorio` — líneas 19 a 28

Si `esIos` dijo que sí, esto devuelve falso. Un iPhone no es escritorio.

Si el texto del navegador trae Android, Mobile y esas palabras, también devuelve falso.

Si no encontró nada de eso, devuelve verdadero. Una laptop entra aquí.

No demuestra que exista o no un chip GPS. Solo elige las opciones de la lectura.

### `opcionesParaEsteEquipo` — líneas 30 a 35

Si parece escritorio, devuelve `{ enableHighAccuracy: false }`.

Si parece teléfono, devuelve `{}`, un objeto vacío.

Ese objeto se lo pasa después a `obtenerUbicacionActual`. El helper tiene sus propios valores por defecto. El objeto de aquí pisa solo lo que traiga. En teléfono no pisa nada, así que se queda la alta precisión del helper. En escritorio pisa la alta precisión y la deja en falso. El tiempo de 8 segundos y los 30 segundos de reutilizar lectura se quedan en los dos casos.

---

## 5. Funciones que escriben en la pantalla

### `mostrarEstado(clave, titulo, mensaje)` — líneas 37 a 42

Busca `tarjeta-estado`. Le pone el atributo `data-estado` con la clave. Escribe el título en `estado-titulo` y el párrafo en `estado-mensaje`.

La clave no la ve el usuario. La usa el CSS:

| clave | Color del título | Cuándo se pone |
|---|---|---|
| `inicial` | blanco | al abrir y al cancelar |
| `solicitando` | azul | mientras espera el GPS |
| `obtenida` | verde | lectura de menos de 30 m |
| `aproximada` | amarillo | lectura de 30 m o más |
| `denegado` | rojo | el permiso ya estaba bloqueado |
| `error` | rojo | falló la lectura |
| `manual` | azul | confirmaron una zona |

Esas reglas están en `styles.css`, de la línea 267 a la 290.

### `bloquearLectura(activo)` — líneas 44 a 47

Si `activo` es true, desactiva Adjuntar y Compartir. Si es false, los vuelve a activar. Desactivar un botón es `disabled`. La persona puede verlo, pero el clic no corre el listener.

### `mostrarSelectorManual` — líneas 49 a 53

Quita `hidden` de `tarjeta-manual` y hace scroll para que se vea. No elige la zona. Solo abre el formulario.

### `ocultarConsentimiento` — líneas 55 a 57

Vuelve a esconder `tarjeta-consentimiento`.

### `avisoZona(texto)` — líneas 59 a 68

Si le pasas un texto, lo escribe en `aviso-zona` y lo muestra. Si le pasas texto vacío, lo esconde y lo borra.

### `formatearFecha(marca)` — líneas 70 a 76

`marca` es el timestamp que manda el GPS, un número de milisegundos. Lo convierte a fecha y lo escribe en formato de México (`es-MX`). Si el número no es una fecha válida, escribe “Fecha no disponible”.

### `clasificarPrecision(metros)` — líneas 78 a 93

Recibe un número entero de metros. Ya viene redondeado desde el helper.

Si es menor que 30, devuelve un objeto:

- clave `obtenida`
- título “Ubicación obtenida”
- texto “Precisión GPS Alta”
- nivel `alta`

Si es 30 o más, devuelve:

- clave `aproximada`
- título “Ubicación aproximada”
- texto “Ubicación Aproximada (Wi-Fi / IP)”
- nivel `aproximada`

29 entra en alta. 30 entra en aproximada. 141 entra en aproximada.

El texto dice “GPS” o “Wi-Fi / IP”, pero el código no preguntó la fuente. Solo miró el número. Por eso el HTML tiene la aclaración.

El nivel se usa como clase CSS: `indicador alta` es verde (`#3dcc84`, línea 217) e `indicador aproximada` es amarillo (`#e6b325`, línea 221).

### `limpiarCoordenadas` — líneas 95 a 103

Vacía latitud, longitud, precisión, fecha y el texto de calidad. Le quita la clase de color al indicador. Esconde `bloque-coordenadas`.

Se usa al confirmar una zona, para que una lectura vieja no se quede al lado del nombre.

### `mostrarLectura(datos)` — líneas 105 a 119

`datos` trae `latitud`, `longitud`, `precisionMetros` y `timestamp`. Lo armó el helper.

Paso a paso:

1. Clasifica los metros.
2. Esconde el formulario manual, esconde la fila de zona y borra el nombre de zona.
3. Muestra el bloque de coordenadas.
4. Escribe latitud y longitud con 6 decimales (`toFixed(6)`). Eso solo cambia cómo se ve el número. 18.924100 sigue siendo el mismo punto. No hace la lectura más exacta.
5. Escribe los metros con una “m” al final. Ejemplo: `141 m`.
6. Escribe la fecha.
7. Pone la clase `indicador alta` o `indicador aproximada` y el texto de calidad.
8. Muestra `tarjeta-resultado`.
9. Cambia el estado de arriba al título verde o amarillo.

### `mostrarZonaManual(nombre)` — líneas 121 a 134

1. Sube `turnoLectura`. La lectura de GPS que todavía no llega queda invalidada.
2. Apaga el candado y reactiva los botones.
3. Limpia coordenadas.
4. Escribe el nombre en `valor-zona`.
5. Muestra `bloque-manual` y la tarjeta de resultado.
6. Estado: “Ubicación seleccionada manualmente”. El mensaje dice que no se asignaron coordenadas ni precisión.

No llama al helper. No inventa latitud.

### `mostrarPermisoDenegado` — líneas 136 a 144

Esconde el aviso de consentimiento, abre el selector y pone el estado rojo “Permiso denegado”, con el texto de habilitarlo en los ajustes del navegador.

Esta función no llama a `getCurrentPosition`. Se usa cuando la consulta del permiso ya devolvió `denied`.

---

## 6. `pedirUbicacion` — la única puerta hacia el GPS

Líneas 146 a 178. Todo lo que acaba en una lectura pasa por aquí. Hay dos sitios que la llaman:

- Línea 218, cuando el permiso ya era `granted`.
- Línea 232, cuando la persona pulsa Compartir.

```javascript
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

Lectura de cada parte:

1. Si el candado está cerrado, sale. No pide dos veces.
2. Cierra el candado y toma un turno nuevo.
3. Esconde el aviso de Compartir, apaga botones y pone “Solicitando ubicación”. Esto pasa ya, en el momento del clic. La coordenada todavía no existe.
4. Llama a `obtenerUbicacionActual` y le pasa las opciones de este equipo. Esa función devuelve una promesa. La promesa es una caja: ahora está pendiente.
5. `.then` es “cuando la caja traiga datos”. El parámetro `datos` es el objeto del helper. Si el turno sigue siendo el mío, apago el candado, enciendo botones y pinto la lectura.
6. `.catch` es “cuando la caja traiga un error”. Pinto `error.message` y abro el selector.

No hay `.finally`. El apagado del candado está escrito en los dos caminos, then y catch. Si sales antes por el turno distinto, el candado lo habrá apagado quien cambió el turno (la zona manual). Si quitaras el `return` de la promesa dentro del helper, o si la función del helper no existiera, el error puede ocurrir antes del then y los botones quedarse apagados. Por eso el helper tiene que cargar.

---

## 7. El helper, las tres funciones

Archivo completo: `geo-helper.js`. No tiene `document`, no busca ids, no sabe que existe un botón. Recibe datos y devuelve datos.

### `traducirErrorGeolocalizacion(error)` — líneas 1 a 12

El navegador, cuando falla, manda un objeto con un número en `error.code`. Esta función cambia el número por una frase.

| Código | Frase exacta |
|---|---|
| 1 | Permiso de ubicación denegado. Puedes ingresar tu zona manualmente. |
| 2 | No fue posible determinar tu ubicación (señal GPS o Wi-Fi no disponible). |
| 3 | Se agotó el tiempo de espera intentando obtener las coordenadas. |
| cualquier otro | Ocurrió un error inesperado al consultar la ubicación. |

Código 1: la persona pulsó Bloquear en el diálogo, o el sistema negó la lectura.  
Código 2: el permiso estaba, pero el aparato no logró un punto.  
Código 3: pasaron los 8 segundos y no hubo respuesta.

### `obtenerUbicacionActual(opcionesPersonalizadas)` — líneas 14 a 50

Primer bloque, líneas 15 a 22. Arma las opciones con `Object.assign`.

La base es:

- `enableHighAccuracy: true` — pídele al aparato la mejor lectura que pueda. No enciende un GPS por arte de magia. Es una preferencia.
- `timeout: 8000` — 8 segundos. Si no hay respuesta, el navegador llama al callback de error con código 3. El reloj lo lleva el navegador, no un `setTimeout` tuyo.
- `maximumAge: 30000` — si el navegador ya tiene una lectura de hace menos de 30 segundos, puede reutilizarla. Eso es caché del GPS, dentro del navegador. No es la caché `geoview-v1` de los archivos.

`Object.assign` copia la base y después copia lo que mandó `app.js`. Si `app.js` manda `enableHighAccuracy: false`, ese valor gana. Las otras dos se quedan.

Segundo bloque: `return new Promise(...)`.

La función del helper devuelve una promesa. El código de dentro (el executor) corre enseguida, en el mismo instante de la llamada, antes de que `app.js` cuelgue el then. Dentro se registra `getCurrentPosition`. La promesa se devuelve pendiente. El then de `app.js` queda colgado para más tarde.

Dentro de la promesa, antes de pedir el punto, hay dos rechazos:

- Líneas 25 a 28. Si `window.isSecureContext` es false, `reject` con “La geolocalización requiere un contexto seguro (HTTPS o localhost).” y `return`. La página abierta como archivo (`file://`) o por IP en http de la red local cae aquí. `localhost` sí es contexto seguro.
- Líneas 30 a 33. Si no existe `navigator.geolocation`, `reject` con “Este navegador no soporta la API de Geolocalización.” y `return`.

El `return` después del `reject` es necesario. `reject` no corta la función como lo haría un `throw` fuera de aquí. Sin el return, seguiría y también llamaría a `getCurrentPosition`.

Tercer bloque, líneas 35 a 48. La llamada real:

```javascript
navigator.geolocation.getCurrentPosition(
  (posicion) => { resolve({ ... }); },
  (error) => { reject(new Error(traducirErrorGeolocalizacion(error))); },
  opciones
);
```

Tres argumentos:

1. Función de éxito. El navegador la llama después, si hay punto. Ahí está `resolve`.
2. Función de error. El navegador la llama después, si falla. Ahí está `reject`.
3. Las opciones.

`getCurrentPosition` no devuelve la coordenada. Devuelve vacío. Por eso existe la promesa: para que `app.js` pueda usar then y catch en lugar de vivir dentro de esos callbacks.

Cuando hay éxito, `resolve` manda este objeto y nada más:

- `latitud`: `posicion.coords.latitude`
- `longitud`: `posicion.coords.longitude`
- `precisionMetros`: `Math.round(posicion.coords.accuracy)`
- `timestamp`: `posicion.timestamp`

`accuracy` es un radio en metros. Lo calcula el proveedor (GPS, Wi-Fi, celda o IP). El navegador no dice cuál de esos usó. `Math.round` quita los decimales: 29.4 pasa a 29, 29.6 pasa a 30. Como el corte de la app es “menor que 30”, 29.6 ya cuenta como aproximada.

El objeto original trae más cosas (altitud, velocidad, rumbo). Este `resolve` no las copia. `app.js` nunca las ve.

Cuando hay error, se traduce la frase y se hace `reject(new Error(frase))`. `new Error` guarda el texto en `.message`. El número del código no viaja dentro de ese Error. Por eso el catch de `app.js` solo puede mostrar `error.message`.

No hay `async` ni `await` en el proyecto. La práctica pide promesa, then y catch. Tampoco hay `watchPosition` ni `clearWatch`. Una lectura, una vez. `watchPosition` sería otro modo: te avisa cada vez que el punto cambia y devuelve un id para cancelar. No está en este código. Si lo preguntan, di que no se usó.

### `consultarEstadoPermisoGeo` — líneas 52 a 60

No pide la ubicación. No abre el diálogo. No devuelve coordenadas.

```javascript
function consultarEstadoPermisoGeo() {
  if (!('permissions' in navigator)) {
    return Promise.resolve('prompt');
  }

  return navigator.permissions.query({ name: 'geolocation' })
    .then((resultado) => resultado.state)
    .catch(() => 'prompt');
}
```

Paso a paso:

1. Si el navegador no tiene `navigator.permissions`, devuelve una promesa ya cumplida con el texto `'prompt'`. `Promise.resolve` fabrica esa promesa. No escribe nada en los ajustes del teléfono. Solo quiere decir: “no pude leer el estado, trátalo como si aún no hubiera decisión”.
2. Si la API existe, `query({ name: 'geolocation' })` le pregunta al navegador. También devuelve una promesa. Cuando contesta, el then se queda solo con `resultado.state`.
3. Ese state es un texto: `'granted'`, `'denied'` o `'prompt'`.
4. Si la consulta falla, el catch devuelve `'prompt'`.

| Palabra | Significado en voz normal |
|---|---|
| `granted` | Este sitio ya tiene permiso. |
| `denied` | Este sitio ya está bloqueado. |
| `prompt` | Todavía no hay decisión guardada. |

Consultar es leer. Pedir es `getCurrentPosition`.

---

## 8. Los cuatro clics de la ubicación

Están en `prepararUbicacion`, líneas 205 a 248. Al cargar solo se registran. Corren cuando hay clic.

### Clic en Adjuntar — líneas 206 a 229

```javascript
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

1. Si el candado está cerrado, no hace nada.
2. El `try` llama al helper. Si esa llamada truena en el acto (por ejemplo el archivo del helper no cargó y la función no existe), el `catch` finge un prompt.
3. Cuando la promesa trae la palabra:
   - `granted` llama a `pedirUbicacion`. Este camino ya no está en el clic original. Está dentro del then, un momento después. El permiso ya existía, así que en la práctica el diálogo no vuelve a salir.
   - `denied` llama a `mostrarPermisoDenegado`. Fin. No hay GPS.
   - cualquier otra cosa, o sea `prompt`, muestra `tarjeta-consentimiento`.
4. Si la promesa de la consulta se rechaza, también muestra la tarjeta.

En este clic, con estado `prompt`, no se llama a `getCurrentPosition`. Por eso no sale el diálogo de Chrome. Sale tu tarjeta.

### Clic en Compartir — líneas 231 a 233

```javascript
document.getElementById('boton-compartir').addEventListener('click', function () {
  pedirUbicacion();
});
```

Este es el clic directo. `pedirUbicacion` corre dentro del listener, en el mismo gesto del dedo. Dentro, el helper llama a `getCurrentPosition`. Si el permiso seguía en prompt, Chrome muestra Permitir o Bloquear.

En iPhone un permiso nuevo tiene que nacer de un gesto así. Por eso el primer clic solo informa y el segundo, Compartir, es el que pide.

Tres permisos distintos, no los juntes:

1. El texto de tu tarjeta. Lo escribiste tú. Líneas 40 a 43 del HTML.
2. El diálogo Permitir o Bloquear. Lo pinta Chrome cuando corre `getCurrentPosition`.
3. El interruptor del sistema, en Ajustes del teléfono. Si está apagado, da igual lo que pulse en la página.

JavaScript no puede aceptarse el permiso solo.

### Clic en Cancelar — líneas 235 a 243

Esconde la tarjeta, abre el selector y vuelve el estado a “Ubicación no solicitada”, con el mensaje de elegir una zona. No llama al helper.

### Clic en Seleccionar zona manualmente — líneas 245 a 247

Solo abre el selector. Puedes usarlo sin haber pulsado Adjuntar.

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuario
  participant A as App
  participant H as Helper
  participant N as Navegador
  U->>A: clic Adjuntar
  A->>H: consultarEstadoPermisoGeo
  H->>N: query del permiso
  N-->>A: granted denied o prompt
  alt granted
    A->>H: obtenerUbicacionActual
    H->>N: getCurrentPosition
  else denied
    A->>A: abre el selector
  else prompt
    A->>A: muestra Compartir y Cancelar
  end
```

---

## 9. Del callback a la pantalla, el camino feliz

Esta es la secuencia que tienes que poder contar despacio.

1. La persona pulsa Compartir. `app.js` línea 232 entra a `pedirUbicacion`.
2. La pantalla ya dice “Solicitando ubicación”. Botones apagados.
3. Línea 162 llama a `obtenerUbicacionActual`.
4. El helper mezcla opciones, crea la promesa y llama a `getCurrentPosition` (helper línea 35). Le devuelve a `app.js` la promesa pendiente. `app.js` le cuelga then y catch.
5. El navegador le pide el punto al sistema. El sistema se lo pide al proveedor. Puede ser GPS, Wi-Fi, red celular o IP. La página no recibe cuál fue.
6. Tiempo después el navegador ejecuta el primer callback, el de éxito (helper línea 36).
7. Ese callback hace `resolve` con latitud, longitud, metros redondeados y timestamp (líneas 37 a 42).
8. La promesa avisa al then. El parámetro se llama `datos` (`app.js` línea 162).
9. Si el turno coincide, `mostrarLectura` escribe los cuatro valores y el color.

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuario
  participant A as App
  participant H as Helper
  participant N as Navegador
  participant D as Pantalla
  U->>A: clic Compartir
  A->>D: Solicitando ubicacion
  A->>H: obtenerUbicacionActual
  H->>N: getCurrentPosition
  N-->>H: callback con la posicion
  H-->>A: then con latitud longitud metros y fecha
  A->>D: mostrarLectura
```

Si el profesor pregunta “¿qué devuelve getCurrentPosition?”, la respuesta es: no devuelve la coordenada. Devuelve vacío. La coordenada entra después por el callback. Quien devuelve el objeto es la promesa, cuando el callback llama a `resolve`.

Si pregunta “¿quién pinta la latitud?”, `mostrarLectura`, línea 111, dentro del id `valor-latitud`.

---

## 10. Cuando falla

El navegador ejecuta el segundo callback (helper línea 44) con un error que tiene código. El helper lo traduce y hace `reject(new Error(frase))`. El catch de `app.js` (línea 169) recibe ese Error.

Si el turno sigue igual:

- candado abierto
- botones activos
- estado rojo “Error de ubicación”
- el mensaje es `error.message`, la frase traducida
- se abre el selector

Dos caminos llegan al selector con historias distintas. No los cuentes como si fueran uno.

| Cómo llegó | ¿Se llamó a getCurrentPosition? | Mensaje |
|---|---|---|
| La consulta ya dijo `denied` | No | “Permiso denegado” y lo de los ajustes. Función `mostrarPermisoDenegado`. |
| La persona pulsó Compartir y luego Bloquear | Sí. Código 1. | La frase del helper del código 1, vía catch. |
| Pasaron 8 segundos | Sí. Código 3. | “Se agotó el tiempo de espera…” |
| No hubo señal | Sí. Código 2. | “No fue posible determinar tu ubicación…” |
| Página en file o http de la LAN | El helper rechaza antes de la API | “contexto seguro” |
| Pulsó Cancelar o el botón de zona | No | Abre el formulario sin mensaje de error |

No hay reintento automático. Si quiere volver a intentar, pulsa Adjuntar otra vez. El candado ya está abierto.

---

## 11. La zona, línea por línea

`prepararManual`, líneas 250 a 267, cuelga dos cosas.

**Cambio del select.** Si el valor es `'otra'`, muestra `grupo-otra`. Si elige Cuernavaca u otra ciudad de la lista, esconde el campo y lo borra. También limpia el aviso rojo.

Las opciones del HTML, líneas 67 a 74, no llevan `value` salvo “Otra zona”. En las ciudades, el valor del select es el propio texto: “Temixco”, “Yautepec”. En la última, el value es `otra` y el texto visible es “Otra zona”. Por eso el JS compara con `'otra'` y, si no, usa el texto como nombre.

**Submit del formulario.** Línea 263. El botón Confirmar es `type="submit"`. Sin `preventDefault`, el navegador recargaría la página y se perdería todo. `preventDefault` cancela esa recarga. Luego llama a `confirmarZona`.

`confirmarZona`, líneas 180 a 203:

1. Lee el select y el campo de texto.
2. Si el select sigue en “Selecciona una zona” (value vacío), muestra “Selecciona una zona para continuar.” y sale.
3. Si es `otra`, recorta espacios con `trim`. Si quedó vacío, “Escribe el nombre de la zona.” y sale. El máximo del input es 80 caracteres, puesto en el HTML.
4. Si es una ciudad, el nombre es el value.
5. Borra el aviso y llama a `mostrarZonaManual(nombre)`.

Eso no guarda nada en disco. Al recargar, el HTML vuelve a esconder el formulario y el nombre desaparece. No hay `localStorage` ni `IndexedDB`.

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuario
  participant A as App
  participant D as Pantalla
  U->>A: confirma la zona
  alt select vacio
    A->>D: Selecciona una zona
  else otra zona sin texto
    A->>D: Escribe el nombre
  else nombre valido
    A->>A: sube el turno y limpia coordenadas
    A->>D: escribe solo el nombre
  end
```

---

## 12. Instalar la app, muy despacio

Esta es la pregunta de la feria. El listener no “instala por sí solo”. Escucha un aviso del navegador y, más tarde, el clic abre el diálogo.

La función es `prepararInstalacion`, líneas 269 a 306.

### Qué hay antes de cualquier aviso

```javascript
var boton = document.getElementById('boton-instalar');
var aviso = document.getElementById('aviso-ios');
var eventoPendiente = null;
```

`boton` es el botón Instalar del HTML. Sigue oculto.

`aviso` es el párrafo del iPhone. También oculto, salvo el if de abajo.

`eventoPendiente` es una caja. Empieza vacía, `null`. No es un botón. Es la variable donde vas a guardar el aviso que mande Chrome.

Las tres funciones de abajo nacen aquí dentro, así que las tres pueden ver esa caja. La primera la llena. La del clic la usa. La tercera la vacía. Eso se llama cierre, o closure: la variable sigue viva porque las funciones la recuerdan, aunque `prepararInstalacion` ya terminó.

```javascript
if (esIos() && !estaInstalada()) {
  aviso.hidden = false;
}
```

Si es iPhone o iPad, y la app no está abierta ya como icono, muestra el texto: “Para instalar en iPhone, pulsa el icono Compartir y selecciona Agregar a inicio.”

En iPhone no existe el evento `beforeinstallprompt`. No hay botón Instalar que Chrome sepa abrir. El camino es manual. Por eso este if está aparte.

### Listener 1. `beforeinstallprompt` — líneas 278 a 285

```javascript
window.addEventListener('beforeinstallprompt', function (evento) {
  evento.preventDefault();
  if (estaInstalada() || esIos()) {
    return;
  }
  eventoPendiente = evento;
  boton.hidden = false;
});
```

`addEventListener` significa: “ventana, cuando ocurra este hecho, corre esta función”. El hecho se llama `beforeinstallprompt`. Lo dispara Chrome, no tu código, cuando la página ya cumple para instalarse: contexto seguro, manifest, service worker e iconos.

El argumento `evento` es ese aviso. Trae métodos. Los que usa este archivo son `preventDefault` y, más tarde, `prompt` y `userChoice`.

`preventDefault()` le dice a Chrome: no muestres tu barra automática. Quiero decidir yo cuándo sale el diálogo, con mi botón.

Si ya está instalada, o si es iOS, sales. No guardas nada y no muestras el botón.

Si no, guardas el aviso completo dentro de `eventoPendiente` y quitas `hidden` del botón. Ahora la persona ve **Instalar**.

Guardar el evento es obligatorio. `prompt()` solo existe en ese objeto. Si no lo guardas, en el clic ya no tienes con qué abrir el diálogo. Y no llamas a `prompt()` aquí dentro: si lo llamas en este listener, el diálogo salta solo, sin el clic.

### Listener 2. El clic del botón — líneas 287 a 299

```javascript
boton.addEventListener('click', function () {
  if (!eventoPendiente) {
    return;
  }
  eventoPendiente.prompt();
  eventoPendiente.userChoice.then(function () {
    eventoPendiente = null;
    boton.hidden = true;
  }).catch(function () {
    eventoPendiente = null;
    boton.hidden = true;
  });
});
```

La persona pulsa Instalar.

Si la caja está vacía, sales. No hay diálogo que abrir.

Si tiene el aviso, `prompt()` abre el diálogo nativo: instalar o cancelar. Ese cuadro lo pinta Chrome. Tú no lo dibujas.

`userChoice` es una promesa. Se cumple cuando la persona cierra ese diálogo. El resultado puede traer `outcome` con `accepted` o `dismissed`. **Este código no lee `outcome`.** En el then y en el catch hace lo mismo: pone la caja en `null` y esconde el botón.

Por qué vaciar la caja: ese evento se gasta al llamar a `prompt()`. No se puede reutilizar. Si lo dejaras guardado, un segundo clic intentaría usarlo otra vez.

Si te preguntan “¿cómo sabes si aceptó?”, di la verdad: en este archivo no miro `outcome`. Escondo el botón en los dos casos. La señal de que sí se instaló es el tercer listener.

### Listener 3. `appinstalled` — líneas 301 a 305

```javascript
window.addEventListener('appinstalled', function () {
  eventoPendiente = null;
  boton.hidden = true;
  aviso.hidden = true;
});
```

Chrome dispara `appinstalled` cuando la instalación ya quedó hecha. Aquí vacías la caja, escondes el botón y escondes el aviso de iPhone.

Instalar la app no concede la ubicación. Después de instalar, Adjuntar sigue teniendo que consultar el permiso.

```mermaid
sequenceDiagram
  autonumber
  participant N as Navegador
  participant A as App
  actor U as Usuario
  N->>A: beforeinstallprompt
  A->>A: guarda el evento y muestra el boton
  U->>A: clic Instalar
  A->>N: prompt
  N-->>U: dialogo de instalar
  N->>A: appinstalled
  A->>A: esconde el boton
```

---

## 13. El Service Worker, el otro install

`registrarServiceWorker`, líneas 308 a 315:

```javascript
function registrarServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    return;
  }
  navigator.serviceWorker.register('./sw.js').catch(function () {
    return null;
  });
}
```

Si el navegador no sabe de service workers, no hace nada. Si sabe, registra `./sw.js`. La ruta es relativa para que sirva en GitHub Pages, dentro de una carpeta, y también en localhost.

`register` devuelve una promesa. Si falla, el catch devuelve null y se traga el error. La página de ubicación sigue funcionando. Solo se queda sin modo offline.

El archivo `sw.js` corre en otro hilo. No ve los botones. No puede hacer `document.getElementById`. El navegador lo despierta para tres hechos y puede volver a dormirlo.

### `install` — líneas 15 a 23 de `sw.js`

```javascript
self.addEventListener('install', function (evento) {
  evento.waitUntil(
    caches.open(nombreCache).then(function (cache) {
      return cache.addAll(archivos);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});
```

Este `install` no es el botón. Es: “el worker nuevo se está instalando”.

`nombreCache` es `'geoview-v1'`.

`archivos` es la lista: la raíz, `index.html`, `styles.css`, `geo-helper.js`, `app.js`, `manifest.json` y los tres PNG.

`waitUntil` le pide al navegador que no lo considere instalado hasta que esa promesa termine. `caches.open` abre (o crea) la caché. `addAll` pide esos archivos a la red y los guarda. Si uno falla, `addAll` completo falla.

`skipWaiting` hace que este worker nuevo no se quede esperando a que cierres todas las pestañas viejas.

### `activate` — líneas 25 a 38

Lista los nombres de cachés. Si un nombre empieza por `geoview-` y no es `geoview-v1`, lo borra. Así una versión vieja no se queda ocupando espacio. `clients.claim` hace que las páginas ya abiertas pasen a este worker sin esperar otra recarga.

### `fetch` — líneas 40 a 62

Cada vez que la página pide un archivo, el navegador puede despertar al worker y darle el evento `fetch`.

1. Si el método no es GET, sale y deja que el navegador siga normal. Un POST no se cachea aquí. Esta app no hace POST.
2. Si la dirección es de otro sitio (otro origen), sale. No intercepta mapas ni CDNs. Esta app no los usa.
3. `caches.match` busca una copia guardada de esa petición.
4. Si existe, la devuelve. Ni siquiera mira la red. Por eso se llama cache-first.
5. Si no existe, `fetch` la pide a la red y esa respuesta se le entrega a la página. Esta estrategia no la vuelve a guardar. La lista se llenó en el install.
6. Si esa petición de red falla y la petición era una navegación (la persona escribió la dirección o recargó), intenta devolver `index.html` desde la caché.
7. Si era otro archivo y no hay red ni copia, responde con estado 504 y texto “Sin conexión”.

Sin red, después de una visita en la que el install sí pudo guardar los archivos, la pantalla abre y el selector de zonas funciona. Una lectura nueva de GPS no sale de la caché. Sale del aparato, y el aparato puede seguir teniendo ubicación aunque no haya Wi-Fi.

`maximumAge: 30000` y `geoview-v1` se dicen “caché” las dos y no son la misma. La primera es “reutiliza una coordenada de hace menos de 30 segundos”. La segunda es “reutiliza los archivos de la página”.

```mermaid
sequenceDiagram
  autonumber
  participant N as Navegador
  participant SW as Worker
  participant C as Cache
  participant Red as Red
  N->>SW: pide un archivo GET
  SW->>C: busca copia
  alt hay copia
    C-->>N: archivo guardado
  else no hay copia y hay red
    SW->>Red: fetch
    Red-->>N: archivo de la red
  else no hay copia ni red y es la pagina
    SW->>C: busca index
  else no hay copia ni red
    SW-->>N: respuesta 504
  end
```

---

## 14. El manifest

`manifest.json` es la ficha que lee Chrome.

- `name` y `short_name`: GeoView. El corto cabe bajo el icono.
- `start_url` y `scope`: `./` La app arranca en esta carpeta y no se sale de ella.
- `display`: `standalone`. Al abrirla desde el icono, se ve sin la barra de direcciones. Eso es lo que `estaInstalada` detecta con `display-mode: standalone`.
- `background_color` y `theme_color`: `#0c1929`. El theme-color también está en el HTML, línea 6, para la barra del navegador.
- Iconos 192 y 512, `purpose: any`. El de 180 de Apple no está en el manifest. Está solo en el HTML, línea 14, porque iOS lo busca ahí.

El manifest no pide permiso de ubicación. No tiene código.

---

## 15. El CSS que sí te pueden preguntar

Casi todo es presentación. Lo que cambia el comportamiento está ligado a lo que el JS enciende.

- Línea 1: `[hidden]` no se ve, con `!important`, para que ninguna otra regla lo vuelva a mostrar por error.
- Líneas 217 y 221: verde de precisión alta, amarillo de aproximada.
- Línea 225: azul del indicador manual.
- Líneas 267 a 290: el color del título según `data-estado`.

El JS no pone colores en línea. Pone una clave o una clase. El CSS decide el color.

---

## 16. Seis recorridos, de principio a fin

### A. Permiso ya concedido y el GPS contesta

1. Clic Adjuntar.
2. Helper hace `query`. Vuelve `granted`.
3. `pedirUbicacion`. Pantalla: Solicitando ubicación.
4. Helper llama a `getCurrentPosition`. En escritorio, alta precisión va en false.
5. Callback de éxito. `resolve` con el objeto.
6. `mostrarLectura`. Si los metros redondeados son 12, título verde “Ubicación obtenida” y texto “Precisión GPS Alta”. Si son 141, título amarillo y “Ubicación Aproximada (Wi-Fi / IP)”.

### B. Primera vez, la persona acepta

1. Clic Adjuntar. `query` devuelve `prompt`.
2. Se ve tu tarjeta. El diálogo de Chrome no ha salido.
3. Clic Compartir. Recién aquí `getCurrentPosition`.
4. Chrome muestra Permitir o Bloquear. La persona pulsa Permitir.
5. Igual que el final del recorrido A.

### C. Primera vez, la persona bloquea

1. Igual hasta Compartir.
2. Pulsa Bloquear.
3. Callback de error, código 1.
4. Catch: frase del código 1 y se abre el selector.
5. Puede elegir Temixco. Se borra cualquier coordenada. Queda solo el nombre.

### D. Ya estaba bloqueado antes de entrar

1. Clic Adjuntar. `query` devuelve `denied`.
2. `mostrarPermisoDenegado`.
3. No hay llamada a `getCurrentPosition`. No sale el diálogo.
4. Estado rojo y selector abierto.

### E. Se agota el tiempo

1. Se pidió la lectura.
2. Pasan 8 segundos sin punto.
3. Código 3. Misma puerta del catch. Selector abierto.
4. No hay un segundo intento solo.

### F. Instalar en Chrome de computadora o Android

1. Al cargar, el botón Instalar no se ve.
2. Chrome manda `beforeinstallprompt`.
3. El listener guarda el evento y muestra el botón.
4. Clic. `prompt()` abre el diálogo.
5. Si la instalación termina, `appinstalled` esconde el botón.
6. La ubicación sigue sin pedirse hasta Adjuntar.

---

## 17. Preguntas cortas, con la línea

| Pregunta | Respuesta | Dónde lo señalo |
|---|---|---|
| ¿Al abrir pides el GPS? | No. Solo escribo el estado y dejo los clics listos. | `app.js` 317 a 325 |
| ¿Quién recibe Adjuntar? | El listener de `prepararUbicacion`. | 206 |
| ¿Ese clic ya llama a getCurrentPosition? | No. Llama a `consultarEstadoPermisoGeo`. | 212 y helper 57 |
| ¿Qué devuelve esa consulta? | La palabra granted, denied o prompt. | helper 58 |
| ¿Qué es prompt? | Aún no hay decisión. Muestro mi tarjeta. | `app.js` 225 |
| ¿Quién muestra el diálogo de Chrome de la ubicación? | El navegador, cuando corre getCurrentPosition. | helper 35 |
| ¿Qué devuelve getCurrentPosition? | Vacío. El punto llega por el callback. | helper 35 a 42 |
| ¿Qué devuelve obtenerUbicacionActual? | Una promesa. | helper 24 |
| ¿Quién llama a resolve? | El callback de éxito. | helper 37 |
| ¿Quién recibe el objeto? | El then, parámetro `datos`. | `app.js` 162 |
| ¿Quién escribe la latitud? | `mostrarLectura`. | 111 |
| ¿Por qué 141 es aproximada? | Porque la condición es menor que 30. | 79 |
| ¿La etiqueta prueba que usó GPS? | No. Solo clasifica el radio. El HTML lo dice. | HTML 54 |
| ¿Denied y código 1 son iguales? | Los dos acaban en el selector. Denied no llama a la API. El código 1 sí, después de Compartir. | 136 y helper 4 |
| ¿Quién abre el selector? | `app.js`. El helper no conoce el HTML. | 49 y 176 |
| ¿La zona tiene coordenadas? | No. Se borran. | 95 y 125 |
| ¿Se guarda la zona al recargar? | No. | no hay localStorage |
| ¿Para qué es el turno? | Para ignorar un GPS que contesta después de confirmar la zona. | 122, 163 |
| ¿Para qué es solicitando? | Para no lanzar dos lecturas a la vez. | 1, 148, 209 |
| ¿Qué hace preventDefault del formulario? | Evita que Confirmar recargue la página. | 264 |
| ¿Qué hace preventDefault de beforeinstallprompt? | Evita la barra automática de Chrome. | 279 |
| ¿Qué guardas en eventoPendiente? | El evento que mandó Chrome, para poder llamar a prompt en el clic. | 283 |
| ¿Lees si aceptó instalar? | No leo outcome. Escondo el botón igual. appinstalled confirma que sí quedó instalada. | 292 y 301 |
| ¿iPhone tiene ese evento? | No. Muestro el texto de Compartir y Agregar a inicio. | 274 |
| ¿Instalar concede el GPS? | No. | son permisos distintos |
| ¿Qué install es el de sw.js? | El que abre la caché geoview-v1 y guarda los archivos. | `sw.js` 15 |
| ¿El worker calcula la ubicación? | No. | no hay geolocation en `sw.js` |
| ¿Qué es cache-first? | Si el archivo está guardado, lo devuelvo. Si no, lo pido a la red. | `sw.js` 50 |
| ¿maximumAge y geoview-v1? | 30 segundos de una lectura vieja del navegador. geoview-v1 es la caché de archivos. | helper 19 y `sw.js` 1 |
| ¿Hay async await? | No. | new Promise, then y catch |
| ¿Hay watchPosition? | No. | una sola llamada a getCurrentPosition |

---

## 18. El párrafo que puedes decir de memoria

Adjuntar no pide el GPS. Le pregunto al navegador si el permiso está granted, denied o prompt. Si es prompt, muestro mi tarjeta y espero el clic de Compartir. Ese clic entra a `pedirUbicacion`, el helper crea una promesa y registra `getCurrentPosition`. Esa función no me devuelve la coordenada: el navegador llama después al callback, el callback hace resolve, y el then pinta latitud, longitud, metros y fecha. Menos de 30 es alta. 30 y 141 son aproximadas. Si falla, traduzco el código y el catch abre la zona. El helper no toca el HTML.

Instalar es otra historia. Chrome me manda `beforeinstallprompt`, yo guardo ese evento y enseño el botón. El clic llama a `prompt()` y sale el diálogo. `appinstalled` esconde el botón. El `install` de `sw.js` es distinto: guarda los archivos en `geoview-v1`.
