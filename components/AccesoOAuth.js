import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colores } from '../constants/colores';
import { useAuth } from '../context/AuthContext';
import { crearIntento, errorOAuth, intercambiarOAuth, leerRetorno } from '../services/oauth';
import { abrirOAuth, destinoOAuth } from '../utils/navegadorOAuth';

export function AccesoOAuth({ bloqueado, cambiarBloqueo, children }) {
  const { establecerSesion } = useAuth();
  const [intento, setIntento] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [revision, setRevision] = useState(0);
  const ocupado = useRef(false);
  const habilitado = process.env.EXPO_PUBLIC_OAUTH_HABILITADO === 'true';

  useEffect(() => {
    if (!habilitado) return;
    let vigente = true;
    async function preparar() {
      try {
        const destino = destinoOAuth();
        const plataforma = destino.startsWith('https:') || destino.startsWith('http:') ? 'web' : 'android';
        const google = await crearIntento(plataforma);
        if (vigente) setIntento({ ...google, destino });
      } catch (error) {
        if (vigente) setMensaje(errorOAuth(error));
      }
    }
    preparar();
    return () => { vigente = false; };
  }, [habilitado, revision]);

  async function iniciar() {
    if (!intento || bloqueado || ocupado.current) return;
    ocupado.current = true;
    cambiarBloqueo(true);
    setCargando(true);
    setMensaje('');
    setIntento(null);
    try {
      // El navegador se abre directamente desde el gesto para permitir el popup web.
      const url = await abrirOAuth(intento.inicio, intento.destino);
      if (!url) {
        setMensaje('Se canceló el inicio de sesión.');
        return;
      }
      const { codigo } = leerRetorno(url, intento.destino);
      const { token } = await intercambiarOAuth(codigo, intento.verificador);
      await establecerSesion(token);
    } catch (error) {
      setMensaje(errorOAuth(error));
    } finally {
      ocupado.current = false;
      cambiarBloqueo(false);
      setCargando(false);
      setRevision((previa) => previa + 1);
    }
  }

  if (!habilitado) return children();
  const deshabilitado = !intento || cargando || bloqueado;
  return children(
    <View style={estilos.grupo}>
      <View style={estilos.divisor}>
        <View style={estilos.linea} />
        <Text style={estilos.mensaje}>o</Text>
        <View style={estilos.linea} />
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Iniciar sesión con Google"
        accessibilityState={{ disabled: deshabilitado, busy: cargando }} disabled={deshabilitado}
        onPress={iniciar} style={[estilos.boton, deshabilitado && estilos.inactivo]}>
        {cargando ? <ActivityIndicator color={colores.principal} /> : (
          <Image source={require('../assets/google-sign-in.png')} style={estilos.imagen} accessible={false} />
        )}
      </Pressable>
      {!!mensaje && <Text accessibilityRole="alert" style={estilos.mensaje}>{mensaje}</Text>}
    </View>,
  );
}

const estilos = StyleSheet.create({
  grupo: { gap: 10, alignItems: 'center' },
  divisor: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  linea: { flex: 1, height: 1, backgroundColor: colores.borde },
  mensaje: { color: colores.texto, lineHeight: 20 },
  boton: { minHeight: 48, width: 180, alignItems: 'center', justifyContent: 'center' },
  imagen: { width: 180, height: 40 },
  inactivo: { opacity: 0.55 },
});
