import { textoComparable } from './gestion.js';

export function inicialesPersona({ nombre, apellido }) {
  return [nombre, apellido].map((parte) => Array.from(String(parte ?? '').trim())[0] ?? '').join('').toUpperCase();
}

export function filtrarPersonas(personas, busqueda) {
  const palabras = textoComparable(busqueda.trim()).split(/\s+/).filter(Boolean);
  return personas.filter(({ nombre, apellido, ciudad }) => {
    const datos = textoComparable([nombre, apellido, ciudad].join(' '));
    return palabras.every((palabra) => datos.includes(palabra));
  });
}

export function contactosPersona(persona, estado) {
  if (!estado?.lista) return estado;
  return { lista: estado.lista.filter(({ usuarioId }) => String(usuarioId) === String(persona.id)) };
}
