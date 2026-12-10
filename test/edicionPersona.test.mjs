import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { modulosGestion, tiposTelefono } from '../constants/modulosGestion.js';
import * as registro from '../utils/registroPersona.js';

const { cargarEdicion, guardarRegistro, prepararEdicion } = registro;

const persona = { id: 7, nombre: 'Ana', apellido: 'Díaz', fechaNacimiento: '2000-03-08', ciudad: 'Cali', edad: 26 };
const telefonos = [
  { clave: 1, id: 20, usuarioId: 7, numero: '3001234567', tipo: 'Celular', activo: true },
  { clave: 2, id: 21, usuarioId: 7, numero: '6011234567', tipo: 'Fijo', activo: true },
  { clave: 3, id: 22, usuarioId: 7, numero: '6011234568', tipo: 'Fijo', activo: true },
];
const perfiles = [
  { clave: 4, usuarioId: 7, redSocialId: 3, urlPerfil: 'https://facebook.com/ana' },
  { clave: 5, usuarioId: 7, redSocialId: 4, urlPerfil: 'https://example.com/ana' },
];
const redes = [{ valor: 3, etiqueta: 'Facebook' }, { valor: 4, etiqueta: 'Otra' }, { valor: 5, etiqueta: 'Nueva' }];
const original = { persona, telefonos, perfiles };
const personaCambiada = { ...persona, ciudad: 'Bogotá', fechaNacimiento: '2001-03-08' };
const telefonosCambiados = [
  { ...telefonos[0], activo: false },
  { ...telefonos[1], eliminada: true },
  telefonos[2],
  { clave: 6, numero: '3001234568', tipo: 'Trabajo', activo: true },
];
const perfilesCambiados = [
  { ...perfiles[0], urlPerfil: 'https://facebook.com/ana.diaz' },
  { ...perfiles[1], eliminada: true },
  { clave: 7, redSocialId: 5, urlPerfil: 'https://example.org/ana' },
];
const plan = () => prepararEdicion(original, personaCambiada, telefonosCambiados, perfilesCambiados, redes);

function servicio({ antes, despues } = {}) {
  const registros = {
    usuarios: new Map([['7', persona]]),
    telefonos: new Map(telefonos.map((fila) => [String(fila.id), fila])),
    'perfiles-sociales': new Map(perfiles.map((fila) => [fila.redSocialId + '/7', fila])),
  };
  const llamadas = [];
  return {
    llamadas, registros,
    async solicitar(metodo, recurso, datos, clave) {
      llamadas.push({ metodo, recurso, datos, clave });
      const lista = registros[recurso];
      if (metodo === 'GET') {
        if (!clave) return [...lista.values()];
        if (clave.startsWith('usuario/')) return [...lista.values()].filter(({ usuarioId }) => String(usuarioId) === clave.slice(8));
        if (!lista.has(clave)) throw Object.assign(new Error(), { response: { status: 404 } });
        return lista.get(clave);
      }
      antes?.(metodo, recurso, clave);
      let actualizado;
      if (metodo === 'DELETE') lista.delete(clave);
      if (metodo === 'PUT') {
        actualizado = { ...lista.get(clave), ...datos };
        if (recurso === 'usuarios') actualizado.edad = 25;
        lista.set(clave, actualizado);
      }
      if (metodo === 'POST') {
        actualizado = recurso === 'telefonos' ? { ...datos, id: 40 } : datos;
        lista.set(recurso === 'telefonos' ? '40' : datos.redSocialId + '/7', actualizado);
      }
      despues?.(metodo, recurso, clave);
      return actualizado;
    },
  };
}

