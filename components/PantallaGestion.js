import { Link } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { colores } from '../constants/colores';
import { modulosGestion, tiposTelefono } from '../constants/modulosGestion';
import { useAuth } from '../context/AuthContext';
import { useColeccionesGestion } from '../context/ColeccionesGestionContext';
import { claveRegistro, solicitarGestion } from '../services/gestion';
import { iconoRed } from '../utils/catalogosGestion';
import { errorGestion, nombrePersona, prepararDatos } from '../utils/gestion';
import { urlPerfilValida } from '../utils/urlPerfil';
import { BotonPrincipal } from './BotonPrincipal';
import { DetalleGestion } from './DetalleGestion';
import { FormularioGestion } from './FormularioGestion';
import { ListadoGestion } from './ListadoGestion';
import { EstadoPanel, TarjetaPanel, estilosPanel } from './PanelGestion';
import { PantallaPersonal } from './PantallaPersonal';

const configuraciones = {
  telefonos: { recursos: ['telefonos', 'usuarios'], descripcion: 'Números, tipos y estados de contacto' },
  'redes-sociales': { recursos: ['redes-sociales', 'perfiles-sociales'], descripcion: 'Catálogo de plataformas y perfiles asociados' },
  'perfiles-sociales': { recursos: ['perfiles-sociales', 'usuarios', 'redes-sociales'], descripcion: 'Enlaces de las personas en redes sociales' },
};
const tipos = tiposTelefono.map((tipo) => ({ valor: tipo, etiqueta: tipo }));
const filtrosIniciales = { busqueda: '', tipo: '', estado: '', red: '' };

