import assert from 'node:assert/strict';
import test from 'node:test';
import {
  agruparContactos, cantidadColeccion, contarPersonasConContacto, crearColeccionesGestion,
} from '../utils/coleccionesGestion.js';
import { contactosPersona, filtrarPersonas, inicialesPersona } from '../utils/personas.js';

const personas = [
  { id: 1, nombre: 'Ángela María', apellido: 'Pérez', ciudad: 'Bogotá', edad: 23 },
  { id: 2, nombre: 'Mateo', apellido: 'Díaz', ciudad: 'Cali', edad: 35 },
  { id: 3, nombre: 'Luisa', apellido: 'Soto', ciudad: 'Medellín', edad: 20 },
];
const telefonos = [
  { id: 10, usuarioId: '1', activo: false },
  { id: 11, usuarioId: 1, activo: true },
  { id: 12, usuarioId: 91, activo: true },
];
const perfiles = [{ redSocialId: 4, usuarioId: 1 }, { redSocialId: 4, usuarioId: 2 }];

test('el buscador admite nombre, apellido y ciudad sin distinguir tildes ni mayúsculas', () => {
  assert.equal(inicialesPersona(personas[0]), 'ÁP');
  assert.deepEqual(filtrarPersonas(personas, ' PEREZ bogota angela '), [personas[0]]);
  assert.deepEqual(filtrarPersonas(personas, 'diaz'), [personas[1]]);
  assert.deepEqual(filtrarPersonas(personas, ' medellin'), [personas[2]]);
  assert.deepEqual(filtrarPersonas(personas, '23'), []);
  assert.deepEqual(filtrarPersonas(personas, ' '), personas);
});

test('cuenta asociaciones activas e inactivas y cada persona con contacto una sola vez', () => {
  const porTelefono = agruparContactos(telefonos);
  const porPerfil = agruparContactos(perfiles);
  assert.equal(porTelefono.get('1').length, 2);
  assert.equal(porPerfil.get('2').length, 1);
  assert.equal(contarPersonasConContacto(personas, porTelefono, porPerfil), 2);
  assert.equal(contarPersonasConContacto(personas, porTelefono, null), null);
  assert.equal(contarPersonasConContacto([], new Map(), new Map()), 0);
});

test('el detalle distingue listas vacías, fallos y asociaciones de otras personas', () => {
  const fallo = { error: new Error('Sin conexión') };
  assert.equal(contactosPersona(personas[0], fallo), fallo);
  assert.deepEqual(contactosPersona(personas[0], { lista: telefonos }).lista, telefonos.slice(0, 2));
  assert.deepEqual(contactosPersona(personas[1], { lista: telefonos }).lista, []);
});

test('el menú y Personas comparten una sola consulta simultánea y reutilizan datos recientes', async () => {
  const llamadas = [];
  let tiempo = 0;
  const almacen = crearColeccionesGestion(async (recurso) => {
    llamadas.push(recurso);
    return personas;
  }, () => tiempo, 60000);
  const primera = almacen.cargar('usuarios');
  assert.equal(primera, almacen.cargar('usuarios', true));
  assert.equal(almacen.leer().usuarios.cargando, true);
  assert.equal(cantidadColeccion(await primera), 3);
  tiempo = 59000;
  await almacen.cargar('usuarios');
  assert.deepEqual(llamadas, ['usuarios']);
  tiempo = 60000;
  await almacen.cargar('usuarios');
  assert.deepEqual(llamadas, ['usuarios', 'usuarios']);
});

test('un fallo individual oculta su cantidad, conserva las demás y permite reintentar solo el recurso fallido', async () => {
  const llamadas = [];
  let disponible = true;
  const almacen = crearColeccionesGestion(async (recurso) => {
    llamadas.push(recurso);
    if (recurso === 'telefonos' && !disponible) throw new Error('Sin conexión');
    return recurso === 'usuarios' ? personas : [];
  });
  await Promise.all([almacen.cargar('usuarios'), almacen.cargar('telefonos')]);
  assert.equal(cantidadColeccion(almacen.leer().telefonos), 0);
  disponible = false;
  const fallo = await almacen.cargar('telefonos', true);
  assert.ok(fallo.error);
  assert.equal(cantidadColeccion(almacen.leer().telefonos), null);
  assert.equal(cantidadColeccion(almacen.leer().usuarios), 3);
  disponible = true;
  assert.equal(cantidadColeccion(await almacen.cargar('telefonos', true)), 0);
  assert.deepEqual(llamadas, ['usuarios', 'telefonos', 'telefonos', 'telefonos']);
});

test('una invalidación por escritura evita que una consulta anterior vuelva a publicar datos obsoletos', async () => {
  let resolverAnterior;
  let total = 0;
  const almacen = crearColeccionesGestion(() => {
    total++;
    return total === 1 ? new Promise((resolver) => { resolverAnterior = resolver; }) : [telefonos[0]];
  });
  const anterior = almacen.cargar('telefonos');
  await Promise.resolve();
  almacen.invalidar('telefonos');
  const actual = await almacen.cargar('telefonos');
  resolverAnterior([]);
  assert.equal(await anterior, actual);
  assert.equal(cantidadColeccion(almacen.leer().telefonos), 1);
  assert.equal(total, 2);
});
