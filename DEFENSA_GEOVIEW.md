# Defensa GeoView — Tema 6.3

Guia de estudio sobre el codigo actual. Los diagramas usan nombres entre comillas y mensajes sin puntos, para que el visor de Markdown pueda dibujarlos.

Idea en una frase: el clic lo recibe `app.js`; el permiso y la lectura los pide `geo-helper.js`; el navegador ejecuta los callbacks; la pantalla la vuelve a pintar `app.js`.

## Indice

1. [Que decir si te interrumpen](#1-que-decir-si-te-interrumpen)
2. [Quien envia y quien recibe](#2-quien-envia-y-quien-recibe)
3. [Secuencia: abrir la pagina](#3-secuencia-abrir-la-pagina)
4. [Secuencia: consultar el permiso](#4-secuencia-consultar-el-permiso)
5. [Secuencia: granted](#5-secuencia-granted)
6. [Secuencia: prompt y segundo clic](#6-secuencia-prompt-y-segundo-clic)
7. [Secuencia: denied](#7-secuencia-denied)
8. [Secuencia: lectura exitosa](#8-secuencia-lectura-exitosa)
9. [Secuencia: del callback a la promesa](#9-secuencia-del-callback-a-la-promesa)
10. [Secuencia: error y selector](#10-secuencia-error-y-selector)
11. [Secuencia: zona manual](#11-secuencia-zona-manual)
12. [Precision, 30 metros y tu lectura de 141](#12-precision-30-metros-y-tu-lectura-de-141)
13. [Opciones del helper](#13-opciones-del-helper)
14. [Service Worker en una secuencia](#14-service-worker-en-una-secuencia)
15. [Guion de 5 minutos](#15-guion-de-5-minutos)
16. [Demo con las manos](#16-demo-con-las-manos)
17. [Funciones para localizar en 10 segundos](#17-funciones-para-localizar-en-10-segundos)

---

## 1. Que decir si te interrumpen

| Si pregunta                            | Respuesta corta                                                              | Donde lo senalas                                             |
| -------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Quien recibe el clic de Adjuntar       | El listener de `app.js`                                                      | linea 206                                                    |
| Ese clic ya pide el GPS                | No. Solo consulta el permiso                                                 | linea 212 llama al helper; el helper pregunta en la linea 57 |
| Quien muestra mi tarjeta               | `app.js`, con `hidden = false`                                               | linea 225                                                    |
| Quien muestra el dialogo del navegador | El navegador, cuando corre `getCurrentPosition` y el permiso sigue en prompt | helper linea 35                                              |
| Que devuelve `query` al instante       | Una promesa, no coordenadas                                                  | helper 57-58                                                 |
| Que significa prompt                   | Todavia no hay decision. No es un si                                         | ramas 217-225                                                |
| Que devuelve `getCurrentPosition`      | Nada. La posicion llega despues por callback                                 | helper 35-42                                                 |
| Que devuelve `obtenerUbicacionActual`  | Una promesa                                                                  | helper 24                                                    |
| Quien ejecuta resolve                  | El callback de exito, cuando el navegador ya tiene la posicion               | helper 36-42                                                 |
| Quien recibe ese objeto                | El parametro `datos` del then                                                | `app.js` 162                                                 |
| Quien pinta la latitud                 | `mostrarLectura`                                                             | `app.js` 111 y HTML 49                                       |
| Quien abre el selector                 | `app.js`, nunca el helper                                                    | linea 49 y el catch 176                                      |
| Por que 141 m es aproximada            | 141 no es menor que 30                                                       | `clasificarPrecision`, linea 79                              |
| La etiqueta prueba que uso GPS         | No. Solo clasifica el radio. El HTML linea 54 lo dice                        | helper 40 y `app.js` 78                                      |
| El Service Worker calcula la ubicacion | No. Solo guarda archivos, incluido el helper                                 | `sw.js` 1-13                                                 |

Frase de cierre: el helper no conoce el HTML. Devuelve datos o un Error. La interfaz decide la tarjeta.

---

## 2. Quien envia y quien recibe

| Emisor                   | Accion                      | Receptor                   | Que viaja                     | Que NO viaja                     |
| ------------------------ | --------------------------- | -------------------------- | ----------------------------- | -------------------------------- |
| Usuario                  | clic Adjuntar               | `app.js` linea 206         | el evento click               | coordenadas                      |
| `app.js`                 | `consultarEstadoPermisoGeo` | helper linea 52            | ningun parametro              | el DOM                           |
| helper                   | `permissions.query`         | navegador                  | name geolocation              | una lectura                      |
| navegador                | estado                      | helper linea 58            | granted, denied o prompt      | latitud                          |
| `app.js`                 | decide la rama              | DOM                        | muestra u oculta tarjetas     | —                                |
| Usuario                  | clic Compartir              | `pedirUbicacion` linea 232 | el clic directo               | —                                |
| `app.js`                 | `obtenerUbicacionActual`    | helper linea 14            | opciones del equipo           | el id de un boton                |
| helper                   | `getCurrentPosition`        | navegador                  | dos callbacks y opciones      | una promesa nativa               |
| navegador                | mas tarde                   | callback de exito o error  | posicion o codigo             | —                                |
| callback                 | `resolve` o `reject`        | la promesa                 | objeto en espanol o Error     | el codigo numerico, si fue error |
| promesa                  | then o catch                | `app.js`                   | datos o `error.message`       | —                                |
| `app.js`                 | escribe texto               | HTML                       | latitud, metros, fecha o zona | —                                |
| GitHub Pages o localhost | entrega archivos            | navegador                  | HTML, CSS, JS                 | tus coordenadas                  |

El proveedor (GPS, Wi-Fi, celda o IP) no avisa cual fuente uso. Solo entrega el punto y `accuracy`.

---

## 3. Secuencia: abrir la pagina

Al abrir no hay `getCurrentPosition`. `geo-helper.js` solo declara funciones. `app.js` si ejecuta el final del archivo: estado inicial, listeners y registro del worker.

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuario
  participant S as Servidor
  participant N as Navegador
  participant G as Helper
  participant A as App
  U->>S: pide la pagina
  S-->>N: entrega el HTML
  N->>G: ejecuta el primer script
  Note over G: solo declara tres funciones
  N->>A: ejecuta el segundo script
  A->>N: escribe Ubicacion no solicitada
  A->>N: registra los clics
  A->>N: registra el service worker
  Note over A,G: nadie pide la ubicacion
```

| Paso | Emisor    | Receptor  | Archivo           | Instruccion                     |
| ---- | --------- | --------- | ----------------- | ------------------------------- |
| 1-2  | Navegador | Servidor  | no es codigo tuyo | GET de la pagina                |
| 3    | Navegador | helper    | `index.html` 92   | primer script                   |
| 4    | Navegador | `app.js`  | `index.html` 93   | segundo script                  |
| 5    | `app.js`  | DOM       | lineas 317-321    | `mostrarEstado` inicial         |
| 6    | `app.js`  | DOM       | lineas 322-324    | `prepararUbicacion` y las otras |
| 7    | `app.js`  | navegador | linea 325         | `registrarServiceWorker`        |

Declarar no es ejecutar. `function consultarEstadoPermisoGeo` queda guardada. Corre cuando la linea 212 la llama.

Si inviertes los dos scripts, este codigo no truena al cargar: el arranque no llama al helper. Las llamadas estan dentro de los clics, y los dos scripts bloqueantes terminan antes de que puedas pulsar. El orden actual sigue siendo el correcto por si alguien llama al helper durante la carga.

Si el archivo del helper no baja, el `try` de la linea 211 convierte la funcion ausente en prompt y muestra la tarjeta. El clic de Compartir ya desactivo los botones y luego llama a una funcion que no existe: la pantalla puede quedar bloqueada. Por eso el helper tambien esta en la cache.

---

## 4. Secuencia: consultar el permiso

Consultar no es solicitar. No abre el dialogo. No devuelve coordenadas.

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuario
  participant A as App
  participant H as Helper
  participant P as Permisos
  U->>A: clic Adjuntar
  A->>H: consultarEstadoPermisoGeo
  alt no existe la API de permisos
    H-->>A: promesa con prompt
  else la consulta funciona
    H->>P: query del permiso de ubicacion
    P-->>H: estado
    H-->>A: granted denied o prompt
  else la consulta falla
    H-->>A: prompt
  end
  A->>A: elige la rama
```

Codigo que debes senalar, en este orden:

1. Boton, `index.html` linea 34, id `boton-adjuntar`.
2. Listener, `app.js` 206.
3. Llamada, linea 212.
4. Declaracion, `geo-helper.js` 52.
5. Si no hay `permissions`, linea 54 devuelve `Promise.resolve` con prompt. Eso no cambia el permiso real.
6. Si hay API, linea 57 llama `query` con el nombre de geolocation.
7. Linea 58 se queda solo con `resultado.state`.
8. El then de `app.js` 216 recibe ese texto en la variable `estado`.

| Estado  | Significado         | Que hace la linea                  |
| ------- | ------------------- | ---------------------------------- |
| granted | ya dijo que si      | 218 llama `pedirUbicacion`         |
| denied  | ya dijo que no      | 222 llama `mostrarPermisoDenegado` |
| prompt  | aun no hay decision | 225 muestra la tarjeta             |

`Promise.resolve` con prompt fabrica una promesa ya cumplida. No escribe nada en los ajustes del navegador.

---

## 5. Secuencia: granted

Tener permiso no garantiza coordenadas. Puede haber timeout o posicion no disponible.

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuario
  participant A as App
  participant H as Helper
  participant N as Navegador
  participant SO as Proveedor
  U->>A: clic Adjuntar
  A->>H: consulta el permiso
  H-->>A: granted
  A->>A: pedirUbicacion
  A->>H: obtenerUbicacionActual
  H->>N: getCurrentPosition
  alt el proveedor responde
    SO-->>N: posicion
    N-->>A: then con datos
  else falla o se agota el tiempo
    SO-->>N: error
    N-->>A: catch y selector
  end
```

La llamada de este camino esta en la linea 218, dentro del then. El clic original ya termino. En iPhone, un permiso nuevo debe nacer de un clic directo. Si el permiso ya estaba concedido, la lectura normalmente sigue. El clic que si esta dentro del listener es Compartir, linea 231. Ese es el gesto directo de tu implementacion cuando el estado es prompt o cuando no hay Permissions API.

---

## 6. Secuencia: prompt y segundo clic

El primer clic informa. El segundo pide.

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuario
  participant A as App
  participant H as Helper
  participant N as Navegador
  U->>A: primer clic Adjuntar
  A->>H: consulta el permiso
  H-->>A: prompt
  A->>A: muestra la tarjeta
  Note over H,N: todavia no hay lectura
  alt Cancelar
    U->>A: clic Cancelar
    A->>A: oculta el aviso y muestra el selector
  else Compartir
    U->>A: clic Compartir
    A->>H: pedirUbicacion
    H->>N: getCurrentPosition
    alt Permite
      N-->>H: callback de exito
    else Niega
      N-->>H: callback de error codigo 1
    end
  end
```

| Paso           | Que senalas                                                  |
| -------------- | ------------------------------------------------------------ |
| Tarjeta        | `index.html` 39, id `tarjeta-consentimiento`, empieza oculta |
| Mostrarla      | `app.js` 225, `hidden = false`                               |
| CSS            | `styles.css` linea 1, lo oculto no se ve                     |
| Compartir      | HTML 42 y listener `app.js` 231                              |
| Solicitud real | `geo-helper.js` linea 35                                     |

Cancelar esta en 235-242: oculta el aviso, abre `#tarjeta-manual` y no llama al helper.

Hay tres permisos distintos. El texto de tu tarjeta lo controlas tu. El dialogo del sitio lo controla el navegador. El interruptor del telefono lo controla el sistema. JavaScript no puede aceptarse el permiso solo.

---

## 7. Secuencia: denied

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuario
  participant A as App
  participant H as Helper
  participant P as Permisos
  U->>A: clic Adjuntar
  A->>H: consulta el permiso
  H->>P: query
  P-->>A: denied
  A->>A: mostrarPermisoDenegado
  Note over H: no llama a getCurrentPosition
```

`mostrarPermisoDenegado` esta en las lineas 136-144. El mensaje habla de los ajustes del navegador y abre el selector.

Ese camino es distinto de negar el dialogo. Si la persona pulsa Compartir y luego Niega, `getCurrentPosition` entrega el codigo 1. El helper lo traduce y el catch de la linea 169 muestra esa frase y abre el selector. Ahi si hubo una solicitud. En denied previo, no.

Los dos terminan en el Plan B. El mensaje no es el mismo.

---

## 8. Secuencia: lectura exitosa

Esta es la secuencia que debes poder narrar sin notas.

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuario
  participant A as App
  participant H as Helper
  participant P as Promesa
  participant N as Navegador
  participant SO as Proveedor
  participant D as Pantalla
  U->>A: confirma la lectura
  A->>A: enciende solicitando y bloquea botones
  A->>H: obtenerUbicacionActual
  H->>H: mezcla las opciones
  H->>P: crea la promesa
  P-->>A: regresa pendiente
  A->>P: registra then y catch
  H->>N: getCurrentPosition
  Note over D: ya dice Solicitando ubicacion
  N->>SO: pide una lectura
  SO-->>N: coords y timestamp
  N->>H: ejecuta el callback de exito
  H->>P: resolve con el objeto en espanol
  P->>A: then recibe datos
  A->>D: mostrarLectura escribe los id
```

| Paso                               | Archivo y lineas   | Que pasa                                      |
| ---------------------------------- | ------------------ | --------------------------------------------- |
| Unica llamada al helper de lectura | `app.js` 162       | desde `pedirUbicacion`                        |
| Quien llega ahi                    | 218 o 232          | granted, o el clic Compartir                  |
| Mezcla                             | helper 15-22       | `Object.assign`                               |
| Promesa                            | helper 24          | `return new Promise`                          |
| Validaciones                       | helper 25-32       | contexto seguro y API presente                |
| Tres argumentos                    | helper 35-48       | exito, error, opciones                        |
| Objeto que resuelve                | helper 37-42       | latitud, longitud, precisionMetros, timestamp |
| Pintar                             | `app.js` 105-118   | seis decimales, metros, fecha, clase          |
| HTML                               | `index.html` 49-53 | `valor-latitud` y los demas                   |

`getCurrentPosition` no devuelve la coordenada. Devuelve vacio y mas tarde el navegador llama a un callback. `posicion.coords` tambien puede traer altitud, rumbo y velocidad. Tu `resolve` no las copia.

Recorrido en Cursor: `pedirUbicacion` linea 146, baja a 162, abre el helper linea 14, sigue hasta `resolve` linea 37, vuelve al then, entra a `mostrarLectura`, y en el HTML busca `valor-latitud`.

---

## 9. Secuencia: del callback a la promesa

```mermaid
sequenceDiagram
  autonumber
  participant A as App
  participant H as Helper
  participant P as Promesa
  participant N as Navegador
  A->>H: llama al helper
  H->>P: el executor corre ya
  H->>N: registra dos callbacks
  P-->>A: devuelve la promesa pendiente
  A->>P: cuelga then y catch
  alt exito
    N->>H: callback de exito
    H->>P: resolve
    P->>A: then y mostrarLectura
  else error
    N->>H: callback de error
    H->>P: reject
    P->>A: catch y selector
  end
```

En la misma vuelta sincrona ocurre: marcar `solicitando`, mezclar opciones, registrar `getCurrentPosition`, devolver la promesa y colgar then y catch. Despues el hilo queda libre y la pagina ya dice que esta solicitando. Cuando el proveedor responde, el callback llama a `resolve` o `reject`. Then y catch corren despues, sin un clic nuevo.

No hay `finally`. No hay `async` ni `await`. La practica pide `new Promise`, then y catch.

| Si quitas                                         | Que ve el usuario                                            |
| ------------------------------------------------- | ------------------------------------------------------------ |
| `return new Promise`                              | `undefined.then` truena y los botones pueden quedar apagados |
| `resolve`                                         | se queda en Solicitando ubicacion                            |
| `reject` del callback                             | el error de la API no llega a la pantalla                    |
| then                                              | hay datos y nadie los pinta                                  |
| catch                                             | el fallo no abre el selector y no rehabilita botones         |
| el return despues de reject en las lineas 27 y 32 | despues de rechazar tambien llamaria a `getCurrentPosition`  |

---

## 10. Secuencia: error y selector

El navegador entrega un codigo. El helper lo traduce y crea un `Error` nuevo. Desde ahi `app.js` solo ve `error.message`. El numero se pierde.

```mermaid
sequenceDiagram
  autonumber
  participant N as Navegador
  participant H as Helper
  participant T as Traductor
  participant A as App
  participant D as Pantalla
  N->>H: callback de error con codigo
  H->>T: traducirErrorGeolocalizacion
  T-->>H: frase en espanol
  H->>H: reject con un Error nuevo
  H-->>A: catch
  A->>D: estado de error y el mensaje
  A->>D: abre el selector
  A->>D: vuelve a habilitar los botones
```

| Codigo | Nombre                     | Frase exacta del helper, lineas 4, 6, 8 y 10                              |
| ------ | -------------------------- | ------------------------------------------------------------------------- |
| 1      | permiso denegado en la API | Permiso de ubicación denegado. Puedes ingresar tu zona manualmente.       |
| 2      | posicion no disponible     | No fue posible determinar tu ubicación (señal GPS o Wi-Fi no disponible). |
| 3      | tiempo agotado             | Se agotó el tiempo de espera intentando obtener las coordenadas.          |
| otro   | —                          | Ocurrió un error inesperado al consultar la ubicación.                    |

El contexto inseguro y la API ausente tambien rechazan, pero no pasan por el switch. Nacen en las lineas 26 y 31 y caen en el mismo catch.

TIMEOUT son 8000 milisegundos. Los controla el navegador desde la llamada, no un reloj escrito en `app.js`. `enableHighAccuracy` en false no crea ni apaga un GPS. Si el proveedor no responde, llega el codigo 3 y abres el selector. No hay reintento automatico.

Si la persona deja el dialogo sin responder, `solicitando` sigue en true hasta que el navegador llame a un callback. No hay boton para abortar esa espera. Es una limitacion real.

---

## 11. Secuencia: zona manual

El helper no abre el selector. Lo abre `app.js` por denied, por el catch, por Cancelar o por el boton `boton-manual`.

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuario
  participant A as App
  participant D as Pantalla
  U->>A: elige una zona y confirma
  alt no eligio nada
    A->>D: aviso de seleccionar zona
  else otra zona vacia
    A->>D: aviso de escribir el nombre
  else zona valida
    A->>A: limpia coordenadas anteriores
    A->>D: escribe el nombre
    A->>D: frase de ubicacion manual
  end
```

`confirmarZona` esta en 180-203. Solo usa el valor del select o el texto recortado. No llama a `obtenerUbicacionActual`. `limpiarCoordenadas`, lineas 95-103, vacia latitud, longitud, precision y fecha para que una lectura vieja no parezca de la zona.

`mostrarZonaManual` sube `turnoLectura`. Si el GPS responde despues, el then ve otro turno y no pinta esas coordenadas encima del nombre.

La zona no se guarda. Al recargar, el HTML vuelve a ocultar el selector. No hay `localStorage`.

Puedes abrir el selector sin pedir ubicacion: el boton de la linea 37 del HTML y el listener 245.

---

## 12. Precision, 30 metros y tu lectura de 141

`accuracy` es un radio en metros. Lo calcula el proveedor, no tu codigo. La especificacion lo asocia a un 95 por ciento de confianza. Tu helper solo redondea.

```mermaid
sequenceDiagram
  autonumber
  participant SO as Proveedor
  participant H as Helper
  participant A as App
  participant D as Pantalla
  SO->>H: accuracy en metros
  H->>H: redondea
  H->>A: precisionMetros
  alt menor que 30
    A->>D: texto de alta y clase alta
  else 30 o mas
    A->>D: texto aproximada y clase aproximada
  end
```

La condicion real es `if (metros < 30)` en `app.js` 79. 30 no entra. 141 no entra. Los dos son aproximados.

| Entero ya redondeado | Resultado                         | Color en CSS                              |
| -------------------- | --------------------------------- | ----------------------------------------- |
| 5, 12, 29            | Precisión GPS Alta                | verde `#3dcc84`, clase en la linea 217    |
| 30, 141, 1000        | Ubicación Aproximada (Wi-Fi / IP) | amarillo `#e6b325`, clase en la linea 221 |

29.6 se redondea a 30 y queda aproximada. 29.4 se redondea a 29 y queda alta. `toFixed(6)` solo escribe seis decimales en pantalla. No achica el circulo de 141 metros.

La etiqueta no demuestra GPS, Wi-Fi ni IP. Eso esta escrito en `index.html` linea 54.

Tu lectura de 141 m en la laptop es el ejemplo real. El circulo es casi cinco veces el limite de 30 m.

---

## 13. Opciones del helper

Base del helper, lineas 16-20: alta precision true, timeout 8000, maximumAge 30000.

`opcionesParaEsteEquipo`, `app.js` 30-35: si parece escritorio, manda solo alta precision en false. En telefono o iPad detectado manda un objeto vacio y se conserva true.

Escritorio, objeto final:

- alta precision: false
- timeout: 8000 milisegundos
- maximumAge: 30000 milisegundos

`Object.assign` copia la base y la ultima fuente pisa las propiedades repetidas. Por eso false gana y 8000 y 30000 se quedan.

`maximumAge` permite reutilizar una lectura del navegador de hasta 30 segundos. No es la cache `geoview-v1`. Esa guarda archivos.

Detectar escritorio no prueba que no haya GPS. Detectar telefono no prueba que si haya.

---

## 14. Service Worker en una secuencia

```mermaid
sequenceDiagram
  autonumber
  participant A as App
  participant N as Navegador
  participant SW as Worker
  participant C as Cache
  A->>N: registra el worker
  N->>SW: dispara install
  SW->>C: abre geoview-v1 y guarda los archivos
  N->>SW: dispara activate
  SW->>C: borra caches geoview viejas
  N->>SW: una peticion GET
  SW->>C: busca el archivo
  alt esta guardado
    C-->>N: lo devuelve
  else no esta y hay red
    SW->>N: lo pide a la red
  else no esta y no hay red
    SW-->>N: la pagina principal o un fallo
  end
```

El worker no recibe el clic, no tiene el DOM y no llama a geolocation. La lista de `sw.js` incluye el helper, lineas 3-13. Si faltara, la pagina podria abrir y fallar al pedir la ubicacion.

Offline despues de una visita con red: la interfaz y el selector pueden funcionar. Una lectura nueva depende del proveedor, no de la cache.

Instalar la app no concede el permiso de ubicacion. En Android, Chrome puede disparar `beforeinstallprompt` y tu guardas el evento para el boton Instalar, `app.js` 278-290. En iPhone, `esIos` muestra el aviso de Compartir y no depende de ese evento.

---

## 15. Guion de 5 minutos

| Tiempo | Que abres                                  | Que dices                                                                                                                      |
| ------ | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| 0:00   | la pantalla en Ubicacion no solicitada     | GeoView adjunta una ubicacion o una zona. Al abrir no pido el GPS.                                                             |
| 0:30   | helper 52-60                               | Esta funcion solo lee granted, denied o prompt. No toca el HTML.                                                               |
| 1:10   | `app.js` 225 y la tarjeta                  | El primer clic informa. Eso no es el dialogo del navegador.                                                                    |
| 1:50   | helper 24 y 35, luego `app.js` 162         | getCurrentPosition no devuelve la coordenada. Yo creo la promesa y resolve cuando llega el callback. El then pinta la tarjeta. |
| 2:40   | `app.js` 79                                | Menor que 30 es la etiqueta alta. 30 y mi lectura de 141 son aproximadas. No se la fuente.                                     |
| 3:20   | helper 1-12 y catch 169                    | El navegador me da un codigo. Lo traduzco, reject, y el catch abre el selector. Si ya estaba denied, ni llamo a la API.        |
| 4:00   | `confirmarZona` y `limpiarCoordenadas`     | Una zona es un nombre. Borro coordenadas viejas. Funciona sin red.                                                             |
| 4:30   | `opcionesParaEsteEquipo` y `sw.js` linea 6 | En escritorio no fuerzo alta precision. El worker guarda el helper. No calcula el punto.                                       |

Si te cortan: di quien envia, quien recibe y que devuelve. Luego senala la linea.

---

## 16. Demo con las manos

1. En la carpeta: `python -m http.server 8000`. Abre `http://localhost:8000`. No uses el archivo directo.
2. F12, consola:

```javascript
navigator.permissions.query({ name: "geolocation" }).then(function (resultado) {
  console.log(resultado.state);
});
```

Debes ver granted, denied o prompt. Sin coordenadas.

3. Si quieres el aviso: candado, restablece Ubicacion, recarga. Primer clic: tarjeta. Segundo clic, Compartir: dialogo del sistema. Senala la linea 35 en ese momento.
4. Con una lectura real, senala latitud, longitud, metros, fecha y color. Si sale 141, di que no es menor que 30.
5. Seleccionar zona manualmente, elige una, Confirmar. No debe haber latitud.
6. F12, Application, Service Workers y Cache Storage. Busca `geoview-v1` y el archivo del helper.

No digas que probaste un iPhone si no lo hiciste. La lectura de 141 m si es tuya.

---

## 17. Funciones para localizar en 10 segundos

| Funcion                        | Archivo  | Linea | Una frase                        |
| ------------------------------ | -------- | ----- | -------------------------------- |
| `consultarEstadoPermisoGeo`    | helper   | 52    | Lee el permiso                   |
| `obtenerUbicacionActual`       | helper   | 14    | Crea la promesa y llama a la API |
| `traducirErrorGeolocalizacion` | helper   | 1     | Codigo a espanol                 |
| `pedirUbicacion`               | `app.js` | 146   | Unica llamada de lectura         |
| `mostrarLectura`               | `app.js` | 105   | Pinta coordenadas                |
| `clasificarPrecision`          | `app.js` | 78    | Umbral de 30                     |
| `mostrarSelectorManual`        | `app.js` | 49    | Plan B                           |
| `mostrarPermisoDenegado`       | `app.js` | 136   | Denied sin llamar a la API       |
| `confirmarZona`                | `app.js` | 180   | Nombre sin GPS                   |
| `opcionesParaEsteEquipo`       | `app.js` | 30    | true o false de alta precision   |

Repaso de un minuto, en voz alta:

El clic de Adjuntar lo recibe `app.js` y llama a `consultarEstadoPermisoGeo`. Si es prompt, muestro la tarjeta y espero Compartir. Ese segundo clic entra a `obtenerUbicacionActual`. El helper crea una promesa y registra `getCurrentPosition`. El navegador ejecuta el callback. Si hay posicion, resolve lleva latitud, longitud, precision redondeada y timestamp. `mostrarLectura` pinta y clasifica: menor que 30 es alta; 30 y 141 son aproximadas. Si hay error, traduzco el codigo, reject, y el catch abre el selector. El helper no toca el DOM. El Service Worker solo guarda los archivos.
