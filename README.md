# GeoView

Aplicación web progresiva para adjuntar la ubicación del dispositivo a un reporte técnico, o elegir una zona de forma manual. Las coordenadas se muestran en el propio equipo y no se envían a servidores externos.

## Ejecución local

Abre la carpeta del proyecto con Live Server, o ejecuta:

```bash
python -m http.server 8000
```

Después visita `http://localhost:8000`.

## HTTPS

La geolocalización solo funciona en un contexto seguro. `localhost` sirve para las pruebas locales. En un servidor público la página debe publicarse con HTTPS. Si la página se abre como archivo local, la aplicación muestra el error y permite elegir la zona manualmente.

## GitHub Pages

1. Sube el proyecto a un repositorio de GitHub.
2. En Settings, Pages, publica la rama principal desde la carpeta raíz.
3. Abre la dirección HTTPS que entrega GitHub Pages.

El manifiesto, los iconos y el service worker usan rutas relativas para funcionar también en un sitio de proyecto.

## Instalación

En Android, cuando el navegador lo permita, aparece el botón Instalar. También puede usarse el menú del navegador y la opción Agregar a pantalla principal. La aplicación puede ejecutarse en modo independiente.

En iPhone, pulsa el icono Compartir y selecciona Agregar a inicio. Safari no dispara la instalación automática. El permiso de ubicación de Safari y el de la aplicación instalada pueden ser distintos, así que el sistema puede volver a pedirlo.
