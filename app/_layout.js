import { Stack } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';
import { colores } from '../constants/colores';
import { AuthProvider, useAuth } from '../context/AuthContext';

function Navegacion() {
  const { cuenta, cargandoSesion } = useAuth();

  if (cargandoSesion) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: colores.fondo }}>
        <ActivityIndicator color={colores.principal} />
        <Text accessibilityLiveRegion="polite" style={{ color: colores.texto }}>Comprobando sesión…</Text>
      </View>
    );
  }

  // Expo Router retira del historial las pantallas cuando cambia su acceso.
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!cuenta}>
        <Stack.Screen name="index" options={{ title: 'Iniciar sesión' }} />
        <Stack.Screen name="registro" options={{ title: 'Crear cuenta' }} />
        <Stack.Screen name="oauth-retorno" options={{ title: 'Retorno de inicio de sesión' }} />
        <Stack.Screen name="verificar" options={{ title: 'Verificar correo' }} />
      </Stack.Protected>
      <Stack.Protected guard={!!cuenta}>
        <Stack.Screen name="menu" options={{ title: 'Menú principal' }} />
        <Stack.Screen name="personas" options={{ title: 'Personas' }} />
        <Stack.Screen name="telefonos" options={{ title: 'Teléfonos' }} />
        <Stack.Screen name="redes-sociales" options={{ title: 'Redes sociales' }} />
        <Stack.Screen name="perfiles-sociales" options={{ title: 'Perfiles sociales' }} />
        <Stack.Screen name="reportes" options={{ title: 'Reportes PDF' }} />
      </Stack.Protected>
      <Stack.Screen name="privacidad" options={{ title: 'Aviso de privacidad' }} />
    </Stack>
  );
}

export default function Layout() {
  return <AuthProvider><Navegacion /></AuthProvider>;
}
