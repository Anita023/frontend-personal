import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colores } from '../constants/colores';
import { modulosGestion, tiposTelefono } from '../constants/modulosGestion';
import { useAuth } from '../context/AuthContext';
import { solicitarGestion } from '../services/gestion';
import { errorGestion } from '../utils/gestion';
import { guardarRegistro, prepararEdicion, prepararRegistro } from '../utils/registroPersona';
import { BotonPrincipal } from './BotonPrincipal';
import { CamposGestion } from './FormularioGestion';

const tipos = tiposTelefono.map((tipo) => ({ valor: tipo, etiqueta: tipo }));
const campos = (recurso) => modulosGestion[recurso].campos.filter(({ clave }) => clave !== 'usuarioId');

function Seccion({ titulo, icono, children }) {
  return (
    <View style={estilos.tarjeta}>
      <View style={estilos.encabezado}>
        <Ionicons name={icono} size={22} color={colores.principal} />
        <Text accessibilityRole="header" style={estilos.titulo}>{titulo}</Text>
      </View>
      {children}
    </View>
  );
}

function Coleccion({ titulo, singular, recurso, filas, cambiar, agregar, quitar, opciones, ocupado, pasos, sinOpciones }) {
  return (
    <Seccion titulo={titulo} icono={modulosGestion[recurso].icono}>
      {!filas.length && <Text style={estilos.texto}>Sección opcional.</Text>}
      {filas.map((fila, indice) => {
        const paso = pasos[fila.clave];
        const bloqueado = Boolean(paso?.guardado || paso?.incierto);
        const redes = opciones['redes-sociales']?.filter(({ valor }) =>
          !filas.some((otra) => otra.clave !== fila.clave && otra.redSocialId === valor));
        if (fila.eliminada) {
          const nombre = fila.numero ?? redes?.find(({ valor }) => valor === fila.redSocialId)?.etiqueta ??
            fila.red ?? 'Red #' + fila.redSocialId;
          return (
            <View key={fila.clave} style={estilos.fila}>
              <Text style={estilos.texto}>{nombre} · {paso?.guardado ? 'Eliminado' : 'Marcado para eliminar'}</Text>
              {!bloqueado && <BotonPrincipal titulo="Deshacer eliminación" icono="arrow-undo-outline"
                deshabilitado={ocupado} alPresionar={() => cambiar(fila.clave, 'eliminada', false)} />}
            </View>
          );
        }
        return (
          <View key={fila.clave} style={estilos.fila}>
            <Text accessibilityRole="header" style={estilos.subtitulo}>{singular} {indice + 1}</Text>
            <CamposGestion campos={campos(recurso)} datos={fila} opciones={{ ...opciones, 'redes-sociales': redes }}
              editar={fila.existente} ocupado={ocupado || bloqueado} cambiar={(campo, valor) => cambiar(fila.clave, campo, valor)} />
            {!bloqueado && (
              <BotonPrincipal titulo={`Quitar ${singular.toLowerCase()} ${indice + 1}`} icono="remove-circle-outline"
                deshabilitado={ocupado} alPresionar={() => quitar(fila.clave)} />
            )}
          </View>
        );
      })}
      <BotonPrincipal titulo={'Agregar ' + singular.toLowerCase()} icono="add-circle-outline"
        deshabilitado={ocupado || sinOpciones} alPresionar={agregar} />
    </Seccion>
  );
}

