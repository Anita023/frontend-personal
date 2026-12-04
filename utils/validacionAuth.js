export function validarFormulario(modo, { nombre, correo, password, confirmacion, codigo }) {
  if (modo === 'registro' && !nombre.trim()) return 'Escribe tu nombre completo.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return 'Escribe un correo electrónico válido.';
  if (modo === 'reenviar') return '';
  if (modo === 'verificacion') {
    return /^\d{6}$/.test(codigo) ? '' : 'Escribe el código de seis dígitos.';
  }

  if (!password) return 'Escribe tu contraseña.';
  if (modo === 'registro') {
    if ([...password].length < 8) return 'Usa al menos ocho caracteres.';
    if (!/\p{Lu}/u.test(password) || !/\p{Ll}/u.test(password) || !/\p{Nd}/u.test(password)) {
      return 'Incluye al menos una mayúscula, una minúscula y un número.';
    }
  }
  // El servidor cuenta bytes UTF-8, por lo que algunos caracteres ocupan más de un byte.
  let bytes = 0;
  for (const caracter of password) {
    const valor = caracter.codePointAt(0);
    bytes += valor <= 127 ? 1 : valor <= 2047 ? 2 : valor <= 65535 ? 3 : 4;
  }
  if (bytes > 72) return 'La contraseña supera el máximo de 72 bytes.';
  if (modo === 'registro' && password !== confirmacion) return 'Las contraseñas deben coincidir.';
  return '';
}
