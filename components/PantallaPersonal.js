import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colores } from '../constants/colores';

export function PantallaPersonal({ titulo, descripcion, icono, identificacion, ancho = 500, alInicio = false, children }) {
  return (
    <SafeAreaView style={estilos.pantalla}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[estilos.scroll, alInicio && estilos.inicio]}>
        <View style={[estilos.contenido, { maxWidth: ancho }]}>
          <View style={estilos.cabecera}>
            <Ionicons name={icono} size={30} color={colores.azulClaro} />
            {identificacion && <Text style={estilos.identificacion}>{identificacion}</Text>}
            <Text accessibilityRole="header" style={estilos.titulo}>{titulo}</Text>
            <Text style={estilos.descripcion}>{descripcion}</Text>
          </View>
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  scroll: { padding: 20, flexGrow: 1, justifyContent: 'center' },
  inicio: { justifyContent: 'flex-start' },
  contenido: { width: '100%', alignSelf: 'center', gap: 16 },
  cabecera: { backgroundColor: colores.principal, padding: 24, borderRadius: 22, gap: 10 },
  titulo: { color: colores.blanco, fontSize: 30, fontWeight: '800' },
  descripcion: { color: colores.azulClaro, fontSize: 16, lineHeight: 23 },
  identificacion: { color: colores.blanco, fontWeight: '700' },
});
