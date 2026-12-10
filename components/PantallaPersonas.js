import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colores } from '../constants/colores';
import { modulosGestion } from '../constants/modulosGestion';
import { useAuth } from '../context/AuthContext';
import { useColeccionesGestion } from '../context/ColeccionesGestionContext';
import { claveRegistro, solicitarGestion } from '../services/gestion';
import { agruparContactos, cantidadColeccion, contarPersonasConContacto } from '../utils/coleccionesGestion';
import { errorGestion, nombrePersona } from '../utils/gestion';
import { contactosPersona, filtrarPersonas, inicialesPersona } from '../utils/personas';
import { cargarEdicion } from '../utils/registroPersona';
import { BotonPrincipal } from './BotonPrincipal';
import { CampoFormulario } from './CampoFormulario';
import { FormularioPersonaCompleta } from './FormularioPersonaCompleta';
import { EstadoPanel, IndicadorPanel, TarjetaPanel, estilosPanel } from './PanelGestion';
import { PantallaPersonal } from './PantallaPersonal';

const recursosLista = ['usuarios', 'telefonos', 'perfiles-sociales'];
const lista = { tipo: 'lista' };

function edadPersona(persona) {
  return persona.edad == null ? 'Edad no disponible' : persona.edad + ' años';
}

function AccionesPersona({ consultar, editar, eliminar, ocupado }) {
  return (
    <View style={estilosPanel.fila}>
      {consultar && <BotonPrincipal titulo="Consultar" icono="eye-outline" alPresionar={consultar} deshabilitado={ocupado} />}
      <BotonPrincipal titulo="Editar" icono="create-outline" alPresionar={editar} deshabilitado={ocupado} />
      <BotonPrincipal titulo="Eliminar" icono="trash-outline" alPresionar={eliminar} deshabilitado={ocupado} />
    </View>
  );
}

function ResumenContacto({ recurso, cantidad, estado }) {
  const titulo = modulosGestion[recurso].titulo;
  return <Text style={estilos.insignia}>{titulo} · {cantidad ?? (estado?.error ? 'No disponible' : 'Cargando…')}</Text>;
}

function DetalleContactos({ persona, recurso, campo, estado, reintentar, mostrar }) {
  const { titulo, icono } = modulosGestion[recurso];
  const contactos = Array.isArray(persona[campo]) ? { lista: persona[campo] } : contactosPersona(persona, estado);
  return (
    <TarjetaPanel titulo={titulo} icono={icono}>
      <EstadoPanel cargando={!contactos || contactos.cargando} error={contactos?.error ? 'No se pudieron cargar los registros asociados.' : ''}
        reintentar={reintentar} />
      {contactos?.lista?.length === 0 && <Text style={estilosPanel.texto}>Sin registros asociados.</Text>}
      {contactos?.lista?.map((fila) => (
        <View key={claveRegistro(recurso, { ...fila, usuarioId: persona.id })} style={estilos.contacto}>{mostrar(fila)}</View>
      ))}
    </TarjetaPanel>
  );
}

