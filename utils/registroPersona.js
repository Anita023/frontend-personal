import { errorGestion, escrituraRechazada, prepararDatos } from './gestion.js';

export function prepararRegistro(persona, telefonos, perfiles, redes) {
  const redesUsadas = new Set();
  const prepararFilas = (filas, etiqueta, preparar) => filas.map((fila, indice) => {
    try {
      return preparar(fila);
    } catch (error) {
      throw new Error(etiqueta + ' ' + (indice + 1) + '. ' + error.message);
    }
  });

  return [
    { recurso: 'usuarios', etiqueta: 'Información personal', datos: prepararDatos('usuarios', persona) },
    ...prepararFilas(telefonos, 'Teléfono', (fila) => {
      const datos = prepararDatos('telefonos', fila, true);
      return { recurso: 'telefonos', etiqueta: 'Teléfono ' + datos.numero, datos };
    }),
    ...prepararFilas(perfiles, 'Perfil', (fila) => {
      const datos = prepararDatos('perfiles-sociales', fila, true);
      const red = redes.find(({ valor }) => String(valor) === String(fila.redSocialId));
      if (!red) throw new Error('Selecciona una red social del catálogo.');
      if (redesUsadas.has(red.valor)) throw new Error('Solo se permite un perfil por red social.');
      redesUsadas.add(red.valor);
      return {
        recurso: 'perfiles-sociales', etiqueta: 'Perfil de ' + red.etiqueta,
        datos: { ...datos, redSocialId: Number(red.valor) },
      };
    }),
  ];
}

function identidad(recurso, registro) {
  const idValido = (valor) => /^[1-9]\d*$/.test(String(valor));
  if (recurso === 'perfiles-sociales') {
    return idValido(registro.redSocialId) && idValido(registro.usuarioId)
      ? registro.redSocialId + '/' + registro.usuarioId : null;
  }
  return idValido(registro.id) ? String(registro.id) : null;
}

function claveAsociaciones(id) {
  return 'usuario/' + encodeURIComponent(id);
}

function coincide(registro, datos) {
  return Object.entries(datos).every(([campo, valor]) => {
    if (campo === 'fechaNacimiento') return String(registro[campo]).slice(0, 10) === valor;
    if (campo.endsWith('Id')) return String(registro[campo]) === String(valor);
    return registro[campo] === valor;
  });
}

export function prepararEdicion(original, persona, telefonos, perfiles, redes) {
  const activos = [...telefonos, ...perfiles].filter((fila) => !fila.eliminada);
  const cambios = prepararRegistro(persona, telefonos.filter((fila) => !fila.eliminada),
    perfiles.filter((fila) => !fila.eliminada), redes);
  const guardados = new Map([...original.telefonos, ...original.perfiles].map((fila) => [fila.clave, fila]));

  const pasos = cambios.flatMap((paso, indice) => {
    const fila = indice === 0 ? { clave: 0 } : activos[indice - 1];
    const anterior = indice === 0 ? original.persona : guardados.get(fila.clave);
    if (!anterior) {
      return [{ ...paso, fila: fila.clave, datos: { ...paso.datos, usuarioId: original.persona.id } }];
    }
    if (paso.recurso === 'perfiles-sociales' && String(anterior.redSocialId) !== String(paso.datos.redSocialId)) {
      throw new Error('La red de un perfil existente forma parte de su identificador.');
    }
    if (coincide(anterior, paso.datos)) return [];
    const datos = { ...paso.datos };
    delete datos.redSocialId;
    return [{
      ...paso, fila: fila.clave, datos, metodo: 'PUT',
      clave: identidad(paso.recurso, anterior), anterior,
    }];
  });

  for (const fila of [...telefonos, ...perfiles]) {
    const anterior = guardados.get(fila.clave);
    if (!fila.eliminada || !anterior) continue;
    const esPerfil = anterior.redSocialId != null;
    const recurso = esPerfil ? 'perfiles-sociales' : 'telefonos';
    const red = redes.find(({ valor }) => String(valor) === String(anterior.redSocialId));
    const etiqueta = esPerfil
      ? 'Perfil de ' + (red?.etiqueta ?? anterior.red ?? anterior.redSocialId)
      : 'Teléfono ' + anterior.numero;
    pasos.push({ recurso, etiqueta, fila: fila.clave, metodo: 'DELETE', clave: identidad(recurso, anterior), anterior });
  }
  return pasos;
}

