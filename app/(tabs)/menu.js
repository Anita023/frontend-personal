import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BotonPrincipal } from '../../components/BotonPrincipal';
import { EstadoPanel } from '../../components/PanelGestion';
import { colores } from '../../constants/colores';
import { modulosGestion } from '../../constants/modulosGestion';
import { useAuth } from '../../context/AuthContext';
import { useColeccionesGestion } from '../../context/ColeccionesGestionContext';
import { cantidadColeccion, coleccionesGestion } from '../../utils/coleccionesGestion';

const registro = { pathname: '/personas', params: { accion: 'registrar' } };
const accesos = [
  { titulo: 'Consultar personas', icono: 'people-outline', href: { pathname: '/personas', params: { accion: 'consultar' } } },
  { titulo: 'Generar reportes', icono: 'document-text-outline', href: '/reportes' },
];
const filas = [coleccionesGestion.slice(0, 2), coleccionesGestion.slice(2)];

export default function Menu() {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { cuenta, cerrarSesion } = useAuth();
  const { datos, actualizar, cargar } = useColeccionesGestion(coleccionesGestion);
  const [confirmando, setConfirmando] = useState(false);
  const [cerrando, setCerrando] = useState(false);
  const [error, setError] = useState('');
  const ocupado = useRef(false);

  useFocusEffect(useCallback(() => {
    if (Platform.OS === 'web') return;
    const entrada = StatusBar.pushStackEntry({ barStyle: 'light-content' });
    return () => StatusBar.popStackEntry(entrada);
  }, []));

  function cancelarSalida() {
    if (!ocupado.current) setConfirmando(false);
  }

  async function salir() {
    if (ocupado.current) return;
    ocupado.current = true;
    setCerrando(true);
    setError('');
    try {
      await cerrarSesion();
    } catch {
      setError('No se pudo cerrar la sesión. Intenta nuevamente.');
    } finally {
      ocupado.current = false;
      setCerrando(false);
    }
  }

  if (!cuenta) return null;
  const fallidas = coleccionesGestion.filter((recurso) => datos[recurso]?.error);
  const cargando = coleccionesGestion.some((recurso) => !datos[recurso] || datos[recurso].cargando);
  const margen = width < 360 ? 12 : width < 640 ? 16 : 24;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={estilos.pantalla}>
      <ScrollView style={estilos.scroll} contentContainerStyle={estilos.scrollContenido}>
        <View style={[estilos.cabecera, { paddingHorizontal: margen }]}>
          <View style={[estilos.ancho, estilos.cabeceraFila]}>
            <View style={estilos.saludo}>
              <Text accessibilityRole="header" style={estilos.aplicacion}>Gestión de Personal</Text>
              <Text style={estilos.cuenta}>Hola, {cuenta.nombre}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Cerrar sesión" style={estilos.salir}
              onPress={() => { setError(''); setConfirmando(true); }}>
              <Ionicons name="log-out-outline" size={23} color={colores.blanco} />
            </Pressable>
          </View>
        </View>

        <View style={[estilos.contenido, { paddingHorizontal: margen }]}>
          <View style={estilos.ancho}>
            <View style={estilos.seccion}>
              <View style={estilos.resumen}>
                <Text accessibilityRole="header" style={estilos.titulo}>Resumen general</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Actualizar cantidades"
                  accessibilityState={{ disabled: cargando, busy: cargando }} disabled={cargando}
                  onPress={() => actualizar(true)} style={estilos.actualizar}>
                  {cargando ? <ActivityIndicator size="small" color={colores.principal} />
                    : <Ionicons name="refresh-outline" size={20} color={colores.principal} />}
                </Pressable>
              </View>
              {filas.map((recursos) => (
                <View key={recursos[0]} style={estilos.fila}>
                  {recursos.map((recurso) => {
                    const { titulo, icono, ruta } = modulosGestion[recurso];
                    const cantidad = cantidadColeccion(datos[recurso]);
                    const estado = datos[recurso]?.error ? 'No disponible' : 'Cargando';
                    return (
                      <Pressable key={recurso} accessibilityRole="link" accessibilityLabel={titulo + ', ' + (cantidad ?? estado)}
                        onPress={() => router.navigate(ruta)}
                        style={({ pressed }) => [estilos.tarjeta, pressed && estilos.presionado]}>
                        <View style={estilos.icono}>
                          <Ionicons name={icono} size={20} color={colores.principal} />
                        </View>
                        <Text style={estilos.etiqueta}>{titulo}</Text>
                        <View style={estilos.metrica}>
                          {cantidad != null ? <Text style={estilos.cantidad}>{cantidad}</Text>
                            : datos[recurso]?.error ? <Text style={estilos.noDisponible}>No disponible</Text>
                            : <ActivityIndicator size="small" color={colores.principal} />}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
              {!!fallidas.length && <EstadoPanel error="Algunas cantidades no están disponibles."
                reintentar={() => fallidas.forEach((recurso) => cargar(recurso, true))} />}
            </View>

            <View style={estilos.seccion}>
              <Text accessibilityRole="header" style={estilos.titulo}>Acciones rápidas</Text>
              <Pressable accessibilityRole="link" onPress={() => router.navigate(registro)}
                style={({ pressed }) => [estilos.primario, pressed && estilos.presionado]}>
                <Ionicons name="person-add-outline" size={21} color={colores.blanco} />
                <Text style={estilos.primarioTexto}>Registrar persona completa</Text>
              </Pressable>
              {accesos.map(({ titulo, icono, href }) => (
                <Pressable key={titulo} accessibilityRole="link" accessibilityLabel={titulo}
                  onPress={() => router.navigate(href)}
                  style={({ pressed }) => [estilos.secundario, pressed && estilos.presionado]}>
                  <Ionicons name={icono} size={19} color={colores.principal} />
                  <Text style={estilos.secundarioTexto}>{titulo}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>
      {confirmando && (
        <Modal transparent animationType="fade" visible onRequestClose={cancelarSalida}>
          <SafeAreaView style={estilos.fondoModal}>
            <ScrollView contentContainerStyle={estilos.modalScroll}>
              <View accessibilityViewIsModal style={estilos.modal}>
                <Text accessibilityRole="header" style={estilos.titulo}>¿Cerrar sesión?</Text>
                {!!error && <Text accessibilityRole="alert" style={estilos.noDisponible}>{error}</Text>}
                <BotonPrincipal titulo="Cerrar sesión" icono="log-out-outline" cargando={cerrando} alPresionar={salir} />
                <Pressable accessibilityRole="button" disabled={cerrando} onPress={cancelarSalida} style={estilos.cancelar}>
                  <Text style={estilos.secundarioTexto}>Cancelar</Text>
                </Pressable>
              </View>
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.principal },
  scroll: { flex: 1, backgroundColor: colores.fondo },
  scrollContenido: { flexGrow: 1 },
  cabecera: { backgroundColor: colores.principal, paddingTop: 14, paddingBottom: 16, alignItems: 'center' },
  ancho: { width: '100%', maxWidth: 640, gap: 18 },
  cabeceraFila: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  saludo: { flex: 1, minWidth: 0, gap: 3 },
  aplicacion: { color: colores.blanco, fontSize: 21, fontWeight: '800' },
  cuenta: { color: colores.azulClaro, fontSize: 15, lineHeight: 21 },
  salir: { width: 44, height: 44, borderWidth: 1, borderRadius: 12, borderColor: '#FFFFFF60', alignItems: 'center', justifyContent: 'center' },
  contenido: { alignItems: 'center', paddingTop: 14, paddingBottom: 20 },
  seccion: { gap: 9 },
  resumen: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  titulo: { color: colores.principal, fontSize: 19, fontWeight: '800', flexShrink: 1 },
  actualizar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  fila: { flexDirection: 'row', alignItems: 'stretch', gap: 8 },
  tarjeta: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, minHeight: 116, padding: 11, gap: 5, borderRadius: 14,
    backgroundColor: colores.blanco, borderColor: colores.borde, borderWidth: 1 },
  icono: { alignSelf: 'flex-start', backgroundColor: colores.azulClaro, borderRadius: 9, padding: 6 },
  etiqueta: { color: colores.texto, fontSize: 14, fontWeight: '600' },
  metrica: { flexGrow: 1, alignItems: 'flex-start', justifyContent: 'flex-end', minHeight: 28 },
  cantidad: { color: colores.principal, fontSize: 24, fontWeight: '800', fontVariant: ['tabular-nums'] },
  noDisponible: { color: colores.error, fontSize: 13 },
  primario: { alignSelf: 'stretch', minHeight: 48, backgroundColor: colores.principal, borderRadius: 12, padding: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primarioTexto: { color: colores.blanco, fontSize: 15, fontWeight: '700', flexShrink: 1 },
  secundario: { alignSelf: 'stretch', minHeight: 46, paddingVertical: 10, paddingHorizontal: 12, gap: 8, flexDirection: 'row',
    alignItems: 'center', borderRadius: 12, backgroundColor: colores.blanco, borderWidth: 1, borderColor: colores.borde },
  secundarioTexto: { color: colores.principal, fontSize: 14, fontWeight: '700', flexShrink: 1 },
  presionado: { opacity: 0.75 },
  fondoModal: { flex: 1, backgroundColor: '#102C5266' },
  modalScroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  modal: { width: '100%', maxWidth: 380, padding: 18, gap: 12, borderRadius: 16, backgroundColor: colores.blanco },
  cancelar: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