test('Editar carga datos frescos y filtra las asociaciones por persona, incluido el teléfono inactivo', async () => {
  const consultas = [];
  const telefonosApi = [{ ...telefonos[0], activo: false }, { ...telefonos[1], usuarioId: 12 }];
  const perfilesApi = [perfiles[0], { ...perfiles[1], usuarioId: 12 }];
  const datos = { usuarios: persona, telefonos: telefonosApi, 'perfiles-sociales': perfilesApi,
    'redes-sociales': [{ id: 3, nombre: 'Facebook' }] };
  const detalle = await cargarEdicion(7, async (metodo, recurso, cuerpo, clave) => {
    consultas.push([metodo, recurso, clave]);
    return datos[recurso];
  });
  assert.deepEqual(consultas, [
    ['GET', 'usuarios', '7'], ['GET', 'telefonos', 'usuario/7'],
    ['GET', 'perfiles-sociales', 'usuario/7'], ['GET', 'redes-sociales', undefined],
  ]);
  assert.equal(detalle.persona.edad, 26);
  assert.deepEqual(detalle.telefonos, [telefonosApi[0]]);
  assert.deepEqual(detalle.perfiles, [perfiles[0]]);
  assert.equal(detalle.redes[0].etiqueta, 'Facebook');
});

test('no programa escrituras si no cambió nada y conserva la clave de un perfil al cambiar su URL', () => {
  assert.deepEqual(prepararEdicion(original, persona, telefonos, perfiles, redes), []);
  assert.throws(() => prepararEdicion(original, persona, telefonos,
    [{ ...perfiles[0], redSocialId: 5 }, perfiles[1]], redes), /identificador/);
  const cambios = plan();
  assert.deepEqual(cambios.map(({ metodo, recurso, clave }) => [metodo ?? 'POST', recurso, clave]), [
    ['PUT', 'usuarios', '7'], ['PUT', 'telefonos', '20'], ['POST', 'telefonos', undefined],
    ['PUT', 'perfiles-sociales', '3/7'], ['POST', 'perfiles-sociales', undefined],
    ['DELETE', 'telefonos', '21'], ['DELETE', 'perfiles-sociales', '4/7'],
  ]);
  assert.deepEqual(cambios[3].datos, { urlPerfil: perfilesCambiados[0].urlPerfil });
  assert.equal(cambios[1].datos.activo, false);
  assert.equal(cambios[2].datos.usuarioId, 7);
});

test('edita, agrega y elimina solo las filas del plan y devuelve la edad del backend', async () => {
  const pasos = plan();
  const api = servicio();
  assert.equal(await guardarRegistro(pasos, api.solicitar, () => {}), '');
  assert.equal(pasos[0].guardado.edad, 25);
  assert.equal(api.registros.telefonos.get('20').activo, false);
  assert.equal(api.registros.telefonos.get('22'), telefonos[2]);
  assert.equal(api.registros.telefonos.has('21'), false);
  assert.equal(api.registros['perfiles-sociales'].get('3/7').urlPerfil, perfilesCambiados[0].urlPerfil);
  assert.equal(api.registros['perfiles-sociales'].has('4/7'), false);
});

test('reanuda después de un rechazo parcial sin repetir cambios confirmados ni adelantar eliminaciones', async () => {
  let falla = true;
  const api = servicio({ antes(metodo, recurso) {
    if (falla && metodo === 'PUT' && recurso === 'perfiles-sociales') {
      throw Object.assign(new Error(), { response: { status: 400, data: { error: 'URL rechazada' } } });
    }
  } });
  const pasos = plan();
  assert.match(await guardarRegistro(pasos, api.solicitar, () => {}), /Facebook.*URL rechazada/);
  assert.ok(pasos.slice(0, 3).every(({ guardado }) => guardado));
  assert.ok(!api.llamadas.some(({ metodo }) => metodo === 'DELETE'));
  falla = false;
  assert.equal(await guardarRegistro(pasos, api.solicitar, () => {}), '');
  assert.equal(api.llamadas.filter(({ metodo, recurso }) => metodo === 'POST' && recurso === 'telefonos').length, 1);
});

test('verifica un PUT o DELETE incierto por su clave y verifica las altas sin repetir POST', async () => {
  const api = servicio({ despues() { throw new Error('Se perdió la respuesta'); } });
  const pasos = plan();
  assert.equal(await guardarRegistro(pasos, api.solicitar, () => {}), '');
  assert.equal(api.llamadas.filter(({ metodo }) => metodo !== 'GET').length, pasos.length);
  assert.ok(api.llamadas.some(({ metodo, recurso, clave }) => metodo === 'GET' && recurso === 'perfiles-sociales' && clave === '4/7'));
});

