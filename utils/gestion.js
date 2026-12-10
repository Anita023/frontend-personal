import { modulosGestion, tiposTelefono } from '../constants/modulosGestion.js';
import { urlPerfilValida } from './urlPerfil.js';

export function nombrePersona(persona) {
  return persona.nombre + ' ' + persona.apellido;
}

export function textoComparable(valor) {
  return String(valor ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function prepararDatos(recurso, formulario, editando) {
  const datos = {};
  for (const campo of modulosGestion[recurso].campos) {
    if (editando && campo.fijo) continue;
    const valor = formulario[campo.clave];
    if (campo.interruptor) {
      datos[campo.clave] = valor === true;
      continue;
    }
    if (campo.selector && campo.clave !== 'tipo') {
      if (!Number.isSafeInteger(Number(valor)) || Number(valor) <= 0) {
        throw new Error('Selecciona una opción para ' + campo.etiqueta.toLowerCase() + '.');
      }
      datos[campo.clave] = Number(valor);
      continue;
    }
    const texto = String(valor ?? '').trim();
    if (!texto || texto.length > (campo.maxLength ?? Infinity)) {
      throw new Error('Revisa el campo «' + campo.etiqueta + '».');
    }
    datos[campo.clave] = texto;
  }

  if (recurso === 'usuarios') {
    const fecha = new Date(datos.fechaNacimiento + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(datos.fechaNacimiento) ||
      Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== datos.fechaNacimiento ||
      fecha > new Date()) throw new Error('Escribe una fecha válida y no futura en formato AAAA-MM-DD.');
  }
  if (recurso === 'telefonos') {
    if (!/^\+?\d{7,15}$/.test(datos.numero)) throw new Error('Escribe entre 7 y 15 dígitos, con + inicial opcional.');
    if (!tiposTelefono.includes(datos.tipo)) throw new Error('Selecciona un tipo de teléfono válido.');
  }
  if (recurso === 'perfiles-sociales' && !urlPerfilValida(datos.urlPerfil)) {
    throw new Error('Escribe una URL de perfil válida con http:// o https://.');
  }
  return datos;
}

export function escrituraRechazada(error) {
  return [400, 401, 403, 404, 409, 422, 429].includes(error.response?.status);
}

export function errorGestion(error, recurso, accion) {
  const estado = error.response?.status;
  const datos = error.response?.data;
  if (error.code === 'GESTION_RESPUESTA_INVALIDA') return 'Gestión devolvió una respuesta inesperada. Comprueba el resultado en la lista.';
  if (estado === 409 && recurso === 'redes-sociales') {
    return accion === 'eliminar'
      ? 'La red social está vinculada a perfiles. Quita primero esas asociaciones.'
      : 'Ya existe una red social con ese nombre.';
  }
  if (estado === 409 && recurso === 'perfiles-sociales' && accion === 'guardar') {
    return 'Esta persona ya tiene un perfil para la red seleccionada.';
  }
  if ([400, 404, 409].includes(estado)) {
    const detalles = Array.isArray(datos?.detalles)
      ? datos.detalles.map(({ campo, mensaje }) => campo + ': ' + mensaje).join('. ')
      : '';
    const mensajes = { 400: 'Revisa los datos ingresados.', 404: 'El registro ya no está disponible.', 409: 'La operación entra en conflicto con otro registro.' };
    return [datos?.error || mensajes[estado], detalles].filter(Boolean).join(' ');
  }
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return 'El servicio tardó demasiado en responder. Actualiza la lista para comprobar el resultado antes de repetir una operación.';
  }
  if (!error.response) return 'No se pudo completar la solicitud. Revisa tu conexión y actualiza la lista antes de repetir un cambio.';
  return 'El servicio de gestión no está disponible. Intenta de nuevo más tarde.';
}
