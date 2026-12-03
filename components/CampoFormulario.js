import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colores } from '../constants/colores';

export function CampoFormulario({ etiqueta, esPassword = false, ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={estilos.campo}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <View style={estilos.fila}>
        <TextInput {...props} accessibilityLabel={etiqueta} autoCorrect={false}
          secureTextEntry={esPassword && !visible} style={estilos.entrada} />
        {esPassword && (
          <Pressable style={estilos.accion} accessibilityRole="button"
            accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onPress={() => setVisible(!visible)}>
            <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={22} color={colores.principal} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  campo: { gap: 6 },
  etiqueta: { color: colores.principal, fontWeight: '700', fontSize: 15 },
  fila: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colores.borde, borderRadius: 12 },
  entrada: { flex: 1, minHeight: 48, paddingHorizontal: 12, color: colores.principal, fontSize: 16 },
  accion: { padding: 13 },
});