export async function cargarEdicion(id, solicitar, detalle) {
  const [persona, telefonos, perfiles, redes] = await Promise.all([
    detalle ?? solicitar('GET', 'usuarios', undefined, String(id)),
    Array.isArray(detalle?.telefonos) ? null : solicitar('GET', 'telefonos', undefined, claveAsociaciones(id)),
    Array.isArray(detalle?.perfiles) ? null : solicitar('GET', 'perfiles-sociales', undefined, claveAsociaciones(id)),
    solicitar('GET', 'redes-sociales'),
  ]);
  const asociados = (lista) => lista.filter(({ usuarioId }) => String(usuarioId) === String(id));
  return {
    persona,
    telefonos: telefonos ? asociados(telefonos) : detalle.telefonos,
    perfiles: perfiles ? asociados(perfiles) : detalle.perfiles,
    redes: redes.map(({ id: valor, nombre: etiqueta }) => ({ valor: Number(valor), etiqueta })),
  };
}

function mensaje(error, recurso, accion) {
  if (error.response?.status === 401) return 'La sesión venció.';
  if (error.response?.status === 429) return 'Se alcanzó el límite de solicitudes. Espera antes de volver a intentar.';
  return errorGestion(error, recurso, accion);
}

export async function guardarRegistro(pasos, solicitar, actualizar) {
  let personaNueva;
  for (const paso of pasos) {
    const { recurso, etiqueta, datos, metodo = 'POST', clave } = paso;
    const cuerpo = personaNueva && metodo === 'POST' ? { ...datos, usuarioId: personaNueva.id } : datos;
    const listar = () => solicitar('GET', recurso, undefined,
      cuerpo?.usuarioId == null ? undefined : claveAsociaciones(cuerpo.usuarioId));
    const confirmar = (registro) => {
      paso.guardado = registro;
      paso.incierto = null;
      actualizar();
    };

    if (!paso.guardado && !paso.incierto) {
      let anteriores = true;
      if (metodo === 'POST') {
        try {
          anteriores = new Set((await listar()).map((registro) => identidad(recurso, registro)));
        } catch (error) {
          return etiqueta + '. Falló la consulta previa. ' + mensaje(error, recurso, 'cargar');
        }
      }
      try {
        const registro = await solicitar(metodo, recurso, cuerpo, clave);
        if (metodo === 'DELETE') {
          confirmar(paso.anterior);
        } else {
          const id = identidad(recurso, registro ?? {});
          if (id == null || (metodo === 'PUT' && id !== clave) ||
            (cuerpo.usuarioId != null && String(registro.usuarioId) !== String(cuerpo.usuarioId)) ||
            (cuerpo.redSocialId != null && String(registro.redSocialId) !== String(cuerpo.redSocialId))) {
            throw new Error('Respuesta sin identificador válido para la operación.');
          }
          confirmar(registro);
        }
      } catch (error) {
        if (escrituraRechazada(error)) {
          return etiqueta + '. ' + mensaje(error, recurso, metodo === 'DELETE' ? 'eliminar' : 'guardar');
        }
        paso.incierto = anteriores;
        actualizar();
      }
    }

    if (paso.incierto) {
      try {
        if (metodo !== 'POST') {
          let actual;
          let ausente = false;
          try {
            actual = await solicitar('GET', recurso, undefined, clave);
          } catch (error) {
            if (metodo !== 'DELETE' || error.response?.status !== 404) throw error;
            ausente = true;
          }
          if (ausente) confirmar(paso.anterior);
          else if (metodo === 'PUT' && actual && identidad(recurso, actual) === clave && coincide(actual, cuerpo)) confirmar(actual);
          else return etiqueta + '. El cambio todavía no está confirmado. Vuelve a comprobar el resultado.';
          continue;
        }
        const candidatos = (await listar()).filter((registro) => {
          const id = identidad(recurso, registro);
          return id != null && !paso.incierto.has(id) && coincide(registro, cuerpo);
        });
        if (candidatos.length !== 1) {
          return etiqueta + (candidatos.length
            ? '. Hay varios registros nuevos coincidentes. El resultado sigue sin confirmarse.'
            : '. El registro todavía no aparece. Vuelve a comprobar el resultado.');
        }
        confirmar(candidatos[0]);
      } catch (error) {
        return etiqueta + '. No se pudo verificar el resultado. ' + mensaje(error, recurso, 'cargar');
      }
    }

    if (recurso === 'usuarios' && metodo === 'POST') personaNueva = paso.guardado;
  }
  return '';
}