export function FormularioPersonaCompleta({ inicial, cancelar, confirmarPersona, consultarRedes }) {
  const { invalidarSesion } = useAuth();
  const [original] = useState(() => inicial && ({
    persona: { ...inicial.persona, fechaNacimiento: String(inicial.persona.fechaNacimiento).slice(0, 10) },
    telefonos: inicial.telefonos.map((fila, indice) => ({ ...fila, clave: indice + 1, existente: true })),
    perfiles: inicial.perfiles.map((fila, indice) => ({
      ...fila, redSocialId: Number(fila.redSocialId), clave: inicial.telefonos.length + indice + 1, existente: true,
    })),
  }));
  const [persona, setPersona] = useState(original?.persona ?? {});
  const [telefonos, setTelefonos] = useState(original?.telefonos ?? []);
  const [perfiles, setPerfiles] = useState(original?.perfiles ?? []);
  const [redes, setRedes] = useState(inicial?.redes ?? []);
  const [cargandoRedes, setCargandoRedes] = useState(!inicial);
  const [errorRedes, setErrorRedes] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [terminado, setTerminado] = useState(false);
  const [eliminaciones, setEliminaciones] = useState([]);
  const [error, setError] = useState('');
  const [pasos, setPasos] = useState({});
  const registro = useRef({});
  const envio = useRef(false);
  const siguienteClave = useRef(1 + (inicial?.telefonos.length ?? 0) + (inicial?.perfiles.length ?? 0));
  const consulta = useRef(null);

  const cargarRedes = useCallback(async () => {
    if (consulta.current) return;
    const control = new AbortController();
    consulta.current = control;
    setCargandoRedes(true);
    setErrorRedes('');
    try {
      const lista = consultarRedes ? await consultarRedes()
        : await solicitarGestion('GET', 'redes-sociales', null, null, control.signal);
      if (!control.signal.aborted) setRedes(lista.map(({ id, nombre }) => ({ valor: Number(id), etiqueta: nombre })));
    } catch (fallo) {
      if (control.signal.aborted) return;
      if (fallo.response?.status === 401) await invalidarSesion();
      else setErrorRedes('No se pudo cargar el catálogo. ' + errorGestion(fallo, 'redes-sociales', 'cargar'));
    } finally {
      if (consulta.current === control) {
        consulta.current = null;
        setCargandoRedes(false);
      }
    }
  }, [consultarRedes, invalidarSesion]);

  useEffect(() => {
    if (!inicial) cargarRedes();
    return () => {
      consulta.current?.abort();
      consulta.current = null;
    };
  }, [cargarRedes, inicial]);

  async function guardar(confirmoEliminar = false) {
    if (envio.current || terminado) return;
    let plan;
    try {
      if (original) {
        plan = prepararEdicion(original, persona, telefonos, perfiles, redes);
      } else {
        const claves = [0, ...telefonos.map(({ clave }) => clave), ...perfiles.map(({ clave }) => clave)];
        plan = prepararRegistro(persona, telefonos, perfiles, redes).map((paso, indice) => ({ ...paso, fila: claves[indice] }));
      }
    } catch (fallo) {
      setError(fallo.message);
      return;
    }
    const operaciones = plan.map((paso) => {
      const previo = registro.current[paso.fila];
      return previo?.guardado || previo?.incierto ? previo : paso;
    });
    const pendientes = operaciones.filter((paso) => paso.metodo === 'DELETE' && !paso.guardado && !paso.incierto);
    if (pendientes.length && !confirmoEliminar) {
      setError('');
      setEliminaciones(pendientes);
      return;
    }
    setEliminaciones([]);
    registro.current = Object.fromEntries(operaciones.map((paso) => [paso.fila, paso]));
    const actualizar = () => setPasos({ ...registro.current });
    envio.current = true;
    setGuardando(true);
    setError('');
    actualizar();
    let sesionVencida = false;
    try {
      const orden = original
        ? [...operaciones.filter((paso) => paso.incierto), ...operaciones.filter((paso) => !paso.incierto)]
        : operaciones;
      const problema = await guardarRegistro(orden, async (metodo, recurso, datos, clave) => {
        try {
          return await solicitarGestion(metodo, recurso, clave, datos);
        } catch (fallo) {
          if (fallo.response?.status === 401) sesionVencida = true;
          throw fallo;
        }
      }, actualizar);
      const guardada = registro.current[0]?.guardado;
      if (guardada) confirmarPersona?.(guardada);
      if (problema) setError(problema);
      else setTerminado(true);
      if (sesionVencida) await invalidarSesion();
    } finally {
      envio.current = false;
      setGuardando(false);
    }
  }

  function acciones(setFilas, inicial) {
    return {
      agregar: () => {
        const clave = siguienteClave.current++;
        setFilas((filas) => [...filas, { clave, ...inicial }]);
      },
      quitar: (clave) => {
        delete registro.current[clave];
        setPasos({ ...registro.current });
        setFilas((filas) => filas.flatMap((fila) => {
          if (fila.clave !== clave) return [fila];
          return fila.existente ? [{ ...fila, eliminada: true }] : [];
        }));
      },
      cambiar: (clave, campo, valor) => setFilas((filas) =>
        filas.map((fila) => fila.clave === clave ? { ...fila, [campo]: valor } : fila)),
    };
  }

  const personaGuardada = pasos[0]?.guardado;
  const resultados = Object.values(pasos);
  const incierto = resultados.some((paso) => paso.incierto);
  const iniciado = resultados.some((paso) => paso.guardado || paso.incierto);
  const edad = personaGuardada?.edad ?? original?.persona.edad;
  const cambioFecha = original && !personaGuardada && persona.fechaNacimiento !== original.persona.fechaNacimiento;
  const confirmando = eliminaciones.length > 0;
  const bloqueado = guardando || terminado || confirmando;

  return (
    <>
      <Seccion titulo="Información personal" icono="person-outline">
        <CamposGestion campos={campos('usuarios')} datos={persona}
          ocupado={bloqueado || Boolean(pasos[0]?.guardado || pasos[0]?.incierto)}
          opciones={{}} cambiar={(campo, valor) => setPersona((previa) => ({ ...previa, [campo]: valor }))} />
        <Text style={estilos.texto}>{edad == null
          ? 'La edad se calcula en el servidor al guardar.' : `Edad calculada por el servidor: ${edad} años`}</Text>
        {cambioFecha && <Text style={estilos.texto}>La edad se actualizará al guardar la nueva fecha.</Text>}
      </Seccion>
      <Coleccion titulo="Teléfonos" singular="Teléfono" recurso="telefonos" filas={telefonos}
        opciones={{ tipos }} ocupado={bloqueado} pasos={pasos} {...acciones(setTelefonos, { activo: true })} />
      <Coleccion titulo="Perfiles sociales" singular="Perfil" recurso="perfiles-sociales" filas={perfiles}
        opciones={{ 'redes-sociales': redes }} ocupado={bloqueado} pasos={pasos}
        sinOpciones={cargandoRedes || perfiles.length >= redes.length} {...acciones(setPerfiles, {})} />
      {cargandoRedes && <Text accessibilityLiveRegion="polite" style={estilos.texto}>Cargando catálogo de redes sociales…</Text>}
      {!!errorRedes && (
        <>
          <Text accessibilityRole="alert" style={estilos.error}>{errorRedes}</Text>
          <BotonPrincipal titulo="Reintentar carga de redes" icono="refresh-outline" alPresionar={cargarRedes} />
        </>
      )}
      {!cargandoRedes && !errorRedes && !redes.length && <Text style={estilos.texto}>El catálogo de redes sociales está vacío.</Text>}
      {!!error && <Text accessibilityRole="alert" style={estilos.error}>{error}</Text>}
      {(!!resultados.length || terminado) && (
        <Seccion titulo="Estado del registro" icono="clipboard-outline">
          {resultados.map((paso, indice) => (
            <Text key={indice} accessibilityLiveRegion="polite" style={estilos.texto}>
              {paso.etiqueta} · {paso.guardado
                ? (paso.metodo === 'DELETE' ? 'Eliminado' : paso.metodo === 'PUT' ? 'Actualizado'
                  : paso.recurso === 'usuarios' ? `Guardada · ID ${paso.guardado.id}` : 'Guardado')
                : paso.incierto ? 'Por confirmar' : 'Pendiente'}
            </Text>
          ))}
          {terminado && (
            <Text accessibilityLiveRegion="polite" style={estilos.exito}>
              {original ? (resultados.length ? 'Cambios guardados.' : 'No hay cambios para guardar.') : 'Persona completa guardada.'}
            </Text>
          )}
        </Seccion>
      )}
      {confirmando && (
        <Seccion titulo="Confirmar eliminación" icono="trash-outline">
          <Text style={estilos.texto}>Al guardar se eliminarán estos registros:</Text>
          {eliminaciones.map(({ fila, etiqueta }) => <Text key={fila} style={estilos.texto}>{etiqueta}</Text>)}
          <BotonPrincipal titulo="Confirmar eliminación y guardar" icono="trash-outline" alPresionar={() => guardar(true)} />
          <BotonPrincipal titulo="Volver a la edición" alPresionar={() => setEliminaciones([])} />
        </Seccion>
      )}
      {!terminado && !confirmando && (
        <BotonPrincipal titulo={guardando ? 'Procesando registro…' : incierto ? 'Comprobar y continuar'
          : iniciado ? 'Completar cambios pendientes' : original ? 'Guardar cambios' : 'Guardar persona completa'}
          icono="save-outline" alPresionar={() => guardar()} cargando={guardando} />
      )}
      {!confirmando && (terminado || !iniciado) && (
        <BotonPrincipal titulo={terminado ? 'Volver a la lista' : 'Cancelar'} alPresionar={cancelar} deshabilitado={guardando} />
      )}
    </>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { padding: 16, gap: 14, backgroundColor: colores.blanco, borderRadius: 16, borderWidth: 1, borderColor: colores.borde },
  encabezado: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  fila: { padding: 12, gap: 12, borderRadius: 12, backgroundColor: colores.fondo },
  titulo: { fontSize: 20, color: colores.principal, fontWeight: '800' },
  subtitulo: { fontSize: 16, color: colores.principal, fontWeight: '700' },
  texto: { color: colores.texto, lineHeight: 22 },
  error: { color: colores.error, backgroundColor: colores.blanco, padding: 12, borderRadius: 12 },
  exito: { color: colores.exito, fontWeight: '700' },
});
