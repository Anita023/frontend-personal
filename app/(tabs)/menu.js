import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BotonPrincipal } from '../../components/BotonPrincipal';
import { PantallaPersonal } from '../../components/PantallaPersonal';
import { TarjetaServicio } from '../../components/TarjetaServicio';
import { colores } from '../../constants/colores';
import { useAuth } from '../../context/AuthContext';

import { modulosGestion } from '../../constants/modulosGestion';

export default function Menu() {
  const { cuenta, cerrarSesion } = useAuth();
  const [cerrando, setCerrando] = useState(false);
  const [error, setError] = useState('');
  const ocupado = useRef(false);

  async function salir() {
    if (ocupado.current) return;
    ocupado.current = true;
    setCerrando(true);
    setError('');
    try {
      await cerrarSesion();
    } catch {
      setError('No se pudo eliminar la sesión guardada. Intenta nuevamente.');
    } finally {
      ocupado.current = false;
      setCerrando(false);
    }
  }

  if (!cuenta) return null;

  return (
    <PantallaPersonal titulo={'Hola, ' + cuenta.nombre} descripcion="Menú principal de Gestión de personal"
      icono="grid-outline" ancho={800}>
      <View style={estilos.lista}>
        {Object.values(modulosGestion).map(({ titulo, icono, ruta }) => (
          <Link key={ruta} href={ruta} asChild>
            <Pressable accessibilityRole="link" accessibilityLabel={'Abrir ' + titulo.toLowerCase()} style={estilos.modulo}>
              <TarjetaServicio nombre={titulo} icono={icono} estadoInicial="Abrir módulo" />
            </Pressable>
          </Link>
        ))}
        <Link href="/reportes" asChild>
          <Pressable accessibilityRole="link" accessibilityLabel="Abrir reportes PDF" style={estilos.modulo}>
            <TarjetaServicio nombre="Reportes PDF" icono="document-text-outline" estadoInicial="Abrir módulo" />
          </Pressable>
        </Link>
      </View>
      {!!error && <Text accessibilityRole="alert" style={{ color: colores.error }}>{error}</Text>}
      <BotonPrincipal titulo="Cerrar sesión" icono="log-out-outline" alPresionar={salir} cargando={cerrando} />
    </PantallaPersonal>
  );
}

const estilos = StyleSheet.create({
  lista: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  modulo: { flexGrow: 1, flexBasis: 270 },
});