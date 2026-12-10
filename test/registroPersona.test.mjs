import assert from 'node:assert/strict';
import test from 'node:test';
import { guardarRegistro, prepararRegistro } from '../utils/registroPersona.js';

const persona = { nombre: ' Ana ', apellido: 'López', fechaNacimiento: '2000-02-29', ciudad: 'Bogotá' };
const telefonos = [
  { numero: '+573001234567', tipo: 'Celular', activo: true },
  { numero: '6011234567', tipo: 'Trabajo', activo: false },
];
const perfiles = [{ redSocialId: 8, urlPerfil: 'https://example.org/ana' }];
const redes = [{ valor: 8, etiqueta: 'Red existente' }];

function plan() {
  return prepararRegistro(persona, telefonos, perfiles, redes);
}

function apiPrueba(antesDeGuardar = () => {}, despuesDeGuardar = () => {}) {
  const listas = { usuarios: [], telefonos: [], 'perfiles-sociales': [] };
  const posts = [];
  const consultas = [];
  let id = 20;
  return {
    listas, posts, consultas,
    async solicitar(metodo, recurso, datos) {
      if (metodo === 'GET') {
        consultas.push(recurso);
        return [...listas[recurso]];
      }
      posts.push({ recurso, datos });
      antesDeGuardar(recurso, datos);
      const registro = { ...datos };
      if (recurso !== 'perfiles-sociales') registro.id = id++;
      if (recurso === 'usuarios') registro.edad = 26;
      listas[recurso].push(registro);
      despuesDeGuardar(recurso, registro);
      return registro;
    },
  };
}

test('guarda el formulario completo con un mismo ID y conserva la edad calculada por la API', async () => {
  const pasos = plan();
  const api = apiPrueba();
  assert.equal(await guardarRegistro(pasos, api.solicitar, () => {}), '');
  assert.deepEqual(api.posts, [
    { recurso: 'usuarios', datos: { ...persona, nombre: 'Ana' } },
    ...telefonos.map((datos) => ({ recurso: 'telefonos', datos: { ...datos, usuarioId: 20 } })),
    { recurso: 'perfiles-sociales', datos: { ...perfiles[0], usuarioId: 20 } },
  ]);
  assert.equal(pasos[0].guardado.edad, 26);
  assert.ok(pasos.every((paso) => paso.guardado));
});

test('permite guardar únicamente la información personal', async () => {
  const api = apiPrueba();
  assert.equal(await guardarRegistro(prepararRegistro(persona, [], [], []), api.solicitar, () => {}), '');
  assert.equal(api.posts.length, 1);
});

test('valida datos personales, cada teléfono y el catálogo y la unicidad de redes antes de guardar', () => {
  assert.throws(() => prepararRegistro({ ...persona, fechaNacimiento: '2001-02-29' }, [], [], []), /fecha válida/);
  assert.throws(() => prepararRegistro(persona, [{ ...telefonos[0], numero: '123' }], [], []), /Teléfono 1/);
  assert.throws(() => prepararRegistro(persona, telefonos, perfiles, []), /catálogo/);
  assert.throws(() => prepararRegistro(persona, [], [...perfiles, { ...perfiles[0], redSocialId: '8' }], redes), /un perfil/);
  assert.throws(() => prepararRegistro(persona, [], [{ ...perfiles[0], urlPerfil: 'https://?' }], redes), /válida/);
});

test('un error parcial identifica el teléfono fallido y permite corregirlo sin repetir lo confirmado', async () => {
  const pasos = plan();
  const api = apiPrueba((recurso, datos) => {
    if (recurso === 'telefonos' && datos.numero === telefonos[1].numero) {
      throw Object.assign(new Error(), { response: { status: 400, data: { error: 'Número rechazado' } } });
    }
  });
  assert.match(await guardarRegistro(pasos, api.solicitar, () => {}), /6011234567.*Número rechazado/);
  assert.deepEqual(pasos.map(({ guardado }) => Boolean(guardado)), [true, true, false, false]);
  assert.equal(api.listas['perfiles-sociales'].length, 0);
  pasos[2] = prepararRegistro(persona, [{ ...telefonos[1], numero: '6011234568' }], [], [])[1];
  assert.equal(await guardarRegistro(pasos, api.solicitar, () => {}), '');
  assert.equal(api.posts.filter(({ recurso }) => recurso === 'usuarios').length, 1);
  assert.equal(api.posts.filter(({ datos }) => datos.numero === telefonos[0].numero).length, 1);
  assert.equal(api.listas.telefonos.length, 2);
  assert.equal(api.listas['perfiles-sociales'].length, 1);
});

test('reconcilia respuestas perdidas de los tres recursos usando solo coincidencias nuevas', async () => {
  const pasos = plan();
  const api = apiPrueba(undefined, () => { throw new Error('Conexión perdida'); });
  api.listas.usuarios.push({ ...pasos[0].datos, id: 5, edad: 26 });
  assert.equal(await guardarRegistro(pasos, api.solicitar, () => {}), '');
  assert.equal(pasos[0].guardado.id, 20);
  assert.equal(api.listas.telefonos[0].usuarioId, 20);
  assert.equal(api.posts.length, 4);
  assert.equal(api.consultas.length, 8);
});

test('un POST incierto sin coincidencia espera confirmación y jamás se repite durante la comprobación', async () => {
  const pasos = plan();
  const api = apiPrueba((recurso) => {
    if (recurso === 'perfiles-sociales') throw new Error('Timeout');
  });
  assert.match(await guardarRegistro(pasos, api.solicitar, () => {}), /Perfil.*todavía no aparece/);
  assert.ok(pasos[3].incierto);
  assert.equal(await guardarRegistro(pasos, api.solicitar, () => {}).then(Boolean), true);
  assert.equal(api.posts.length, 4);
  api.listas['perfiles-sociales'].push({ ...perfiles[0], usuarioId: 20 });
  assert.equal(await guardarRegistro(pasos, api.solicitar, () => {}), '');
  assert.equal(api.posts.length, 4);
});

test('un resultado ambiguo no adopta una persona ni registra asociaciones', async () => {
  const pasos = plan();
  const api = apiPrueba(undefined, (recurso, registro) => {
    api.listas[recurso].push({ ...registro, id: 21 });
    throw new Error('Conexión perdida');
  });
  assert.match(await guardarRegistro(pasos, api.solicitar, () => {}), /varios registros nuevos/);
  assert.equal(api.posts.length, 1);
  assert.equal(pasos[0].guardado, undefined);
});

test('si la consulta de verificación falla, conserva el resultado incierto para la próxima consulta', async () => {
  const pasos = plan();
  const api = apiPrueba(undefined, () => { throw new Error('Conexión perdida'); });
  const solicitar = (metodo, recurso, datos) => {
    if (metodo === 'GET' && api.posts.length) throw new Error('Servicio caído');
    return api.solicitar(metodo, recurso, datos);
  };
  assert.match(await guardarRegistro(pasos, solicitar, () => {}), /No se pudo verificar/);
  assert.ok(pasos[0].incierto);
  assert.equal(api.posts.length, 1);
  assert.equal(await guardarRegistro(pasos, api.solicitar, () => {}), '');
  assert.equal(api.posts.length, 4);
});
