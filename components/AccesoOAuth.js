import { useEffect, useRef, useState } from 'react';
import { Text, View, StyleSheet } from 'react-native';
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
    <PantallaPersonal titulo="Verificar correo de Facebook" icono="mail-outline"
      descripcion="Escribe el código que enviamos al correo asociado a tu cuenta de Facebook.">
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
    </PantallaPersonal>
  );

  return children(
    <View style={estilos.tarjeta}>
      <Text style={estilos.titulo}>Iniciar sesión con redes sociales</Text>
      {!habilitado && <Text style={estilos.mensaje}>Acceso social pendiente de configuración.</Text>}
      {!!mensaje && <Text accessibilityRole="alert" style={estilos.mensaje}>{mensaje}</Text>}
      <View style={estilos.botones}>
        <BotonPrincipal titulo="Google" icono="logo-google" cargando={accion === 'google'}
          deshabilitado={!intentos || !!accion || bloqueado} alPresionar={() => iniciar('google')} />
        <BotonPrincipal titulo="Facebook" icono="logo-facebook" cargando={accion === 'facebook'}
          deshabilitado={!intentos || !!accion || bloqueado} alPresionar={() => iniciar('facebook')} />
      </View>
    </View>,
  );
}

const estilos = StyleSheet.create({
  tarjeta: { padding: 20, backgroundColor: colores.blanco, borderRadius: 18, borderWidth: 1, borderColor: colores.borde, gap: 14 },
  titulo: { color: colores.principal, fontWeight: '700' },
  mensaje: { color: colores.texto, lineHeight: 20 },
  botones: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
});