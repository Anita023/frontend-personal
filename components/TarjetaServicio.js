import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { colores } from '../constants/colores';

export function TarjetaServicio({ nombre, icono, resultado, cargando, estadoInicial = 'Sin comprobar' }) {
  const estado = resultado?.error || resultado?.mensaje || (cargando ? 'Comprobando…' : estadoInicial);

  return (
    <View style={estilos.tarjeta}>
      <View style={estilos.icono}>
        <Ionicons name={icono} size={24} color={colores.principal} />
      </View>
      <View style={estilos.contenido}>
        <Text style={estilos.nombre}>{nombre}</Text>
        <Text accessibilityLiveRegion="polite" style={[
          estilos.estado,
          resultado && { color: resultado.error ? colores.error : colores.exito },
        ]}>{estado}</Text>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16,
    borderRadius: 16, backgroundColor: colores.blanco, borderColor: colores.borde, borderWidth: 1,
  },
  icono: { backgroundColor: colores.azulClaro, borderRadius: 12, padding: 10 },
  contenido: { flex: 1, gap: 4 },
  nombre: { fontSize: 17, fontWeight: '700', color: colores.principal },
  estado: { fontSize: 14, color: colores.texto },
});
