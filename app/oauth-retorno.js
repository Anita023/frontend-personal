import { useEffect } from 'react';
import { Link } from 'expo-router';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { PantallaPersonal } from '../components/PantallaPersonal';

export default function RetornoOAuth() {
  useEffect(() => {
    // Solo la ventana que inició OAuth recibe el resultado del popup.
    if (Platform.OS === 'web') WebBrowser.maybeCompleteAuthSession();
  }, []);

  return (
    <PantallaPersonal titulo="Retorno de inicio de sesión" icono="shield-checkmark-outline"
      descripcion="Vuelve a la ventana donde iniciaste el acceso para finalizar.">
      <Link href="/" replace>Volver al inicio</Link>
    </PantallaPersonal>
  );
}