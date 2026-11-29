var solicitando = false;
var turnoLectura = 0;

function esIos() {
  var agente = window.navigator.userAgent || '';
  var plataforma = window.navigator.platform || '';
  var puntos = window.navigator.maxTouchPoints || 0;
  var dispositivo = /iPhone|iPad|iPod/i.test(agente);
  var ipadComoEscritorio = plataforma === 'MacIntel' && puntos > 1;
  return dispositivo || ipadComoEscritorio;
}

function estaInstalada() {
  var modo = window.matchMedia('(display-mode: standalone)').matches;
  var ios = window.navigator.standalone === true;
  return modo || ios;
}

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

function mostrarEstado(clave, titulo, mensaje) {
  var tarjeta = document.getElementById('tarjeta-estado');
  tarjeta.setAttribute('data-estado', clave);
  document.getElementById('estado-titulo').textContent = titulo;
  document.getElementById('estado-mensaje').textContent = mensaje;
}

function bloquearLectura(activo) {
  document.getElementById('boton-adjuntar').disabled = activo;
  document.getElementById('boton-compartir').disabled = activo;
}

function mostrarSelectorManual() {
  var tarjeta = document.getElementById('tarjeta-manual');
  tarjeta.hidden = false;
  tarjeta.scrollIntoView({ block: 'nearest' });
}

function ocultarConsentimiento() {
  document.getElementById('tarjeta-consentimiento').hidden = true;
}

function avisoZona(texto) {
  var aviso = document.getElementById('aviso-zona');
  if (!texto) {
    aviso.hidden = true;
    aviso.textContent = '';
    return;
  }
  aviso.textContent = texto;
  aviso.hidden = false;
}

function formatearFecha(marca) {
  var fecha = new Date(marca);
  if (isNaN(fecha.getTime())) {
    return 'Fecha no disponible';
  }
  return fecha.toLocaleString('es-MX');
}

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

function limpiarCoordenadas() {
  document.getElementById('valor-latitud').textContent = '';
  document.getElementById('valor-longitud').textContent = '';
  document.getElementById('valor-precision').textContent = '';
  document.getElementById('valor-fecha').textContent = '';
  document.getElementById('texto-calidad').textContent = '';
  document.getElementById('indicador-calidad').className = 'indicador';
  document.getElementById('bloque-coordenadas').hidden = true;
}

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

function mostrarZonaManual(nombre) {
  turnoLectura = turnoLectura + 1;
  solicitando = false;
  bloquearLectura(false);
  limpiarCoordenadas();
  document.getElementById('valor-zona').textContent = nombre;
  document.getElementById('bloque-manual').hidden = false;
  document.getElementById('tarjeta-resultado').hidden = false;
  mostrarEstado(
    'manual',
    'Ubicación seleccionada manualmente',
    'No se asignaron coordenadas ni precisión a esta zona.'
  );
}

function mostrarPermisoDenegado() {
  ocultarConsentimiento();
  mostrarSelectorManual();
  mostrarEstado(
    'denegado',
    'Permiso denegado',
    'El permiso de ubicación fue denegado. Puedes habilitarlo desde los ajustes del navegador.'
  );
}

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

function confirmarZona() {
  var selector = document.getElementById('selector-zona');
  var campo = document.getElementById('campo-otra');
  var valor = selector.value;
  var nombre = '';

  if (!valor) {
    avisoZona('Selecciona una zona para continuar.');
    return;
  }

  if (valor === 'otra') {
    nombre = campo.value.trim();
    if (!nombre) {
      avisoZona('Escribe el nombre de la zona.');
      return;
    }
  } else {
    nombre = valor;
  }

  avisoZona('');
  mostrarZonaManual(nombre);
}

function prepararUbicacion() {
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

  document.getElementById('boton-compartir').addEventListener('click', function () {
    pedirUbicacion();
  });

  document.getElementById('boton-cancelar').addEventListener('click', function () {
    ocultarConsentimiento();
    mostrarSelectorManual();
    mostrarEstado(
      'inicial',
      'Ubicación no solicitada',
      'Puedes elegir una zona manualmente.'
    );
  });

  document.getElementById('boton-manual').addEventListener('click', function () {
    mostrarSelectorManual();
  });
}

function prepararManual() {
  var selector = document.getElementById('selector-zona');
  var campo = document.getElementById('campo-otra');

  selector.addEventListener('change', function () {
    var esOtra = selector.value === 'otra';
    document.getElementById('grupo-otra').hidden = !esOtra;
    avisoZona('');
    if (!esOtra) {
      campo.value = '';
    }
  });

  document.getElementById('formulario-zona').addEventListener('submit', function (evento) {
    evento.preventDefault();
    confirmarZona();
  });
}

function prepararInstalacion() {
  var boton = document.getElementById('boton-instalar');
  var aviso = document.getElementById('aviso-ios');
  var eventoPendiente = null;

  if (esIos() && !estaInstalada()) {
    aviso.hidden = false;
  }

  window.addEventListener('beforeinstallprompt', function (evento) {
    evento.preventDefault();
    if (estaInstalada() || esIos()) {
      return;
    }
    eventoPendiente = evento;
    boton.hidden = false;
  });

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

  window.addEventListener('appinstalled', function () {
    eventoPendiente = null;
    boton.hidden = true;
    aviso.hidden = true;
  });
}

function registrarServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    return;
  }
  navigator.serviceWorker.register('./sw.js').catch(function () {
    return null;
  });
}

mostrarEstado(
  'inicial',
  'Ubicación no solicitada',
  'Pulsa el botón para adjuntar tu ubicación al reporte técnico.'
);
prepararUbicacion();
prepararManual();
prepararInstalacion();
registrarServiceWorker();
