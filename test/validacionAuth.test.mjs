import assert from 'node:assert/strict';
import test from 'node:test';
import { validarFormulario } from '../utils/validacionAuth.js';

const cuenta = { nombre: 'Persona Ejemplo', correo: 'registro@example.com' };

function validarPassword(modo, password) {
  return validarFormulario(modo, { ...cuenta, password, confirmacion: password });
}

test('acepta una contraseña válida de 8 caracteres y otra de 72 bytes UTF-8', () => {
  assert.equal(validarPassword('registro', 'Ábcdefg1'), '');
  assert.equal(validarPassword('registro', 'Ab1' + 'é'.repeat(34) + 'x'), '');
});

test('rechaza una contraseña con menos de ocho caracteres', () => {
  assert.match(validarPassword('registro', 'Abcdef1'), /al menos ocho caracteres/);
});

for (const [caso, password] of [
  ['sin mayúsculas', 'abcdefg1'],
  ['sin minúsculas', 'ABCDEFG1'],
  ['sin números', 'Abcdefgh'],
]) {
  test('rechaza una contraseña ' + caso, () => {
    assert.match(validarPassword('registro', password), /mayúscula, una minúscula y un número/);
  });
}

test('rechaza una contraseña de más de 72 bytes UTF-8', () => {
  assert.match(validarPassword('registro', 'Ab1' + 'é'.repeat(35)), /máximo de 72 bytes/);
});

test('el login sigue aceptando contraseñas de cuentas anteriores', () => {
  assert.equal(validarPassword('login', 'passphrase'), '');
});