test('conserva un PUT incierto si el destino aún tiene los datos anteriores', async () => {
  const api = servicio({ antes() { throw new Error('Timeout'); } });
  const pasos = plan();
  assert.match(await guardarRegistro(pasos, api.solicitar, () => {}), /todavía no está confirmado/);
  assert.ok(pasos[0].incierto);
  assert.match(await guardarRegistro(pasos, api.solicitar, () => {}), /todavía no está confirmado/);
  assert.equal(api.llamadas.filter(({ metodo }) => metodo !== 'GET').length, 1);
});

test('marcar, cancelar y volver a editar no escriben datos hasta confirmar la eliminación', async () => {
  const require = createRequire(import.meta.url);
  const { transformSync } = require('@babel/core');
  const fuente = readFileSync(new URL('../components/FormularioPersonaCompleta.js', import.meta.url), 'utf8');
  const { code } = transformSync(fuente, { babelrc: false, configFile: false, plugins: [
    [require('@babel/plugin-transform-react-jsx'), { runtime: 'automatic' }],
    require('@babel/plugin-transform-modules-commonjs'),
  ] });

  const api = servicio();
  const jsx = (type, props) => ({ type, props });
  let indice = 0;
  const estado = [];
  const usarEstado = (inicial) => {
    const posicion = indice++;
    if (!(posicion in estado)) estado[posicion] = typeof inicial === 'function' ? inicial() : inicial;
    return [estado[posicion], (valor) => {
      estado[posicion] = typeof valor === 'function' ? valor(estado[posicion]) : valor;
    }];
  };
  const dependencias = {
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    react: {
      useState: usarEstado, useEffect() {}, useCallback: (fn) => fn,
      useRef: (inicial) => usarEstado(() => ({ current: inicial }))[0],
    },
    'react-native': { View: 'View', Text: 'Text', StyleSheet: { create: (estilos) => estilos } },
    '@expo/vector-icons': { Ionicons: 'Ionicons' },
    '../constants/colores': { colores: {} },
    '../constants/modulosGestion': { modulosGestion, tiposTelefono },
    '../context/AuthContext': { useAuth: () => ({}) },
    '../services/gestion': {
      solicitarGestion: (metodo, recurso, clave, datos) => api.solicitar(metodo, recurso, datos, clave),
    },
    '../utils/gestion': {},
    '../utils/registroPersona': registro,
    './BotonPrincipal': { BotonPrincipal: 'BotonPrincipal' },
    './FormularioGestion': { CamposGestion: 'CamposGestion' },
  };
  const exports = {};
  runInNewContext(code, { exports, require: (modulo) => dependencias[modulo] });

  function buscar(nodo, coincide) {
    if (Array.isArray(nodo)) return nodo.map((hijo) => buscar(hijo, coincide)).find(Boolean);
    if (!nodo?.props) return undefined;
    if (coincide(nodo.props)) return nodo.props;
    return buscar(nodo.props.children, coincide);
  }

  let cancelado = false;
  function renderizar() {
    indice = 0;
    return exports.FormularioPersonaCompleta({
      inicial: { ...original, redes }, cancelar: () => { cancelado = true; }, confirmarPersona() {},
    });
  }
  const boton = (titulo) => buscar(renderizar(), (props) => props.titulo === titulo);

  buscar(renderizar(), ({ recurso }) => recurso === 'telefonos').quitar(1);
  boton('Cancelar').alPresionar();
  assert.ok(cancelado);
  assert.equal(api.llamadas.length, 0);

  await boton('Guardar cambios').alPresionar();
  assert.equal(api.llamadas.length, 0);
  boton('Volver a la edición').alPresionar();
  assert.equal(api.llamadas.length, 0);
  await boton('Guardar cambios').alPresionar();
  await boton('Confirmar eliminación y guardar').alPresionar();
  assert.deepEqual(api.llamadas.map(({ metodo, recurso, clave }) => [metodo, recurso, clave]),
    [['DELETE', 'telefonos', '20']]);
});