export function PantallaPersonas() {
  const { invalidarSesion } = useAuth();
  const { accion } = useLocalSearchParams();
  const router = useRouter();
  const [vista, setVista] = useState(lista);
  const [busqueda, setBusqueda] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');
  const [fallo, setFallo] = useState(null);
  const solicitud = useRef(null);
  const { datos, actualizar, cargar } = useColeccionesGestion(recursosLista, vista.tipo === 'lista' && accion !== 'registrar');
  const obtenerColeccion = useCallback(async (recurso) => {
    const estado = await cargar(recurso);
    if (estado.error) throw estado.error;
    return estado.lista;
  }, [cargar]);
  const consultarRedes = useCallback(() => obtenerColeccion('redes-sociales'), [obtenerColeccion]);
  const personas = datos.usuarios?.lista;
  const telefonos = useMemo(() => agruparContactos(datos.telefonos?.lista), [datos.telefonos?.lista]);
  const perfiles = useMemo(() => agruparContactos(datos['perfiles-sociales']?.lista), [datos['perfiles-sociales']?.lista]);
  const visibles = useMemo(() => personas && filtrarPersonas(personas, busqueda), [personas, busqueda]);
  const conContacto = contarPersonasConContacto(personas, telefonos, perfiles);
  const fallidas = recursosLista.filter((recurso) => datos[recurso]?.error);
  const cargandoLista = recursosLista.some((recurso) => !datos[recurso] || datos[recurso].cargando);

  useEffect(() => () => solicitud.current?.abort(), []);

  useFocusEffect(useCallback(() => {
    if (accion !== 'registrar' && accion !== 'consultar') return;
    solicitud.current?.abort();
    solicitud.current = null;
    setOcupado(false);
    setAviso('');
    setFallo(null);
    setBusqueda('');
    setVista(accion === 'registrar' ? { tipo: 'nuevo' } : lista);
    router.setParams({ accion: '' });
  }, [accion, router]));

  function volver() {
    setFallo(null);
    setVista(lista);
  }

  async function ejecutar(trabajo, operacion = 'consultar') {
    if (solicitud.current) return;
    const control = new AbortController();
    solicitud.current = control;
    setOcupado(true);
    setFallo(null);
    setAviso('');
    try {
      await trabajo(control.signal);
    } catch (error) {
      if (control.signal.aborted) return;
      if (error.response?.status === 401) await invalidarSesion();
      else setFallo({ mensaje: errorGestion(error, 'usuarios', operacion), reintentar: () => ejecutar(trabajo, operacion) });
    } finally {
      if (solicitud.current === control) {
        solicitud.current = null;
        setOcupado(false);
      }
    }
  }

  function abrir(registro, editar = false) {
    ejecutar(async (signal) => {
      const persona = await solicitarGestion('GET', 'usuarios', claveRegistro('usuarios', registro), null, signal);
      if (signal.aborted) return;
      if (!editar) {
        setVista({ tipo: 'detalle', persona });
        if (!Array.isArray(persona.telefonos)) cargar('telefonos');
        if (!Array.isArray(persona.perfiles)) cargar('perfiles-sociales');
        return;
      }
      const inicial = await cargarEdicion(persona.id, (metodo, recurso, cuerpo, clave) => clave
        ? solicitarGestion(metodo, recurso, clave, cuerpo, signal)
        : obtenerColeccion(recurso), persona);
      if (signal.aborted) return;
      setVista({ tipo: 'editar', inicial });
    });
  }

  function pedirEliminacion(persona) {
    setFallo(null);
    setAviso('');
    setVista({ tipo: 'confirmar', persona, previa: vista });
  }

  function eliminar() {
    ejecutar(async (signal) => {
      const resultado = await solicitarGestion('DELETE', 'usuarios', claveRegistro('usuarios', vista.persona), null, signal);
      if (signal.aborted) return;
      volver();
      setAviso(resultado?.mensaje ?? 'Persona eliminada.');
    }, 'eliminar');
  }

  const persona = vista.persona;
  return (
    <PantallaPersonal titulo="Personas" descripcion="Directorio y datos de contacto" icono="people-outline" ancho={940} alInicio>
      <EstadoPanel cargando={ocupado} error={fallo?.mensaje}
        reintentar={vista.tipo === 'confirmar' ? undefined : fallo?.reintentar} />
      {!!aviso && <Text accessibilityLiveRegion="polite" style={estilos.aviso}>{aviso}</Text>}
      {vista.tipo === 'lista' && (
        <>
          <View style={estilosPanel.cuadrilla}>
            <TarjetaPanel style={estilosPanel.columna}>
              <IndicadorPanel titulo="Personas registradas" icono="people-outline" cantidad={cantidadColeccion(datos.usuarios)}
                error={datos.usuarios?.error} />
            </TarjetaPanel>
            <TarjetaPanel style={estilosPanel.columna}>
              <IndicadorPanel titulo="Personas con datos de contacto" icono="id-card-outline" cantidad={conContacto}
                error={!!fallidas.length} />
            </TarjetaPanel>
          </View>
          <TarjetaPanel>
            <CampoFormulario etiqueta="Buscar por nombre, apellido o ciudad" value={busqueda} onChangeText={setBusqueda} />
            <View style={estilosPanel.fila}>
              <BotonPrincipal titulo="Registrar persona completa" icono="person-add-outline" deshabilitado={ocupado}
                alPresionar={() => { setFallo(null); setAviso(''); setVista({ tipo: 'nuevo' }); }} />
              <BotonPrincipal titulo="Actualizar listado" icono="refresh-outline" deshabilitado={ocupado || cargandoLista}
                alPresionar={() => actualizar(true)} />
            </View>
          </TarjetaPanel>
          <EstadoPanel error={fallidas.length ? 'No se pudieron consultar los datos de ' +
            fallidas.map((recurso) => modulosGestion[recurso].titulo.toLowerCase()).join(', ') + '.' : ''}
            reintentar={() => fallidas.forEach((recurso) => cargar(recurso, true))} />
          {visibles?.length === 0 && (
            <TarjetaPanel><Text style={estilosPanel.texto}>{busqueda.trim() && personas.length
              ? 'No hay personas que coincidan con la búsqueda.' : 'Todavía no hay personas registradas.'}</Text></TarjetaPanel>
          )}
          {visibles?.map((registro) => (
            <TarjetaPanel key={registro.id}>
              <View style={estilosPanel.fila}>
                <Text accessible={false} style={estilos.avatar}>{inicialesPersona(registro)}</Text>
                <View style={estilos.identidad}>
                  <Text accessibilityRole="header" style={estilosPanel.titulo}>{nombrePersona(registro)}</Text>
                  <Text style={estilosPanel.texto}>{registro.ciudad} · {edadPersona(registro)}</Text>
                </View>
              </View>
              <View style={estilosPanel.fila}>
                <ResumenContacto recurso="telefonos" estado={datos.telefonos}
                  cantidad={telefonos && (telefonos.get(String(registro.id))?.length ?? 0)} />
                <ResumenContacto recurso="perfiles-sociales" estado={datos['perfiles-sociales']}
                  cantidad={perfiles && (perfiles.get(String(registro.id))?.length ?? 0)} />
              </View>
              <AccionesPersona ocupado={ocupado} consultar={() => abrir(registro)} editar={() => abrir(registro, true)}
                eliminar={() => pedirEliminacion(registro)} />
            </TarjetaPanel>
          ))}
        </>
      )}
      {vista.tipo === 'detalle' && (
        <>
          <TarjetaPanel titulo="Información personal" icono="person-outline">
            <Text style={estilosPanel.titulo}>{nombrePersona(persona)}</Text>
            <Text style={estilosPanel.texto}>Ciudad · {persona.ciudad}</Text>
            <Text style={estilosPanel.texto}>Fecha de nacimiento · {persona.fechaNacimiento
              ? String(persona.fechaNacimiento).slice(0, 10) : 'Sin información'}</Text>
            <Text style={estilosPanel.texto}>Edad · {edadPersona(persona)}</Text>
          </TarjetaPanel>
          <DetalleContactos persona={persona} recurso="telefonos" campo="telefonos" estado={datos.telefonos}
            reintentar={() => cargar('telefonos', true)} mostrar={(fila) => (
              <>
                <Text selectable style={estilosPanel.titulo}>{fila.numero}</Text>
                <Text style={estilosPanel.texto}>{fila.tipo} · {fila.activo ? 'Activo' : 'Inactivo'}</Text>
              </>
            )} />
          <DetalleContactos persona={persona} recurso="perfiles-sociales" campo="perfiles" estado={datos['perfiles-sociales']}
            reintentar={() => cargar('perfiles-sociales', true)} mostrar={(fila) => (
              <>
                <Text style={estilosPanel.titulo}>{fila.red ?? datos['redes-sociales']?.lista?.find(
                  ({ id }) => String(id) === String(fila.redSocialId))?.nombre ?? 'Red #' + fila.redSocialId}</Text>
                <Text selectable style={estilosPanel.texto}>{fila.urlPerfil}</Text>
              </>
            )} />
          <AccionesPersona ocupado={ocupado} editar={() => abrir(persona, true)} eliminar={() => pedirEliminacion(persona)} />
          <BotonPrincipal titulo="Volver al listado" icono="arrow-back-outline" alPresionar={volver} deshabilitado={ocupado} />
        </>
      )}
      {vista.tipo === 'confirmar' && (
        <TarjetaPanel titulo="Confirmar eliminación" icono="trash-outline">
          <Text style={estilosPanel.texto}>¿Quieres eliminar a {nombrePersona(persona)}?</Text>
          <View style={estilosPanel.fila}>
            <BotonPrincipal titulo="Confirmar eliminación" icono="trash-outline" alPresionar={eliminar} cargando={ocupado} />
            <BotonPrincipal titulo="Cancelar" deshabilitado={ocupado} alPresionar={() => { setFallo(null); setVista(vista.previa); }} />
          </View>
        </TarjetaPanel>
      )}
      {(vista.tipo === 'nuevo' || vista.tipo === 'editar') && (
        <FormularioPersonaCompleta key={vista.tipo} inicial={vista.inicial} cancelar={volver}
          consultarRedes={consultarRedes} />
      )}
    </PantallaPersonal>
  );
}

const estilos = StyleSheet.create({
  avatar: { backgroundColor: colores.azulClaro, color: colores.principal, padding: 12, borderRadius: 14, fontSize: 19, fontWeight: '800' },
  identidad: { flex: 1, minWidth: 100, gap: 3 },
  insignia: { color: colores.principal, backgroundColor: colores.fondo, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10 },
  contacto: { borderTopColor: colores.borde, borderTopWidth: 1, paddingTop: 10, gap: 4 },
  aviso: { color: colores.exito, padding: 12, backgroundColor: colores.blanco, borderRadius: 12 },
});
