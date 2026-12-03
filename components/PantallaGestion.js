import { Link } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colores } from '../constants/colores';
import { modulosGestion, tiposTelefono } from '../constants/modulosGestion';
import { useAuth } from '../context/AuthContext';
import { claveRegistro, solicitarGestion } from '../services/gestion';
import { errorGestion, nombrePersona, prepararDatos, textoComparable } from '../utils/gestion';
import { BotonPrincipal } from './BotonPrincipal';
import { CampoFormulario } from './CampoFormulario';
import { DetalleGestion } from './DetalleGestion';
import { FormularioGestion } from './FormularioGestion';
import { PantallaPersonal } from './PantallaPersonal';

export function PantallaGestion({ recurso }) {
  const modulo = modulosGestion[recurso];
  const { invalidarSesion } = useAuth();
  const [registros, setRegistros] = useState([]);
  const [opciones, setOpciones] = useState({
    usuarios: [], 'redes-sociales': [], tipos: tiposTelefono.map((tipo) => ({ valor: tipo, etiqueta: tipo })),
  });
  const [busqueda, setBusqueda] = useState('');
  const [vista, setVista] = useState('lista');
  const [seleccion, setSeleccion] = useState(null);
  const [datos, setDatos] = useState({});
  const [accion, setAccion] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [cargado, setCargado] = useState(false);
  const solicitud = useRef(null);
  const ocupado = !!accion;

  const ejecutar = useCallback(async (operacion, trabajo) => {
    if (solicitud.current) return;
    const control = new AbortController();
    solicitud.current = control;
    setAccion(operacion);
    setError('');
    try {
      await trabajo(control.signal);
    } catch (fallo) {
      if (control.signal.aborted) return;
      if (fallo.response?.status === 401) await invalidarSesion();
      else setError(errorGestion(fallo, recurso, operacion));
    } finally {
      if (solicitud.current === control) {
        solicitud.current = null;
        setAccion('');
      }
    }
  }, [invalidarSesion, recurso]);

  const cargar = useCallback(() => ejecutar('cargar', async (signal) => {
    const necesitaPersonas = recurso === 'telefonos' || recurso === 'perfiles-sociales';
    const [lista, personas, redes] = await Promise.all([
      solicitarGestion('GET', recurso, null, null, signal),
      necesitaPersonas ? solicitarGestion('GET', 'usuarios', null, null, signal) : [],
      recurso === 'perfiles-sociales' ? solicitarGestion('GET', 'redes-sociales', null, null, signal) : [],
    ]);
    if (signal.aborted) return;
    setRegistros(lista);
    setOpciones((previas) => ({
      ...previas,
      usuarios: personas.map((persona) => ({ valor: persona.id, etiqueta: nombrePersona(persona) })),
      'redes-sociales': redes.map((red) => ({ valor: red.id, etiqueta: red.nombre })),
    }));
    setCargado(true);
  }), [ejecutar, recurso]);

  useEffect(() => {
    cargar();
    return () => {
      solicitud.current?.abort();
      solicitud.current = null;
    };
  }, [cargar]);

  function volver() {
    setVista('lista');
    setSeleccion(null);
    setError('');
  }

  function abrir(registro) {
    setAviso('');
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
    } catch (fallo) {
      setError(fallo.message);
      return;
    }
    ejecutar('guardar', async (signal) => {
      const clave = editando ? claveRegistro(recurso, seleccion) : null;
      const guardado = await solicitarGestion(editando ? 'PUT' : 'POST', recurso, clave, cuerpo, signal);
      if (signal.aborted) return;
      // Actualiza la lista con la respuesta confirmada y evita repetir una escritura para refrescar.
      setRegistros((previos) => editando
        ? previos.map((registro) => claveRegistro(recurso, registro) === clave ? guardado : registro)
        : [...previos, guardado]);
      volver();
      setBusqueda('');
      setAviso(editando ? 'Cambios guardados.' : 'Registro creado.');
    });
  }

  function eliminar() {
    ejecutar('eliminar', async (signal) => {
      const clave = claveRegistro(recurso, seleccion);
      const resultado = await solicitarGestion('DELETE', recurso, clave, null, signal);
      if (signal.aborted) return;
      setRegistros((previos) => previos.filter((registro) => claveRegistro(recurso, registro) !== clave));
      volver();
      setAviso(resultado.mensaje || 'Registro eliminado.');
    });
  }

  function describir(registro) {
    const persona = opciones.usuarios.find((item) => String(item.valor) === String(registro.usuarioId));
    const red = opciones['redes-sociales'].find((item) => String(item.valor) === String(registro.redSocialId));
    const usuario = persona?.etiqueta ?? 'Persona #' + registro.usuarioId;
    if (recurso === 'usuarios') return [nombrePersona(registro), registro.ciudad + ' · ' + registro.edad + ' años'];
    if (recurso === 'telefonos') return [registro.numero, [usuario, registro.tipo, registro.activo ? 'Activo' : 'Inactivo'].join(' · ')];
    if (recurso === 'redes-sociales') return [registro.nombre, ''];
    return [(registro.red ?? red?.etiqueta ?? 'Red #' + registro.redSocialId) + ' · ' + usuario, registro.urlPerfil];
  }

  const filtro = textoComparable(busqueda.trim());
  const visibles = registros.map((registro) => ({ registro, textos: describir(registro) }))
    .filter(({ textos }) => textoComparable(textos.join(' ')).includes(filtro));
  const formulario = vista === 'nuevo' || vista === 'editar';

  return (
    <PantallaPersonal titulo={modulo.titulo} descripcion="Gestión de personal" icono={modulo.icono} ancho={740}>
      <Link href="/menu" replace style={estilos.enlace}>Volver al menú</Link>
      {!!error && <Text accessibilityRole="alert" style={estilos.error}>{error}</Text>}
      {!!aviso && <Text accessibilityLiveRegion="polite" style={estilos.aviso}>{aviso}</Text>}
      {ocupado && (
        <View style={estilos.fila}>
          <ActivityIndicator color={colores.principal} />
          <Text accessibilityLiveRegion="polite" style={estilos.texto}>Procesando solicitud…</Text>
        </View>
      )}
      {vista === 'lista' && (
        <>
          <View style={estilos.tarjeta}>
            <CampoFormulario etiqueta={'Buscar ' + modulo.titulo.toLowerCase()} value={busqueda} onChangeText={setBusqueda} />
            {cargado && <Text accessibilityLiveRegion="polite" style={estilos.texto}>{visibles.length} de {registros.length} registros</Text>}
            <View style={estilos.fila}>
              <BotonPrincipal titulo="Actualizar" icono="refresh-outline" alPresionar={cargar} deshabilitado={ocupado} />
              <BotonPrincipal titulo={'Crear ' + modulo.singular} icono="add-outline" deshabilitado={ocupado || !cargado}
                alPresionar={() => { setDatos({ activo: true }); setAviso(''); setError(''); setVista('nuevo'); }} />
            </View>
          </View>
          {cargado && !visibles.length && <Text style={estilos.texto}>{filtro ? 'No hay coincidencias.' : 'Aún no hay registros.'}</Text>}
          {visibles.map(({ registro, textos: [titulo, detalle] }) => (
            <View key={claveRegistro(recurso, registro)} style={estilos.tarjeta}>
              <Text style={estilos.titulo}>{titulo}</Text>
              {!!detalle && <Text style={estilos.texto}>{detalle}</Text>}
              <BotonPrincipal titulo="Consultar" icono="eye-outline" alPresionar={() => abrir(registro)} deshabilitado={ocupado} />
            </View>
          ))}
        </>
      )}
      {vista === 'detalle' && (
        <View style={estilos.tarjeta}>
          <Text accessibilityRole="header" style={estilos.titulo}>{describir(seleccion)[0]}</Text>
          <DetalleGestion recurso={recurso} registro={seleccion} campos={modulo.campos} opciones={opciones} />
          <View style={estilos.fila}>
            <BotonPrincipal titulo="Editar" icono="create-outline" alPresionar={() => { setDatos(seleccion); setError(''); setVista('editar'); }} />
            <BotonPrincipal titulo="Eliminar" icono="trash-outline" alPresionar={() => { setError(''); setVista('confirmar'); }} />
            <BotonPrincipal titulo="Volver a la lista" alPresionar={volver} />
          </View>
        </View>
      )}
      {vista === 'confirmar' && (
        <View style={estilos.tarjeta}>
          <Text accessibilityRole="header" style={estilos.titulo}>Confirmar eliminación</Text>
          <Text style={estilos.texto}>¿Quieres eliminar «{describir(seleccion)[0]}»?</Text>
          <View style={estilos.fila}>
            <BotonPrincipal titulo="Confirmar eliminación" alPresionar={eliminar} cargando={accion === 'eliminar'} />
            <BotonPrincipal titulo="Cancelar" alPresionar={() => { setError(''); setVista('detalle'); }} deshabilitado={ocupado} />
          </View>
          {!!error && <BotonPrincipal titulo="Volver a la lista" alPresionar={volver} deshabilitado={ocupado} />}
        </View>
      )}
      {formulario && (
        <View style={estilos.tarjeta}>
          <Text accessibilityRole="header" style={estilos.titulo}>{(vista === 'editar' ? 'Editar ' : 'Crear ') + modulo.singular}</Text>
          <FormularioGestion campos={modulo.campos} datos={datos} opciones={opciones}
            cambiar={(clave, valor) => setDatos((anteriores) => ({ ...anteriores, [clave]: valor }))}
            editar={vista === 'editar'} ocupado={ocupado} guardar={guardar} cancelar={volver} />
        </View>
      )}
    </PantallaPersonal>
  );
}

const estilos = StyleSheet.create({
  enlace: { alignSelf: 'flex-start', color: colores.principal, fontWeight: '700', paddingVertical: 10, textDecorationLine: 'underline' },
  tarjeta: { backgroundColor: colores.blanco, borderRadius: 16, borderWidth: 1, borderColor: colores.borde, padding: 16, gap: 12 },
  fila: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  titulo: { color: colores.principal, fontWeight: '800', fontSize: 18 },
  texto: { color: colores.texto, lineHeight: 22 },
  aviso: { color: colores.exito, padding: 10, backgroundColor: colores.blanco, borderRadius: 12 },
  error: { color: colores.error, padding: 10, backgroundColor: colores.blanco, borderRadius: 12 },
});