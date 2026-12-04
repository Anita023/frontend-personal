import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View, StyleSheet } from 'react-native';
import { Link } from 'expo-router';
import { colores } from '../constants/colores';
import { useAuth } from '../context/AuthContext';
import { crearIntento, errorOAuth, intercambiarOAuth, leerRetorno, verificarCorreoOAuth } from '../services/oauth';
import { abrirOAuth, destinoOAuth } from '../utils/navegadorOAuth';
import { BotonPrincipal } from './BotonPrincipal';
import { CampoFormulario } from './CampoFormulario';
import { PantallaPersonal } from './PantallaPersonal';

export function AccesoOAuth({ bloqueado, cambiarBloqueo, children }) {
  const { establecerSesion } = useAuth();
  const [intentos, setIntentos] = useState(null);
  const [pendiente, setPendiente] = useState(null);
  const [codigo, setCodigo] = useState('');
  const [accion, setAccion] = useState('');
  const [mensaje, setMensaje] = useState('');
  const ocupado = useRef(false);
  const habilitado = process.env.EXPO_PUBLIC_OAUTH_HABILITADO === 'true';

  useEffect(() => {
    if (!habilitado) return;
    let vigente = true;
    async function preparar() {
      try {
        const destino = destinoOAuth();
        const plataforma = destino.startsWith('https:') || destino.startsWith('http:') ? 'web' : 'android';
        const [google, facebook] = await Promise.all([
          crearIntento('google', plataforma), crearIntento('facebook', plataforma),
        ]);
        if (vigente) setIntentos({ destino, google, facebook });
      } catch (error) {
        if (vigente) setMensaje(errorOAuth(error));
      }
    }
    preparar();
    return () => { vigente = false; };
  }, [habilitado, accion]);

  async function ejecutar(nombre, trabajo) {
    if (bloqueado || ocupado.current) return;
    ocupado.current = true;
    cambiarBloqueo(true);
    setAccion(nombre);
    setMensaje('');
    try {
      await trabajo();
    } catch (error) {
      setMensaje(errorOAuth(error, nombre === 'verificar'));
    } finally {
      ocupado.current = false;
      cambiarBloqueo(false);
      setAccion('');
    }
  }

  async function completar(code, verificador) {
    const { token } = await intercambiarOAuth(code, verificador);
    await establecerSesion(token);
  }

  function iniciar(proveedor) {
    const intento = intentos[proveedor];
    // La llamada al navegador ocurre en el gesto del usuario para permitir el popup web.
    ejecutar(proveedor, async () => {
      const url = await abrirOAuth(intento.inicio, intentos.destino);
      if (!url) {
        setMensaje('Se canceló el inicio de sesión.');
        return;
      }
      const resultado = leerRetorno(url, intentos.destino, proveedor);
      if (resultado.solicitud) {
        setCodigo('');
        setPendiente({ solicitud: resultado.solicitud, verificador: intento.verificador });
      } else {
        await completar(resultado.codigo, intento.verificador);
      }
    });
  }

  function verificar() {
    if (!/^\d{6}$/.test(codigo)) {
      setMensaje('Escribe el código de seis dígitos.');
      return;
    }
    ejecutar('verificar', async () => {
      const code = await verificarCorreoOAuth(pendiente.solicitud, codigo, pendiente.verificador);
      setPendiente(null);
      setCodigo('');
      try {
        await completar(code, pendiente.verificador);
      } catch (error) {
        setMensaje(errorOAuth(error));
      }
    });
  }

  if (pendiente) return (
    <PantallaPersonal titulo="Verificar tu correo" icono="mail-outline"
      identificacion="Gestión de personal · Proyecto académico"
      descripcion="Gestión de personal envió un código al correo asociado a tu cuenta de Facebook para verificar que te pertenece.">
      <View style={estilos.tarjeta}>
        <CampoFormulario etiqueta="Código de seis dígitos" value={codigo} keyboardType="number-pad" maxLength={6}
          editable={!accion} autoComplete="one-time-code" onChangeText={(valor) => setCodigo(valor.replace(/[^0-9]/g, ''))} />
        {!!mensaje && <Text accessibilityRole="alert" style={estilos.mensaje}>{mensaje}</Text>}
        <BotonPrincipal titulo="Verificar y continuar" cargando={!!accion} alPresionar={verificar} />
        <BotonPrincipal titulo="Volver al inicio" deshabilitado={!!accion} alPresionar={() => {
          setPendiente(null);
          setCodigo('');
          setMensaje('');
        }} />
      </View>
      <Link href="/privacidad" style={estilos.enlace}>Aviso de privacidad</Link>
    </PantallaPersonal>
  );

  return children(
    <View style={estilos.tarjeta}>
      <Text style={estilos.titulo}>Iniciar sesión con redes sociales</Text>
      {!habilitado && <Text style={estilos.mensaje}>Acceso social pendiente de configuración.</Text>}
      {!!mensaje && <Text accessibilityRole="alert" style={estilos.mensaje}>{mensaje}</Text>}
      {habilitado && (
        <>
          <Text style={estilos.mensaje}>
            El acceso social se abre en el sitio del proveedor. Introduce tus credenciales de Google o Facebook solo allí.
          </Text>
          <View style={estilos.botones}>
            <Pressable accessibilityRole="button" accessibilityLabel="Iniciar sesión con Google"
              accessibilityState={{ disabled: !intentos || !!accion || bloqueado, busy: accion === 'google' }}
              disabled={!intentos || !!accion || bloqueado} onPress={() => iniciar('google')}
              style={[estilos.botonGoogle, (!intentos || !!accion || bloqueado) && estilos.inactivo]}>
              {accion === 'google' ? <ActivityIndicator color={colores.principal} /> : (
                <Image source={require('../assets/google-sign-in.png')} style={estilos.imagenGoogle} accessible={false} />
              )}
            </Pressable>
            <BotonPrincipal titulo="Continuar con Facebook" cargando={accion === 'facebook'}
              deshabilitado={!intentos || !!accion || bloqueado} alPresionar={() => iniciar('facebook')} />
          </View>
        </>
      )}
    </View>,
  );
}

const estilos = StyleSheet.create({
  tarjeta: { padding: 20, backgroundColor: colores.blanco, borderRadius: 18, borderWidth: 1, borderColor: colores.borde, gap: 14 },
  titulo: { color: colores.principal, fontWeight: '700' },
  mensaje: { color: colores.texto, lineHeight: 20 },
  botones: { gap: 10, alignItems: 'center' },
  botonGoogle: { minHeight: 48, width: 180, alignItems: 'center', justifyContent: 'center' },
  imagenGoogle: { width: 180, height: 40 },
  inactivo: { opacity: 0.55 },
  enlace: { color: colores.principal, textDecorationLine: 'underline' },
});
