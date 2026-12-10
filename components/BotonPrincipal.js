import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colores } from '../constants/colores';

export function BotonPrincipal({ titulo, alPresionar, cargando = false, deshabilitado = false, icono }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ busy: cargando, disabled: cargando || deshabilitado }}
      disabled={cargando || deshabilitado} onPress={alPresionar}
      style={({ pressed }) => [estilos.boton, (pressed || deshabilitado) && estilos.presionado]}>
      {cargando && <ActivityIndicator color={colores.blanco} />}
      {!cargando && icono && <Ionicons name={icono} size={20} color={colores.blanco} />}
      <Text style={estilos.texto}>{titulo}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: {
    minHeight: 48, backgroundColor: colores.principal, borderRadius: 12, padding: 12,
    flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', maxWidth: '100%',
  },
  presionado: { opacity: 0.8 },
  texto: { color: colores.blanco, fontSize: 16, fontWeight: '700', flexShrink: 1, textAlign: 'center' },
});
