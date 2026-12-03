import { clientes } from './clientes';

const api = clientes.gestion;
const timeout = 65000;

// Los perfiles sociales se identifican por red y persona, en ese orden.
export function claveRegistro(recurso, registro) {
  return recurso === 'perfiles-sociales'
    ? [registro.redSocialId, registro.usuarioId].map(encodeURIComponent).join('/')
    : encodeURIComponent(registro.id);
}

export async function solicitarGestion(metodo, recurso, clave, datos, signal) {
  const url = '/api/' + recurso + (clave ? '/' + clave : '');
  const respuesta = await api.request({ method: metodo, url, data: datos, signal, timeout });
  return respuesta.data;
}