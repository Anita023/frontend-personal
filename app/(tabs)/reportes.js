import { Link } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { BotonPrincipal } from '../../components/BotonPrincipal';
import { EstadoPanel, IconoPanel, TarjetaPanel, estilosPanel } from '../../components/PanelGestion';
import { PantallaPersonal } from '../../components/PantallaPersonal';
import { colores } from '../../constants/colores';
import { useAuth } from '../../context/AuthContext';
import { mensajeErrorReporte, obtenerReportePersonas } from '../../services/reportes';
import { entregarReporte } from '../../utils/entregarReporte';

const contenido = [
  ['person-outline', 'Datos personales y edad de las personas activas'],
  ['call-outline', 'Teléfonos asociados, con tipo y estado'],
  ['globe-outline', 'Redes y enlaces de los perfiles asociados'],
];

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
    <PantallaPersonal titulo="Reportes PDF" descripcion="Genera un archivo con los registros de personas activas."
      icono="document-text-outline" ancho={740} alInicio>
      <Link href="/menu" replace style={estilos.enlace}>Volver al menú</Link>
      <TarjetaPanel titulo="Contenido del reporte" icono="document-text-outline">
        {contenido.map(([icono, texto]) => (
          <View key={icono} style={estilos.elemento}>
            <IconoPanel icono={icono} />
            <Text style={[estilosPanel.texto, estilos.descripcion]}>{texto}</Text>
          </View>
        ))}
      </TarjetaPanel>
      <TarjetaPanel>
        <Text style={estilosPanel.texto}>{Platform.OS === 'android'
          ? 'Al generar el PDF se abrirá el menú de Android para guardarlo o compartirlo.'
          : 'El PDF se guardará en las descargas del navegador.'}</Text>
        <BotonPrincipal titulo={generando ? 'Preparando PDF…' : error ? 'Reintentar generación'
          : Platform.OS === 'android' ? 'Generar y compartir PDF' : 'Generar y descargar PDF'}
          icono={error ? 'refresh-outline' : Platform.OS === 'android' ? 'share-social-outline' : 'download-outline'}
          cargando={generando} alPresionar={generar} />
      </TarjetaPanel>
      <EstadoPanel cargando={generando} error={error} mensaje="Preparando el PDF. El servicio puede tardar en activarse." />
      {!!aviso && <TarjetaPanel titulo="PDF preparado" icono="checkmark-circle-outline">
        <Text accessibilityLiveRegion="polite" style={estilos.aviso}>{aviso}</Text>
      </TarjetaPanel>}
    </PantallaPersonal>
  );
}

const estilos = StyleSheet.create({
  enlace: { alignSelf: 'flex-start', color: colores.principal, fontWeight: '700', textDecorationLine: 'underline', paddingVertical: 10 },
  elemento: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  descripcion: { flex: 1 },
  aviso: { color: colores.exito },
});
