import { textoComparable } from './gestion.js';

const iconosRed = new Map([
  ['facebook', 'logo-facebook'], ['instagram', 'logo-instagram'], ['linkedin', 'logo-linkedin'],
  ['x', 'logo-twitter'], ['twitter', 'logo-twitter'], ['x (twitter)', 'logo-twitter'],
  ['tiktok', 'logo-tiktok'], ['youtube', 'logo-youtube'], ['whatsapp', 'logo-whatsapp'],
  ['github', 'logo-github'], ['discord', 'logo-discord'], ['pinterest', 'logo-pinterest'],
  ['snapchat', 'logo-snapchat'], ['reddit', 'logo-reddit'], ['twitch', 'logo-twitch'],
]);

export function iconoRed(nombre) {
  return iconosRed.get(textoComparable(nombre).trim()) ?? 'globe-outline';
}

export function resumenTelefonos(lista) {
  if (!lista) return { total: null, activos: null, inactivos: null };
  const activos = lista.filter(({ activo }) => activo === true).length;
  return { total: lista.length, activos, inactivos: lista.filter(({ activo }) => activo === false).length };
}

export function contarPerfilesPorRed(lista) {
  if (!lista) return null;
  const cantidades = new Map();
  for (const { redSocialId } of lista) {
    const clave = String(redSocialId);
    cantidades.set(clave, (cantidades.get(clave) ?? 0) + 1);
  }
  return cantidades;
}

export function filtrarCatalogo(recurso, lista, { busqueda, tipo, estado, red }, personas) {
  const palabras = textoComparable(busqueda.trim()).split(/\s+/).filter(Boolean);
  const digitos = busqueda.replace(/\D/g, '');
  const buscaNumero = /^[+()\d\s.-]+$/.test(busqueda.trim()) && digitos.length > 0;
  return lista.filter((registro) => {
    const persona = personas.get(String(registro.usuarioId));
    if (recurso === 'telefonos') {
      if (tipo && registro.tipo !== tipo) return false;
      if (estado && registro.activo !== (estado === 'activo')) return false;
      if (buscaNumero) return String(registro.numero).replace(/\D/g, '').includes(digitos);
    }
    if (recurso === 'perfiles-sociales' && red && String(registro.redSocialId) !== String(red)) return false;
    const texto = recurso === 'redes-sociales' ? registro.nombre
      : [persona, recurso === 'telefonos' ? registro.numero : ''].join(' ');
    const comparable = textoComparable(texto);
    return palabras.every((palabra) => comparable.includes(palabra));
  });
}
