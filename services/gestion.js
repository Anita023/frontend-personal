import { clientes } from './clientes';
import { escrituraRechazada } from '../utils/gestion.js';

const api = clientes.gestion;
const timeout = 65000;
const cambios = new Set();

export function observarCambiosGestion(observar) {
  cambios.add(observar);
  return () => cambios.delete(observar);
}

// Los perfiles sociales se identifican por red y persona, en ese orden.
export function claveRegistro(recurso, registro) {
  return recurso === 'perfiles-sociales'
    ? [registro.redSocialId, registro.usuarioId].map(encodeURIComponent).join('/')
    : encodeURIComponent(registro.id);
}

export async function solicitarGestion(metodo, recurso, clave, datos, signal) {
  const url = '/api/' + recurso + (clave ? '/' + clave : '');
  let invalidar = metodo !== 'GET';
  try {
    const respuesta = await api.request({ method: metodo, url, data: datos, signal, timeout });
    const resultado = respuesta.data;
    const esperaLista = metodo === 'GET' && (!clave || clave === 'completo' || String(clave).startsWith('usuario/'));
    const estructuraValida = esperaLista ? Array.isArray(resultado)
      : resultado && typeof resultado === 'object' && !Array.isArray(resultado);
    if (!estructuraValida || (metodo === 'DELETE' && (typeof resultado.mensaje !== 'string' || !resultado.mensaje.trim()))) {
      throw Object.assign(new Error('Respuesta de Gestión incompatible con el contrato.'), { code: 'GESTION_RESPUESTA_INVALIDA' });
    }
    return resultado;
  } catch (error) {
    if (escrituraRechazada(error) && error.response.status !== 404) invalidar = false;
    throw error;
  } finally {
    if (invalidar) cambios.forEach((observar) => observar(recurso, metodo));
  }
}
