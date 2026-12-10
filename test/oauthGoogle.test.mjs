import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const require = createRequire(import.meta.url);
const { transformSync } = require('@babel/core');

function cargarOAuth(post) {
  const fuente = readFileSync(new URL('../services/oauth.js', import.meta.url), 'utf8');
  const { code } = transformSync(fuente, { babelrc: false, configFile: false,
    plugins: [require('@babel/plugin-transform-modules-commonjs')] });
  const dependencias = {
    'expo-crypto': {
      getRandomBytesAsync: async (cantidad) => new Uint8Array(cantidad).fill(12),
      digestStringAsync: async (algoritmo, datos) => createHash(algoritmo).update(datos).digest('hex'),
      CryptoDigestAlgorithm: { SHA256: 'sha256' },
    },
    '../constants/api': { urls: { autenticacion: 'https://auth.example.org' } },
    './clientes': { clientes: { autenticacion: { post } } },
  };
  const exports = {};
  runInNewContext(code, { exports, URL, require: (ruta) => dependencias[ruta] });
  return exports;
}

test('Google prepara PKCE para web y Android y canjea el código sin una sesión previa', async () => {
  const llamadas = [];
  const oauth = cargarOAuth(async (...argumentos) => { llamadas.push(argumentos); return { data: { token: 'jwt' } }; });
  for (const plataforma of ['web', 'android']) {
    const { inicio, verificador } = await oauth.crearIntento(plataforma);
    const url = new URL(inicio);
    assert.equal(url.pathname, '/api/auth/google');
    assert.equal(url.searchParams.get('plataforma'), plataforma);
    assert.equal(verificador.length, 64);
    assert.equal(url.searchParams.get('desafio'), createHash('sha256').update(verificador).digest('hex'));
  }
  const codigo = 'a'.repeat(64);
  const verificador = 'b'.repeat(64);
  assert.equal((await oauth.intercambiarOAuth(codigo, verificador)).token, 'jwt');
  assert.equal(llamadas[0][0], '/api/auth/oauth/token');
  assert.equal(llamadas[0][1].code, codigo);
  assert.equal(llamadas[0][1].verificador, verificador);
  assert.equal(llamadas[0][2].requiereSesion, false);
  assert.equal(oauth.verificarCorreoOAuth, undefined);
});

test('el retorno admite un solo código Google y rechaza el flujo de verificación social anterior', () => {
  const { leerRetorno } = cargarOAuth();
  const codigo = 'a'.repeat(64);
  for (const destino of ['https://app.example.org/oauth-retorno', 'frontend-personal://oauth-retorno']) {
    assert.equal(leerRetorno(destino + '?code=' + codigo, destino).codigo, codigo);
    assert.throws(() => leerRetorno(destino + '?solicitud=' + codigo + '&requiereVerificacion=true', destino), /resultado válido/);
    assert.throws(() => leerRetorno(destino + '?code=' + codigo + '&code=' + codigo, destino), /resultado válido/);
    assert.throws(() => leerRetorno('https://otro.example.org/oauth-retorno?code=' + codigo, destino), /dirección/);
  }
});
