export const coleccionesGestion = ['usuarios', 'telefonos', 'redes-sociales', 'perfiles-sociales'];

export function crearColeccionesGestion(consultar, ahora = Date.now, vigencia = 60000) {
  let datos = {};
  const consultas = new Map();
  const suscriptores = new Set();

  function publicar(recurso, estado) {
    datos = { ...datos, [recurso]: estado };
    suscriptores.forEach((suscriptor) => suscriptor());
  }

  function cargar(recurso, forzar = false) {
    if (consultas.has(recurso)) return consultas.get(recurso);
    const anterior = datos[recurso];
    if (!forzar && anterior?.lista && ahora() - anterior.fecha < vigencia) return Promise.resolve(anterior);

    const tarea = Promise.resolve().then(async () => {
      let resultado;
      try {
        const lista = await consultar(recurso);
        if (!Array.isArray(lista)) throw new Error('La API no devolvió una lista.');
        resultado = { lista, fecha: ahora() };
      } catch (error) {
        resultado = { error };
      }
      if (consultas.get(recurso) === tarea) {
        consultas.delete(recurso);
        publicar(recurso, resultado);
        return resultado;
      }
      return cargar(recurso);
    });
    consultas.set(recurso, tarea);
    publicar(recurso, { cargando: true });
    return tarea;
  }

  return {
    leer: () => datos,
    suscribir(suscriptor) {
      suscriptores.add(suscriptor);
      return () => suscriptores.delete(suscriptor);
    },
    cargar,
    invalidar(recurso) {
      consultas.delete(recurso);
      if (datos[recurso]) publicar(recurso, undefined);
    },
  };
}

export function cantidadColeccion(estado) {
  return estado?.lista?.length ?? null;
}

export function agruparContactos(lista) {
  if (!lista) return null;
  const grupos = new Map();
  for (const fila of lista) {
    const id = String(fila.usuarioId);
    if (!grupos.has(id)) grupos.set(id, []);
    grupos.get(id).push(fila);
  }
  return grupos;
}

export function contarPersonasConContacto(personas, telefonos, perfiles) {
  if (!personas || !telefonos || !perfiles) return null;
  return personas.filter(({ id }) => telefonos.has(String(id)) || perfiles.has(String(id))).length;
}