export function PantallaGestion({ recurso }) {
  const modulo = modulosGestion[recurso];
  const { recursos, descripcion } = configuraciones[recurso];
  const { invalidarSesion } = useAuth();
  const [vista, setVista] = useState('lista');
  const [seleccion, setSeleccion] = useState(null);
  const [datos, setDatos] = useState({});
  const [filtros, setFiltros] = useState(filtrosIniciales);
  const [accion, setAccion] = useState('');
  const [fallo, setFallo] = useState(null);
  const [aviso, setAviso] = useState('');
  const solicitud = useRef(null);
  const ocupado = !!accion;
  const { datos: colecciones, actualizar, cargar } = useColeccionesGestion(recursos, vista === 'lista');
  const personas = colecciones.usuarios?.lista;
  const redes = colecciones['redes-sociales']?.lista;
  const opciones = useMemo(() => ({
    usuarios: personas?.map((persona) => ({ valor: persona.id, etiqueta: nombrePersona(persona) })) ?? [],
    'redes-sociales': redes?.map((red) => ({ valor: red.id, etiqueta: red.nombre })) ?? [],
    tipos,
  }), [personas, redes]);

  async function ejecutar(operacion, trabajo) {
    if (solicitud.current) return;
    const control = new AbortController();
    solicitud.current = control;
    setAccion(operacion);
    setFallo(null);
    setAviso('');
    try {
      await trabajo(control.signal);
    } catch (error) {
      if (control.signal.aborted) return;
      if (error.response?.status === 401) await invalidarSesion();
      else setFallo({
        mensaje: errorGestion(error, recurso, operacion),
        reintentar: operacion === 'consultar' ? () => ejecutar(operacion, trabajo) : undefined,
      });
    } finally {
      if (solicitud.current === control) {
        solicitud.current = null;
        setAccion('');
      }
    }
  }

  useEffect(() => () => solicitud.current?.abort(), []);

  function volver() {
    setVista('lista');
    setSeleccion(null);
    setFallo(null);
  }

  function abrir(registro) {
    ejecutar('consultar', async (signal) => {
      const detalle = await solicitarGestion('GET', recurso, claveRegistro(recurso, registro), null, signal);
      if (signal.aborted) return;
      setSeleccion(detalle);
      setVista('detalle');
    });
  }

  function guardar() {
    const editando = vista === 'editar';
    let cuerpo;
    try {
      cuerpo = prepararDatos(recurso, datos, editando);
    } catch (error) {
      setFallo({ mensaje: error.message });
      return;
    }
    ejecutar('guardar', async (signal) => {
      const clave = editando ? claveRegistro(recurso, seleccion) : null;
      await solicitarGestion(editando ? 'PUT' : 'POST', recurso, clave, cuerpo, signal);
      if (signal.aborted) return;
      volver();
      setFiltros(filtrosIniciales);
      setAviso(editando ? 'Cambios guardados.' : 'Registro creado.');
    });
  }

  function eliminar() {
    ejecutar('eliminar', async (signal) => {
      const resultado = await solicitarGestion('DELETE', recurso, claveRegistro(recurso, seleccion), null, signal);
      if (signal.aborted) return;
      volver();
      setAviso(resultado?.mensaje || 'Registro eliminado.');
    });
  }

  function describir(registro) {
    if (recurso === 'redes-sociales') return { titulo: registro.nombre, red: registro.nombre };
    const persona = opciones.usuarios.find(({ valor }) => String(valor) === String(registro.usuarioId))?.etiqueta ??
      'Persona #' + registro.usuarioId;
    if (recurso === 'telefonos') return { titulo: registro.numero, persona };
    const red = opciones['redes-sociales'].find(({ valor }) => String(valor) === String(registro.redSocialId))?.etiqueta ??
      registro.red ?? 'Red #' + registro.redSocialId;
    return { titulo: red, persona, red };
  }

  function enlace(valor) {
    const url = urlPerfilValida(valor);
    if (!url) return <Text style={estilosPanel.texto}>El enlace registrado no es válido.</Text>;
    return <BotonPrincipal titulo="Abrir enlace" icono="open-outline" deshabilitado={ocupado} alPresionar={async () => {
      setFallo(null);
      try {
        await Linking.openURL(url);
      } catch {
        setFallo({ mensaje: 'No se pudo abrir el enlace del perfil.' });
      }
    }} />;
  }

  const detalle = seleccion && describir(seleccion);
  const icono = detalle?.red ? iconoRed(detalle.red) : modulo.icono;
  const formulario = vista === 'nuevo' || vista === 'editar';

  return (
    <PantallaPersonal titulo={modulo.titulo} descripcion={descripcion} icono={modulo.icono} ancho={940} alInicio>
      <Link href="/menu" replace style={estilos.enlace}>Volver al menú</Link>
      <EstadoPanel error={fallo?.mensaje} reintentar={fallo?.reintentar} cargando={ocupado} mensaje="Procesando solicitud…" />
      {!!aviso && <Text accessibilityLiveRegion="polite" style={estilos.aviso}>{aviso}</Text>}
      {vista === 'lista' && <ListadoGestion recurso={recurso} recursos={recursos} colecciones={colecciones}
        opciones={opciones} describir={describir} ocupado={ocupado} abrir={abrir} abrirEnlace={enlace}
        filtros={filtros} cambiarFiltro={(campo, valor) => setFiltros((previos) => ({ ...previos, [campo]: valor }))}
        crear={() => { setDatos({ activo: true }); setAviso(''); setFallo(null); setVista('nuevo'); }}
        actualizar={() => actualizar(true)} reintentar={(fallidas) => fallidas.forEach((clave) => cargar(clave, true))} />}
      {vista === 'detalle' && (
        <TarjetaPanel titulo={detalle.titulo} icono={icono}>
          <DetalleGestion recurso={recurso} registro={seleccion} campos={modulo.campos} opciones={opciones} />
          <View style={estilosPanel.fila}>
            {recurso === 'perfiles-sociales' && enlace(seleccion.urlPerfil)}
            <BotonPrincipal titulo="Editar" icono="create-outline" deshabilitado={ocupado}
              alPresionar={() => { setDatos(seleccion); setFallo(null); setVista('editar'); }} />
            <BotonPrincipal titulo="Eliminar" icono="trash-outline" deshabilitado={ocupado}
              alPresionar={() => { setFallo(null); setVista('confirmar'); }} />
            <BotonPrincipal titulo="Volver a la lista" icono="arrow-back-outline" alPresionar={volver} deshabilitado={ocupado} />
          </View>
        </TarjetaPanel>
      )}
      {vista === 'confirmar' && (
        <TarjetaPanel titulo="Confirmar eliminación" icono="trash-outline">
          <Text style={estilosPanel.texto}>¿Quieres eliminar «{detalle.titulo}{detalle.persona ? ' · ' + detalle.persona : ''}»?</Text>
          <View style={estilosPanel.fila}>
            <BotonPrincipal titulo="Confirmar eliminación" icono="trash-outline" alPresionar={eliminar} cargando={accion === 'eliminar'} />
            <BotonPrincipal titulo="Cancelar" alPresionar={() => { setFallo(null); setVista('detalle'); }} deshabilitado={ocupado} />
          </View>
        </TarjetaPanel>
      )}
      {formulario && (
        <TarjetaPanel titulo={(vista === 'editar' ? 'Editar ' : 'Crear ') + modulo.singular} icono={modulo.icono}>
          <FormularioGestion campos={modulo.campos} datos={datos} opciones={opciones}
            cambiar={(clave, valor) => setDatos((anteriores) => ({ ...anteriores, [clave]: valor }))}
            editar={vista === 'editar'} ocupado={ocupado} guardar={guardar} cancelar={volver} />
        </TarjetaPanel>
      )}
    </PantallaPersonal>
  );
}

const estilos = StyleSheet.create({
  enlace: { alignSelf: 'flex-start', color: colores.principal, fontWeight: '700', paddingVertical: 8, textDecorationLine: 'underline' },
  aviso: { color: colores.exito, padding: 12, backgroundColor: colores.blanco, borderRadius: 12 },
});
