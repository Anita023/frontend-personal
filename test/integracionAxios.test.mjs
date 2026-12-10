import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import axios from 'axios';
import { crearColeccionesGestion } from '../utils/coleccionesGestion.js';
import * as validacion from '../utils/gestion.js';
import { guardarRegistro, prepararRegistro } from '../utils/registroPersona.js';

const require = createRequire(import.meta.url);
const { transformSync } = require('@babel/core');

function importar(ruta, dependencias) {
  const fuente = readFileSync(new URL(ruta, import.meta.url), 'utf8');
  const { code } = transformSync(fuente, {
    babelrc: false, configFile: false, plugins: [require('@babel/plugin-transform-modules-commonjs')],
  });
  const exports = {};
  runInNewContext(code, { exports, require(nombre) {
    assert.ok(Object.hasOwn(dependencias, nombre), nombre);
    return dependencias[nombre];
  } });
  return exports;
}

function transporte(responder) {
  const solicitudes = [];
  let lecturasToken = 0;
  const { clientes } = importar('../services/clientes.js', {
    axios,
    '../constants/api': { urls: {
      autenticacion: 'https://auth.example.test',
      gestion: 'https://gestion.example.test',
      reportes: 'https://reportes.example.test',
    } },
    '../utils/almacenamientoSesion': { async leerToken() { lecturasToken++; return 'jwt-simulado'; } },
  });
  for (const cliente of Object.values(clientes)) {
    cliente.defaults.adapter = async (config) => {
      const solicitud = {
        metodo: config.method.toUpperCase(), url: config.url, baseURL: config.baseURL,
        datos: config.data ? JSON.parse(config.data) : undefined, token: config.headers.get('Authorization'),
        timeout: config.timeout, signal: config.signal,
      };
      solicitudes.push(solicitud);
      const resultado = await responder(solicitud);
      return { status: 200, data: resultado, config, headers: {} };
    };
  }
  return {
    solicitudes, lecturasToken: () => lecturasToken,
    gestion: importar('../services/gestion.js', { './clientes': { clientes }, '../utils/gestion.js': validacion }),
    auth: importar('../services/autenticacion.js', { './clientes': { clientes } }),
  };
}

test('Axios usa bases independientes, añade JWT a Gestión y evita leerlo para login o perfil explícito', async () => {
  const api = transporte(async ({ url }) => url.endsWith('/perfil') ? { nombre: 'Cuenta de prueba', verificada: true } : []);
  const { signal } = new AbortController();
  await api.auth.acceder({ correo: 'prueba@example.test', password: 'SinValorReal' });
  await api.auth.consultarPerfil('perfil-simulado', signal);
  await api.gestion.solicitarGestion('GET', 'perfiles-sociales', 'usuario/9', null, signal);
  assert.deepEqual(api.solicitudes.map(({ baseURL, url, token, timeout }) => [baseURL, url, token, timeout]), [
    ['https://auth.example.test', '/api/auth/login', undefined, 65000],
    ['https://auth.example.test', '/api/auth/perfil', 'Bearer perfil-simulado', 65000],
    ['https://gestion.example.test', '/api/perfiles-sociales/usuario/9', 'Bearer jwt-simulado', 65000],
  ]);
  assert.equal(api.lecturasToken(), 1);
  assert.equal(api.solicitudes[2].signal, signal);
});

