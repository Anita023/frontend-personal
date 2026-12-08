import { Link } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { BotonPrincipal } from '../../components/BotonPrincipal';
import { PantallaPersonal } from '../../components/PantallaPersonal';
import { colores } from '../../constants/colores';
import { useAuth } from '../../context/AuthContext';
import { mensajeErrorReporte, obtenerReportePersonas } from '../../services/reportes';
import { entregarReporte } from '../../utils/entregarReporte';

export default function Reportes() {
  const { invalidarSesion } = useAuth();
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const solicitud = useRef(null);

  useEffect(() => () => solicitud.current?.abort(), []);

  async function generar() {
    // Bloquea pulsaciones repetidas antes de que cambie el estado del botón.
    if (solicitud.current) return;
    const control = new AbortController();
    solicitud.current = control;
    setGenerando(true);
    setError('');
    setAviso('');
    try {
      const reporte = await obtenerReportePersonas(control.signal);
      if (control.signal.aborted) return;
      const mensaje = await entregarReporte(reporte);
      if (!control.signal.aborted) setAviso(mensaje);
    } catch (fallo) {
      if (control.signal.aborted) return;
      if (fallo.response?.status === 401) await invalidarSesion();
      else setError(mensajeErrorReporte(fallo));
    } finally {
      solicitud.current = null;
      if (!control.signal.aborted) setGenerando(false);
    }
  }

  return (
    <PantallaPersonal titulo="Reportes PDF" descripcion="Descarga el reporte de personas activas."
      icono="document-text-outline" ancho={640}>
      <Link href="/menu" replace style={estilos.enlace}>Volver al menú</Link>
      <View style={estilos.tarjeta}>
        <Text accessibilityRole="header" style={estilos.titulo}>Personas activas</Text>
        <Text style={estilos.texto}>El reporte contiene los datos de las personas activas y sus teléfonos y perfiles sociales asociados.</Text>
        {Platform.OS === 'android' && (
          <Text style={estilos.texto}>Android abrirá el menú para guardar o compartir el archivo mediante una aplicación disponible.</Text>
        )}
        {generando && (
          <Text accessibilityLiveRegion="polite" style={estilos.texto}>El servicio puede tardar en activarse. Espera mientras se prepara el PDF.</Text>
        )}
        <BotonPrincipal titulo={generando ? 'Preparando PDF…' : 'Generar y descargar PDF'}
          icono="download-outline" cargando={generando} alPresionar={generar} />
        {!!error && <Text accessibilityRole="alert" style={estilos.error}>{error}</Text>}
        {!!aviso && <Text accessibilityLiveRegion="polite" style={estilos.aviso}>{aviso}</Text>}
      </View>
    </PantallaPersonal>
  );
}

const estilos = StyleSheet.create({
  enlace: { alignSelf: 'flex-start', color: colores.principal, fontWeight: '700', textDecorationLine: 'underline', paddingVertical: 10 },
  tarjeta: { backgroundColor: colores.blanco, borderRadius: 18, borderWidth: 1, borderColor: colores.borde, padding: 20, gap: 14 },
  titulo: { color: colores.principal, fontSize: 20, fontWeight: '800' },
  texto: { color: colores.texto, fontSize: 16, lineHeight: 23 },
  error: { color: colores.error },
  aviso: { color: colores.exito },
});