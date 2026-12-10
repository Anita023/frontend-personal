import assert from 'node:assert/strict';
import test from 'node:test';
import { contarPerfilesPorRed, filtrarCatalogo, iconoRed, resumenTelefonos } from '../utils/catalogosGestion.js';
import { errorGestion, prepararDatos } from '../utils/gestion.js';
import { urlPerfilValida } from '../utils/urlPerfil.js';

const filtros = { busqueda: '', tipo: '', estado: '', red: '' };
const personas = new Map([['1', 'Ángela Núñez'], ['2', 'Nicolás Ríos']]);
const telefonos = [
  { id: 1, numero: '+573001234567', tipo: 'Celular', activo: true, usuarioId: '1' },
  { id: 2, numero: '6011234567', tipo: 'Fijo', activo: false, usuarioId: 2 },
  { id: 3, numero: '6017654321', tipo: 'Fijo', activo: true, usuarioId: 1 },
];

test('teléfonos combina búsqueda por persona, número formateado, tipo y estado', () => {
  const buscar = (valores) => filtrarCatalogo('telefonos', telefonos, { ...filtros, ...valores }, personas);
  assert.deepEqual(buscar({ busqueda: 'angela nunez', tipo: 'Fijo', estado: 'activo' }), [telefonos[2]]);
  assert.deepEqual(buscar({ busqueda: '+57 (300) 123-4567' }), [telefonos[0]]);
  assert.deepEqual(buscar({ busqueda: '123-4567', estado: 'inactivo' }), [telefonos[1]]);
  assert.deepEqual(buscar({ busqueda: 'rios', estado: 'activo' }), []);
});

test('los indicadores diferencian ausencia de datos y cero teléfonos confirmados', () => {
  assert.deepEqual(resumenTelefonos(undefined), { total: null, activos: null, inactivos: null });
  assert.deepEqual(resumenTelefonos([]), { total: 0, activos: 0, inactivos: 0 });
  assert.deepEqual(resumenTelefonos(telefonos), { total: 3, activos: 2, inactivos: 1 });
});

test('el catálogo busca por nombre y usa logotipos conocidos o el icono genérico', () => {
  const redes = [{ nombre: 'Facebook' }, { nombre: 'Red Académica' }];
  assert.equal(iconoRed(' Facebook '), 'logo-facebook');
  assert.equal(iconoRed('TikTok'), 'logo-tiktok');
  assert.equal(iconoRed('Red Académica'), 'globe-outline');
  assert.deepEqual(filtrarCatalogo('redes-sociales', redes, { ...filtros, busqueda: 'academica' }, personas), [redes[1]]);
});

test('los perfiles se filtran por persona y red, y los recuentos agrupan identificadores equivalentes', () => {
  const perfiles = [{ usuarioId: 1, redSocialId: 3 }, { usuarioId: 2, redSocialId: '3' }, { usuarioId: '1', redSocialId: 4 }];
  const buscar = (valores) => filtrarCatalogo('perfiles-sociales', perfiles, { ...filtros, ...valores }, personas);
  assert.deepEqual(buscar({ busqueda: 'nunez', red: '4' }), [perfiles[2]]);
  assert.deepEqual(buscar({ red: 3 }), perfiles.slice(0, 2));
  assert.deepEqual([...contarPerfilesPorRed(perfiles)], [['3', 2], ['4', 1]]);
  assert.equal(contarPerfilesPorRed(undefined), null);
  assert.equal(contarPerfilesPorRed([]).size, 0);
});

test('solo se habilita la apertura de URL absolutas HTTP o HTTPS válidas', () => {
  assert.equal(urlPerfilValida('HTTPS://ejemplo.com/perfil'), 'https://ejemplo.com/perfil');
  assert.equal(urlPerfilValida('http://ejemplo.com:8000/?perfil=ana'), 'http://ejemplo.com:8000/?perfil=ana');
  for (const url of ['javascript:alert(1)', 'file:///tmp/perfil', '//ejemplo.com', 'https:ejemplo.com',
    'https:///ejemplo.com', 'https://', 'https://?', 'https://bad host.com', 'https://\\host.com', 'http://example.com:99999']) {
    assert.equal(urlPerfilValida(url), null, url);
  }
});

test('las altas y ediciones conservan validación y los mensajes de conflicto del CRUD', () => {
  assert.deepEqual(prepararDatos('telefonos', { ...telefonos[0], activo: false }, true),
    { numero: '+573001234567', tipo: 'Celular', activo: false });
  assert.deepEqual(prepararDatos('perfiles-sociales', { usuarioId: 1, redSocialId: 3, urlPerfil: 'https://ejemplo.com/' }, true),
    { urlPerfil: 'https://ejemplo.com/' });
  const conflicto = { response: { status: 409 } };
  assert.match(errorGestion(conflicto, 'redes-sociales', 'eliminar'), /vinculada/);
  assert.match(errorGestion(conflicto, 'redes-sociales', 'guardar'), /Ya existe/);
  assert.match(errorGestion(conflicto, 'perfiles-sociales', 'guardar'), /ya tiene un perfil/);
});