test('el alta usa el ID confirmado, verifica un perfil incierto por persona y evita un segundo POST', async () => {
  const registros = { usuarios: [], telefonos: [], 'perfiles-sociales': [] };
  const api = transporte(async ({ url, metodo, datos }) => {
    const [, , recurso, agrupador, id] = url.split('/');
    if (metodo === 'GET') {
      return agrupador === 'usuario' ? registros[recurso].filter(({ usuarioId }) => String(usuarioId) === id) : registros[recurso];
    }
    const fila = { ...datos };
    if (recurso === 'usuarios') Object.assign(fila, { id: 9, edad: 26 });
    if (recurso === 'telefonos') fila.id = 3;
    registros[recurso].push(fila);
    if (recurso === 'perfiles-sociales') throw new axios.AxiosError('Network Error de prueba', 'ERR_NETWORK');
    return fila;
  });
  const pasos = prepararRegistro({ nombre: 'Ana', apellido: 'Prueba', ciudad: 'Bogotá', fechaNacimiento: '2000-01-01' },
    [{ numero: '3001234567', activo: false, tipo: 'Celular' }],
    [{ redSocialId: 4, urlPerfil: 'https://example.test/ana' }], [{ valor: 4, etiqueta: 'Catálogo de prueba' }]);
  const solicitar = (metodo, recurso, cuerpo, clave) => api.gestion.solicitarGestion(metodo, recurso, clave, cuerpo);
  assert.equal(await guardarRegistro(pasos, solicitar, () => {}), '');
  assert.equal(await guardarRegistro(pasos, solicitar, () => {}), '');
  assert.equal(pasos[0].guardado.edad, 26);
  assert.deepEqual(api.solicitudes.filter(({ metodo }) => metodo === 'POST').map(({ url, datos }) => [url, datos.usuarioId]), [
    ['/api/usuarios', undefined], ['/api/telefonos', 9], ['/api/perfiles-sociales', 9],
  ]);
  assert.deepEqual(api.solicitudes.filter(({ metodo }) => metodo === 'GET').map(({ url }) => url), [
    '/api/usuarios', '/api/telefonos/usuario/9', '/api/perfiles-sociales/usuario/9', '/api/perfiles-sociales/usuario/9',
  ]);
});

test('la caché que usa el menú conserva los GET tras un rechazo y se refresca después de una escritura', async () => {
  let filas = [{ id: 1 }];
  const api = transporte(async ({ metodo, datos }) => {
    if (metodo === 'GET') return filas;
    if (datos?.numero === 'rechazado') throw Object.assign(new Error(), { response: { status: 400 } });
    if (metodo === 'DELETE') {
      filas = [];
      return { mensaje: 'Eliminado' };
    }
    return {};
  });
  const { solicitarGestion, observarCambiosGestion } = api.gestion;
  const almacen = crearColeccionesGestion((recurso) => solicitarGestion('GET', recurso));
  const dejarDeObservar = observarCambiosGestion((recurso) => almacen.invalidar(recurso));
  try {
    assert.equal((await almacen.cargar('telefonos')).lista.length, 1);
    await assert.rejects(solicitarGestion('POST', 'telefonos', null, { numero: 'rechazado' }));
    await almacen.cargar('telefonos');
    assert.equal(api.solicitudes.filter(({ metodo }) => metodo === 'GET').length, 1);
    await solicitarGestion('DELETE', 'telefonos', '1');
    assert.equal(almacen.leer().telefonos, undefined);
    assert.equal((await almacen.cargar('telefonos')).lista.length, 0);
  } finally {
    dejarDeObservar();
  }
});

test('Gestión rechaza HTML servido con 200 y la edición reutiliza las asociaciones del detalle', async () => {
  const telefono = { id: 2, numero: '3001234567', usuarioId: 9 };
  const perfil = { redSocialId: 4, usuarioId: 9, urlPerfil: 'https://example.test/ana' };
  const detalle = { id: 9, nombre: 'Ana', edad: 27, telefonos: [telefono], perfiles: [perfil] };
  const api = transporte(async ({ url, metodo }) => {
    if (metodo === 'DELETE') return '<html>Arranque en curso</html>';
    if (url === '/api/usuarios/9') return detalle;
    if (url === '/api/redes-sociales') return [{ id: 4, nombre: 'Red de prueba' }];
    throw new Error('Consulta redundante: ' + url);
  });
  const { solicitarGestion } = api.gestion;
  const { cargarEdicion } = await import('../utils/registroPersona.js');
  const persona = await solicitarGestion('GET', 'usuarios', '9');
  const resultado = await cargarEdicion(9, (metodo, recurso, datos, clave) => solicitarGestion(metodo, recurso, clave, datos), persona);
  assert.deepEqual(resultado.telefonos, [telefono]);
  assert.deepEqual(resultado.perfiles, [perfil]);
  assert.deepEqual(api.solicitudes.map(({ url }) => url), ['/api/usuarios/9', '/api/redes-sociales']);
  await assert.rejects(solicitarGestion('DELETE', 'telefonos', '2'), { code: 'GESTION_RESPUESTA_INVALIDA' });
});
