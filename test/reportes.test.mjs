import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const require = createRequire(import.meta.url);
const { transformSync } = require('@babel/core');

function cargar(archivo, modulos) {
  const fuente = readFileSync(new URL(archivo, import.meta.url), 'utf8');
  const { code } = transformSync(fuente, {
    babelrc: false, configFile: false, plugins: [
      [require('@babel/plugin-transform-react-jsx'), { runtime: 'automatic' }],
      require('@babel/plugin-transform-modules-commonjs'),
    ],
  });
  const exports = {};
  const jsx = (type, props) => ({ type, props });
  runInNewContext(code, { exports, AbortController, require(nombre) {
    if (nombre === 'react/jsx-runtime') return { jsx, jsxs: jsx };
    assert.ok(Object.hasOwn(modulos, nombre), nombre);
    return modulos[nombre];
  } });
  return exports;
}

test('el servicio solicita el PDF al endpoint real y descarta respuestas sin firma PDF', async () => {
  const llamadas = [];
  const bytes = Uint8Array.from([37, 80, 68, 70, 45, 49, 46, 55]);
  const { obtenerReportePersonas, prepararReporte } = cargar('../services/reportes.js', {
    './clientes': { clientes: { reportes: { async get(...datos) {
      llamadas.push(datos);
      return { data: bytes.buffer, headers: { 'content-disposition': 'attachment; filename="reporte_personas_2026-12-10.pdf"' } };
    } } } },
  });
  const { signal } = new AbortController();
  const reporte = await obtenerReportePersonas(signal);
  assert.equal(llamadas[0][0], '/api/reportes/personas');
  assert.equal(llamadas[0][1].headers.Accept, 'application/pdf');
  assert.equal(llamadas[0][1].responseType, 'arraybuffer');
  assert.equal(llamadas[0][1].signal, signal);
  assert.deepEqual(Array.from(reporte.bytes), Array.from(bytes));
  assert.equal(reporte.nombre, 'reporte_personas_2026-12-10.pdf');
  assert.throws(() => prepararReporte(new Uint8Array([60, 104, 116, 109, 108])), /PDF válido/);
});

function renderizador(plataforma, obtener, entregar) {
  const estados = [];
  let indice = 0;
  function useState(inicial) {
    const id = indice++;
    if (!(id in estados)) estados[id] = inicial;
    return [estados[id], (valor) => { estados[id] = valor; }];
  }
  const Pantalla = cargar('../app/(tabs)/reportes.js', {
    'expo-router': { Link: 'Link' },
    react: { useState, useEffect() {}, useRef: (current) => useState({ current })[0] },
    'react-native': { View: 'View', Text: 'Text', Platform: { OS: plataforma }, StyleSheet: { create: (estilos) => estilos } },
    '../../components/BotonPrincipal': { BotonPrincipal: 'BotonPrincipal' },
    '../../components/PanelGestion': { TarjetaPanel: 'TarjetaPanel', EstadoPanel: 'EstadoPanel', IconoPanel: 'IconoPanel', estilosPanel: {} },
    '../../components/PantallaPersonal': { PantallaPersonal: 'PantallaPersonal' },
    '../../constants/colores': { colores: {} },
    '../../context/AuthContext': { useAuth: () => ({}) },
    '../../services/reportes': { obtenerReportePersonas: obtener, mensajeErrorReporte: (error) => error.message },
    '../../utils/entregarReporte': { entregarReporte: entregar },
  }).default;
  function buscar(nodo, tipo) {
    if (Array.isArray(nodo)) return nodo.map((hijo) => buscar(hijo, tipo)).find(Boolean);
    if (!nodo?.props) return undefined;
    return nodo.type === tipo ? nodo.props : buscar(nodo.props.children, tipo);
  }
  return (tipo) => {
    indice = 0;
    return buscar(Pantalla(), tipo);
  };
}

test('en web bloquea pulsaciones duplicadas, informa el error y entrega el PDF al reintentar', async () => {
  let rechazar;
  let consultas = 0;
  const entregas = [];
  const reporte = { bytes: new Uint8Array(), nombre: 'reporte.pdf' };
  const renderizar = renderizador('web', () => {
    consultas++;
    return consultas === 1 ? new Promise((_resolver, fallo) => { rechazar = fallo; }) : Promise.resolve(reporte);
  }, async (archivo) => { entregas.push(archivo); return 'Descarga solicitada'; });
  const boton = renderizar('BotonPrincipal');
  assert.equal(boton.titulo, 'Generar y descargar PDF');
  const pendiente = boton.alPresionar();
  await boton.alPresionar();
  assert.equal(consultas, 1);
  assert.equal(renderizar('BotonPrincipal').cargando, true);
  rechazar(new Error('Sin conexión'));
  await pendiente;
  assert.equal(renderizar('EstadoPanel').error, 'Sin conexión');
  assert.equal(entregas.length, 0);
  const reintentar = renderizar('BotonPrincipal');
  assert.equal(reintentar.titulo, 'Reintentar generación');
  await reintentar.alPresionar();
  assert.deepEqual(entregas, [reporte]);
  assert.equal(renderizar('EstadoPanel').error, '');
});

test('en Android el botón genera el reporte y usa el adaptador de compartir', async () => {
  const reporte = { nombre: 'reporte.pdf' };
  let recibido;
  const renderizar = renderizador('android', async () => reporte, async (archivo) => {
    recibido = archivo;
    return 'PDF listo para compartir';
  });
  const boton = renderizar('BotonPrincipal');
  assert.equal(boton.titulo, 'Generar y compartir PDF');
  await boton.alPresionar();
  assert.equal(recibido, reporte);
});
